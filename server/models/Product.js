import mongoose from 'mongoose';
import { slugify } from '../utils/helpers.js';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [160, 'Product name cannot exceed 160 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    barcode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      default: undefined,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    brand: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    unit: {
      type: String,
      enum: ['pcs', 'kg', 'g', 'L', 'ml', 'pack', 'dozen', 'bottle', 'box'],
      default: 'pcs',
    },
    packSize: {
      type: String,
      trim: true,
      maxlength: 50,
      default: '',
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required'],
      min: [0, 'Purchase price cannot be negative'],
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
    },
    discountType: {
      type: String,
      enum: ['none', 'percentage', 'fixed'],
      default: 'none',
    },
    discountValue: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    stockQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Stock quantity cannot be negative'],
    },
    minStockLevel: {
      type: Number,
      default: 5,
      min: [0, 'Minimum stock level cannot be negative'],
    },
    expiryDate: {
      type: Date,
      default: null,
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
      index: true,
    },
    isNewArrival: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    totalSold: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.virtual('effectivePrice').get(function getEffectivePrice() {
  const base = Number(this.sellingPrice) || 0;
  const val = Number(this.discountValue) || 0;

  if (this.discountType === 'percentage' && val > 0) {
    const clamped = Math.min(val, 100);
    return Math.max(0, Math.round(base * (1 - clamped / 100)));
  }

  if (this.discountType === 'fixed' && val > 0) {
    return Math.max(0, Math.round(base - val));
  }

  return Math.round(base);
});

productSchema.virtual('discountAmount').get(function getDiscountAmount() {
  return Math.max(0, Math.round((Number(this.sellingPrice) || 0) - this.effectivePrice));
});

productSchema.virtual('isLowStock').get(function getIsLowStock() {
  return this.stockQuantity > 0 && this.stockQuantity <= this.minStockLevel;
});

productSchema.pre('validate', function prepareProduct(next) {
  if (!this.slug && this.name) {
    const suffix = this.sku ? `-${slugify(this.sku)}` : '';
    this.slug = `${slugify(this.name)}${suffix}`;
  }
  if (this.barcode === '' || this.barcode === null) {
    this.barcode = undefined;
  }
  if (this.discountType === 'percentage' && this.discountValue > 100) {
    this.invalidate('discountValue', 'Percentage discount cannot exceed 100%');
  }
  if (this.discountType === 'fixed' && this.discountValue > this.sellingPrice) {
    this.invalidate('discountValue', 'Fixed discount cannot exceed selling price');
  }
  next();
});

productSchema.index({ name: 'text', description: 'text', brand: 'text', sku: 'text' });

const Product = mongoose.model('Product', productSchema);
export default Product;
