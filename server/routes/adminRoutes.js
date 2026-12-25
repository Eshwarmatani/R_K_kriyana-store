import { Router } from 'express';
import { getDashboardStats } from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticate, authorize('admin', 'manager'));

router.get('/dashboard', getDashboardStats);

export default router;
