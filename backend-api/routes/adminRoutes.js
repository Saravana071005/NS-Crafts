import { Router } from 'express';
import {
  adminCreateCategory,
  adminDeleteCategory,
  adminGetSettings,
  adminListCategories,
  adminListCustomers,
  adminLogin,
  adminLogout,
  adminProfile,
  adminUpdateCategory,
  adminUpdateSettings,
  createAdminAccount,
  getDashboardStats,
} from '../controllers/adminController.js';
import {
  adminCreateProduct,
  adminDeleteProduct,
  adminGetProduct,
  adminListProducts,
  adminUpdateProduct,
} from '../controllers/productController.js';
import {
  adminGetOrderById,
  adminListOrders,
  adminUpdateOrderStatus,
} from '../controllers/orderController.js';
import { adminVerifyPayment } from '../controllers/paymentController.js';
import { requireAdminRole, verifyAdminAuth } from '../middleware/auth.js';
import { uploadProductImages } from '../middleware/upload.js';

const router = Router();

// Admin Authentication
router.post('/auth/login', adminLogin);
router.post('/auth/logout', adminLogout);

// All routes below require authenticated Admin
router.use(verifyAdminAuth);

router.get('/auth/me', adminProfile);
router.post('/admins', requireAdminRole('super_admin'), createAdminAccount);

// Dashboard Metrics
router.get('/dashboard', getDashboardStats);

// Product Management with Cloudinary Upload & Cleanup
router.get('/products', adminListProducts);
router.get('/products/:id', adminGetProduct);
router.post('/products', uploadProductImages.array('images', 6), adminCreateProduct);
router.put('/products/:id', uploadProductImages.array('images', 6), adminUpdateProduct);
router.delete('/products/:id', adminDeleteProduct);

// Category Management
router.get('/categories', adminListCategories);
router.post('/categories', adminCreateCategory);
router.put('/categories/:id', adminUpdateCategory);
router.delete('/categories/:id', adminDeleteCategory);

// Order & Payment Verification Management
router.get('/orders', adminListOrders);
router.get('/orders/:id', adminGetOrderById);
router.put('/orders/:id/status', adminUpdateOrderStatus);
router.put('/payments/:orderId/verify', adminVerifyPayment);

// Customer Directory
router.get('/customers', adminListCustomers);

// Store & UPI Settings
router.get('/settings', adminGetSettings);
router.put('/settings', uploadProductImages.single('qrImage'), adminUpdateSettings);

export default router;
