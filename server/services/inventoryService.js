import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import StockMovement from '../models/StockMovement.js';
import { ApiError } from '../utils/apiError.js';

/**
 * Ensures an Inventory document exists for a product and matches initial fields.
 */
export const ensureInventoryRecord = async (product, session = null) => {
  const opts = session ? { session, new: true, upsert: true, setDefaultsOnInsert: true } : { new: true, upsert: true, setDefaultsOnInsert: true };

  return Inventory.findOneAndUpdate(
    { product: product._id },
    {
      $setOnInsert: {
        product: product._id,
        quantityOnHand: product.stockQuantity || 0,
        minStockLevel: product.minStockLevel ?? 5,
        expiryDate: product.expiryDate || null,
      },
    },
    opts
  );
};

/**
 * Transaction-safe & standalone-safe atomic stock change.
 * Uses conditional `$gte` check on decrements to prevent overselling.
 * Keeps Product.stockQuantity, Inventory.quantityOnHand, and StockMovement in sync.
 */
export const applyStockChange = async ({
  productId,
  quantityDelta,
  type,
  reason,
  performedBy,
  unitCost = 0,
  referenceType = 'Manual',
  referenceId = null,
  expiryDate = undefined,
  batchNumber = undefined,
  session = null,
}) => {
  const delta = Number(quantityDelta);
  if (!Number.isFinite(delta) || delta === 0) {
    throw new ApiError(400, 'Stock quantity change must be a non-zero number.');
  }
  if (!reason || !String(reason).trim()) {
    throw new ApiError(400, 'A reason is required for every stock movement.');
  }

  const filter = { _id: productId };
  if (delta < 0) {
    filter.stockQuantity = { $gte: Math.abs(delta) };
  }

  const update = { $inc: { stockQuantity: delta } };
  if (expiryDate !== undefined) {
    update.$set = { ...(update.$set || {}), expiryDate };
  }

  const options = { new: true, ...(session ? { session } : {}) };
  const updatedProduct = await Product.findOneAndUpdate(filter, update, options);

  if (!updatedProduct) {
    const existing = await Product.findById(productId).session(session || null);
    if (!existing) {
      throw new ApiError(404, 'Product not found for stock update.');
    }
    throw new ApiError(
      409,
      `Insufficient stock for "${existing.name}". Available: ${existing.stockQuantity}, requested: ${Math.abs(delta)}.`
    );
  }

  const newQuantity = updatedProduct.stockQuantity;
  const previousQuantity = newQuantity - delta;

  const invUpdate = {
    $set: {
      quantityOnHand: newQuantity,
      minStockLevel: updatedProduct.minStockLevel,
      ...(delta > 0 ? { lastRestockedAt: new Date() } : {}),
      ...(expiryDate !== undefined ? { expiryDate } : {}),
      ...(batchNumber !== undefined ? { batchNumber } : {}),
    },
  };

  const inventory = await Inventory.findOneAndUpdate(
    { product: updatedProduct._id },
    invUpdate,
    { new: true, upsert: true, setDefaultsOnInsert: true, ...(session ? { session } : {}) }
  );

  const [movement] = await StockMovement.create(
    [
      {
        product: updatedProduct._id,
        inventory: inventory._id,
        type,
        quantityDelta: delta,
        previousQuantity,
        newQuantity,
        unitCost: unitCost || updatedProduct.purchasePrice || 0,
        reason: String(reason).trim(),
        referenceType,
        referenceId,
        performedBy,
      },
    ],
    session ? { session } : undefined
  );

  return { product: updatedProduct, inventory, movement };
};
