import { Router } from 'express';
import {
  getPublicProductDetails,
  listPublicCategories,
  listPublicProducts,
} from '../controllers/productController.js';

const router = Router();

router.get('/categories', listPublicCategories);
router.get('/', listPublicProducts);
router.get('/:id', getPublicProductDetails);

export default router;
