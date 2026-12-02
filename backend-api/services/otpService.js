import crypto from 'crypto';
import { AppError } from '../middleware/errorHandler.js';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;
const RESEND_COOLDOWN_MS = 30 * 1000;

/**
 * Normalize Indian 10-digit mobile numbers or explicit E.164 phone numbers.
 */
export function normalizeMobileNumber(rawMobile) {
  if (!rawMobile || typeof rawMobile !== 'string') {
    throw new AppError('Mobile number is required.', 400);
  }

  const cleaned = rawMobile.replace(/[\s()-]/g, '');
  const normalized = /^\d{10}$/.test(cleaned) ? `+91${cleaned}` : cleaned;

  if (!E164_REGEX.test(normalized)) {
    throw new AppError(
      'Enter a valid 10-digit mobile number or international E.164 number (e.g. +919876543210).',
      400
    );
  }
  return normalized;
}

function getOtpSecret() {
  return process.env.CUSTOMER_JWT_SECRET || 'otp-hmac-fallback-dev';
}

export function hashOtp(mobile, otpCode) {
  return crypto
    .createHmac('sha256', getOtpSecret())
    .update(`${mobile}:${otpCode}`)
    .digest('hex');
}

export function verifyOtpHash(mobile, otpCode, expectedHash) {
  if (!expectedHash || !otpCode) return false;
  const candidate = hashOtp(mobile, String(otpCode).trim());
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function assertOtpCooldown(lastSentAt) {
  if (!lastSentAt) return;
  const elapsed = Date.now() - new Date(lastSentAt).getTime();
  if (elapsed < RESEND_COOLDOWN_MS) {
    const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
    throw new AppError(`Please wait ${waitSeconds}s before requesting another OTP.`, 429);
  }
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function getExpiryDate() {
  const minutes = Number(process.env.OTP_EXPIRY_MINUTES || 5);
  return new Date(Date.now() + minutes * 60 * 1000);
}

function isTwilioVerifyConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_VERIFY_SERVICE_SID &&
      !process.env.TWILIO_ACCOUNT_SID.startsWith('your_')
  );
}

function isTwilioSmsConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER &&
      !process.env.TWILIO_ACCOUNT_SID.startsWith('your_')
  );
}

async function sendViaTwilioVerify(mobile) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

  const body = new URLSearchParams({ To: mobile, Channel: 'sms' });
  const response = await fetch(
    `https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new AppError(`Failed to dispatch OTP via Twilio Verify: ${text}`, 502);
  }
  const data = await response.json();
  return { mode: 'twilio_verify', reference: data.sid };
}

async function checkViaTwilioVerify(mobile, code) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

  const body = new URLSearchParams({ To: mobile, Code: String(code).trim() });
  const response = await fetch(
    `https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    }
  );

  if (!response.ok) {
    return false;
  }
  const data = await response.json();
  return data.status === 'approved';
}

async function sendViaTwilioSms(mobile, otpCode) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;
  const mins = process.env.OTP_EXPIRY_MINUTES || 5;

  const body = new URLSearchParams({
    To: mobile,
    From: from,
    Body: `Your NS Craft Blooms verification code is ${otpCode}. Valid for ${mins} minutes. With Love!`,
  });

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new AppError(`Failed to dispatch SMS OTP via Twilio: ${text}`, 502);
  }
  return { mode: 'hashed' };
}

async function sendViaMsg91(mobile, otpCode) {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;
  if (!authKey || !templateId) return null;

  const response = await fetch('https://control.msg91.com/api/v5/otp', {
    method: 'POST',
    headers: {
      authkey: authKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      template_id: templateId,
      mobile: mobile.replace('+', ''),
      otp: otpCode,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new AppError(`Failed to dispatch OTP via MSG91: ${text}`, 502);
  }
  return { mode: 'hashed' };
}

async function sendViaFast2Sms(mobile, otpCode) {
  const apiKey = process.env.FAST2SMS_API_KEY;
  if (!apiKey) return null;

  const numbers = mobile.startsWith('+91') ? mobile.slice(3) : mobile.replace('+', '');
  const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
    method: 'POST',
    headers: {
      authorization: apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      route: 'otp',
      variables_values: otpCode,
      numbers,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new AppError(`Failed to dispatch OTP via Fast2SMS: ${text}`, 502);
  }
  return { mode: 'hashed' };
}

/**
 * Dispatch an OTP to `mobile` using the configured provider, returning OTP state to store on User.
 * Never returns the plaintext OTP in HTTP responses.
 */
export async function issueOtpForMobile(mobile, customDispatcher = null) {
  const provider = (process.env.OTP_PROVIDER || 'twilio').toLowerCase();

  if (customDispatcher) {
    const otpCode = generateOtpCode();
    await customDispatcher(mobile, otpCode);
    return {
      codeHash: hashOtp(mobile, otpCode),
      expiresAt: getExpiryDate(),
      attempts: 0,
      lastSentAt: new Date(),
      providerReference: 'custom',
    };
  }

  if (provider === 'twilio' && isTwilioVerifyConfigured()) {
    const result = await sendViaTwilioVerify(mobile);
    return {
      codeHash: null,
      expiresAt: getExpiryDate(),
      attempts: 0,
      lastSentAt: new Date(),
      providerReference: result.mode,
    };
  }

  const otpCode = generateOtpCode();

  if (provider === 'twilio' && isTwilioSmsConfigured()) {
    await sendViaTwilioSms(mobile, otpCode);
  } else if (provider === 'msg91' && process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID) {
    await sendViaMsg91(mobile, otpCode);
  } else if (provider === 'fast2sms' && process.env.FAST2SMS_API_KEY) {
    await sendViaFast2Sms(mobile, otpCode);
  } else if (process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEV_OTP_LOG === 'true') {
    console.warn(`[DEV ONLY OTP] Mobile: ${mobile} | OTP: ${otpCode}`);
  } else {
    throw new AppError(
      'Mobile OTP provider is not configured. Add Twilio, MSG91, or Fast2SMS credentials in backend-api/.env.',
      503
    );
  }

  return {
    codeHash: hashOtp(mobile, otpCode),
    expiresAt: getExpiryDate(),
    attempts: 0,
    lastSentAt: new Date(),
    providerReference: 'hashed',
  };
}

/**
 * Verify a submitted OTP against stored User OTP state or Twilio Verify.
 */
export async function verifySubmittedOtp(mobile, otpCode, otpRecord) {
  if (!otpRecord || !otpRecord.expiresAt) {
    throw new AppError('No active OTP request found. Please request a new OTP.', 400);
  }

  if (new Date(otpRecord.expiresAt).getTime() < Date.now()) {
    throw new AppError('OTP has expired. Please request a new code.', 400);
  }

  const maxAttempts = Number(process.env.OTP_MAX_ATTEMPTS || 5);
  if ((otpRecord.attempts || 0) >= maxAttempts) {
    throw new AppError('Maximum OTP attempts exceeded. Please request a new code.', 429);
  }

  if (otpRecord.providerReference === 'twilio_verify' && isTwilioVerifyConfigured()) {
    const approved = await checkViaTwilioVerify(mobile, otpCode);
    return approved;
  }

  return verifyOtpHash(mobile, otpCode, otpRecord.codeHash);
}
