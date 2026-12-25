import Order from '../models/Order.js';
import POSSale from '../models/POSSale.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/apiError.js';

const getStartOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getStartOfMonth = (date = new Date()) => {
  const d = new Date(date.getFullYear(), date.getMonth(), 1);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const now = new Date();
  const startOfToday = getStartOfDay(now);
  const startOfMonth = getStartOfMonth(now);
  const sevenDaysAgo = getStartOfDay(new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000));

  const [
    onlineTotals,
    posTotals,
    onlineToday,
    posToday,
    onlineMonth,
    posMonth,
    totalOrders,
    pendingOrders,
    totalCustomers,
    products,
    recentOrders,
    topSellingProducts,
    dailyOnline,
    dailyPos,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    POSSale.aggregate([
      { $match: { status: { $ne: 'refunded' } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: startOfToday } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    POSSale.aggregate([
      { $match: { status: { $ne: 'refunded' }, createdAt: { $gte: startOfToday } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    POSSale.aggregate([
      { $match: { status: { $ne: 'refunded' }, createdAt: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.countDocuments(),
    Order.countDocuments({ status: 'pending' }),
    User.countDocuments({ role: 'customer' }),
    Product.find({ isArchived: false }).select('stockQuantity minStockLevel isActive'),
    Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(6)
      .select('orderNumber customerName totalAmount status paymentStatus createdAt'),
    Product.find({ isArchived: false })
      .populate('category', 'name')
      .sort({ totalSold: -1, createdAt: -1 })
      .limit(5)
      .select('name sku sellingPrice stockQuantity totalSold category'),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          total: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
    POSSale.aggregate([
      { $match: { status: { $ne: 'refunded' }, createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          total: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const onlineMap = new Map(dailyOnline.map((r) => [r._id, r.total]));
  const posMap = new Map(dailyPos.map((r) => [r._id, r.total]));

  const salesChart = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const online = onlineMap.get(key) || 0;
    const pos = posMap.get(key) || 0;
    salesChart.push({
      date: key,
      label: d.toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric' }),
      online,
      pos,
      total: online + pos,
    });
  }

  const totalOnlineSales = onlineTotals[0]?.total || 0;
  const totalPosSales = posTotals[0]?.total || 0;
  const todayOnlineSales = onlineToday[0]?.total || 0;
  const todayPosSales = posToday[0]?.total || 0;
  const monthOnlineSales = onlineMonth[0]?.total || 0;
  const monthPosSales = posMonth[0]?.total || 0;

  const lowStockProducts = products.filter(
    (p) => p.stockQuantity > 0 && p.stockQuantity <= p.minStockLevel
  ).length;
  const outOfStockProducts = products.filter((p) => p.stockQuantity === 0).length;

  res.status(200).json({
    success: true,
    stats: {
      totalSales: totalOnlineSales + totalPosSales,
      totalOnlineSales,
      totalPosSales,
      todaysSales: todayOnlineSales + todayPosSales,
      monthlySales: monthOnlineSales + monthPosSales,
      totalOrders,
      pendingOrders,
      totalCustomers,
      totalProducts: products.length,
      lowStockProducts,
      outOfStockProducts,
    },
    salesChart,
    recentOrders,
    topSellingProducts,
  });
});
