import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: [true, 'Unique Product ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    stock: {
      type: Number,
      required: [true, 'Available stock is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    images: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one product image URL is required',
      },
    },
    cloudinaryPublicIds: {
      type: [String],
      default: [],
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isNewArrival: {
      type: Boolean,
      default: false,
      index: true,
    },
    material: {
      type: String,
      trim: true,
      default: 'Premium Soft Cotton & Acrylic Yarn',
    },
    dimensions: {
      type: String,
      trim: true,
      default: 'Handcrafted artisan sizing',
    },
    careInstructions: {
      type: String,
      trim: true,
      default: 'Gentle spot clean only; keep away from excessive heat.',
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', productId: 'text' });
productSchema.index({ isAvailable: 1, isNewArrival: -1, createdAt: -1 });

export default mongoose.model('Product', productSchema);
