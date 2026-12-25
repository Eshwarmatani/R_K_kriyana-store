import Address from '../models/Address.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  });

  res.status(200).json({ success: true, count: addresses.length, addresses });
});

export const createAddress = asyncHandler(async (req, res) => {
  const {
    label,
    recipientName,
    phone,
    streetAddress,
    area,
    city,
    landmark,
    postalCode,
    isDefault,
  } = req.body;

  const existingCount = await Address.countDocuments({ user: req.user._id });
  const shouldBeDefault = Boolean(isDefault) || existingCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    user: req.user._id,
    label,
    recipientName,
    phone,
    streetAddress,
    area,
    city,
    landmark,
    postalCode,
    isDefault: shouldBeDefault,
  });

  res.status(201).json({
    success: true,
    message: 'Address saved successfully.',
    address,
  });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) {
    throw new ApiError(404, 'Address not found.');
  }

  const fields = [
    'label',
    'recipientName',
    'phone',
    'streetAddress',
    'area',
    'city',
    'landmark',
    'postalCode',
  ];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      address[field] = req.body[field];
    }
  }

  if (req.body.isDefault === true) {
    await Address.updateMany(
      { user: req.user._id, _id: { $ne: address._id } },
      { $set: { isDefault: false } }
    );
    address.isDefault = true;
  }

  await address.save();

  res.status(200).json({
    success: true,
    message: 'Address updated successfully.',
    address,
  });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!address) {
    throw new ApiError(404, 'Address not found.');
  }

  if (address.isDefault) {
    const nextAddress = await Address.findOne({ user: req.user._id }).sort({
      createdAt: -1,
    });
    if (nextAddress) {
      nextAddress.isDefault = true;
      await nextAddress.save();
    }
  }

  res.status(200).json({ success: true, message: 'Address deleted.' });
});
