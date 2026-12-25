import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import {
  computeOrderTotals,
  computeUnitEffectivePrice,
  validateAndComputeCoupon,
} from '../services/pricingService.js';

const buildCartResponse = async (cart) => {
  if (!cart) {
    return {
      items: [],
      itemCount: 0,
      summary: computeOrderTotals({ subtotal: 0 }),
    };
  }

  await cart.populate({
    path: 'items.product',
    select:
      'name slug sku unit packSize sellingPrice discountType discountValue stockQuantity images isActive isArchived',
  });

  const hydratedItems = [];
  let subtotal = 0;
  let itemCount = 0;

  for (const entry of cart.items) {
    const prod = entry.product;
    if (!prod || prod.isArchived || !prod.isActive) continue;

    const effectivePrice = computeUnitEffectivePrice(prod);
    const lineTotal = effectivePrice * entry.quantity;
    subtotal += lineTotal;
    itemCount += entry.quantity;

    hydratedItems.push({
      product: prod,
      quantity: entry.quantity,
      unitPrice: effectivePrice,
      regularPrice: prod.sellingPrice,
      discountPerUnit: Math.max(0, prod.sellingPrice - effectivePrice),
      lineTotal,
      inStock: prod.stockQuantity >= entry.quantity,
      availableStock: prod.stockQuantity,
    });
  }

  let couponDiscount = 0;
  let couponError = null;
  if (cart.couponCode && subtotal > 0) {
    try {
      const result = await validateAndComputeCoupon(cart.couponCode, subtotal);
      couponDiscount = result.discountAmount;
    } catch (err) {
      couponError = err.message;
    }
  }

  return {
    items: hydratedItems,
    itemCount,
    couponCode: cart.couponCode,
    couponError,
    summary: computeOrderTotals({ subtotal, couponDiscount }),
  };
};

export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const payload = await buildCartResponse(cart);
  res.status(200).json({ success: true, cart: payload });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qty = Number(quantity);

  const product = await Product.findOne({
    _id: productId,
    isActive: true,
    isArchived: false,
  });
  if (!product) {
    throw new ApiError(404, 'Product is unavailable or does not exist.');
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existing = cart.items.find(
    (item) => item.product.toString() === productId.toString()
  );
  const newQty = existing ? existing.quantity + qty : qty;

  if (newQty > product.stockQuantity) {
    throw new ApiError(
      409,
      `Only ${product.stockQuantity} unit(s) of "${product.name}" available in stock.`
    );
  }

  if (existing) {
    existing.quantity = newQty;
  } else {
    cart.items.push({ product: product._id, quantity: qty });
  }

  await cart.save();
  const payload = await buildCartResponse(cart);
  res.status(200).json({
    success: true,
    message: 'Item added to cart.',
    cart: payload,
  });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const qty = Number(req.body.quantity);

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found.');

  const idx = cart.items.findIndex(
    (item) => item.product.toString() === productId.toString()
  );
  if (idx === -1) throw new ApiError(404, 'Item not found in cart.');

  if (qty <= 0) {
    cart.items.splice(idx, 1);
  } else {
    const product = await Product.findById(productId);
    if (!product || !product.isActive || product.isArchived) {
      throw new ApiError(404, 'Product is no longer available.');
    }
    if (qty > product.stockQuantity) {
      throw new ApiError(
        409,
        `Only ${product.stockQuantity} unit(s) of "${product.name}" available in stock.`
      );
    }
    cart.items[idx].quantity = qty;
  }

  await cart.save();
  const payload = await buildCartResponse(cart);
  res.status(200).json({ success: true, message: 'Cart updated.', cart: payload });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found.');

  cart.items = cart.items.filter(
    (item) => item.product.toString() !== productId.toString()
  );
  await cart.save();

  const payload = await buildCartResponse(cart);
  res.status(200).json({
    success: true,
    message: 'Item removed from cart.',
    cart: payload,
  });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $set: { items: [], couponCode: null } },
    { upsert: true }
  );
  res.status(200).json({
    success: true,
    message: 'Cart cleared.',
    cart: {
      items: [],
      itemCount: 0,
      summary: computeOrderTotals({ subtotal: 0 }),
    },
  });
});
