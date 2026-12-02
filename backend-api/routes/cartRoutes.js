import { Router } from 'express';
import {
  addToCart,
  clearCart,
  getCart,
  mergeGuestCart,
  removeCartItem,
  updateCartItem,
} from '../controllers/cartController.js';
import { verifyCustomerAuth } from '../middleware/auth.js';

const router = Router();

router.use(verifyCustomerAuth);
router.get('/', getCart);
router.post('/items', addToCart);
router.post('/merge', mergeGuestCart);
router.put('/items/:productId', updateCartItem);
router.delete('/items/:productId', removeCartItem);
router.delete('/', clearCart);

export default router;
