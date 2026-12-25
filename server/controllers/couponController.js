import Coupon from '../models/Coupon.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { validateAndComputeCoupon } from '../services/pricingService.js';

export const getCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: coupons.length, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({
    code: String(req.body.code).trim().toUpperCase(),
    description: req.body.description,
    discountType: req.body.discountType,
    discountValue: req.body.discountValue,
    minOrderAmount: req.body.minOrderAmount || 0,
    maxDiscountAmount: req.body.maxDiscountAmount ?? null,
    usageLimit: req.body.usageLimit ?? null,
    startsAt: req.body.startsAt || new Date(),
    expiresAt: req.body.expiresAt,
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
  });

  res.status(201).json({
    success: true,
    message: 'Coupon created successfully.',
    coupon,
  });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found.');

  const fields = [
    'description',
    'discountType',
    'discountValue',
    'minOrderAmount',
    'maxDiscountAmount',
    'usageLimit',
    'startsAt',
    'expiresAt',
    'isActive',
  ];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      coupon[field] = req.body[field];
    }
  }
  await coupon.save();

  res.status(200).json({
    success: true,
    message: 'Coupon updated successfully.',
    coupon,
  });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  res.status(200).json({ success: true, message: 'Coupon deleted.' });
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;
  const { coupon, discountAmount } = await validateAndComputeCoupon(
    code,
    Number(subtotal) || 0
  );

  res.status(200).json({
    success: true,
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount,
    },
  });
});
