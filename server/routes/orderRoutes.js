import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { isValidPkPhone } from '../utils/helpers.js';

const router = Router();
router.use(authenticate);

router.post(
  '/',
  [
    body('customerName').trim().isLength({ min: 2, max: 100 }).withMessage('Customer name is required.'),
    body('customerPhone').custom((v) => isValidPkPhone(v)).withMessage('Valid Pakistani mobile number is required.'),
    body('deliveryAddress.streetAddress').trim().notEmpty().withMessage('Street address is required.'),
    body('deliveryAddress.area').trim().notEmpty().withMessage('Area / Sector is required.'),
    body('deliveryAddress.city').trim().notEmpty().withMessage('City is required.'),
    body('paymentMethod').optional().isIn(['cod', 'jazzcash', 'easypaisa']),
  ],
  validateRequest,
  createOrder
);

router.get('/my', getMyOrders);

router.get('/', authorize('admin', 'manager'), getAllOrders);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid order ID.')],
  validateRequest,
  getOrderById
);

router.patch(
  '/:id/status',
  authorize('admin', 'manager'),
  [
    param('id').isMongoId().withMessage('Invalid order ID.'),
    body('status')
      .isIn(['pending', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled'])
      .withMessage('Invalid order status.'),
  ],
  validateRequest,
  updateOrderStatus
);

export default router;
