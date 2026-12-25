import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  archiveProduct,
  createProduct,
  getProduct,
  getProductByBarcode,
  getProducts,
  updateProduct,
} from '../controllers/productController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.get('/', optionalAuth, getProducts);
router.get(
  '/barcode/:barcode',
  authenticate,
  authorize('admin', 'manager', 'cashier'),
  getProductByBarcode
);
router.get('/:idOrSlug', optionalAuth, getProduct);

router.post(
  '/',
  authenticate,
  authorize('admin', 'manager'),
  [
    body('name').trim().isLength({ min: 2, max: 160 }).withMessage('Product name is required.'),
    body('sku').trim().notEmpty().withMessage('SKU is required.'),
    body('category').isMongoId().withMessage('Valid category ID is required.'),
    body('purchasePrice').isFloat({ min: 0 }).withMessage('Purchase price must be 0 or greater.'),
    body('sellingPrice').isFloat({ min: 0 }).withMessage('Selling price must be 0 or greater.'),
    body('discountType').optional().isIn(['none', 'percentage', 'fixed']),
    body('discountValue').optional().isFloat({ min: 0 }),
    body('stockQuantity').optional().isInt({ min: 0 }),
    body('minStockLevel').optional().isInt({ min: 0 }),
  ],
  validateRequest,
  createProduct
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'manager'),
  [
    param('id').isMongoId().withMessage('Invalid product ID.'),
    body('category').optional().isMongoId(),
    body('purchasePrice').optional().isFloat({ min: 0 }),
    body('sellingPrice').optional().isFloat({ min: 0 }),
    body('discountType').optional().isIn(['none', 'percentage', 'fixed']),
    body('discountValue').optional().isFloat({ min: 0 }),
  ],
  validateRequest,
  updateProduct
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin', 'manager'),
  [param('id').isMongoId().withMessage('Invalid product ID.')],
  validateRequest,
  archiveProduct
);

export default router;
