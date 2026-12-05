import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import StoreSettings from '../models/StoreSettings.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  ADMIN_COOKIE_NAME,
  getCookieOptions,
  signAdminToken,
} from '../middleware/auth.js';
import { deleteCloudinaryImages, uploadBufferToCloudinary } from '../config/cloudinary.js';
import { getEffectiveSettings } from '../services/settingsService.js';
import { ensureInitialAdminExists } from '../services/adminBootstrapService.js';

function sanitizeAdmin(admin) {
  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    lastLoginAt: admin.lastLoginAt,
  };
}

export async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    // Lazily initialize or synchronize administrator credentials from ADMIN_EMAIL / ADMIN_PASSWORD
    const bootstrapResult = await ensureInitialAdminExists();

    const admin = await Admin.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+passwordHash'
    );

    if (!admin) {
      console.warn(
        `[AdminAuth] Login rejected (reason=not_found, bootstrapReason=${bootstrapResult?.reason || (bootstrapResult?.initialized ? 'initialized' : 'unknown')}).`
      );
      throw new AppError('Invalid administrator credentials.', 401);
    }

    if (!admin.isActive) {
      console.warn(
        `[AdminAuth] Login rejected (reason=inactive, bootstrapReason=${bootstrapResult?.reason || (bootstrapResult?.initialized ? 'initialized' : 'unknown')}).`
      );
      throw new AppError('Invalid administrator credentials.', 401);
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      console.warn(
        `[AdminAuth] Login rejected (reason=password_mismatch, bootstrapReason=${bootstrapResult?.reason || (bootstrapResult?.initialized ? 'initialized' : 'unknown')}).`
      );
      throw new AppError('Invalid administrator credentials.', 401);
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signAdminToken(admin);
    res.cookie(ADMIN_COOKIE_NAME, token, getCookieOptions(24 * 60 * 60 * 1000));

    res.json({
      admin: sanitizeAdmin(admin),
      token,
    });
  } catch (error) {
    next(error);
  }
}

export function adminProfile(req, res) {
  res.json({ admin: sanitizeAdmin(req.admin) });
}

export function adminLogout(req, res) {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
  res.json({ message: 'Admin logged out.' });
}

export async function createAdminAccount(req, res, next) {
  try {
    const { name, email, password, role = 'admin' } = req.body;
    if (!name || !email || !password || password.length < 8) {
      throw new AppError('Name, email, and a password of at least 8 characters are required.', 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await Admin.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      passwordHash,
      role: role === 'super_admin' ? 'super_admin' : 'admin',
    });

    res.status(201).json({ admin: sanitizeAdmin(created) });
  } catch (error) {
    next(error);
  }
}

export async function getDashboardStats(req, res, next) {
  try {
    const [
      totalProducts,
      activeProducts,
      outOfStockProducts,
      totalOrders,
      pendingOrders,
      pendingPaymentVerifications,
      totalCustomers,
      recentOrders,
      lowStockProducts,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ isAvailable: true, stock: { $gt: 0 } }),
      Product.countDocuments({ stock: 0 }),
      Order.countDocuments(),
      Order.countDocuments({ orderStatus: 'Pending' }),
      Order.countDocuments({ paymentStatus: 'Payment Submitted' }),
      User.countDocuments(),
      Order.find().populate('payment').sort({ createdAt: -1 }).limit(6).lean(),
      Product.find({ stock: { $gt: 0, $lte: 5 } })
        .select('productId name stock price images')
        .sort({ stock: 1 })
        .limit(6)
        .lean(),
    ]);

    res.json({
      stats: {
        totalProducts,
        activeProducts,
        outOfStockProducts,
        totalOrders,
        pendingOrders,
        pendingPaymentVerifications,
        totalCustomers,
      },
      recentOrders,
      lowStockProducts,
    });
  } catch (error) {
    next(error);
  }
}

/* ==================== CATEGORIES ==================== */

export async function adminListCategories(req, res, next) {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    res.json({ categories });
  } catch (error) {
    next(error);
  }
}

export async function adminCreateCategory(req, res, next) {
  try {
    const { name, description = '', isActive = true } = req.body;
    if (!name || !String(name).trim()) {
      throw new AppError('Category name is required.', 400);
    }

    const cleanName = String(name).trim();
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const category = await Category.create({
      name: cleanName,
      slug,
      description: String(description).trim(),
      isActive: Boolean(isActive),
    });

    res.status(201).json({ category });
  } catch (error) {
    next(error);
  }
}

export async function adminUpdateCategory(req, res, next) {
  try {
    const { name, description, isActive } = req.body;
    const category = await Category.findById(req.params.id);
    if (!category) {
      throw new AppError('Category not found.', 404);
    }

    if (name !== undefined && String(name).trim()) {
      category.name = String(name).trim();
      category.slug = category.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }
    if (description !== undefined) category.description = String(description).trim();
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();
    res.json({ category });
  } catch (error) {
    next(error);
  }
}

export async function adminDeleteCategory(req, res, next) {
  try {
    const inUse = await Product.exists({ category: req.params.id });
    if (inUse) {
      throw new AppError(
        'Cannot delete category while products belong to it. Reassign those products first.',
        409
      );
    }

    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      throw new AppError('Category not found.', 404);
    }
    res.json({ message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
}

/* ==================== CUSTOMERS ==================== */

export async function adminListCustomers(req, res, next) {
  try {
    const customers = await User.find().sort({ createdAt: -1 }).lean();
    const orderCounts = await Order.aggregate([
      { $group: { _id: '$user', orderCount: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' } } },
    ]);

    const statsMap = new Map(orderCounts.map((o) => [String(o._id), o]));
    const enriched = customers.map((c) => {
      const s = statsMap.get(String(c._id));
      return {
        id: c._id,
        customerId: c.customerId,
        fullName: c.fullName,
        email: c.email || '',
        mobile: c.mobile || '',
        authMethods: c.authMethods || [],
        shippingAddress: c.shippingAddress || {},
        createdAt: c.createdAt,
        orderCount: s?.orderCount || 0,
        totalSpent: s?.totalSpent || 0,
      };
    });

    res.json({ customers: enriched });
  } catch (error) {
    next(error);
  }
}

/* ==================== STORE & PAYMENT SETTINGS ==================== */

export async function adminGetSettings(req, res, next) {
  try {
    const settings = await getEffectiveSettings();
    res.json({ settings });
  } catch (error) {
    next(error);
  }
}

export async function adminUpdateSettings(req, res, next) {
  try {
    const { payeeName, upiId, deliveryCharge, freeDeliveryThreshold } = req.body;
    let doc = await StoreSettings.findOne({ key: 'default' });
    if (!doc) {
      doc = new StoreSettings({ key: 'default' });
    }

    if (payeeName !== undefined) doc.payeeName = String(payeeName).trim();
    if (upiId !== undefined) doc.upiId = String(upiId).trim();
    if (deliveryCharge !== undefined) doc.deliveryCharge = Math.max(0, Number(deliveryCharge));
    if (freeDeliveryThreshold !== undefined) {
      doc.freeDeliveryThreshold = Math.max(0, Number(freeDeliveryThreshold));
    }

    if (req.file) {
      const uploader = req.app.locals.cloudinaryUploader || uploadBufferToCloudinary;
      const result = await uploader(req.file.buffer, {
        folder: 'ns-craft-blooms/payment-settings',
      });
      if (doc.qrCloudinaryPublicId) {
        const destroyer = req.app.locals.cloudinaryDestroyer || deleteCloudinaryImages;
        await destroyer([doc.qrCloudinaryPublicId]).catch(() => {});
      }
      doc.qrImageUrl = result.url;
      doc.qrCloudinaryPublicId = result.publicId || '';
    }

    await doc.save();
    const effective = await getEffectiveSettings();
    res.json({
      message: 'Store and UPI payment settings updated.',
      settings: effective,
    });
  } catch (error) {
    next(error);
  }
}
