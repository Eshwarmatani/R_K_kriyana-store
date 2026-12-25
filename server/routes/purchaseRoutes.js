import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  cancelPurchase,
  createPurchase,
  getPurchaseById,
  getPurchases,
  receivePurchase,
  recordPurchasePayment,
} from '../controllers/purchaseController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(authenticate, authorize('admin', 'manager'));

router.get('/', getPurchases);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid purchase order ID.')],
  validateRequest,
  getPurchaseById
);

router.post(
  '/',
  [
    body('supplierId').isMongoId().withMessage('Valid supplier ID is required.'),
    body('items').isArray({ min: 1 }).withMessage('At least one purchase item is required.'),
    body('items.*.productId').isMongoId().withMessage('Valid product ID is required.'),
    body('items.*.quantityOrdered').isInt({ min: 1 }).withMessage('quantityOrdered must be >= 1.'),
    body('items.*.unitCost').isFloat({ min: 0 }).withMessage('unitCost must be >= 0.'),
  ],
  validateRequest,
  createPurchase
);

router.post(
  '/:id/receive',
  [param('id').isMongoId().withMessage('Invalid purchase order ID.')],
  validateRequest,
  receivePurchase
);

router.patch(
  '/:id/cancel',
  [param('id').isMongoId().withMessage('Invalid purchase order ID.')],
  validateRequest,
  cancelPurchase
);

router.patch(
  '/:id/payment',
  [
    param('id').isMongoId().withMessage('Invalid purchase order ID.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Payment amount must be greater than 0.'),
  ],
  validateRequest,
  recordPurchasePayment
);

export default router;
