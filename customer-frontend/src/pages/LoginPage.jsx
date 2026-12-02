import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { motion } from 'framer-motion';
import { Phone, KeyRound, UserPlus, Sparkles, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';
import { BunnyMark, BunnySilhouette } from '../components/RabbitBrand';

export default function LoginPage() {
  const { loginWithGoogle, sendOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || '/profile';

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const isGoogleConfigured =
    Boolean(googleClientId) && !googleClientId.startsWith('your_');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (mode === 'register' && !fullName.trim()) {
      toast.error('Please enter your full name to create an account.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await sendOtp(mobile, fullName);
      setOtpSent(true);
      toast.success(data.message || 'Verification OTP sent!');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await verifyOtp(mobile, otp, fullName);
      toast.success('Welcome to NS Craft Blooms!');
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      await loginWithGoogle(credentialResponse.credential);
      toast.success('Signed in with Google!');
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-xl mx-auto px-4 py-14"
    >
      <div className="rounded-[36px] bg-white border border-beige p-7 sm:p-10 shadow-card space-y-7">
        <div className="text-center space-y-2">
          <BunnyMark className="w-12 h-12 mx-auto" />
          <h1 className="font-display text-4xl font-bold text-cocoa">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="text-sm text-cocoa/75 flex items-center justify-center gap-1.5">
            <span>Sign in securely with Google or Mobile OTP</span>
            <BunnySilhouette className="w-3.5 h-3.5" />
          </p>
        </div>

        {/* Sign In / Create Account Switcher */}
        <div className="grid grid-cols-2 rounded-full bg-cream p-1 border border-beige">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setOtpSent(false);
            }}
            className={`py-2 rounded-full text-xs font-bold transition-all ${
              mode === 'login' ? 'bg-rose text-white shadow' : 'text-cocoa/75'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setOtpSent(false);
            }}
            className={`py-2 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              mode === 'register' ? 'bg-rose text-white shadow' : 'text-cocoa/75'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Create Account
          </button>
        </div>

        {/* Option 1: Google OAuth Sign-In */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-cocoa/60 text-center">
            Option 1 — Google Account
          </p>
          {isGoogleConfigured ? (
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => toast.error('Google Sign-In failed. Please try again.')}
                shape="pill"
                size="large"
                text={mode === 'register' ? 'signup_with' : 'continue_with'}
              />
            </div>
          ) : (
            <div className="rounded-2xl bg-cream border border-beige p-3.5 text-xs text-cocoa/80 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose shrink-0 mt-0.5" />
              <span>
                Google OAuth Client ID is not configured yet. Add{' '}
                <code className="font-mono bg-white px-1 rounded">VITE_GOOGLE_CLIENT_ID</code> in{' '}
                <code className="font-mono">customer-frontend/.env</code> and{' '}
                <code className="font-mono bg-white px-1 rounded">GOOGLE_CLIENT_ID</code> in{' '}
                <code className="font-mono">backend-api/.env</code>.
              </span>
            </div>
          )}
        </div>

        <div className="relative flex items-center justify-center">
          <span className="border-t border-beige w-full" />
          <span className="px-3 bg-white text-[11px] font-bold uppercase tracking-widest text-cocoa/50 whitespace-nowrap">
            OR
          </span>
          <span className="border-t border-beige w-full" />
        </div>

        {/* Option 2: Mobile OTP Authentication */}
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-cocoa/60 text-center">
            Option 2 — Mobile Number OTP
          </p>

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-cocoa mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-3 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-rose absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98765 43210 or 10-digit number"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-rose text-white font-semibold text-sm shadow-rose hover:bg-[#dc6c87] disabled:opacity-50 transition-all"
              >
                {submitting ? 'Sending OTP...' : 'Send Verification OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-2xl bg-blush/35 border border-rose/20 p-3 text-xs text-cocoa flex items-center justify-between">
                <span>OTP sent to <strong>{mobile}</strong></span>
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="text-rose font-semibold hover:underline"
                >
                  Change
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">
                  6-Digit Verification Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-rose absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-cream/60 border border-beige text-sm tracking-[0.25em] font-mono focus:outline-none focus:border-rose"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-rose text-white font-semibold text-sm shadow-rose hover:bg-[#dc6c87] disabled:opacity-50 transition-all"
              >
                {submitting ? 'Verifying...' : 'Verify & Continue'}
              </button>
            </form>
          )}
        </div>

        <p className="text-[11px] text-center text-cocoa/60 flex items-center justify-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-rose" />
          <span>Used both methods before? You can safely link Google & Mobile inside My Profile.</span>
        </p>
      </div>
    </motion.div>
  );
}
