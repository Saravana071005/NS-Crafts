import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Admin from '../models/Admin.js';

export const CUSTOMER_COOKIE_NAME = 'nscb_customer_token';
export const ADMIN_COOKIE_NAME = 'nscb_admin_token';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export function signCustomerToken(user) {
  const secret = process.env.CUSTOMER_JWT_SECRET;
  if (!secret) throw new Error('CUSTOMER_JWT_SECRET is not configured');

  return jwt.sign(
    {
      sub: user._id.toString(),
      customerId: user.customerId,
      type: 'customer',
    },
    secret,
    { expiresIn: process.env.CUSTOMER_JWT_EXPIRES_IN || '7d' }
  );
}

export function signAdminToken(admin) {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) throw new Error('ADMIN_JWT_SECRET is not configured');

  return jwt.sign(
    {
      sub: admin._id.toString(),
      role: admin.role,
      type: 'admin',
    },
    secret,
    { expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '1d' }
  );
}

export function getCookieOptions(maxAgeMs) {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: maxAgeMs,
    path: '/',
  };
}

export async function verifyCustomerAuth(req, res, next) {
  try {
    const token = req.cookies?.[CUSTOMER_COOKIE_NAME] || extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Please log in to continue.' });
    }

    const decoded = jwt.verify(token, process.env.CUSTOMER_JWT_SECRET);
    if (decoded.type !== 'customer') {
      return res.status(403).json({ message: 'Customer credentials required.' });
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Customer account not found or inactive.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Session expired or invalid. Please log in again.' });
  }
}

export async function verifyAdminAuth(req, res, next) {
  try {
    const token = req.cookies?.[ADMIN_COOKIE_NAME] || extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Administrator authentication required.' });
    }

    const decoded = jwt.verify(token, process.env.ADMIN_JWT_SECRET);
    if (decoded.type !== 'admin') {
      return res.status(403).json({ message: 'Forbidden: administrator access only.' });
    }

    const admin = await Admin.findById(decoded.sub);
    if (!admin || !admin.isActive) {
      return res.status(401).json({ message: 'Administrator account not found or inactive.' });
    }

    req.admin = admin;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Admin session expired or invalid.' });
  }
}

export function requireAdminRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.admin || !allowedRoles.includes(req.admin.role)) {
      return res.status(403).json({ message: 'Insufficient administrator permissions.' });
    }
    next();
  };
}
