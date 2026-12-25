import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import Coupon from '../models/Coupon.js';
import Payment from '../models/Payment.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import {
  canTransitionOrderStatus,
  generateDocNumber,
  ORDER_STATUS_TRANSITIONS,
} from '../utils/helpers.js';
import { runWithTransaction } from '../utils/transactions.js';
import { applyStockChange } from '../services/inventoryService.js';
import {
  computeOrderTotals,
  computeUnitEffectivePrice,
  validateAndComputeCoupon,
} from '../services/pricingService.js';

export const createOrder = asyncHandler(async (req, res) => {
  const {
    customerName,
    customerPhone,
    deliveryAddress,
    orderNotes = '',
    paymentMethod = 'cod',
    couponCode = null,
    items: bodyItems,
  } = req.body;

  if (paymentMethod !== 'cod') {
    throw new ApiError(
      400,
      `Payment method "${paymentMethod}" is not yet configured. Verified merchant credentials are required. Please select Cash on Delivery (COD).`
    );
  }

  // Build requested item list either from request body or user's persisted cart
  let requestedItems = Array.isArray(bodyItems) ? bodyItems : [];
  let userCart = null;

  if (requestedItems.length === 0) {
    userCart = await Cart.findOne({ user: req.user._id });
    if (userCart && userCart.items.length > 0) {
      requestedItems = userCart.items.map((item) => ({
        productId: item.product.toString(),
        quantity: item.quantity,
      }));
    }
  }

  if (requestedItems.length === 0) {
    throw new ApiError(400, 'Cannot place an order with an empty cart.');
  }

  // Merge duplicate productId quantities upfront so stock checks are exact
  const mergedMap = new Map();
  for (const reqItem of requestedItems) {
    const qty = Math.floor(Number(reqItem.quantity));
    if (!Number.isFinite(qty) || qty < 1) {
      throw new ApiError(400, 'Each order item quantity must be at least 1.');
    }
    const pid = String(reqItem.productId);
    mergedMap.set(pid, (mergedMap.get(pid) || 0) + qty);
  }
  const normalizedItems = Array.from(mergedMap.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));

  const orderResult = await runWithTransaction(async (session) => {
    const lineSnapshots = [];
    let subtotal = 0;

    // Fetch authoritative products & compute server-side prices
    for (const reqItem of normalizedItems) {
      const qty = reqItem.quantity;

      const product = await Product.findOne({
        _id: reqItem.productId,
        isActive: true,
        isArchived: false,
      }).session(session || null);

      if (!product) {
        throw new ApiError(404, 'One or more products in your order are unavailable.');
      }

      if (product.stockQuantity < qty) {
        throw new ApiError(
          409,
          `Insufficient stock for "${product.name}". Available: ${product.stockQuantity}.`
        );
      }

      const unitPrice = computeUnitEffectivePrice(product);
      const unitDiscount = Math.max(0, product.sellingPrice - unitPrice);
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      lineSnapshots.push({
        product,
        quantity: qty,
        unitPrice,
        discountAmount: unitDiscount * qty,
        lineTotal,
      });
    }

    const { coupon, discountAmount: couponDiscount } = await validateAndComputeCoupon(
      couponCode,
      subtotal
    );

    const totals = computeOrderTotals({ subtotal, couponDiscount });
    const orderNumber = generateDocNumber('RKM');

    const [order] = await Order.create(
      [
        {
          orderNumber,
          user: req.user._id,
          customerName,
          customerPhone,
          deliveryAddress,
          orderNotes,
          status: 'pending',
          paymentMethod: 'cod',
          paymentStatus: 'unpaid',
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          couponCode: coupon ? coupon.code : null,
          deliveryCharge: totals.deliveryCharge,
          taxAmount: totals.taxAmount,
          totalAmount: totals.totalAmount,
          statusHistory: [
            {
              status: 'pending',
              note: 'Order placed via Cash on Delivery.',
              changedBy: req.user._id,
            },
          ],
        },
      ],
      session ? { session } : undefined
    );

    // Deduct stock atomically; compensate if standalone MongoDB fails midway
    const deductedItems = [];
    try {
      for (const line of lineSnapshots) {
        await applyStockChange({
          productId: line.product._id,
          quantityDelta: -line.quantity,
          type: 'sale_online',
          reason: `Online order ${order.orderNumber}`,
          performedBy: req.user._id,
          unitCost: line.product.purchasePrice,
          referenceType: 'Order',
          referenceId: order._id,
          session,
        });
        deductedItems.push(line);

        await Product.updateOne(
          { _id: line.product._id },
          { $inc: { totalSold: line.quantity } },
          session ? { session } : undefined
        );
      }
    } catch (stockError) {
      if (!session && deductedItems.length > 0) {
        for (const reverted of deductedItems) {
          await applyStockChange({
            productId: reverted.product._id,
            quantityDelta: reverted.quantity,
            type: 'return_restock',
            reason: `Rollback failed order ${order.orderNumber}`,
            performedBy: req.user._id,
            referenceType: 'Order',
            referenceId: order._id,
          });
          await Product.updateOne(
            { _id: reverted.product._id },
            { $inc: { totalSold: -reverted.quantity } }
          );
        }
        await order.deleteOne();
      }
      throw stockError;
    }

    const orderItems = await OrderItem.insertMany(
      lineSnapshots.map((line) => ({
        order: order._id,
        product: line.product._id,
        productName: line.product.name,
        sku: line.product.sku,
        unit: line.product.unit,
        unitPrice: line.unitPrice,
        costPrice: line.product.purchasePrice,
        discountAmount: line.discountAmount,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
      })),
      session ? { session } : undefined
    );

    await Payment.create(
      [
        {
          referenceType: 'Order',
          order: order._id,
          method: 'cod',
          provider: 'internal',
          status: 'unpaid',
          amount: totals.totalAmount,
          currency: 'PKR',
          processedBy: req.user._id,
        },
      ],
      session ? { session } : undefined
    );

    if (coupon) {
      const couponFilter = { _id: coupon._id };
      if (coupon.usageLimit !== null) {
        couponFilter.usedCount = { $lt: coupon.usageLimit };
      }
      const updatedCoupon = await Coupon.findOneAndUpdate(
        couponFilter,
        { $inc: { usedCount: 1 } },
        { new: true, ...(session ? { session } : {}) }
      );
      if (!updatedCoupon) {
        throw new ApiError(400, `Coupon "${coupon.code}" has reached its usage limit.`);
      }
    }

    if (userCart) {
      userCart.items = [];
      userCart.couponCode = null;
      await userCart.save(session ? { session } : undefined);
    } else {
      await Cart.updateOne(
        { user: req.user._id },
        { $set: { items: [], couponCode: null } },
        session ? { session } : undefined
      );
    }

    return { order, items: orderItems };
  });

  res.status(201).json({
    success: true,
    message: `Order ${orderResult.order.orderNumber} placed successfully.`,
    order: orderResult.order,
    items: orderResult.items,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: orders.length, orders });
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const { status, paymentStatus, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (typeof status === 'string' && status.trim()) filter.status = status.trim();
  if (typeof paymentStatus === 'string' && paymentStatus.trim()) {
    filter.paymentStatus = paymentStatus.trim();
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    orders,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) throw new ApiError(404, 'Order not found.');

  const isStaff = ['admin', 'manager'].includes(req.user.role);
  if (!isStaff && order.user._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to view this order.');
  }

  const items = await OrderItem.find({ order: order._id });
  const payment = await Payment.findOne({ order: order._id });

  res.status(200).json({
    success: true,
    order,
    items,
    payment,
    allowedNextStatuses: ORDER_STATUS_TRANSITIONS[order.status] || [],
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note = '', cancelledReason = '' } = req.body;

  const result = await runWithTransaction(async (session) => {
    const order = await Order.findById(req.params.id).session(session || null);
    if (!order) throw new ApiError(404, 'Order not found.');

    if (!canTransitionOrderStatus(order.status, status)) {
      throw new ApiError(
        400,
        `Cannot transition order from "${order.status}" to "${status}". Allowed transitions: ${(ORDER_STATUS_TRANSITIONS[order.status] || []).join(', ') || 'none'}.`
      );
    }

    const previousStatus = order.status;
    order.status = status;

    if (status === 'delivered') {
      order.deliveredAt = new Date();
      if (order.paymentMethod === 'cod') {
        order.paymentStatus = 'paid';
        await Payment.updateOne(
          { order: order._id },
          {
            $set: {
              status: 'completed',
              amountReceived: order.totalAmount,
              processedBy: req.user._id,
            },
          },
          session ? { session } : undefined
        );
      }
    }

    if (status === 'cancelled' && previousStatus !== 'cancelled') {
      order.cancelledReason = cancelledReason || note || 'Cancelled by store staff';
      const orderItems = await OrderItem.find({ order: order._id }).session(
        session || null
      );
      for (const item of orderItems) {
        await applyStockChange({
          productId: item.product,
          quantityDelta: item.quantity,
          type: 'return_restock',
          reason: `Order cancelled: ${order.orderNumber}`,
          performedBy: req.user._id,
          unitCost: item.costPrice,
          referenceType: 'Order',
          referenceId: order._id,
          session,
        });
        await Product.updateOne(
          { _id: item.product },
          { $inc: { totalSold: -item.quantity } },
          session ? { session } : undefined
        );
      }

      if (order.paymentStatus === 'paid') {
        order.paymentStatus = 'refunded';
      }
      await Payment.updateOne(
        { order: order._id },
        { $set: { status: 'refunded', processedBy: req.user._id } },
        session ? { session } : undefined
      );
    }

    order.statusHistory.push({
      status,
      note: note || `Status updated from ${previousStatus} to ${status}.`,
      changedBy: req.user._id,
    });

    await order.save(session ? { session } : undefined);
    return order;
  });

  res.status(200).json({
    success: true,
    message: `Order status updated to "${result.status}".`,
    order: result,
  });
});
