import { Router } from 'express';
import { body, param } from 'express-validator';
import { getUsers, updateUserStatus } from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(authenticate, authorize('admin', 'manager'));

router.get('/', getUsers);

router.patch(
  '/:id/status',
  authorize('admin'),
  [
    param('id').isMongoId().withMessage('Invalid user ID.'),
    body('isActive').optional().isBoolean(),
    body('role').optional().isIn(['customer', 'cashier', 'manager', 'admin']),
  ],
  validateRequest,
  updateUserStatus
);

export default router;
