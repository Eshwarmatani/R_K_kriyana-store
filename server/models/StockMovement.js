import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    inventory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inventory',
      default: null,
    },
    type: {
      type: String,
      enum: [
        'stock_in',
        'stock_out',
        'sale_online',
        'sale_pos',
        'purchase_receive',
        'return_restock',
        'damage',
        'expiry_writeoff',
        'adjustment',
      ],
      required: true,
      index: true,
    },
    quantityDelta: {
      type: Number,
      required: true,
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    newQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    unitCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    reason: {
      type: String,
      required: [true, 'Stock movement reason is required'],
      trim: true,
      maxlength: 300,
    },
    referenceType: {
      type: String,
      enum: ['Order', 'POSSale', 'Purchase', 'Manual'],
      default: 'Manual',
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User performing stock movement is required'],
    },
  },
  { timestamps: true }
);

stockMovementSchema.index({ product: 1, createdAt: -1 });
stockMovementSchema.index({ createdAt: -1 });

const StockMovement = mongoose.model('StockMovement', stockMovementSchema);
export default StockMovement;
