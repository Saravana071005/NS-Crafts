import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    method: {
      type: String,
      enum: ['MANUAL_UPI'],
      default: 'MANUAL_UPI',
    },
    upiIdUsed: {
      type: String,
      trim: true,
      default: '',
    },
    payeeNameUsed: {
      type: String,
      trim: true,
      default: '',
    },
    utrNumber: {
      type: String,
      trim: true,
      default: '',
    },
    payerNote: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending Payment', 'Payment Submitted', 'Payment Verified', 'Payment Failed'],
      default: 'Pending Payment',
      index: true,
    },
    submittedAt: {
      type: Date,
    },
    verifiedAt: {
      type: Date,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
    },
    verificationNote: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', paymentSchema);
