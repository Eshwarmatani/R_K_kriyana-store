import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    referenceType: {
      type: String,
      enum: ['Order', 'POSSale'],
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true,
    },
    posSale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'POSSale',
      default: null,
      index: true,
    },
    method: {
      type: String,
      enum: ['cod', 'cash', 'jazzcash', 'easypaisa', 'card'],
      required: true,
    },
    provider: {
      type: String,
      enum: ['internal', 'jazzcash', 'easypaisa'],
      default: 'internal',
    },
    status: {
      type: String,
      enum: ['unpaid', 'pending', 'completed', 'failed', 'refunded'],
      default: 'unpaid',
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'PKR',
    },
    amountReceived: {
      type: Number,
      default: 0,
      min: 0,
    },
    changeGiven: {
      type: Number,
      default: 0,
      min: 0,
    },
    transactionId: {
      type: String,
      trim: true,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
