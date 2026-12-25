import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { escapeRegex, isValidObjectId } from '../utils/helpers.js';
import { ensureInventoryRecord } from '../services/inventoryService.js';

export const getProducts = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    minPrice,
    maxPrice,
    sort = 'newest',
    featured,
    bestSeller,
    newArrival,
    inStock,
    includeInactive,
    page = 1,
    limit = 20,
  } = req.query;

  const isStaff = req.user && ['admin', 'manager', 'cashier'].includes(req.user.role);
  const filter = { isArchived: false };

  if (!(includeInactive === 'true' && isStaff)) {
    filter.isActive = true;
  }

  if (q && String(q).trim()) {
    const safe = escapeRegex(String(q).trim());
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { sku: { $regex: safe, $options: 'i' } },
      { barcode: { $regex: safe, $options: 'i' } },
      { brand: { $regex: safe, $options: 'i' } },
      { description: { $regex: safe, $options: 'i' } },
    ];
  }

  if (category && String(category).trim()) {
    if (isValidObjectId(category)) {
      filter.category = category;
    } else {
      const cat = await Category.findOne({ slug: String(category).toLowerCase().trim() });
      if (!cat) {
        return res.status(200).json({
          success: true,
          products: [],
          pagination: { page: 1, limit: Number(limit), total: 0, pages: 0 },
        });
      }
      filter.category = cat._id;
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.sellingPrice = {};
    if (minPrice !== undefined && minPrice !== '') {
      filter.sellingPrice.$gte = Math.max(0, Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filter.sellingPrice.$lte = Math.max(0, Number(maxPrice));
    }
  }

  if (featured === 'true') filter.isFeatured = true;
  if (bestSeller === 'true') filter.isBestSeller = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (inStock === 'true') filter.stockQuantity = { $gt: 0 };

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { sellingPrice: 1 },
    price_desc: { sellingPrice: -1 },
    popular: { totalSold: -1, createdAt: -1 },
    name_asc: { name: 1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .select(isStaff ? '' : '-purchasePrice')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const isStaff = req.user && ['admin', 'manager', 'cashier'].includes(req.user.role);

  const query = isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const product = await Product.findOne(query)
    .populate('category', 'name slug')
    .select(isStaff ? '' : '-purchasePrice');

  if (!product || (product.isArchived && !isStaff)) {
    throw new ApiError(404, 'Product not found.');
  }

  res.status(200).json({ success: true, product });
});

export const getProductByBarcode = asyncHandler(async (req, res) => {
  const barcode = String(req.params.barcode || '').trim();
  const product = await Product.findOne({
    barcode,
    isArchived: false,
    isActive: true,
  }).populate('category', 'name slug');

  if (!product) {
    throw new ApiError(404, `No active product found with barcode "${barcode}".`);
  }

  res.status(200).json({ success: true, product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { category } = req.body;

  const catExists = await Category.exists({ _id: category });
  if (!catExists) {
    throw new ApiError(400, 'Selected category does not exist.');
  }

  const product = await Product.create({
    name: req.body.name,
    sku: req.body.sku,
    barcode: req.body.barcode || undefined,
    description: req.body.description,
    category,
    brand: req.body.brand,
    unit: req.body.unit,
    packSize: req.body.packSize,
    purchasePrice: req.body.purchasePrice,
    sellingPrice: req.body.sellingPrice,
    discountType: req.body.discountType || 'none',
    discountValue: req.body.discountValue || 0,
    stockQuantity: req.body.stockQuantity || 0,
    minStockLevel: req.body.minStockLevel ?? 5,
    expiryDate: req.body.expiryDate || null,
    images: req.body.images || [],
    isFeatured: Boolean(req.body.isFeatured),
    isBestSeller: Boolean(req.body.isBestSeller),
    isNewArrival: Boolean(req.body.isNewArrival),
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
  });

  await ensureInventoryRecord(product);
  const populated = await product.populate('category', 'name slug');

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product: populated,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  if (req.body.category && !(await Category.exists({ _id: req.body.category }))) {
    throw new ApiError(400, 'Selected category does not exist.');
  }

  const allowedFields = [
    'name',
    'sku',
    'barcode',
    'description',
    'category',
    'brand',
    'unit',
    'packSize',
    'purchasePrice',
    'sellingPrice',
    'discountType',
    'discountValue',
    'minStockLevel',
    'expiryDate',
    'images',
    'isFeatured',
    'isBestSeller',
    'isNewArrival',
    'isActive',
    'isArchived',
  ];

  // Stock quantity must be updated through /api/inventory/adjust or /api/purchases for full auditability
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      product[field] = req.body[field];
    }
  }

  await product.save();
  const populated = await product.populate('category', 'name slug');

  res.status(200).json({
    success: true,
    message: 'Product updated successfully.',
    product: populated,
  });
});

export const archiveProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  product.isArchived = true;
  product.isActive = false;
  await product.save();

  res.status(200).json({
    success: true,
    message: 'Product archived successfully.',
    product,
  });
});
