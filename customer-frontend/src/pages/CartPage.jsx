import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { BunnySilhouette, EmptyBunnyIllustration } from '../components/RabbitBrand';
import toast from 'react-hot-toast';

export default function CartPage() {
  const {
    items,
    itemCount,
    subtotal,
    deliveryCharges,
    totalAmount,
    freeDeliveryThreshold,
    updateQuantity,
    removeItem,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleCheckout = () => {
    if (!isAuthenticated) {
      toast('Sign in to complete your handmade order.');
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  };

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyBunnyIllustration
          title="Your Basket Is Empty"
          subtitle="Explore our handcrafted crochet keychains, plushies, and floral blooms to fill your basket with love."
          action={
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-rose text-white text-sm font-semibold shadow-rose"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Browse Blooms</span>
            </Link>
          }
        />
      </div>
    );
  }

  const remainingForFreeShipping = Math.max(0, freeDeliveryThreshold - subtotal);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-rose">
          <BunnySilhouette className="w-3.5 h-3.5" />
          <span>Shopping Basket</span>
        </span>
        <h1 className="font-display text-4xl font-bold text-cocoa">
          Your Selected Blooms ({itemCount})
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items List */}
        <div className="lg:col-span-8 space-y-4">
          {items.map(({ product, quantity }) => (
            <div
              key={product._id}
              className="rounded-3xl bg-white border border-beige/80 p-4 sm:p-5 shadow-soft flex flex-col sm:flex-row gap-4 sm:items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <Link
                  to={`/product/${product._id}`}
                  className="w-24 h-24 rounded-2xl overflow-hidden bg-cream border border-beige shrink-0"
                >
                  <img
                    src={product.images?.[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="space-y-1">
                  <span className="text-[11px] font-mono text-cocoa/55">
                    ID: {product.productId}
                  </span>
                  <Link
                    to={`/product/${product._id}`}
                    className="block font-serif text-xl font-bold text-cocoa hover:text-rose"
                  >
                    {product.name}
                  </Link>
                  <p className="text-sm font-semibold text-rose">
                    ₹{Number(product.price).toLocaleString('en-IN')} each
                  </p>
                  <p className="text-xs text-cocoa/60">Available stock: {product.stock}</p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5 pt-2 sm:pt-0 border-t sm:border-t-0 border-beige/50">
                {/* Quantity Controls */}
                <div className="inline-flex items-center rounded-full bg-cream border border-beige p-1">
                  <button
                    type="button"
                    onClick={() => updateQuantity(product._id, quantity - 1)}
                    aria-label="Decrease quantity"
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-9 text-center font-bold text-sm">{quantity}</span>
                  <button
                    type="button"
                    disabled={quantity >= product.stock}
                    onClick={() => updateQuantity(product._id, quantity + 1)}
                    aria-label="Increase quantity"
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right min-w-[80px]">
                  <p className="font-display text-xl font-bold text-cocoa">
                    ₹{Number(product.price * quantity).toLocaleString('en-IN')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(product._id)}
                  aria-label={`Remove ${product.name}`}
                  className="p-2 rounded-full text-cocoa/55 hover:text-rose hover:bg-blush/40 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-4 rounded-3xl bg-white border border-beige p-6 shadow-card space-y-5 sticky top-28">
          <h2 className="font-serif text-2xl font-bold text-cocoa">Order Summary</h2>

          {freeDeliveryThreshold > 0 && (
            <div className="rounded-2xl bg-cream border border-beige/80 p-3.5 text-xs text-cocoa/80">
              {remainingForFreeShipping > 0 ? (
                <span>
                  Add <strong>₹{remainingForFreeShipping.toLocaleString('en-IN')}</strong> more to
                  unlock <strong>FREE handmade delivery</strong>!
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold">
                  Yay! Your order qualifies for FREE delivery.
                </span>
              )}
            </div>
          )}

          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-cocoa/80">
              <span>Subtotal ({itemCount} items)</span>
              <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-cocoa/80">
              <span>Delivery Charges</span>
              <span className="font-semibold">
                {deliveryCharges === 0 ? 'FREE' : `₹${deliveryCharges.toLocaleString('en-IN')}`}
              </span>
            </div>
            <div className="pt-3 border-t border-beige flex justify-between items-center">
              <span className="font-bold text-base text-cocoa">Total Amount</span>
              <span className="font-display text-3xl font-bold text-rose">
                ₹{totalAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCheckout}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-rose text-white font-semibold text-sm shadow-rose hover:bg-[#dc6c87] transition-all"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
