import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../controllers/cartController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(authenticate);

router.get('/', getCart);

router.post(
  '/items',
  [
    body('productId').isMongoId().withMessage('Valid product ID is required.'),
    body('quantity').optional().isInt({ min: 1, max: 999 }).withMessage('Quantity must be 1–999.'),
  ],
  validateRequest,
  addCartItem
);

router.put(
  '/items/:productId',
  [
    param('productId').isMongoId().withMessage('Invalid product ID.'),
    body('quantity').isInt({ min: 0, max: 999 }).withMessage('Quantity must be 0–999.'),
  ],
  validateRequest,
  updateCartItem
);

router.delete(
  '/items/:productId',
  [param('productId').isMongoId().withMessage('Invalid product ID.')],
  validateRequest,
  removeCartItem
);

router.delete('/', clearCart);

export default router;
