import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import StockMovement from '../models/StockMovement.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { applyStockChange } from '../services/inventoryService.js';

export const getInventoryOverview = asyncHandler(async (req, res) => {
  const { alert, expiringDays } = req.query;

  const products = await Product.find({ isArchived: false })
    .populate('category', 'name slug')
    .sort({ stockQuantity: 1, name: 1 });

  let filtered = products;
  if (alert === 'low') {
    filtered = products.filter(
      (p) => p.stockQuantity > 0 && p.stockQuantity <= p.minStockLevel
    );
  } else if (alert === 'out') {
    filtered = products.filter((p) => p.stockQuantity === 0);
  }

  if (expiringDays !== undefined && expiringDays !== '') {
    const days = Math.max(0, Number(expiringDays) || 30);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + days);
    filtered = filtered.filter((p) => p.expiryDate && new Date(p.expiryDate) <= cutoff);
  }

  const totalCostValuation = products.reduce(
    (sum, p) => sum + p.stockQuantity * (p.purchasePrice || 0),
    0
  );
  const totalRetailValuation = products.reduce(
    (sum, p) => sum + p.stockQuantity * (p.sellingPrice || 0),
    0
  );
  const lowStockCount = products.filter(
    (p) => p.stockQuantity > 0 && p.stockQuantity <= p.minStockLevel
  ).length;
  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;

  const invRecords = await Inventory.find({
    product: { $in: filtered.map((p) => p._id) },
  });
  const invMap = new Map(invRecords.map((r) => [r.product.toString(), r]));

  const items = filtered.map((p) => ({
    product: p,
    inventory: invMap.get(p._id.toString()) || null,
  }));

  res.status(200).json({
    success: true,
    summary: {
      totalProducts: products.length,
      totalUnits: products.reduce((sum, p) => sum + p.stockQuantity, 0),
      lowStockCount,
      outOfStockCount,
      totalCostValuation: Math.round(totalCostValuation),
      totalRetailValuation: Math.round(totalRetailValuation),
    },
    items,
  });
});

export const getStockMovements = asyncHandler(async (req, res) => {
  const { productId, type, page = 1, limit = 30 } = req.query;
  const filter = {};
  if (typeof productId === 'string' && productId.trim()) filter.product = productId.trim();
  if (typeof type === 'string' && type.trim()) filter.type = type.trim();

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));

  const [movements, total] = await Promise.all([
    StockMovement.find(filter)
      .populate('product', 'name sku unit')
      .populate('performedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    StockMovement.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    movements,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const adjustStock = asyncHandler(async (req, res) => {
  const { productId, quantityDelta, type, reason, unitCost, expiryDate, batchNumber } =
    req.body;

  const allowedManualTypes = [
    'stock_in',
    'stock_out',
    'damage',
    'expiry_writeoff',
    'adjustment',
    'return_restock',
  ];
  if (!allowedManualTypes.includes(type)) {
    throw new ApiError(400, `Invalid manual stock movement type "${type}".`);
  }

  let signedDelta = Number(quantityDelta);
  if (['stock_out', 'damage', 'expiry_writeoff'].includes(type) && signedDelta > 0) {
    signedDelta = -signedDelta;
  }
  if (['stock_in', 'return_restock'].includes(type) && signedDelta < 0) {
    signedDelta = Math.abs(signedDelta);
  }

  const result = await applyStockChange({
    productId,
    quantityDelta: signedDelta,
    type,
    reason,
    performedBy: req.user._id,
    unitCost: unitCost !== undefined ? Number(unitCost) : undefined,
    referenceType: 'Manual',
    expiryDate: expiryDate !== undefined ? expiryDate : undefined,
    batchNumber: batchNumber !== undefined ? batchNumber : undefined,
  });

  res.status(200).json({
    success: true,
    message: 'Stock updated and recorded in movement history.',
    product: result.product,
    inventory: result.inventory,
    movement: result.movement,
  });
});
