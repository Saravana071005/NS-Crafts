import { Router } from 'express';
import {
  getPaymentConfig,
  servePaymentQrImage,
  submitManualPayment,
} from '../controllers/paymentController.js';
import { verifyCustomerAuth } from '../middleware/auth.js';

const router = Router();

router.get('/config', getPaymentConfig);
router.get('/qr-image', servePaymentQrImage);
router.post('/:orderId/submit', verifyCustomerAuth, submitManualPayment);

export default router;
