import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createPOSSale,
  getPOSConfig,
  getPOSSaleById,
  getPOSSales,
  refundPOSSale,
  updatePOSConfig,
} from '../controllers/posController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(authenticate, authorize('cashier', 'manager', 'admin'));

router.get('/config', getPOSConfig);

router.put(
  '/config',
  authorize('manager', 'admin'),
  [
    body('taxRate')
      .optional()
      .isFloat({ min: 0, max: 30 })
      .withMessage('Tax rate must be between 0 and 30%.'),
    body('cashierMaxDiscountPercent')
      .optional()
      .isFloat({ min: 0, max: 100 })
      .withMessage('Cashier max discount must be between 0 and 100%.'),
  ],
  validateRequest,
  updatePOSConfig
);

router.get('/sales', getPOSSales);

router.get(
  '/sales/:id',
  [param('id').isMongoId().withMessage('Invalid POS sale ID.')],
  validateRequest,
  getPOSSaleById
);

router.post(
  '/sales',
  [
    body('items').isArray({ min: 1 }).withMessage('At least one item is required.'),
    body('items.*.productId').isMongoId().withMessage('Valid product ID is required.'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be >= 1.'),
    body('discountAmount').optional().isFloat({ min: 0 }).withMessage('Discount must be >= 0.'),
    body('amountReceived').isFloat({ min: 0 }).withMessage('Amount received is required.'),
    body('paymentMethod').optional().isIn(['cash', 'jazzcash', 'easypaisa', 'card']),
  ],
  validateRequest,
  createPOSSale
);

router.post(
  '/sales/:id/refund',
  authorize('manager', 'admin'),
  [
    param('id').isMongoId().withMessage('Invalid POS sale ID.'),
    body('reason').trim().notEmpty().withMessage('Refund reason is required.'),
    body('stockCondition')
      .optional()
      .isIn(['good', 'damaged', 'expired'])
      .withMessage('Stock condition must be good, damaged, or expired.'),
    body('restock').optional().isBoolean(),
  ],
  validateRequest,
  refundPOSSale
);

export default router;
