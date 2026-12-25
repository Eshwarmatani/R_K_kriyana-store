import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { isValidObjectId } from '../utils/helpers.js';

export const getCategories = asyncHandler(async (req, res) => {
  const includeInactive =
    req.query.includeInactive === 'true' &&
    req.user &&
    ['admin', 'manager'].includes(req.user.role);

  const filter = includeInactive ? {} : { isActive: true };
  const categories = await Category.find(filter)
    .populate('parentCategory', 'name slug')
    .sort({ sortOrder: 1, name: 1 });

  res.status(200).json({ success: true, count: categories.length, categories });
});

export const getCategory = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const category = await Category.findOne(query).populate('parentCategory', 'name slug');
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  res.status(200).json({ success: true, category });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, slug, description, image, parentCategory, sortOrder, isActive } =
    req.body;

  if (parentCategory && !(await Category.exists({ _id: parentCategory }))) {
    throw new ApiError(400, 'Parent category does not exist.');
  }

  const category = await Category.create({
    name,
    slug,
    description,
    image,
    parentCategory: parentCategory || null,
    sortOrder,
    isActive,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const fields = ['name', 'slug', 'description', 'image', 'sortOrder', 'isActive'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      category[field] = req.body[field];
    }
  }

  if (req.body.parentCategory !== undefined) {
    if (req.body.parentCategory && req.body.parentCategory === category._id.toString()) {
      throw new ApiError(400, 'Category cannot be its own parent.');
    }
    category.parentCategory = req.body.parentCategory || null;
  }

  await category.save();

  res.status(200).json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const linkedProducts = await Product.countDocuments({
    category: category._id,
    isArchived: false,
  });
  if (linkedProducts > 0) {
    throw new ApiError(
      409,
      `Cannot delete "${category.name}" because ${linkedProducts} active product(s) belong to it. Reassign or archive them first.`
    );
  }

  const childCategories = await Category.countDocuments({
    parentCategory: category._id,
  });
  if (childCategories > 0) {
    throw new ApiError(
      409,
      `Cannot delete "${category.name}" because it has ${childCategories} subcategory(ies).`
    );
  }

  await category.deleteOne();
  res.status(200).json({ success: true, message: 'Category deleted successfully.' });
});
