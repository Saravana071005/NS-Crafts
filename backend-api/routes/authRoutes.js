import { Router } from 'express';
import {
  getCustomerProfile,
  googleAuth,
  linkGoogleAccount,
  logoutCustomer,
  sendMobileOtp,
  sendPhoneLinkOtp,
  updateCustomerProfile,
  verifyMobileOtp,
  verifyPhoneLinkOtp,
} from '../controllers/authController.js';
import { verifyCustomerAuth } from '../middleware/auth.js';

const router = Router();

router.post('/google', googleAuth);
router.post('/otp/send', sendMobileOtp);
router.post('/otp/verify', verifyMobileOtp);
router.post('/logout', logoutCustomer);

router.get('/me', verifyCustomerAuth, getCustomerProfile);
router.put('/me', verifyCustomerAuth, updateCustomerProfile);
router.post('/link-phone/send', verifyCustomerAuth, sendPhoneLinkOtp);
router.post('/link-phone/verify', verifyCustomerAuth, verifyPhoneLinkOtp);
router.post('/link-google', verifyCustomerAuth, linkGoogleAccount);

export default router;
