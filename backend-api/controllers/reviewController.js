import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { AppError } from '../middleware/errorHandler.js';

export async function listReviews(req, res, next) {
  try {
    const { productId, limit = 12 } = req.query;
    const filter = {};
    if (productId) {
      filter.product = productId;
    }

    const reviews = await Review.find(filter)
      .populate('product', 'name productId images')
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 12, 50))
      .lean();

    res.json({ reviews });
  } catch (error) {
    next(error);
  }
}

export async function createReview(req, res, next) {
  try {
    const { productId, rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!numericRating || numericRating < 1 || numericRating > 5) {
      throw new AppError('Rating must be between 1 and 5.', 400);
    }
    if (!comment || !String(comment).trim()) {
      throw new AppError('Review comment is required.', 400);
    }

    let product = null;
    if (productId) {
      product = await Product.findById(productId);
      if (!product) {
        throw new AppError('Product not found.', 404);
      }
    }

    const verifiedOrder = product
      ? await Order.exists({
          user: req.user._id,
          'items.product': product._id,
          paymentStatus: 'Payment Verified',
        })
      : await Order.exists({ user: req.user._id, paymentStatus: 'Payment Verified' });

    const review = await Review.create({
      ...(product ? { product: product._id } : {}),
      user: req.user._id,
      customerName: req.user.fullName || 'Bloom Lover',
      rating: numericRating,
      comment: String(comment).trim(),
      isVerifiedPurchase: Boolean(verifiedOrder),
    });

    const populated = await Review.findById(review._id)
      .populate('product', 'name productId images')
      .lean();

    res.status(201).json({
      message: 'Thank you for sharing your review!',
      review: populated,
    });
  } catch (error) {
    next(error);
  }
}
