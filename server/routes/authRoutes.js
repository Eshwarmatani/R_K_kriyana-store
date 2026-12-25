import { Router } from 'express';
import { body } from 'express-validator';
import {
  changePassword,
  getMe,
  login,
  logout,
  register,
  updateMe,
} from '../controllers/authController.js';
import { authenticate, authRateLimiter } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { isValidPkPhone } from '../utils/helpers.js';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('phone').custom((v) => isValidPkPhone(v)).withMessage('Valid Pakistani mobile number is required (e.g. 03001234567).'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  ],
  validateRequest,
  register
);

router.post(
  '/login',
  authRateLimiter,
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  login
);

router.get('/me', authenticate, getMe);

router.put(
  '/me',
  authenticate,
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('phone').optional().custom((v) => isValidPkPhone(v)).withMessage('Valid Pakistani mobile number is required.'),
  ],
  validateRequest,
  updateMe
);

router.put(
  '/password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters.'),
  ],
  validateRequest,
  changePassword
);

router.post('/logout', authenticate, logout);

export default router;
