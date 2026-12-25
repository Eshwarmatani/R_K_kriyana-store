import env from '../config/env.js';
import Coupon from '../models/Coupon.js';
import { ApiError } from '../utils/apiError.js';

export const computeUnitEffectivePrice = (product) => {
  const base = Number(product.sellingPrice) || 0;
  const val = Number(product.discountValue) || 0;

  if (product.discountType === 'percentage' && val > 0) {
    const clamped = Math.min(val, 100);
    return Math.max(0, Math.round(base * (1 - clamped / 100)));
  }
  if (product.discountType === 'fixed' && val > 0) {
    return Math.max(0, Math.round(base - val));
  }
  return Math.round(base);
};

export const validateAndComputeCoupon = async (couponCode, subtotal) => {
  if (!couponCode) {
    return { coupon: null, discountAmount: 0 };
  }

  const normalized = String(couponCode).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized, isActive: true });

  if (!coupon) {
    throw new ApiError(400, `Coupon "${normalized}" is invalid or inactive.`);
  }

  const now = new Date();
  if (coupon.startsAt && now < coupon.startsAt) {
    throw new ApiError(400, `Coupon "${normalized}" is not active yet.`);
  }
  if (coupon.expiresAt && now > coupon.expiresAt) {
    throw new ApiError(400, `Coupon "${normalized}" has expired.`);
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, `Coupon "${normalized}" has reached its usage limit.`);
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new ApiError(
      400,
      `Minimum order amount of Rs. ${coupon.minOrderAmount.toLocaleString('en-PK')} is required for coupon "${normalized}".`
    );
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = Math.round((subtotal * Math.min(coupon.discountValue, 100)) / 100);
  } else {
    discount = Math.round(coupon.discountValue);
  }

  if (coupon.maxDiscountAmount !== null && discount > coupon.maxDiscountAmount) {
    discount = Math.round(coupon.maxDiscountAmount);
  }

  discount = Math.min(discount, subtotal);
  return { coupon, discountAmount: Math.max(0, discount) };
};

export const computeOrderTotals = ({
  subtotal,
  couponDiscount = 0,
  deliveryChargeOverride = null,
}) => {
  const safeSubtotal = Math.max(0, Math.round(subtotal));
  const safeDiscount = Math.min(safeSubtotal, Math.max(0, Math.round(couponDiscount)));
  const discountedSubtotal = safeSubtotal - safeDiscount;

  let deliveryCharge = env.store.deliveryCharge;
  if (deliveryChargeOverride !== null) {
    deliveryCharge = Math.max(0, Math.round(deliveryChargeOverride));
  } else if (
    discountedSubtotal >= env.store.freeDeliveryThreshold ||
    discountedSubtotal === 0
  ) {
    deliveryCharge = 0;
  }

  const taxRate = Number(env.store.taxRate) || 0;
  const taxAmount = Math.round((discountedSubtotal * taxRate) / 100);
  const totalAmount = discountedSubtotal + deliveryCharge + taxAmount;

  return {
    subtotal: safeSubtotal,
    discountAmount: safeDiscount,
    deliveryCharge,
    taxRate,
    taxAmount,
    totalAmount,
  };
};
