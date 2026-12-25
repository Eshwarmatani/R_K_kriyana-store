import Purchase from '../models/Purchase.js';
import PurchaseItem from '../models/PurchaseItem.js';
import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { generateDocNumber } from '../utils/helpers.js';
import { runWithTransaction } from '../utils/transactions.js';
import { applyStockChange } from '../services/inventoryService.js';

export const getPurchases = asyncHandler(async (req, res) => {
  const filter = {};
  if (typeof req.query.status === 'string' && req.query.status.trim()) {
    filter.status = req.query.status.trim();
  }
  if (typeof req.query.supplierId === 'string' && req.query.supplierId.trim()) {
    filter.supplier = req.query.supplierId.trim();
  }

  const purchases = await Purchase.find(filter)
    .populate('supplier', 'name companyName phone')
    .populate('createdBy', 'name role')
    .populate('receivedBy', 'name role')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: purchases.length, purchases });
});

export const getPurchaseById = asyncHandler(async (req, res) => {
  const purchase = await Purchase.findById(req.params.id)
    .populate('supplier', 'name companyName phone email address city balance')
    .populate('createdBy', 'name email role')
    .populate('receivedBy', 'name email role');
  if (!purchase) throw new ApiError(404, 'Purchase order not found.');

  const items = await PurchaseItem.find({ purchase: purchase._id }).populate(
    'product',
    'name sku stockQuantity'
  );

  res.status(200).json({ success: true, purchase, items });
});

export const createPurchase = asyncHandler(async (req, res) => {
  const { supplierId, items, discountAmount = 0, paidAmount = 0, notes = '' } = req.body;

  const supplier = await Supplier.findById(supplierId);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Purchase order must contain at least one product.');
  }

  let subtotal = 0;
  const preparedItems = [];

  for (const item of items) {
    const product = await Product.findById(item.productId);
    if (!product) {
      throw new ApiError(404, `Product ${item.productId} not found.`);
    }
    const qty = Math.floor(Number(item.quantityOrdered));
    const unitCost = Number(item.unitCost);
    if (!Number.isFinite(qty) || qty < 1) {
      throw new ApiError(400, 'Ordered quantity must be at least 1.');
    }
    if (!Number.isFinite(unitCost) || unitCost < 0) {
      throw new ApiError(400, 'Unit cost must be 0 or greater.');
    }
    const lineTotal = Math.round(qty * unitCost);
    subtotal += lineTotal;

    preparedItems.push({
      product: product._id,
      productName: product.name,
      sku: product.sku,
      quantityOrdered: qty,
      quantityReceived: 0,
      unitCost,
      batchNumber: item.batchNumber || '',
      expiryDate: item.expiryDate || null,
      lineTotal,
    });
  }

  const safeDiscount = Math.min(subtotal, Math.max(0, Math.round(Number(discountAmount) || 0)));
  const totalAmount = subtotal - safeDiscount;
  const safePaid = Math.min(totalAmount, Math.max(0, Math.round(Number(paidAmount) || 0)));
  const paymentStatus =
    safePaid === 0 ? 'unpaid' : safePaid >= totalAmount ? 'paid' : 'partial';

  const purchase = await Purchase.create({
    purchaseNumber: generateDocNumber('PO'),
    supplier: supplier._id,
    status: 'ordered',
    subtotal,
    discountAmount: safeDiscount,
    totalAmount,
    paidAmount: safePaid,
    paymentStatus,
    notes,
    createdBy: req.user._id,
  });

  const createdItems = await PurchaseItem.insertMany(
    preparedItems.map((p) => ({ ...p, purchase: purchase._id }))
  );

  const populatedPurchase = await Purchase.findById(purchase._id)
    .populate('supplier', 'name companyName phone')
    .populate('createdBy', 'name role');

  res.status(201).json({
    success: true,
    message: `Purchase order ${purchase.purchaseNumber} created.`,
    purchase: populatedPurchase || purchase,
    items: createdItems,
  });
});

export const receivePurchase = asyncHandler(async (req, res) => {
  const { items: receiveList } = req.body;

  const result = await runWithTransaction(async (session) => {
    const purchase = await Purchase.findById(req.params.id).session(session || null);
    if (!purchase) throw new ApiError(404, 'Purchase order not found.');

    if (purchase.status === 'received') {
      throw new ApiError(400, 'This purchase order has already been fully received.');
    }
    if (purchase.status === 'cancelled') {
      throw new ApiError(400, 'Cannot receive stock for a cancelled purchase order.');
    }

    const purchaseItems = await PurchaseItem.find({ purchase: purchase._id }).session(
      session || null
    );
    const receiveMap = new Map(
      Array.isArray(receiveList)
        ? receiveList.map((r) => [String(r.purchaseItemId), Number(r.quantity)])
        : []
    );

    let totalNewlyReceived = 0;

    for (const pItem of purchaseItems) {
      const remaining = pItem.quantityOrdered - pItem.quantityReceived;
      if (remaining <= 0) continue;

      const qtyToReceive = receiveMap.size > 0
        ? Math.min(remaining, Math.max(0, Math.floor(receiveMap.get(pItem._id.toString()) || 0)))
        : remaining;

      if (qtyToReceive <= 0) continue;

      await applyStockChange({
        productId: pItem.product,
        quantityDelta: qtyToReceive,
        type: 'purchase_receive',
        reason: `Purchase order ${purchase.purchaseNumber} received`,
        performedBy: req.user._id,
        unitCost: pItem.unitCost,
        referenceType: 'Purchase',
        referenceId: purchase._id,
        expiryDate: pItem.expiryDate || undefined,
        batchNumber: pItem.batchNumber || undefined,
        session,
      });

      await Product.updateOne(
        { _id: pItem.product },
        { $set: { purchasePrice: pItem.unitCost } },
        session ? { session } : undefined
      );

      pItem.quantityReceived += qtyToReceive;
      await pItem.save(session ? { session } : undefined);
      totalNewlyReceived += qtyToReceive;
    }

    if (totalNewlyReceived === 0) {
      throw new ApiError(400, 'No pending item quantities were provided to receive.');
    }

    const allReceived = purchaseItems.every(
      (i) => i.quantityReceived >= i.quantityOrdered
    );
    purchase.status = allReceived ? 'received' : 'partially_received';
    if (allReceived) {
      purchase.receivedAt = new Date();
      purchase.receivedBy = req.user._id;
      const balanceOwed = Math.max(0, purchase.totalAmount - purchase.paidAmount);
      if (balanceOwed > 0) {
        await Supplier.updateOne(
          { _id: purchase.supplier },
          { $inc: { balance: balanceOwed } },
          session ? { session } : undefined
        );
      }
    }

    await purchase.save(session ? { session } : undefined);
    return { purchase, items: purchaseItems };
  });

  const [populatedPurchase, populatedItems] = await Promise.all([
    Purchase.findById(result.purchase._id)
      .populate('supplier', 'name companyName phone email address city balance')
      .populate('createdBy', 'name email role')
      .populate('receivedBy', 'name email role'),
    PurchaseItem.find({ purchase: result.purchase._id }).populate(
      'product',
      'name sku stockQuantity'
    ),
  ]);

  res.status(200).json({
    success: true,
    message: `Purchase order ${result.purchase.purchaseNumber} updated to "${result.purchase.status}".`,
    purchase: populatedPurchase || result.purchase,
    items: populatedItems,
  });
});

export const cancelPurchase = asyncHandler(async (req, res) => {
  const purchase = await Purchase.findById(req.params.id);
  if (!purchase) throw new ApiError(404, 'Purchase order not found.');

  if (!['draft', 'ordered'].includes(purchase.status)) {
    throw new ApiError(
      400,
      `Cannot cancel a purchase order with status "${purchase.status}".`
    );
  }

  purchase.status = 'cancelled';
  await purchase.save();

  const populated = await Purchase.findById(purchase._id)
    .populate('supplier', 'name companyName phone email address city balance')
    .populate('createdBy', 'name email role');

  res.status(200).json({
    success: true,
    message: `Purchase order ${purchase.purchaseNumber} cancelled.`,
    purchase: populated || purchase,
  });
});

export const recordPurchasePayment = asyncHandler(async (req, res) => {
  const amount = Math.round(Number(req.body.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError(400, 'Payment amount must be greater than 0.');
  }

  const updatedPurchase = await runWithTransaction(async (session) => {
    const purchase = await Purchase.findById(req.params.id).session(session || null);
    if (!purchase) throw new ApiError(404, 'Purchase order not found.');
    if (purchase.status === 'cancelled') {
      throw new ApiError(400, 'Cannot record payment for a cancelled purchase order.');
    }

    const remainingDue = Math.max(0, purchase.totalAmount - purchase.paidAmount);
    if (remainingDue === 0) {
      throw new ApiError(400, 'This purchase order is already fully paid.');
    }

    const appliedAmount = Math.min(remainingDue, amount);
    purchase.paidAmount += appliedAmount;
    purchase.paymentStatus =
      purchase.paidAmount >= purchase.totalAmount ? 'paid' : 'partial';
    await purchase.save(session ? { session } : undefined);

    if (purchase.status === 'received') {
      await Supplier.updateOne(
        { _id: purchase.supplier },
        { $inc: { balance: -appliedAmount } },
        session ? { session } : undefined
      );
    }

    return { purchase, appliedAmount };
  });

  const populated = await Purchase.findById(updatedPurchase.purchase._id)
    .populate('supplier', 'name companyName phone email address city balance')
    .populate('createdBy', 'name email role')
    .populate('receivedBy', 'name email role');

  res.status(200).json({
    success: true,
    message: `Recorded payment of Rs. ${updatedPurchase.appliedAmount.toLocaleString('en-PK')} on ${updatedPurchase.purchase.purchaseNumber}.`,
    purchase: populated || updatedPurchase.purchase,
  });
});
