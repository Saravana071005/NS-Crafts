import mongoose from 'mongoose';
import crypto from 'crypto';

const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    addressLine1: { type: String, trim: true, default: '' },
    addressLine2: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    pincode: { type: String, trim: true, default: '' },
    landmark: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const otpStateSchema = new mongoose.Schema(
  {
    codeHash: { type: String, select: false },
    expiresAt: { type: Date, select: false },
    attempts: { type: Number, default: 0, select: false },
    lastSentAt: { type: Date, select: false },
    providerReference: { type: String, select: false },
  },
  { _id: false }
);

const pendingPhoneLinkSchema = new mongoose.Schema(
  {
    mobile: { type: String, trim: true },
    codeHash: { type: String, select: false },
    expiresAt: { type: Date, select: false },
    attempts: { type: Number, default: 0, select: false },
    lastSentAt: { type: Date, select: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    customerId: {
      type: String,
      unique: true,
      index: true,
      default: () => `NSCB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    },
    fullName: {
      type: String,
      trim: true,
      default: 'Bloom Customer',
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      sparse: true,
      unique: true,
      index: true,
    },
    mobile: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
      index: true,
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
      index: true,
    },
    authMethods: {
      type: [String],
      enum: ['google', 'otp'],
      default: [],
    },
    profileImage: {
      type: String,
      default: '',
    },
    shippingAddress: {
      type: shippingAddressSchema,
      default: () => ({}),
    },
    otp: {
      type: otpStateSchema,
      default: undefined,
    },
    pendingPhoneLink: {
      type: pendingPhoneLinkSchema,
      default: undefined,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
