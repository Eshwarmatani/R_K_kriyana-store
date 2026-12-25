import mongoose from 'mongoose';

const storeSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
    },
    taxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 30,
    },
    cashierMaxDiscountPercent: {
      type: Number,
      default: 10,
      min: 0,
      max: 100,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const StoreSetting = mongoose.model('StoreSetting', storeSettingSchema);
export default StoreSetting;
