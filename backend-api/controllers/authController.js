import User from '../models/User.js';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  CUSTOMER_COOKIE_NAME,
  getCookieOptions,
  signCustomerToken,
} from '../middleware/auth.js';
import {
  assertOtpCooldown,
  issueOtpForMobile,
  normalizeMobileNumber,
  verifySubmittedOtp,
} from '../services/otpService.js';
import { verifyGoogleIdToken } from '../services/googleAuthService.js';

function sanitizeCustomer(user) {
  return {
    id: user._id,
    customerId: user.customerId,
    fullName: user.fullName,
    email: user.email || '',
    mobile: user.mobile || '',
    authMethods: user.authMethods || [],
    profileImage: user.profileImage || '',
    shippingAddress: user.shippingAddress || {},
    createdAt: user.createdAt,
  };
}

function sendAuthResponse(res, user, statusCode = 200) {
  const token = signCustomerToken(user);
  res.cookie(CUSTOMER_COOKIE_NAME, token, getCookieOptions(7 * 24 * 60 * 60 * 1000));
  return res.status(statusCode).json({
    user: sanitizeCustomer(user),
    token,
  });
}

/**
 * Safely merge sourceUser's orders, cart, and reviews into targetUser when linking verified accounts.
 */
async function mergeCustomerAccounts(targetUser, sourceUser) {
  if (!sourceUser || sourceUser._id.equals(targetUser._id)) return;

  await Order.updateMany({ user: sourceUser._id }, { $set: { user: targetUser._id } });
  await Review.updateMany({ user: sourceUser._id }, { $set: { user: targetUser._id } });

  const sourceCart = await Cart.findOne({ user: sourceUser._id });
  if (sourceCart && sourceCart.items.length > 0) {
    let targetCart = await Cart.findOne({ user: targetUser._id });
    if (!targetCart) {
      targetCart = new Cart({ user: targetUser._id, items: [] });
    }
    for (const item of sourceCart.items) {
      const existing = targetCart.items.find((t) => t.product.equals(item.product));
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        targetCart.items.push(item);
      }
    }
    await targetCart.save();
    await Cart.deleteOne({ _id: sourceCart._id });
  }

  // Merge non-conflicting profile fields
  if (!targetUser.email && sourceUser.email) targetUser.email = sourceUser.email;
  if (!targetUser.mobile && sourceUser.mobile) targetUser.mobile = sourceUser.mobile;
  if (!targetUser.googleId && sourceUser.googleId) targetUser.googleId = sourceUser.googleId;
  if (!targetUser.profileImage && sourceUser.profileImage) {
    targetUser.profileImage = sourceUser.profileImage;
  }
  if (
    (!targetUser.fullName || targetUser.fullName === 'Bloom Customer') &&
    sourceUser.fullName
  ) {
    targetUser.fullName = sourceUser.fullName;
  }
  for (const method of sourceUser.authMethods || []) {
    if (!targetUser.authMethods.includes(method)) {
      targetUser.authMethods.push(method);
    }
  }

  await User.deleteOne({ _id: sourceUser._id });
}

export async function sendMobileOtp(req, res, next) {
  try {
    const mobile = normalizeMobileNumber(req.body.mobile);
    const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';

    let user = await User.findOne({ mobile }).select('+otp.lastSentAt');

    if (user?.otp?.lastSentAt) {
      assertOtpCooldown(user.otp.lastSentAt);
    }

    const otpState = await issueOtpForMobile(mobile, req.app.locals.otpDispatcher);

    if (!user) {
      user = new User({
        mobile,
        fullName: fullName || 'Bloom Customer',
        authMethods: [],
        otp: otpState,
      });
    } else {
      if (fullName && (!user.fullName || user.fullName === 'Bloom Customer')) {
        user.fullName = fullName;
      }
      user.otp = otpState;
    }

    await user.save();

    res.json({
      message: 'OTP sent successfully. Please check your mobile messages.',
      mobile,
      expiresInMinutes: Number(process.env.OTP_EXPIRY_MINUTES || 5),
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyMobileOtp(req, res, next) {
  try {
    const mobile = normalizeMobileNumber(req.body.mobile);
    const otpCode = req.body.otp;
    const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';

    if (!otpCode) {
      throw new AppError('OTP code is required.', 400);
    }

    const user = await User.findOne({ mobile }).select(
      '+otp.codeHash +otp.expiresAt +otp.attempts +otp.providerReference'
    );

    if (!user || !user.otp) {
      throw new AppError('No OTP request found for this number. Request a new OTP.', 400);
    }

    const isValid = await verifySubmittedOtp(mobile, otpCode, user.otp);
    if (!isValid) {
      user.otp.attempts = (user.otp.attempts || 0) + 1;
      await user.save();
      throw new AppError('Invalid verification code. Please try again.', 401);
    }

    user.otp = undefined;
    if (!user.authMethods.includes('otp')) {
      user.authMethods.push('otp');
    }
    if (fullName && (!user.fullName || user.fullName === 'Bloom Customer')) {
      user.fullName = fullName;
    }
    await user.save();

    return sendAuthResponse(res, user, 200);
  } catch (error) {
    next(error);
  }
}

export async function googleAuth(req, res, next) {
  try {
    const { idToken } = req.body;
    const verifier = req.app.locals.googleTokenVerifier || verifyGoogleIdToken;
    const googleProfile = await verifier(idToken);

    let user = await User.findOne({
      $or: [{ googleId: googleProfile.googleId }, { email: googleProfile.email }],
    });

    if (!user) {
      user = await User.create({
        googleId: googleProfile.googleId,
        email: googleProfile.email,
        fullName: googleProfile.fullName,
        profileImage: googleProfile.profileImage,
        authMethods: ['google'],
      });
    } else {
      user.googleId = user.googleId || googleProfile.googleId;
      user.email = user.email || googleProfile.email;
      if (!user.profileImage && googleProfile.profileImage) {
        user.profileImage = googleProfile.profileImage;
      }
      if (!user.fullName || user.fullName === 'Bloom Customer') {
        user.fullName = googleProfile.fullName;
      }
      if (!user.authMethods.includes('google')) {
        user.authMethods.push('google');
      }
      await user.save();
    }

    return sendAuthResponse(res, user, 200);
  } catch (error) {
    next(error);
  }
}

/**
 * Step 1 to safely link a verified mobile number to an existing logged-in customer account.
 */
export async function sendPhoneLinkOtp(req, res, next) {
  try {
    const mobile = normalizeMobileNumber(req.body.mobile);
    const user = await User.findById(req.user._id).select('+pendingPhoneLink.lastSentAt');

    if (user.pendingPhoneLink?.lastSentAt) {
      assertOtpCooldown(user.pendingPhoneLink.lastSentAt);
    }

    const otpState = await issueOtpForMobile(mobile, req.app.locals.otpDispatcher);
    user.pendingPhoneLink = {
      mobile,
      codeHash: otpState.codeHash,
      expiresAt: otpState.expiresAt,
      attempts: 0,
      lastSentAt: otpState.lastSentAt,
    };
    await user.save();

    res.json({
      message: 'Verification OTP sent to your mobile number for account linking.',
      mobile,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Step 2 to safely link verified mobile number (merges separate OTP account only after OTP proof).
 */
export async function verifyPhoneLinkOtp(req, res, next) {
  try {
    const mobile = normalizeMobileNumber(req.body.mobile);
    const otpCode = req.body.otp;

    if (!otpCode) {
      throw new AppError('OTP code is required.', 400);
    }

    const user = await User.findById(req.user._id).select(
      '+pendingPhoneLink.mobile +pendingPhoneLink.codeHash +pendingPhoneLink.expiresAt +pendingPhoneLink.attempts'
    );

    if (!user.pendingPhoneLink || user.pendingPhoneLink.mobile !== mobile) {
      throw new AppError('No matching phone linking request found.', 400);
    }

    const isValid = await verifySubmittedOtp(mobile, otpCode, user.pendingPhoneLink);
    if (!isValid) {
      user.pendingPhoneLink.attempts = (user.pendingPhoneLink.attempts || 0) + 1;
      await user.save();
      throw new AppError('Invalid verification code.', 401);
    }

    // Check if another user owns this verified mobile; merge safely since user proved ownership of both
    const existingMobileUser = await User.findOne({ mobile, _id: { $ne: user._id } });
    if (existingMobileUser) {
      await mergeCustomerAccounts(user, existingMobileUser);
    }

    user.mobile = mobile;
    user.pendingPhoneLink = undefined;
    if (!user.authMethods.includes('otp')) {
      user.authMethods.push('otp');
    }
    await user.save();

    res.json({
      message: 'Mobile number verified and linked successfully.',
      user: sanitizeCustomer(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function linkGoogleAccount(req, res, next) {
  try {
    const { idToken } = req.body;
    const verifier = req.app.locals.googleTokenVerifier || verifyGoogleIdToken;
    const googleProfile = await verifier(idToken);

    const existingGoogleUser = await User.findOne({
      $or: [{ googleId: googleProfile.googleId }, { email: googleProfile.email }],
      _id: { $ne: req.user._id },
    });

    const currentUser = await User.findById(req.user._id);
    if (existingGoogleUser) {
      await mergeCustomerAccounts(currentUser, existingGoogleUser);
    }

    currentUser.googleId = googleProfile.googleId;
    currentUser.email = googleProfile.email;
    if (!currentUser.profileImage && googleProfile.profileImage) {
      currentUser.profileImage = googleProfile.profileImage;
    }
    if (!currentUser.authMethods.includes('google')) {
      currentUser.authMethods.push('google');
    }
    await currentUser.save();

    res.json({
      message: 'Google account linked successfully.',
      user: sanitizeCustomer(currentUser),
    });
  } catch (error) {
    next(error);
  }
}

export async function getCustomerProfile(req, res) {
  res.json({ user: sanitizeCustomer(req.user) });
}

export async function updateCustomerProfile(req, res, next) {
  try {
    const { fullName, email, profileImage, shippingAddress } = req.body;
    const user = await User.findById(req.user._id);

    if (typeof fullName === 'string' && fullName.trim()) {
      user.fullName = fullName.trim();
    }

    if (typeof profileImage === 'string') {
      user.profileImage = profileImage.trim();
    }

    // Only allow setting email manually if user isn't Google-locked and email isn't already used
    if (typeof email === 'string' && email.trim() && !user.authMethods.includes('google')) {
      const normalizedEmail = email.trim().toLowerCase();
      const conflict = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (conflict) {
        throw new AppError(
          'This email belongs to another account. Use "Link Google Account" to merge safely.',
          409
        );
      }
      user.email = normalizedEmail;
    }

    if (shippingAddress && typeof shippingAddress === 'object') {
      user.shippingAddress = {
        fullName: shippingAddress.fullName ?? user.shippingAddress?.fullName ?? '',
        phone: shippingAddress.phone ?? user.shippingAddress?.phone ?? '',
        addressLine1: shippingAddress.addressLine1 ?? user.shippingAddress?.addressLine1 ?? '',
        addressLine2: shippingAddress.addressLine2 ?? user.shippingAddress?.addressLine2 ?? '',
        city: shippingAddress.city ?? user.shippingAddress?.city ?? '',
        state: shippingAddress.state ?? user.shippingAddress?.state ?? '',
        pincode: shippingAddress.pincode ?? user.shippingAddress?.pincode ?? '',
        landmark: shippingAddress.landmark ?? user.shippingAddress?.landmark ?? '',
      };
    }

    await user.save();
    res.json({
      message: 'Profile updated successfully.',
      user: sanitizeCustomer(user),
    });
  } catch (error) {
    next(error);
  }
}

export function logoutCustomer(req, res) {
  res.clearCookie(CUSTOMER_COOKIE_NAME, { path: '/' });
  res.json({ message: 'Logged out successfully.' });
}
