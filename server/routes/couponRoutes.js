import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  updateCoupon,
  validateCoupon,
} from '../controllers/couponController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.post(
  '/validate',
  authenticate,
  [
    body('code').trim().notEmpty().withMessage('Coupon code is required.'),
    body('subtotal').isFloat({ min: 0 }).withMessage('Subtotal must be 0 or greater.'),
  ],
  validateRequest,
  validateCoupon
);

router.get('/', authenticate, authorize('admin', 'manager'), getCoupons);

router.post(
  '/',
  authenticate,
  authorize('admin', 'manager'),
  [
    body('code').trim().isLength({ min: 3, max: 32 }).withMessage('Code must be 3–32 characters.'),
    body('discountType').isIn(['percentage', 'fixed']).withMessage('Invalid discount type.'),
    body('discountValue').isFloat({ gt: 0 }).withMessage('Discount value must be greater than 0.'),
    body('expiresAt').isISO8601().withMessage('Valid expiry date is required.'),
  ],
  validateRequest,
  createCoupon
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'manager'),
  [param('id').isMongoId().withMessage('Invalid coupon ID.')],
  validateRequest,
  updateCoupon
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin', 'manager'),
  [param('id').isMongoId().withMessage('Invalid coupon ID.')],
  validateRequest,
  deleteCoupon
);

export default router;
