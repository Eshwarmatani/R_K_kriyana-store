import mongoose from 'mongoose';
import { isValidPkPhone, normalizePkPhone } from '../utils/helpers.js';

const addressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    label: {
      type: String,
      enum: ['Home', 'Work', 'Other'],
      default: 'Home',
    },
    recipientName: {
      type: String,
      required: [true, 'Recipient name is required'],
      trim: true,
      maxlength: 100,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      validate: {
        validator: isValidPkPhone,
        message: 'Please provide a valid Pakistani mobile number',
      },
      set: normalizePkPhone,
    },
    streetAddress: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true,
      maxlength: 300,
    },
    area: {
      type: String,
      required: [true, 'Area / Sector / Block is required'],
      trim: true,
      maxlength: 120,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: 80,
    },
    landmark: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    postalCode: {
      type: String,
      trim: true,
      maxlength: 16,
      default: '',
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

addressSchema.index({ user: 1, isDefault: -1 });

const Address = mongoose.model('Address', addressSchema);
export default Address;
