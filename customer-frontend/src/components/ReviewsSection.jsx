import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Star, MessageSquarePlus, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BunnyMark, BunnySilhouette } from './RabbitBrand';

export default function ReviewsSection() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { isAuthenticated } = useAuth();

  const loadReviews = async () => {
    try {
      const { data } = await api.get('/reviews?limit=6');
      setReviews(data.reviews || []);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error('Please write a short note about your craft experience.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/reviews', { rating, comment });
      toast.success('Thank you for sharing your Bloom review!');
      setComment('');
      setRating(5);
      await loadReviews();
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="py-16 px-4 sm:px-6 lg:px-8 bg-white/55 border-y border-beige/60">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-rose mb-2">
              <BunnySilhouette className="w-3.5 h-3.5" />
              <span>Customer Stories</span>
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-cocoa">
              Loved by Craft & Gift Lovers
            </h2>
          </div>
          <p className="text-sm text-cocoa/75 max-w-md">
            Genuine reviews stored from our NS Craft Blooms customers.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 rounded-3xl bg-beige/40 animate-pulse" />
            ))}
          </div>
        ) : reviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.map((rev, idx) => (
              <motion.div
                key={rev._id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className="rounded-3xl bg-cream/70 border border-beige p-6 shadow-soft flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= rev.rating ? 'text-rose fill-rose' : 'text-beige'
                          }`}
                        />
                      ))}
                    </div>
                    <BunnyMark className="w-5 h-5" />
                  </div>
                  <p className="text-sm text-cocoa/85 leading-relaxed">"{rev.comment}"</p>
                </div>

                <div className="pt-3 border-t border-beige/60 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-cocoa">{rev.customerName}</p>
                    {rev.product?.name && (
                      <p className="text-cocoa/60">On {rev.product.name}</p>
                    )}
                  </div>
                  {rev.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified Buyer
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl bg-cream/80 border border-beige p-8 text-center">
            <BunnyMark className="w-10 h-10 mx-auto mb-2" />
            <p className="font-serif text-xl font-semibold text-cocoa">
              No reviews yet — be our very first!
            </p>
            <p className="text-sm text-cocoa/70 mt-1">
              Once customers review their handmade creations, their feedback appears right here.
            </p>
          </div>
        )}

        {/* Authenticated Review Submission Box */}
        {isAuthenticated && (
          <form
            onSubmit={handleSubmitReview}
            className="rounded-3xl bg-cream border border-beige p-6 shadow-soft max-w-2xl"
          >
            <h3 className="font-serif text-xl font-semibold text-cocoa flex items-center gap-2 mb-3">
              <MessageSquarePlus className="w-5 h-5 text-rose" />
              <span>Share Your Experience</span>
            </h3>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-medium text-cocoa/75">Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`w-5 h-5 transition-colors ${
                      star <= rating ? 'text-rose fill-rose' : 'text-beige'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tell others what you loved about your handmade craft..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-beige text-sm focus:outline-none focus:border-rose"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87] disabled:opacity-50"
              >
                {submitting ? 'Posting...' : 'Post Review'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
