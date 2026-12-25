import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      unique: true,
      index: true,
    },
    quantityOnHand: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Quantity on hand cannot be negative'],
    },
    reservedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Reserved quantity cannot be negative'],
    },
    minStockLevel: {
      type: Number,
      default: 5,
      min: 0,
    },
    reorderQuantity: {
      type: Number,
      default: 20,
      min: 0,
    },
    batchNumber: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    expiryDate: {
      type: Date,
      default: null,
      index: true,
    },
    lastRestockedAt: {
      type: Date,
      default: null,
    },
    lastAuditedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

inventorySchema.virtual('availableQuantity').get(function getAvailable() {
  return Math.max(0, this.quantityOnHand - this.reservedQuantity);
});

const Inventory = mongoose.model('Inventory', inventorySchema);
export default Inventory;
