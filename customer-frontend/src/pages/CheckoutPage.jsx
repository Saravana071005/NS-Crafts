import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, ShoppingBag, ShieldCheck, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { BunnySilhouette, EmptyBunnyIllustration } from '../components/RabbitBrand';

export default function CheckoutPage() {
  const { user, refreshUser } = useAuth();
  const { items: cartItems, refreshCart, freeDeliveryThreshold } = useCart();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const isBuyNow = searchParams.get('mode') === 'buy_now';

  const [buyNowData, setBuyNowData] = useState(null);
  const [pricingConfig, setPricingConfig] = useState({
    deliveryCharge: 60,
    freeDeliveryThreshold: 999,
  });

  const [address, setAddress] = useState({
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    landmark: '',
  });
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    api
      .get('/payments/config')
      .then(({ data }) => {
        setPricingConfig({
          deliveryCharge: Number(data.deliveryCharge ?? 60),
          freeDeliveryThreshold: Number(data.freeDeliveryThreshold ?? 999),
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isBuyNow) {
      const saved = sessionStorage.getItem('nscb_pending_buy_now');
      if (saved) {
        try {
          setBuyNowData(JSON.parse(saved));
        } catch {
          setBuyNowData(null);
        }
      }
    }
  }, [isBuyNow, location.search]);

  useEffect(() => {
    if (user) {
      setAddress((prev) => ({
        fullName: user.shippingAddress?.fullName || user.fullName || prev.fullName,
        phone: user.shippingAddress?.phone || user.mobile || prev.phone,
        addressLine1: user.shippingAddress?.addressLine1 || prev.addressLine1,
        addressLine2: user.shippingAddress?.addressLine2 || prev.addressLine2,
        city: user.shippingAddress?.city || prev.city,
        state: user.shippingAddress?.state || prev.state,
        pincode: user.shippingAddress?.pincode || prev.pincode,
        landmark: user.shippingAddress?.landmark || prev.landmark,
      }));
    }
  }, [user]);

  const checkoutItems = isBuyNow ? buyNowData?.items || [] : cartItems;

  const subtotal = checkoutItems.reduce(
    (sum, item) => sum + Number(item.product.price) * Number(item.quantity),
    0
  );
  const threshold = pricingConfig.freeDeliveryThreshold ?? freeDeliveryThreshold;
  const deliveryCharges =
    subtotal === 0 || (threshold > 0 && subtotal >= threshold)
      ? 0
      : pricingConfig.deliveryCharge;
  const finalAmount = subtotal + deliveryCharges;

  const handleFieldChange = (field, value) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
  };

  const handleBuyNowOrder = async (e) => {
    e.preventDefault();
    if (checkoutItems.length === 0) return;

    setPlacingOrder(true);
    try {
      const payload = {
        mode: isBuyNow ? 'buy_now' : 'cart',
        items: isBuyNow
          ? checkoutItems.map((i) => ({
              productId: i.product._id,
              quantity: i.quantity,
            }))
          : undefined,
        shippingAddress: address,
        saveAddressToProfile,
      };

      const { data } = await api.post('/orders', payload);
      if (isBuyNow) {
        sessionStorage.removeItem('nscb_pending_buy_now');
      } else {
        await refreshCart();
      }
      if (saveAddressToProfile) {
        await refreshUser();
      }
      toast.success('Order created! Proceed to complete UPI payment.');
      navigate(`/payment/${data.order._id}`, { replace: true });
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setPlacingOrder(false);
    }
  };

  if (checkoutItems.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyBunnyIllustration
          title="Nothing Ready for Checkout"
          subtitle="Select a handmade bloom or add products to your basket before checking out."
          action={
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-rose text-white text-sm font-semibold shadow-rose"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Go to Shop</span>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-rose">
          <BunnySilhouette className="w-3.5 h-3.5" />
          <span>Checkout</span>
        </span>
        <h1 className="font-display text-4xl font-bold text-cocoa">
          Confirm Your Order & Delivery
        </h1>
      </div>

      <form onSubmit={handleBuyNowOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Customer Details + Delivery Address */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl bg-white border border-beige p-6 shadow-soft space-y-3">
            <h2 className="font-serif text-2xl font-bold text-cocoa">Customer Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm bg-cream/70 rounded-2xl p-4 border border-beige/60">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-cocoa/55 block">Customer ID</span>
                <span className="font-mono font-semibold text-cocoa">{user?.customerId}</span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-cocoa/55 block">Name</span>
                <span className="font-semibold text-cocoa">{user?.fullName}</span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-cocoa/55 block">Contact</span>
                <span className="font-semibold text-cocoa truncate block">
                  {user?.mobile || user?.email || 'Registered'}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-beige p-6 shadow-soft space-y-4">
            <h2 className="font-serif text-2xl font-bold text-cocoa flex items-center gap-2">
              <MapPin className="w-5 h-5 text-rose" />
              <span>Delivery Address</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">Recipient Full Name *</label>
                <input
                  type="text"
                  required
                  value={address.fullName}
                  onChange={(e) => handleFieldChange('fullName', e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">Delivery Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={address.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Address Line 1 *</label>
              <input
                type="text"
                required
                placeholder="House / Flat No., Building, Street"
                value={address.addressLine1}
                onChange={(e) => handleFieldChange('addressLine1', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">Address Line 2</label>
                <input
                  type="text"
                  placeholder="Area, Colony (optional)"
                  value={address.addressLine2}
                  onChange={(e) => handleFieldChange('addressLine2', e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">Landmark</label>
                <input
                  type="text"
                  placeholder="Nearby landmark (optional)"
                  value={address.landmark}
                  onChange={(e) => handleFieldChange('landmark', e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={address.city}
                  onChange={(e) => handleFieldChange('city', e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={address.state}
                  onChange={(e) => handleFieldChange('state', e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">Pincode *</label>
                <input
                  type="text"
                  required
                  value={address.pincode}
                  onChange={(e) => handleFieldChange('pincode', e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-cocoa/80 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={saveAddressToProfile}
                onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                className="rounded accent-rose"
              />
              <span>Save this shipping address to my customer profile</span>
            </label>
          </div>
        </div>

        {/* Right: Ordered Products + Pricing + BUY NOW */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-beige p-6 shadow-card space-y-5 sticky top-28">
          <h2 className="font-serif text-2xl font-bold text-cocoa">Ordered Products</h2>

          <div className="divide-y divide-beige/60 max-h-80 overflow-y-auto pr-1">
            {checkoutItems.map(({ product, quantity }) => (
              <div key={product._id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={product.images?.[0]}
                    alt={product.name}
                    className="w-14 h-14 rounded-xl object-cover border border-beige shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-cocoa truncate">{product.name}</p>
                    <p className="text-xs text-cocoa/65">
                      ₹{Number(product.price).toLocaleString('en-IN')} × {quantity}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-sm text-cocoa shrink-0">
                  ₹{Number(product.price * quantity).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-beige space-y-2.5 text-sm">
            <div className="flex justify-between text-cocoa/80">
              <span>Subtotal</span>
              <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-cocoa/80">
              <span>Delivery Charges</span>
              <span className="font-semibold">
                {deliveryCharges === 0 ? 'FREE' : `₹${deliveryCharges.toLocaleString('en-IN')}`}
              </span>
            </div>
            <div className="pt-3 border-t border-beige flex justify-between items-center">
              <span className="font-bold text-base text-cocoa">Final Payable Amount</span>
              <span className="font-display text-3xl font-bold text-rose">
                ₹{finalAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placingOrder}
            className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 rounded-full bg-rose text-white font-bold text-base tracking-wide shadow-rose hover:bg-[#dc6c87] disabled:opacity-50 transition-all"
          >
            <Zap className="w-5 h-5" />
            <span>{placingOrder ? 'CREATING ORDER...' : 'BUY NOW'}</span>
          </button>

          <p className="text-[11px] text-center text-cocoa/65 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-rose" />
            <span>Next step: Complete payment securely via manual UPI QR</span>
          </p>
        </div>
      </form>
    </motion.div>
  );
}
