import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import POSSale from '../models/POSSale.js';
import Product from '../models/Product.js';
import Purchase from '../models/Purchase.js';
import { asyncHandler } from '../utils/apiError.js';

const parseDateRange = (startDate, endDate) => {
  const range = {};
  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      start.setHours(0, 0, 0, 0);
      range.$gte = start;
    }
  }
  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      range.$lte = end;
    }
  }
  return Object.keys(range).length > 0 ? range : null;
};

const getPeriodFormat = (granularity) => {
  if (granularity === 'weekly') return '%G-W%V';
  if (granularity === 'monthly') return '%Y-%m';
  return '%Y-%m-%d';
};

export const getSalesAndProfitReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, granularity = 'daily' } = req.query;
  const dateRange = parseDateRange(startDate, endDate);
  const periodFormat = getPeriodFormat(granularity);

  const orderMatch = { status: { $ne: 'cancelled' } };
  const posMatch = { status: { $ne: 'refunded' } };
  const purchaseMatch = { status: { $ne: 'cancelled' } };

  if (dateRange) {
    orderMatch.createdAt = dateRange;
    posMatch.createdAt = dateRange;
    purchaseMatch.createdAt = dateRange;
  }

  const [
    onlineSummaryAgg,
    posSummaryAgg,
    onlinePeriodAgg,
    posPeriodAgg,
    onlineItemsAgg,
    posItemsAgg,
    purchaseAgg,
  ] = await Promise.all([
    Order.aggregate([
      { $match: orderMatch },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
          subtotal: { $sum: '$subtotal' },
          discountAmount: { $sum: '$discountAmount' },
          deliveryCharge: { $sum: '$deliveryCharge' },
          taxAmount: { $sum: '$taxAmount' },
        },
      },
    ]),
    POSSale.aggregate([
      { $match: posMatch },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
          subtotal: { $sum: '$subtotal' },
          discountAmount: { $sum: '$discountAmount' },
          taxAmount: { $sum: '$taxAmount' },
        },
      },
    ]),
    Order.aggregate([
      { $match: orderMatch },
      {
        $group: {
          _id: { $dateToString: { format: periodFormat, date: '$createdAt' } },
          sales: { $sum: '$totalAmount' },
          netProductSales: { $sum: { $subtract: ['$subtotal', '$discountAmount'] } },
          count: { $sum: 1 },
        },
      },
    ]),
    POSSale.aggregate([
      { $match: posMatch },
      {
        $group: {
          _id: { $dateToString: { format: periodFormat, date: '$createdAt' } },
          sales: { $sum: '$totalAmount' },
          netProductSales: { $sum: { $subtract: ['$subtotal', '$discountAmount'] } },
          count: { $sum: 1 },
        },
      },
    ]),
    OrderItem.aggregate([
      {
        $lookup: {
          from: 'orders',
          localField: 'order',
          foreignField: '_id',
          as: 'orderDoc',
        },
      },
      { $unwind: '$orderDoc' },
      {
        $match: {
          'orderDoc.status': { $ne: 'cancelled' },
          ...(dateRange ? { 'orderDoc.createdAt': dateRange } : {}),
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: periodFormat, date: '$orderDoc.createdAt' } },
          cogs: { $sum: { $multiply: ['$costPrice', '$quantity'] } },
        },
      },
    ]),
    POSSale.aggregate([
      { $match: posMatch },
      { $unwind: '$items' },
      {
        $group: {
          _id: { $dateToString: { format: periodFormat, date: '$createdAt' } },
          cogs: { $sum: { $multiply: ['$items.costPrice', '$items.quantity'] } },
        },
      },
    ]),
    Purchase.aggregate([
      { $match: purchaseMatch },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          paidAmount: { $sum: '$paidAmount' },
        },
      },
    ]),
  ]);

  const periodMap = new Map();
  const ensurePeriod = (key) => {
    if (!periodMap.has(key)) {
      periodMap.set(key, {
        period: key,
        onlineSales: 0,
        onlineCount: 0,
        posSales: 0,
        posCount: 0,
        totalSales: 0,
        netProductSales: 0,
        cogs: 0,
        grossProfit: 0,
      });
    }
    return periodMap.get(key);
  };

  for (const row of onlinePeriodAgg) {
    const entry = ensurePeriod(row._id);
    entry.onlineSales += row.sales;
    entry.onlineCount += row.count;
    entry.netProductSales += row.netProductSales;
  }
  for (const row of posPeriodAgg) {
    const entry = ensurePeriod(row._id);
    entry.posSales += row.sales;
    entry.posCount += row.count;
    entry.netProductSales += row.netProductSales;
  }
  for (const row of onlineItemsAgg) {
    ensurePeriod(row._id).cogs += Math.round(row.cogs);
  }
  for (const row of posItemsAgg) {
    ensurePeriod(row._id).cogs += Math.round(row.cogs);
  }

  const breakdown = Array.from(periodMap.values())
    .sort((a, b) => a.period.localeCompare(b.period))
    .map((entry) => {
      const totalSales = Math.round(entry.onlineSales + entry.posSales);
      const grossProfit = Math.round(entry.netProductSales - entry.cogs);
      return {
        ...entry,
        onlineSales: Math.round(entry.onlineSales),
        posSales: Math.round(entry.posSales),
        totalSales,
        netProductSales: Math.round(entry.netProductSales),
        cogs: Math.round(entry.cogs),
        grossProfit,
      };
    });

  const online = onlineSummaryAgg[0] || {
    count: 0,
    totalRevenue: 0,
    subtotal: 0,
    discountAmount: 0,
    deliveryCharge: 0,
    taxAmount: 0,
  };
  const pos = posSummaryAgg[0] || {
    count: 0,
    totalRevenue: 0,
    subtotal: 0,
    discountAmount: 0,
    taxAmount: 0,
  };
  const purchase = purchaseAgg[0] || { count: 0, totalAmount: 0, paidAmount: 0 };

  const totalSales = Math.round(online.totalRevenue + pos.totalRevenue);
  const netProductRevenue = Math.round(
    (online.subtotal - online.discountAmount) + (pos.subtotal - pos.discountAmount)
  );
  const totalCost = breakdown.reduce((sum, r) => sum + r.cogs, 0);
  const grossProfit = Math.round(netProductRevenue - totalCost);
  const grossMarginPercent =
    netProductRevenue > 0 ? Number(((grossProfit / netProductRevenue) * 100).toFixed(1)) : 0;

  res.status(200).json({
    success: true,
    granularity,
    summary: {
      totalSales,
      onlineRevenue: Math.round(online.totalRevenue),
      onlineCount: online.count,
      posRevenue: Math.round(pos.totalRevenue),
      posCount: pos.count,
      totalTransactions: online.count + pos.count,
      netProductRevenue,
      totalCost,
      grossProfit,
      grossMarginPercent,
      totalDiscounts: Math.round(online.discountAmount + pos.discountAmount),
      totalTax: Math.round(online.taxAmount + pos.taxAmount),
      totalDelivery: Math.round(online.deliveryCharge),
      totalPurchases: Math.round(purchase.totalAmount),
      purchaseCount: purchase.count,
    },
    breakdown,
  });
});

export const getProductSalesReport = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateRange = parseDateRange(startDate, endDate);

  const [onlineItems, posItems, allProducts] = await Promise.all([
    OrderItem.aggregate([
      {
        $lookup: {
          from: 'orders',
          localField: 'order',
          foreignField: '_id',
          as: 'orderDoc',
        },
      },
      { $unwind: '$orderDoc' },
      {
        $match: {
          'orderDoc.status': { $ne: 'cancelled' },
          ...(dateRange ? { 'orderDoc.createdAt': dateRange } : {}),
        },
      },
      {
        $group: {
          _id: '$product',
          productName: { $last: '$productName' },
          sku: { $last: '$sku' },
          qty: { $sum: '$quantity' },
          revenue: { $sum: '$lineTotal' },
          cost: { $sum: { $multiply: ['$costPrice', '$quantity'] } },
        },
      },
    ]),
    POSSale.aggregate([
      {
        $match: {
          status: { $ne: 'refunded' },
          ...(dateRange ? { createdAt: dateRange } : {}),
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          productName: { $last: '$items.productName' },
          sku: { $last: '$items.sku' },
          qty: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.lineTotal' },
          cost: { $sum: { $multiply: ['$items.costPrice', '$items.quantity'] } },
        },
      },
    ]),
    Product.find().populate('category', 'name').select('name sku stockQuantity category'),
  ]);

  const prodMeta = new Map(allProducts.map((p) => [p._id.toString(), p]));
  const map = new Map();

  const ensureRow = (id, name, sku) => {
    const key = id.toString();
    if (!map.has(key)) {
      const meta = prodMeta.get(key);
      map.set(key, {
        productId: key,
        productName: meta?.name || name,
        sku: meta?.sku || sku,
        categoryName: meta?.category?.name || 'General',
        currentStock: meta?.stockQuantity ?? 0,
        onlineQty: 0,
        posQty: 0,
        totalQty: 0,
        revenue: 0,
        cost: 0,
        grossProfit: 0,
        marginPercent: 0,
      });
    }
    return map.get(key);
  };

  for (const row of onlineItems) {
    const entry = ensureRow(row._id, row.productName, row.sku);
    entry.onlineQty += row.qty;
    entry.totalQty += row.qty;
    entry.revenue += row.revenue;
    entry.cost += row.cost;
  }

  for (const row of posItems) {
    const entry = ensureRow(row._id, row.productName, row.sku);
    entry.posQty += row.qty;
    entry.totalQty += row.qty;
    entry.revenue += row.revenue;
    entry.cost += row.cost;
  }

  const items = Array.from(map.values())
    .map((entry) => {
      const revenue = Math.round(entry.revenue);
      const cost = Math.round(entry.cost);
      const grossProfit = revenue - cost;
      const marginPercent =
        revenue > 0 ? Number(((grossProfit / revenue) * 100).toFixed(1)) : 0;
      return {
        ...entry,
        revenue,
        cost,
        grossProfit,
        marginPercent,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  res.status(200).json({
    success: true,
    count: items.length,
    items,
  });
});

export const getInventoryReport = asyncHandler(async (req, res) => {
  const lowStockOnly = req.query.lowStockOnly === 'true';

  const products = await Product.find({ isArchived: false })
    .populate('category', 'name')
    .sort({ stockQuantity: 1, name: 1 });

  const mapped = products.map((p) => {
    const costValue = Math.round(p.stockQuantity * (p.purchasePrice || 0));
    const retailValue = Math.round(p.stockQuantity * (p.sellingPrice || 0));
    let stockStatus = 'Healthy';
    if (p.stockQuantity === 0) stockStatus = 'Out of Stock';
    else if (p.stockQuantity <= p.minStockLevel) stockStatus = 'Low Stock';

    return {
      productId: p._id,
      name: p.name,
      sku: p.sku,
      categoryName: p.category?.name || 'General',
      stockQuantity: p.stockQuantity,
      minStockLevel: p.minStockLevel,
      deficit: Math.max(0, p.minStockLevel - p.stockQuantity),
      purchasePrice: p.purchasePrice || 0,
      sellingPrice: p.sellingPrice || 0,
      costValue,
      retailValue,
      stockStatus,
      expiryDate: p.expiryDate,
    };
  });

  const items = lowStockOnly
    ? mapped.filter((i) => i.stockStatus !== 'Healthy')
    : mapped;

  const summary = {
    totalProducts: mapped.length,
    totalUnits: mapped.reduce((s, i) => s + i.stockQuantity, 0),
    lowStockCount: mapped.filter((i) => i.stockStatus === 'Low Stock').length,
    outOfStockCount: mapped.filter((i) => i.stockStatus === 'Out of Stock').length,
    costValuation: mapped.reduce((s, i) => s + i.costValue, 0),
    retailValuation: mapped.reduce((s, i) => s + i.retailValue, 0),
  };
  summary.potentialProfit = summary.retailValuation - summary.costValuation;

  res.status(200).json({ success: true, summary, items });
});

export const getPurchasesReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, status } = req.query;
  const dateRange = parseDateRange(startDate, endDate);
  const filter = {};
  if (dateRange) filter.createdAt = dateRange;
  if (typeof status === 'string' && status.trim()) filter.status = status.trim();

  const purchases = await Purchase.find(filter)
    .populate('supplier', 'name companyName phone')
    .sort({ createdAt: -1 });

  const activePurchases = purchases.filter((p) => p.status !== 'cancelled');
  const summary = {
    totalOrders: purchases.length,
    receivedCount: purchases.filter((p) => p.status === 'received').length,
    totalAmount: activePurchases.reduce((s, p) => s + (p.totalAmount || 0), 0),
    paidAmount: activePurchases.reduce((s, p) => s + (p.paidAmount || 0), 0),
  };
  summary.balanceDue = Math.max(0, summary.totalAmount - summary.paidAmount);

  res.status(200).json({ success: true, summary, purchases });
});

export const getPOSReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, status } = req.query;
  const dateRange = parseDateRange(startDate, endDate);
  const filter = {};
  if (dateRange) filter.createdAt = dateRange;
  if (typeof status === 'string' && status.trim()) filter.status = status.trim();

  const sales = await POSSale.find(filter)
    .populate('cashier', 'name role')
    .sort({ createdAt: -1 });

  const active = sales.filter((s) => s.status !== 'refunded');
  const summary = {
    totalReceipts: sales.length,
    completedCount: active.length,
    refundedCount: sales.filter((s) => s.status === 'refunded').length,
    totalRevenue: active.reduce((s, x) => s + (x.totalAmount || 0), 0),
    totalDiscount: active.reduce((s, x) => s + (x.discountAmount || 0), 0),
    totalTax: active.reduce((s, x) => s + (x.taxAmount || 0), 0),
  };

  res.status(200).json({ success: true, summary, sales });
});

export const getOnlineOrdersReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, status } = req.query;
  const dateRange = parseDateRange(startDate, endDate);
  const filter = {};
  if (dateRange) filter.createdAt = dateRange;
  if (typeof status === 'string' && status.trim()) filter.status = status.trim();

  const orders = await Order.find(filter).sort({ createdAt: -1 });

  const active = orders.filter((o) => o.status !== 'cancelled');
  const summary = {
    totalOrders: orders.length,
    deliveredCount: orders.filter((o) => o.status === 'delivered').length,
    cancelledCount: orders.filter((o) => o.status === 'cancelled').length,
    totalRevenue: active.reduce((s, o) => s + (o.totalAmount || 0), 0),
    totalDelivery: active.reduce((s, o) => s + (o.deliveryCharge || 0), 0),
    totalDiscount: active.reduce((s, o) => s + (o.discountAmount || 0), 0),
  };

  res.status(200).json({ success: true, summary, orders });
});
