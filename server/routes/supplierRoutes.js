import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createSupplier,
  deleteSupplier,
  getSupplier,
  getSuppliers,
  updateSupplier,
} from '../controllers/supplierController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(authenticate, authorize('admin', 'manager'));

router.get('/', getSuppliers);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid supplier ID.')],
  validateRequest,
  getSupplier
);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Supplier name is required.'),
    body('phone').trim().notEmpty().withMessage('Supplier phone number is required.'),
  ],
  validateRequest,
  createSupplier
);

router.put(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid supplier ID.')],
  validateRequest,
  updateSupplier
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid supplier ID.')],
  validateRequest,
  deleteSupplier
);

export default router;
