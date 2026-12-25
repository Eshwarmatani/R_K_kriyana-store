import { Router } from 'express';
import {
  getInventoryReport,
  getOnlineOrdersReport,
  getPOSReport,
  getProductSalesReport,
  getPurchasesReport,
  getSalesAndProfitReport,
} from '../controllers/reportController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();
router.use(authenticate, authorize('admin', 'manager'));

router.get('/sales', getSalesAndProfitReport);
router.get('/products', getProductSalesReport);
router.get('/inventory', getInventoryReport);
router.get('/purchases', getPurchasesReport);
router.get('/pos', getPOSReport);
router.get('/orders', getOnlineOrdersReport);

export default router;
