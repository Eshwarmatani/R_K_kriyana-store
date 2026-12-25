import Supplier from '../models/Supplier.js';
import Purchase from '../models/Purchase.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { escapeRegex } from '../utils/helpers.js';

export const getSuppliers = asyncHandler(async (req, res) => {
  const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
  if (req.query.q && String(req.query.q).trim()) {
    const safe = escapeRegex(String(req.query.q).trim());
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { companyName: { $regex: safe, $options: 'i' } },
      { contactPerson: { $regex: safe, $options: 'i' } },
      { phone: { $regex: safe, $options: 'i' } },
      { city: { $regex: safe, $options: 'i' } },
    ];
  }
  const suppliers = await Supplier.find(filter).sort({ name: 1 });
  res.status(200).json({ success: true, count: suppliers.length, suppliers });
});

export const getSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  const purchases = await Purchase.find({ supplier: supplier._id })
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({ success: true, supplier, purchases });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.create({
    name: req.body.name,
    companyName: req.body.companyName,
    contactPerson: req.body.contactPerson,
    phone: req.body.phone,
    email: req.body.email,
    address: req.body.address,
    city: req.body.city,
    balance: Number(req.body.balance) || 0,
    notes: req.body.notes,
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
  });

  res.status(201).json({
    success: true,
    message: 'Supplier created successfully.',
    supplier,
  });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  const fields = [
    'name',
    'companyName',
    'contactPerson',
    'phone',
    'email',
    'address',
    'city',
    'balance',
    'notes',
    'isActive',
  ];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      supplier[field] = req.body[field];
    }
  }
  await supplier.save();

  res.status(200).json({
    success: true,
    message: 'Supplier updated successfully.',
    supplier,
  });
});

export const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  const hasPurchases = await Purchase.exists({ supplier: supplier._id });
  if (hasPurchases) {
    supplier.isActive = false;
    await supplier.save();
    return res.status(200).json({
      success: true,
      message: 'Supplier has purchase history and was deactivated instead of deleted.',
      supplier,
    });
  }

  await supplier.deleteOne();
  return res.status(200).json({
    success: true,
    message: 'Supplier deleted successfully.',
  });
});
