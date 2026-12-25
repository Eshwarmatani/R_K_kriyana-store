import POSSale from '../models/POSSale.js';
import Product from '../models/Product.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import StoreSetting from '../models/StoreSetting.js';
import env from '../config/env.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { escapeRegex, generateDocNumber } from '../utils/helpers.js';
import { runWithTransaction } from '../utils/transactions.js';
import { applyStockChange } from '../services/inventoryService.js';
import { computeUnitEffectivePrice } from '../services/pricingService.js';

const getEffectivePOSConfig = async () => {
  const setting = await StoreSetting.findOne({ key: 'default' }).lean();
  return {
    taxRate: setting ? Number(setting.taxRate) : Number(env.store.taxRate) || 0,
    cashierMaxDiscountPercent: setting
      ? Number(setting.cashierMaxDiscountPercent)
      : Number(env.store.cashierMaxDiscountPercent ?? 10),
    currency: env.store.currency || 'PKR',
    updatedAt: setting?.updatedAt || null,
  };
};

const getPaymentMethodsCatalog = () => [
  {
    id: 'cash',
    label: 'Cash (PKR)',
    enabled: true,
    configured: true,
    description: 'Immediate cash drawer settlement with automatic change calculation.',
  },
  {
    id: 'jazzcash',
    label: 'JazzCash Merchant',
    enabled: false,
    configured: false,
    description: 'Requires verified JazzCash Merchant ID & Integrity Salt API credentials.',
  },
  {
    id: 'easypaisa',
    label: 'Easypaisa Merchant',
    enabled: false,
    configured: false,
    description: 'Requires verified Easypaisa Store ID & Hash Key API credentials.',
  },
  {
    id: 'card',
    label: 'Bank Card / POS Terminal',
    enabled: false,
    configured: false,
    description: 'Requires an integrated bank card terminal or payment gateway configuration.',
  },
];

export const getPOSConfig = asyncHandler(async (_req, res) => {
  const config = await getEffectivePOSConfig();
  res.status(200).json({
    success: true,
    config: {
      ...config,
      paymentMethods: getPaymentMethodsCatalog(),
    },
  });
});

export const updatePOSConfig = asyncHandler(async (req, res) => {
  const updates = { updatedBy: req.user._id };
  if (req.body.taxRate !== undefined) {
    updates.taxRate = Number(req.body.taxRate);
  }
  if (req.body.cashierMaxDiscountPercent !== undefined) {
    updates.cashierMaxDiscountPercent = Number(req.body.cashierMaxDiscountPercent);
  }

  const setting = await StoreSetting.findOneAndUpdate(
    { key: 'default' },
    { $set: updates, $setOnInsert: { key: 'default' } },
    { new: true, upsert: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'POS configuration updated.',
    config: {
      taxRate: setting.taxRate,
      cashierMaxDiscountPercent: setting.cashierMaxDiscountPercent,
      currency: env.store.currency || 'PKR',
      updatedAt: setting.updatedAt,
      paymentMethods: getPaymentMethodsCatalog(),
    },
  });
});

export const createPOSSale = asyncHandler(async (req, res) => {
  const {
    items,
    discountAmount = 0,
    paymentMethod = 'cash',
    amountReceived,
    notes = '',
    managerApproval = null,
  } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'POS sale must include at least one item.');
  }

  if (['jazzcash', 'easypaisa', 'card'].includes(paymentMethod)) {
    throw new ApiError(
      400,
      `POS payment method "${paymentMethod}" requires verified merchant/terminal credentials before use. Use Cash for now.`
    );
  }

  // Merge duplicate productId quantities upfront so stock validation is exact
  const mergedMap = new Map();
  for (const item of items) {
    const qty = Math.floor(Number(item.quantity));
    if (!Number.isFinite(qty) || qty < 1) {
      throw new ApiError(400, 'Item quantity must be at least 1.');
    }
    const pid = String(item.productId);
    mergedMap.set(pid, (mergedMap.get(pid) || 0) + qty);
  }
  const normalizedItems = Array.from(mergedMap.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));

  const posConfig = await getEffectivePOSConfig();

  const sale = await runWithTransaction(async (session) => {
    const saleItems = [];
    let subtotal = 0;

    for (const item of normalizedItems) {
      const qty = item.quantity;

      const product = await Product.findOne({
        _id: item.productId,
        isActive: true,
        isArchived: false,
      }).session(session || null);

      if (!product) {
        throw new ApiError(404, 'One or more products are unavailable.');
      }
      if (product.stockQuantity < qty) {
        throw new ApiError(
          409,
          `Insufficient stock for "${product.name}". Available: ${product.stockQuantity}.`
        );
      }

      const unitPrice = computeUnitEffectivePrice(product);
      const itemDiscount = Math.max(0, product.sellingPrice - unitPrice) * qty;
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      saleItems.push({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        barcode: product.barcode || '',
        unit: product.unit,
        unitPrice,
        costPrice: product.purchasePrice,
        discountAmount: itemDiscount,
        quantity: qty,
        lineTotal,
      });
    }

    const safeDiscount = Math.min(
      subtotal,
      Math.max(0, Math.round(Number(discountAmount) || 0))
    );

    // Discount authorization check
    let discountAuthorizedBy = null;
    if (safeDiscount > 0) {
      if (['admin', 'manager'].includes(req.user.role)) {
        discountAuthorizedBy = req.user._id;
      } else {
        const maxCashierDiscount = Math.round(
          (subtotal * posConfig.cashierMaxDiscountPercent) / 100
        );
        if (safeDiscount <= maxCashierDiscount) {
          discountAuthorizedBy = req.user._id;
        } else if (managerApproval?.email && managerApproval?.password) {
          const approver = await User.findOne({
            email: String(managerApproval.email).trim().toLowerCase(),
          }).select('+passwordHash');
          if (
            !approver ||
            !approver.isActive ||
            !['admin', 'manager'].includes(approver.role) ||
            !(await approver.comparePassword(String(managerApproval.password)))
          ) {
            throw new ApiError(
              403,
              'Invalid Manager/Admin approval credentials for extra discount.'
            );
          }
          discountAuthorizedBy = approver._id;
        } else {
          throw new ApiError(
            403,
            `Cashier discount limit is ${posConfig.cashierMaxDiscountPercent}% (Rs. ${maxCashierDiscount.toLocaleString('en-PK')}). Manager or Admin authorization is required for higher discounts.`
          );
        }
      }
    }

    const taxableBase = subtotal - safeDiscount;
    const taxRate = Number(posConfig.taxRate) || 0;
    const taxAmount = Math.round((taxableBase * taxRate) / 100);
    const totalAmount = taxableBase + taxAmount;

    const received = Math.round(Number(amountReceived));
    if (!Number.isFinite(received) || received < totalAmount) {
      throw new ApiError(
        400,
        `Amount received (Rs. ${Number.isFinite(received) ? received : 0}) is less than total amount (Rs. ${totalAmount}).`
      );
    }

    const changeGiven = received - totalAmount;
    const receiptNumber = generateDocNumber('POS');

    const [createdSale] = await POSSale.create(
      [
        {
          receiptNumber,
          cashier: req.user._id,
          items: saleItems,
          subtotal,
          discountAmount: safeDiscount,
          discountAuthorizedBy,
          taxRate,
          taxAmount,
          totalAmount,
          paymentMethod,
          amountReceived: received,
          changeGiven,
          status: 'completed',
          notes,
        },
      ],
      session ? { session } : undefined
    );

    const deducted = [];
    try {
      for (const line of saleItems) {
        await applyStockChange({
          productId: line.product,
          quantityDelta: -line.quantity,
          type: 'sale_pos',
          reason: `POS sale ${createdSale.receiptNumber}`,
          performedBy: req.user._id,
          unitCost: line.costPrice,
          referenceType: 'POSSale',
          referenceId: createdSale._id,
          session,
        });
        deducted.push(line);

        await Product.updateOne(
          { _id: line.product },
          { $inc: { totalSold: line.quantity } },
          session ? { session } : undefined
        );
      }
    } catch (stockError) {
      if (!session && deducted.length > 0) {
        for (const rev of deducted) {
          await applyStockChange({
            productId: rev.product,
            quantityDelta: rev.quantity,
            type: 'return_restock',
            reason: `Rollback failed POS sale ${createdSale.receiptNumber}`,
            performedBy: req.user._id,
            referenceType: 'POSSale',
            referenceId: createdSale._id,
          });
          await Product.updateOne(
            { _id: rev.product },
            { $inc: { totalSold: -rev.quantity } }
          );
        }
        await createdSale.deleteOne();
      }
      throw stockError;
    }

    await Payment.create(
      [
        {
          referenceType: 'POSSale',
          posSale: createdSale._id,
          method: paymentMethod,
          provider: 'internal',
          status: 'completed',
          amount: totalAmount,
          currency: 'PKR',
          amountReceived: received,
          changeGiven,
          processedBy: req.user._id,
        },
      ],
      session ? { session } : undefined
    );

    return createdSale;
  });

  const populatedSale = await POSSale.findById(sale._id)
    .populate('cashier', 'name email role')
    .populate('discountAuthorizedBy', 'name role');

  res.status(201).json({
    success: true,
    message: `POS sale ${sale.receiptNumber} completed.`,
    sale: populatedSale || sale,
  });
});

export const getPOSSales = asyncHandler(async (req, res) => {
  const { page = 1, limit = 30, search, status, today } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));

  const filter = {};
  if (status && ['completed', 'refunded', 'partially_refunded'].includes(status)) {
    filter.status = status;
  }
  if (search && String(search).trim()) {
    const safe = escapeRegex(String(search).trim());
    filter.$or = [
      { receiptNumber: { $regex: safe, $options: 'i' } },
      { 'items.productName': { $regex: safe, $options: 'i' } },
      { 'items.barcode': { $regex: safe, $options: 'i' } },
    ];
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  if (today === 'true') {
    filter.createdAt = { $gte: startOfToday };
  }

  const [sales, total, todayAgg] = await Promise.all([
    POSSale.find(filter)
      .populate('cashier', 'name email role')
      .populate('refundedBy', 'name email role')
      .populate('discountAuthorizedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    POSSale.countDocuments(filter),
    POSSale.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: startOfToday } } },
      {
        $group: {
          _id: null,
          salesCount: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
        },
      },
    ]),
  ]);

  res.status(200).json({
    success: true,
    sales,
    todaySummary: {
      salesCount: todayAgg[0]?.salesCount || 0,
      totalRevenue: todayAgg[0]?.totalRevenue || 0,
    },
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getPOSSaleById = asyncHandler(async (req, res) => {
  const sale = await POSSale.findById(req.params.id)
    .populate('cashier', 'name email role')
    .populate('refundedBy', 'name email role')
    .populate('discountAuthorizedBy', 'name role');
  if (!sale) throw new ApiError(404, 'POS sale receipt not found.');
  res.status(200).json({ success: true, sale });
});

export const refundPOSSale = asyncHandler(async (req, res) => {
  const { reason, stockCondition, restock } = req.body;

  // Determine condition & restock safely
  const resolvedCondition = stockCondition || (restock === false ? 'damaged' : 'good');
  const shouldRestock = resolvedCondition === 'good' && restock !== false;

  const updated = await runWithTransaction(async (session) => {
    const sale = await POSSale.findById(req.params.id).session(session || null);
    if (!sale) throw new ApiError(404, 'POS sale receipt not found.');
    if (sale.status === 'refunded') {
      throw new ApiError(400, 'This POS sale has already been refunded.');
    }

    if (shouldRestock) {
      for (const item of sale.items) {
        await applyStockChange({
          productId: item.product,
          quantityDelta: item.quantity,
          type: 'return_restock',
          reason: `POS refund ${sale.receiptNumber} (${resolvedCondition}): ${reason}`,
          performedBy: req.user._id,
          unitCost: item.costPrice,
          referenceType: 'POSSale',
          referenceId: sale._id,
          session,
        });
        await Product.updateOne(
          { _id: item.product },
          { $inc: { totalSold: -item.quantity } },
          session ? { session } : undefined
        );
      }
    }

    sale.status = 'refunded';
    sale.refundStockCondition = resolvedCondition;
    sale.refundReason = shouldRestock
      ? reason
      : `[${resolvedCondition.toUpperCase()} - Not restocked] ${reason}`;
    sale.refundedAt = new Date();
    sale.refundedBy = req.user._id;
    await sale.save(session ? { session } : undefined);

    await Payment.updateOne(
      { posSale: sale._id },
      { $set: { status: 'refunded', processedBy: req.user._id } },
      session ? { session } : undefined
    );

    return sale;
  });

  const populated = await POSSale.findById(updated._id)
    .populate('cashier', 'name email role')
    .populate('refundedBy', 'name email role')
    .populate('discountAuthorizedBy', 'name role');

  res.status(200).json({
    success: true,
    message: shouldRestock
      ? `POS sale ${updated.receiptNumber} refunded and items restocked.`
      : `POS sale ${updated.receiptNumber} refunded (${resolvedCondition} — not restocked to sellable inventory).`,
    sale: populated || updated,
  });
});
