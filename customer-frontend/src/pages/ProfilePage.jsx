import React, { useEffect, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { motion } from 'framer-motion';
import { CheckCircle2, Link2, MapPin, Phone, User as UserIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';
import { BunnyMark, BunnySilhouette } from '../components/RabbitBrand';

export default function ProfilePage() {
  const {
    user,
    updateProfile,
    sendPhoneLinkOtp,
    verifyPhoneLinkOtp,
    linkGoogle,
  } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [shippingAddress, setShippingAddress] = useState({
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    landmark: '',
  });
  const [saving, setSaving] = useState(false);

  // Mobile account linking state
  const [linkMobile, setLinkMobile] = useState('');
  const [linkOtp, setLinkOtp] = useState('');
  const [linkOtpSent, setLinkOtpSent] = useState(false);
  const [linkingPhone, setLinkingPhone] = useState(false);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const isGoogleConfigured =
    Boolean(googleClientId) && !googleClientId.startsWith('your_');

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setEmail(user.email || '');
      setProfileImage(user.profileImage || '');
      setShippingAddress({
        fullName: user.shippingAddress?.fullName || user.fullName || '',
        phone: user.shippingAddress?.phone || user.mobile || '',
        addressLine1: user.shippingAddress?.addressLine1 || '',
        addressLine2: user.shippingAddress?.addressLine2 || '',
        city: user.shippingAddress?.city || '',
        state: user.shippingAddress?.state || '',
        pincode: user.shippingAddress?.pincode || '',
        landmark: user.shippingAddress?.landmark || '',
      });
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ fullName, email, profileImage, shippingAddress });
      toast.success('Profile & shipping address saved!');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleSendLinkOtp = async (e) => {
    e.preventDefault();
    setLinkingPhone(true);
    try {
      const res = await sendPhoneLinkOtp(linkMobile);
      setLinkOtpSent(true);
      toast.success(res.message || 'Verification OTP sent!');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setLinkingPhone(false);
    }
  };

  const handleVerifyLinkOtp = async (e) => {
    e.preventDefault();
    setLinkingPhone(true);
    try {
      await verifyPhoneLinkOtp(linkMobile, linkOtp);
      setLinkOtpSent(false);
      setLinkMobile('');
      setLinkOtp('');
      toast.success('Mobile number linked to your account!');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setLinkingPhone(false);
    }
  };

  const hasGoogle = user?.authMethods?.includes('google');
  const hasOtp = user?.authMethods?.includes('otp');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8"
    >
      {/* Header Card */}
      <div className="rounded-[36px] bg-white border border-beige p-6 sm:p-8 shadow-soft flex flex-col sm:flex-row items-center gap-6 justify-between">
        <div className="flex items-center gap-5">
          {user?.profileImage ? (
            <img
              src={user.profileImage}
              alt={user.fullName}
              className="w-20 h-20 rounded-full object-cover border-2 border-blush shadow"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-blush/60 border-2 border-rose/30 flex items-center justify-center">
              <BunnyMark className="w-11 h-11" />
            </div>
          )}
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-rose font-semibold">
              <BunnySilhouette className="w-3 h-3" />
              {user?.customerId}
            </span>
            <h1 className="font-display text-3xl font-bold text-cocoa">{user?.fullName}</h1>
            <p className="text-xs text-cocoa/65">
              Member since{' '}
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN') : '—'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              hasGoogle
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-cream text-cocoa/60 border-beige'
            }`}
          >
            {hasGoogle ? 'Google Linked' : 'Google Not Linked'}
          </span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              hasOtp
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-cream text-cocoa/60 border-beige'
            }`}
          >
            {hasOtp ? `Mobile: ${user?.mobile}` : 'Mobile Not Linked'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Profile & Address Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-3xl bg-white border border-beige p-6 shadow-soft space-y-5"
        >
          <h2 className="font-serif text-2xl font-bold text-cocoa flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-rose" />
            <span>Personal & Shipping Details</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Email</label>
              <input
                type="email"
                value={email}
                disabled={hasGoogle}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm disabled:opacity-70 focus:outline-none focus:border-rose"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-beige/60 space-y-4">
            <h3 className="font-serif text-xl font-semibold text-cocoa flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose" />
              <span>Saved Shipping Address</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Recipient Name"
                value={shippingAddress.fullName}
                onChange={(e) =>
                  setShippingAddress((p) => ({ ...p, fullName: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
              <input
                type="tel"
                placeholder="Delivery Phone"
                value={shippingAddress.phone}
                onChange={(e) => setShippingAddress((p) => ({ ...p, phone: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
            </div>

            <input
              type="text"
              placeholder="Address Line 1"
              value={shippingAddress.addressLine1}
              onChange={(e) =>
                setShippingAddress((p) => ({ ...p, addressLine1: e.target.value }))
              }
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
            />
            <input
              type="text"
              placeholder="Address Line 2 (optional)"
              value={shippingAddress.addressLine2}
              onChange={(e) =>
                setShippingAddress((p) => ({ ...p, addressLine2: e.target.value }))
              }
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="City"
                value={shippingAddress.city}
                onChange={(e) => setShippingAddress((p) => ({ ...p, city: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
              <input
                type="text"
                placeholder="State"
                value={shippingAddress.state}
                onChange={(e) => setShippingAddress((p) => ({ ...p, state: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
              <input
                type="text"
                placeholder="Pincode"
                value={shippingAddress.pincode}
                onChange={(e) => setShippingAddress((p) => ({ ...p, pincode: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-7 py-3 rounded-full bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87] disabled:opacity-50"
          >
            {saving ? 'Saving Changes...' : 'Save Profile & Address'}
          </button>
        </form>

        {/* Safe Account Linking Card */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-beige p-6 shadow-soft space-y-5">
          <h2 className="font-serif text-2xl font-bold text-cocoa flex items-center gap-2">
            <Link2 className="w-5 h-5 text-rose" />
            <span>Account Linking</span>
          </h2>
          <p className="text-xs text-cocoa/75 leading-relaxed">
            Safely connect both your Google Account and verified Mobile Number so all your orders and
            basket stay together.
          </p>

          {/* Link Mobile via OTP */}
          <div className="rounded-2xl bg-cream/75 border border-beige p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-cocoa flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-rose" />
                Mobile Number
              </span>
              {hasOtp && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Linked
                </span>
              )}
            </div>

            {!hasOtp ? (
              !linkOtpSent ? (
                <form onSubmit={handleSendLinkOtp} className="space-y-2.5">
                  <input
                    type="tel"
                    required
                    value={linkMobile}
                    onChange={(e) => setLinkMobile(e.target.value)}
                    placeholder="Enter mobile number to verify"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-beige text-sm focus:outline-none focus:border-rose"
                  />
                  <button
                    type="submit"
                    disabled={linkingPhone}
                    className="w-full py-2 rounded-full bg-rose text-white text-xs font-semibold"
                  >
                    {linkingPhone ? 'Sending OTP...' : 'Send Link OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyLinkOtp} className="space-y-2.5">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={linkOtp}
                    onChange={(e) => setLinkOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-beige text-sm font-mono focus:outline-none focus:border-rose"
                  />
                  <button
                    type="submit"
                    disabled={linkingPhone}
                    className="w-full py-2 rounded-full bg-rose text-white text-xs font-semibold"
                  >
                    {linkingPhone ? 'Verifying...' : 'Verify & Link Mobile'}
                  </button>
                </form>
              )
            ) : (
              <p className="text-xs text-cocoa/75">Linked number: {user?.mobile}</p>
            )}
          </div>

          {/* Link Google */}
          <div className="rounded-2xl bg-cream/75 border border-beige p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-cocoa">Google Account</span>
              {hasGoogle && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Linked
                </span>
              )}
            </div>

            {hasGoogle ? (
              <p className="text-xs text-cocoa/75">Linked email: {user?.email}</p>
            ) : isGoogleConfigured ? (
              <GoogleLogin
                onSuccess={async (res) => {
                  try {
                    await linkGoogle(res.credential);
                    toast.success('Google account linked!');
                  } catch (err) {
                    toast.error(extractErrorMessage(err));
                  }
                }}
                onError={() => toast.error('Google linking cancelled.')}
                shape="pill"
                size="medium"
              />
            ) : (
              <p className="text-xs text-cocoa/65">
                Configure <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> to enable Google
                linking.
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
