import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { AppError } from '../middleware/errorHandler.js';
import { getEffectiveSettings } from '../services/settingsService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveQrAssetPath() {
  const candidates = [
    path.resolve(__dirname, '../assets/payment/upi-qr.jpg'),
    path.resolve(process.cwd(), 'assets/payment/upi-qr.jpg'),
    path.resolve(process.cwd(), 'backend-api/assets/payment/upi-qr.jpg'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

export async function getPaymentConfig(req, res, next) {
  try {
    const settings = await getEffectiveSettings();
    res.json({
      payeeName: settings.payeeName,
      upiId: settings.upiId,
      qrImageUrl: settings.qrImageUrl,
      deliveryCharge: settings.deliveryCharge,
      freeDeliveryThreshold: settings.freeDeliveryThreshold,
    });
  } catch (error) {
    next(error);
  }
}

export function servePaymentQrImage(req, res, next) {
  try {
    const qrPath = resolveQrAssetPath();
    if (!qrPath) {
      throw new AppError(
        'UPI QR code image has not been configured yet. Upload one in Admin Settings or place it in backend-api/assets/payment/upi-qr.jpg.',
        404
      );
    }
    const imageBuffer = fs.readFileSync(qrPath);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'image/jpeg');
    res.send(imageBuffer);
  } catch (error) {
    next(error);
  }
}

/**
 * Customer submits manual UPI payment proof (UTR / reference).
 * IMPORTANT: Never marks payment as Verified or Paid here.
 */
export async function submitManualPayment(req, res, next) {
  try {
    const { orderId } = req.params;
    const { utrNumber, payerNote } = req.body;

    const cleanUtr = String(utrNumber || '').trim();
    if (cleanUtr.length < 6) {
      throw new AppError(
        'Please enter a valid UPI Transaction ID / UTR reference number (minimum 6 characters).',
        400
      );
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.orderStatus === 'Cancelled') {
      throw new AppError('Cannot submit payment for a cancelled order.', 400);
    }

    if (order.paymentStatus === 'Payment Verified') {
      throw new AppError('Payment for this order has already been verified.', 400);
    }

    const payment = await Payment.findOne({ order: order._id });
    if (!payment) {
      throw new AppError('Payment record not found.', 404);
    }

    payment.utrNumber = cleanUtr;
    payment.payerNote = payerNote ? String(payerNote).trim() : '';
    payment.status = 'Payment Submitted';
    payment.submittedAt = new Date();
    await payment.save();

    order.paymentStatus = 'Payment Submitted';
    order.statusHistory.push({
      status: 'Payment Submitted',
      note: `Customer submitted UPI reference: ${cleanUtr}. Pending admin verification.`,
      updatedBy: req.user.customerId,
    });
    await order.save();

    const populated = await Order.findById(order._id).populate('payment').lean();
    res.json({
      message: 'Payment details submitted! Our team will verify your UPI transaction shortly.',
      order: populated,
    });
  } catch (error) {
    next(error);
  }
}

/* ==================== ADMIN PAYMENT VERIFICATION ==================== */

export async function adminVerifyPayment(req, res, next) {
  try {
    const { orderId } = req.params;
    const { status, verificationNote } = req.body;

    if (!['Payment Verified', 'Payment Failed'].includes(status)) {
      throw new AppError('Status must be either "Payment Verified" or "Payment Failed".', 400);
    }

    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    const payment = await Payment.findOne({ order: order._id });
    if (!payment) {
      throw new AppError('Payment record not found.', 404);
    }

    payment.status = status;
    payment.verifiedAt = new Date();
    payment.verifiedBy = req.admin._id;
    payment.verificationNote = verificationNote ? String(verificationNote).trim() : '';
    await payment.save();

    order.paymentStatus = status;
    order.statusHistory.push({
      status,
      note:
        payment.verificationNote ||
        (status === 'Payment Verified'
          ? 'Manual UPI payment verified by admin.'
          : 'Manual UPI payment marked as failed by admin.'),
      updatedBy: req.admin.email,
    });
    await order.save();

    const populated = await Order.findById(order._id)
      .populate('payment')
      .populate('user', 'customerId fullName email mobile')
      .lean();

    res.json({
      message: `Payment marked as ${status}.`,
      order: populated,
    });
  } catch (error) {
    next(error);
  }
}
