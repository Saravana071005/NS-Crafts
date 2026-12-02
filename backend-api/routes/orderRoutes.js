import { Router } from 'express';
import {
  createOrder,
  getMyOrderById,
  getMyOrders,
} from '../controllers/orderController.js';
import { verifyCustomerAuth } from '../middleware/auth.js';

const router = Router();

router.use(verifyCustomerAuth);
router.post('/', createOrder);
router.get('/', getMyOrders);
router.get('/:id', getMyOrderById);

export default router;
