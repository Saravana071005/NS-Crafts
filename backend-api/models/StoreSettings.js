import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default',
    },
    payeeName: {
      type: String,
      trim: true,
      default: '',
    },
    upiId: {
      type: String,
      trim: true,
      default: '',
    },
    qrImageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    qrCloudinaryPublicId: {
      type: String,
      trim: true,
      default: '',
    },
    deliveryCharge: {
      type: Number,
      min: 0,
      default: 60,
    },
    freeDeliveryThreshold: {
      type: Number,
      min: 0,
      default: 999,
    },
  },
  { timestamps: true }
);

export default mongoose.model('StoreSettings', storeSettingsSchema);
