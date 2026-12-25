/**
 * DEVELOPMENT-ONLY SEED SCRIPT
 * Populates RK MART with sample Pakistani kiryana categories, products,
 * inventory records, and a sample supplier for local API testing.
 *
 * Refuses to run when NODE_ENV=production.
 * Never embeds hardcoded admin credentials — set SEED_ADMIN_EMAIL and
 * SEED_ADMIN_PASSWORD in your local environment to create an admin user.
 *
 * Usage:
 *   cd server
 *   npm run seed
 */
import mongoose from 'mongoose';
import env from '../config/env.js';
import {
  Category,
  Product,
  Inventory,
  Supplier,
  User,
  Coupon,
} from '../models/index.js';
import { slugify } from './helpers.js';

if (env.isProduction) {
  console.error('[Seed] Refusing to run sample seed script in production!');
  process.exit(1);
}

const SAMPLE_CATEGORIES = [
  { name: 'Grocery & Staples', slug: 'grocery-staples', description: 'Flour, Basmati rice, pulses, cooking oil, sugar & spices.', sortOrder: 1 },
  { name: 'Dairy & Eggs', slug: 'dairy-eggs', description: 'Fresh milk, UHT milk, yogurt, butter, cheese & eggs.', sortOrder: 2 },
  { name: 'Snacks & Beverages', slug: 'snacks-beverages', description: 'Tea, biscuits, chips, juices & cold drinks.', sortOrder: 3 },
  { name: 'Fresh Bakery', slug: 'bakery', description: 'Daily bread, buns, rusk & bakery treats.', sortOrder: 4 },
  { name: 'Household Care', slug: 'household', description: 'Laundry detergents, dishwashing liquids & tissues.', sortOrder: 5 },
  { name: 'Personal Care', slug: 'personal-care', description: 'Soaps, shampoos, toothpaste & hygiene essentials.', sortOrder: 6 },
];

const SAMPLE_PRODUCTS = [
  {
    name: 'Super Kernel Basmati Rice (5 kg)',
    sku: 'RKM-RICE-5KG',
    barcode: '8961001000011',
    categorySlug: 'grocery-staples',
    brand: 'RK Select',
    unit: 'pack',
    packSize: '5 kg',
    purchasePrice: 1450,
    sellingPrice: 1750,
    discountType: 'fixed',
    discountValue: 100,
    stockQuantity: 45,
    minStockLevel: 10,
    isFeatured: true,
    isBestSeller: true,
    description: 'Aged long-grain aromatic Pakistani Basmati rice.',
  },
  {
    name: 'Dalda Cooking Oil Pouch (1 L)',
    sku: 'RKM-OIL-1L',
    barcode: '8961001000028',
    categorySlug: 'grocery-staples',
    brand: 'Dalda',
    unit: 'pack',
    packSize: '1 L',
    purchasePrice: 495,
    sellingPrice: 540,
    discountType: 'none',
    discountValue: 0,
    stockQuantity: 80,
    minStockLevel: 15,
    isFeatured: true,
    isBestSeller: true,
    description: 'Refined cooking oil pouch for everyday cooking.',
  },
  {
    name: 'Tapal Danedar Tea (430 g)',
    sku: 'RKM-TEA-430G',
    barcode: '8961001000035',
    categorySlug: 'snacks-beverages',
    brand: 'Tapal',
    unit: 'pack',
    packSize: '430 g',
    purchasePrice: 820,
    sellingPrice: 920,
    discountType: 'percentage',
    discountValue: 5,
    stockQuantity: 60,
    minStockLevel: 12,
    isFeatured: true,
    isBestSeller: true,
    description: 'Rich, aromatic Pakistani black tea.',
  },
  {
    name: 'Olpers Full Cream Milk (1 L)',
    sku: 'RKM-MILK-1L',
    barcode: '8961001000042',
    categorySlug: 'dairy-eggs',
    brand: 'Olpers',
    unit: 'pack',
    packSize: '1 L',
    purchasePrice: 315,
    sellingPrice: 345,
    discountType: 'none',
    discountValue: 0,
    stockQuantity: 120,
    minStockLevel: 24,
    isFeatured: true,
    isNewArrival: false,
    description: 'UHT treated full cream milk tetra pack.',
  },
  {
    name: 'Farm Fresh Eggs (Dozen)',
    sku: 'RKM-EGG-12',
    barcode: '8961001000059',
    categorySlug: 'dairy-eggs',
    brand: 'Local Farm',
    unit: 'dozen',
    packSize: '12 pcs',
    purchasePrice: 280,
    sellingPrice: 330,
    discountType: 'none',
    discountValue: 0,
    stockQuantity: 35,
    minStockLevel: 8,
    isNewArrival: true,
    description: 'Clean white farm fresh eggs packed by the dozen.',
  },
  {
    name: 'Dawn Plain Bread (Large)',
    sku: 'RKM-BRD-LRG',
    barcode: '8961001000066',
    categorySlug: 'bakery',
    brand: 'Dawn',
    unit: 'pack',
    packSize: 'Large',
    purchasePrice: 170,
    sellingPrice: 210,
    discountType: 'none',
    discountValue: 0,
    stockQuantity: 4,
    minStockLevel: 10,
    isNewArrival: true,
    description: 'Soft sliced white bread delivered fresh daily.',
  },
  {
    name: 'Surf Excel Washing Powder (1 kg)',
    sku: 'RKM-SURF-1KG',
    barcode: '8961001000073',
    categorySlug: 'household',
    brand: 'Surf Excel',
    unit: 'pack',
    packSize: '1 kg',
    purchasePrice: 540,
    sellingPrice: 620,
    discountType: 'fixed',
    discountValue: 30,
    stockQuantity: 28,
    minStockLevel: 6,
    isFeatured: true,
    description: 'Powerful stain removal laundry detergent.',
  },
  {
    name: 'Lifebuoy Total Soap (115 g)',
    sku: 'RKM-SOAP-115G',
    barcode: '8961001000080',
    categorySlug: 'personal-care',
    brand: 'Lifebuoy',
    unit: 'pcs',
    packSize: '115 g',
    purchasePrice: 120,
    sellingPrice: 145,
    discountType: 'none',
    discountValue: 0,
    stockQuantity: 90,
    minStockLevel: 20,
    isNewArrival: true,
    description: 'Everyday antibacterial germ protection bath soap.',
  },
];

const seed = async () => {
  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('[Seed] Connected to MongoDB:', mongoose.connection.name);

    const categoryMap = new Map();
    for (const catData of SAMPLE_CATEGORIES) {
      const cat = await Category.findOneAndUpdate(
        { slug: catData.slug },
        { $set: catData },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      categoryMap.set(cat.slug, cat);
    }
    console.log(`[Seed] Upserted ${categoryMap.size} sample categories.`);

    let prodCount = 0;
    for (const item of SAMPLE_PRODUCTS) {
      const { categorySlug, ...fields } = item;
      const category = categoryMap.get(categorySlug);
      const slug = `${slugify(fields.name)}-${slugify(fields.sku)}`;
      const product = await Product.findOneAndUpdate(
        { sku: fields.sku },
        { $set: { ...fields, slug, category: category._id } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      await Inventory.findOneAndUpdate(
        { product: product._id },
        {
          $setOnInsert: {
            product: product._id,
            quantityOnHand: product.stockQuantity,
            minStockLevel: product.minStockLevel,
          },
        },
        { upsert: true, new: true }
      );
      prodCount += 1;
    }
    console.log(`[Seed] Upserted ${prodCount} sample products & inventory records.`);

    await Supplier.findOneAndUpdate(
      { name: 'National Grocery Distributors' },
      {
        $setOnInsert: {
          name: 'National Grocery Distributors',
          companyName: 'NGD Traders Pvt Ltd',
          contactPerson: 'Muhammad Usman',
          phone: '03001234567',
          email: 'orders@ngdtraders.example',
          city: 'Karachi',
          address: 'SITE Industrial Area, Karachi',
          notes: 'Development seed supplier',
        },
      },
      { upsert: true, new: true }
    );
    console.log('[Seed] Sample supplier ready.');

    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    await Coupon.findOneAndUpdate(
      { code: 'WELCOME10' },
      {
        $setOnInsert: {
          code: 'WELCOME10',
          description: '10% off first online order above Rs. 1,000 (dev sample)',
          discountType: 'percentage',
          discountValue: 10,
          minOrderAmount: 1000,
          maxDiscountAmount: 500,
          expiresAt: nextYear,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );
    console.log('[Seed] Sample coupon WELCOME10 ready.');

    // Optional env-driven admin user (never hardcoded)
    const adminEmail = process.env.SEED_ADMIN_EMAIL;
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    const adminPhone = process.env.SEED_ADMIN_PHONE || '03001112233';

    if (adminEmail && adminPassword) {
      const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
      if (!existingAdmin) {
        await User.create({
          name: 'RK MART Admin',
          email: adminEmail.toLowerCase(),
          phone: adminPhone,
          passwordHash: adminPassword,
          role: 'admin',
        });
        console.log(`[Seed] Admin user created for ${adminEmail}`);
      } else {
        console.log(`[Seed] Admin user already exists for ${adminEmail}`);
      }
    } else {
      console.log(
        '[Seed] Tip: To create an admin user without hardcoded passwords, run with SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD env vars.'
      );
    }

    console.log('[Seed] Development seed completed successfully.');
  } catch (error) {
    console.error('[Seed] Error:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();
