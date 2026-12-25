import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createCategory,
  deleteCategory,
  getCategories,
  getCategory,
  updateCategory,
} from '../controllers/categoryController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.get('/', optionalAuth, getCategories);
router.get('/:idOrSlug', optionalAuth, getCategory);

router.post(
  '/',
  authenticate,
  authorize('admin', 'manager'),
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Category name must be 2–80 characters.'),
    body('sortOrder').optional().isInt().withMessage('sortOrder must be an integer.'),
  ],
  validateRequest,
  createCategory
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'manager'),
  [param('id').isMongoId().withMessage('Invalid category ID.')],
  validateRequest,
  updateCategory
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin', 'manager'),
  [param('id').isMongoId().withMessage('Invalid category ID.')],
  validateRequest,
  deleteCategory
);

export default router;
