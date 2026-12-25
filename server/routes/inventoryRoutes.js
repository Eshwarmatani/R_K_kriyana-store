import { Router } from 'express';
import { body } from 'express-validator';
import {
  adjustStock,
  getInventoryOverview,
  getStockMovements,
} from '../controllers/inventoryController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(authenticate, authorize('admin', 'manager'));

router.get('/', getInventoryOverview);
router.get('/movements', getStockMovements);

router.post(
  '/adjust',
  [
    body('productId').isMongoId().withMessage('Valid product ID is required.'),
    body('quantityDelta')
      .isInt()
      .custom((v) => Number(v) !== 0)
      .withMessage('quantityDelta must be a non-zero integer.'),
    body('type')
      .isIn([
        'stock_in',
        'stock_out',
        'damage',
        'expiry_writeoff',
        'adjustment',
        'return_restock',
      ])
      .withMessage('Invalid movement type.'),
    body('reason').trim().notEmpty().withMessage('A reason is required for stock adjustments.'),
  ],
  validateRequest,
  adjustStock
);

export default router;
