import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractErrorMessage } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { BunnyMark, BunnySilhouette, EmptyBunnyIllustration } from '../components/RabbitBrand';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/products/${id}`);
      setProduct(data.product);
      setReviews(data.reviews || []);
      setActiveImageIdx(0);
      setQuantity(1);
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-10 animate-pulse">
        <div className="aspect-square rounded-3xl bg-beige/40" />
        <div className="space-y-4">
          <div className="h-10 bg-beige/40 rounded-xl w-2/3" />
          <div className="h-6 bg-beige/40 rounded-xl w-1/3" />
          <div className="h-28 bg-beige/40 rounded-2xl w-full" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyBunnyIllustration
          title="Bloom Not Found"
          subtitle="This handmade creation may have been retired or the link is incorrect."
          action={
            <Link
              to="/shop"
              className="px-6 py-2.5 rounded-full bg-rose text-white text-sm font-semibold shadow-rose"
            >
              Back to Shop
            </Link>
          }
        />
      </div>
    );
  }

  const isInStock = product.isAvailable && product.stock > 0;
  const maxQty = Math.max(1, product.stock);
  const totalPrice = product.price * quantity;

  const adjustQty = (delta) => {
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next > maxQty) {
        toast.error(`Maximum available stock is ${product.stock}.`);
        return maxQty;
      }
      return next;
    });
  };

  const handleBuyNow = () => {
    if (!isInStock) return;
    const buyNowPayload = {
      mode: 'buy_now',
      items: [
        {
          product,
          quantity,
          lineTotal: product.price * quantity,
        },
      ],
    };

    if (!isAuthenticated) {
      sessionStorage.setItem('nscb_pending_buy_now', JSON.stringify(buyNowPayload));
      toast('Please sign in to proceed with checkout.');
      navigate('/login', { state: { from: '/checkout?mode=buy_now' } });
      return;
    }

    sessionStorage.setItem('nscb_pending_buy_now', JSON.stringify(buyNowPayload));
    navigate('/checkout?mode=buy_now');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        productId: product._id,
        rating: reviewRating,
        comment: reviewComment,
      });
      toast.success('Review published!');
      setReviewComment('');
      await fetchProduct();
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14"
    >
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm font-semibold text-cocoa/75 hover:text-rose transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Handmade Catalogue</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <motion.div
            whileHover={{ scale: 1.01 }}
            className="relative aspect-[4/4.2] rounded-[36px] overflow-hidden bg-white border-4 border-white shadow-card"
          >
            <img
              src={product.images?.[activeImageIdx] || product.images?.[0]}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.isNewArrival && (
              <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose text-white text-xs font-bold uppercase tracking-wider shadow">
                <BunnyMark className="w-4 h-4" stroke="#FFFFFF" fill="#F8D9DF" />
                New Arrival
              </span>
            )}
          </motion.div>

          {product.images?.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 transition-all shrink-0 ${
                    idx === activeImageIdx
                      ? 'border-rose ring-2 ring-blush'
                      : 'border-beige opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Details & Order Controls */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {product.category?.name && (
                <span className="px-3 py-1 rounded-full bg-blush/60 text-cocoa font-semibold">
                  {product.category.name}
                </span>
              )}
              <span className="px-3 py-1 rounded-full bg-white border border-beige font-mono text-cocoa/75">
                ID: {product.productId}
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold text-cocoa leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-4">
              <span className="font-display text-3xl font-bold text-rose">
                ₹{Number(product.price).toLocaleString('en-IN')}
              </span>
              <span
                className={`px-3.5 py-1 rounded-full text-xs font-semibold ${
                  isInStock
                    ? product.stock <= 3
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose/15 text-rose border border-rose/30'
                }`}
              >
                {isInStock
                  ? product.stock <= 3
                    ? `Hurry — Only ${product.stock} left in stock!`
                    : `In Stock (${product.stock} available)`
                  : 'Currently Out of Stock'}
              </span>
            </div>
          </div>

          <p className="text-base text-cocoa/80 leading-relaxed whitespace-pre-line">
            {product.description}
          </p>

          {/* Craft Specifications (Rabbit-bulleted) */}
          <div className="rounded-3xl bg-white/85 border border-beige p-5 space-y-2.5 shadow-soft">
            <h3 className="font-serif text-lg font-bold text-cocoa flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-rose" />
              <span>Craft Details</span>
            </h3>
            <div className="space-y-2 text-sm text-cocoa/80">
              <p className="flex items-center gap-2.5">
                <BunnySilhouette className="w-3.5 h-3.5 shrink-0" />
                <span><strong>Material:</strong> {product.material || 'Premium Soft Cotton & Acrylic Yarn'}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <BunnySilhouette className="w-3.5 h-3.5 shrink-0" />
                <span><strong>Dimensions:</strong> {product.dimensions || 'Handcrafted artisan sizing'}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <BunnySilhouette className="w-3.5 h-3.5 shrink-0" />
                <span><strong>Care:</strong> {product.careInstructions || 'Gentle spot clean only'}</span>
              </p>
            </div>
          </div>

          {/* Quantity & Live Total Price */}
          <div className="rounded-3xl bg-white border border-beige p-6 shadow-card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-cocoa/60 mb-1.5">
                  Select Quantity
                </label>
                <div className="inline-flex items-center rounded-full bg-cream border border-beige p-1">
                  <button
                    type="button"
                    disabled={!isInStock || quantity <= 1}
                    onClick={() => adjustQty(-1)}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-cocoa hover:bg-white disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-bold text-base text-cocoa">
                    {isInStock ? quantity : 0}
                  </span>
                  <button
                    type="button"
                    disabled={!isInStock || quantity >= maxQty}
                    onClick={() => adjustQty(1)}
                    aria-label="Increase quantity"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-cocoa hover:bg-white disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-right">
                <span className="block text-xs font-bold uppercase tracking-wider text-cocoa/60">
                  Total Price
                </span>
                <span className="font-display text-3xl font-bold text-cocoa">
                  ₹{Number(isInStock ? totalPrice : product.price).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!isInStock}
                onClick={() => addItem(product, quantity)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-cream border-2 border-rose text-rose font-semibold text-sm hover:bg-blush/40 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                disabled={!isInStock}
                onClick={handleBuyNow}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-rose text-white font-semibold text-sm shadow-rose hover:bg-[#dc6c87] disabled:opacity-45 disabled:cursor-not-allowed transition-all"
              >
                <Zap className="w-4 h-4" />
                <span>Buy Now</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews */}
      <div className="pt-8 border-t border-beige/70 space-y-6">
        <h2 className="font-display text-3xl font-bold text-cocoa">
          Reviews for {product.name}
        </h2>

        {reviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div key={rev._id} className="rounded-2xl bg-white border border-beige p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-cocoa">{rev.customerName}</span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'text-rose fill-rose' : 'text-beige'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-cocoa/80">{rev.comment}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-cocoa/65">No reviews for this bloom yet.</p>
        )}

        {isAuthenticated && (
          <form
            onSubmit={handleReviewSubmit}
            className="rounded-2xl bg-white border border-beige p-5 max-w-xl space-y-3"
          >
            <p className="text-sm font-semibold text-cocoa">Write a review for this product</p>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} type="button" onClick={() => setReviewRating(s)}>
                  <Star
                    className={`w-5 h-5 ${
                      s <= reviewRating ? 'text-rose fill-rose' : 'text-beige'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share how it looks & feels..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-cream/70 border border-beige text-sm focus:outline-none focus:border-rose"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-4 py-2 rounded-xl bg-rose text-white text-sm font-semibold"
              >
                {submittingReview ? 'Saving...' : 'Submit'}
              </button>
            </div>
          </form>
        )}
      </div>
    </motion.div>
  );
}
