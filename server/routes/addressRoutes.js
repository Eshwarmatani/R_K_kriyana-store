import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createAddress,
  deleteAddress,
  getAddresses,
  updateAddress,
} from '../controllers/addressController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { isValidPkPhone } from '../utils/helpers.js';

const router = Router();
router.use(authenticate);

router.get('/', getAddresses);

router.post(
  '/',
  [
    body('recipientName').trim().notEmpty().withMessage('Recipient name is required.'),
    body('phone').custom((v) => isValidPkPhone(v)).withMessage('Valid Pakistani mobile number is required.'),
    body('streetAddress').trim().notEmpty().withMessage('Street address is required.'),
    body('area').trim().notEmpty().withMessage('Area / Sector is required.'),
    body('city').trim().notEmpty().withMessage('City is required.'),
  ],
  validateRequest,
  createAddress
);

router.put(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid address ID.'),
    body('phone').optional().custom((v) => isValidPkPhone(v)).withMessage('Valid Pakistani mobile number is required.'),
  ],
  validateRequest,
  updateAddress
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid address ID.')],
  validateRequest,
  deleteAddress
);

export default router;
