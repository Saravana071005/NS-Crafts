import { Router } from 'express';
import { createReview, listReviews } from '../controllers/reviewController.js';
import { verifyCustomerAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', listReviews);
router.post('/', verifyCustomerAuth, createReview);

export default router;
