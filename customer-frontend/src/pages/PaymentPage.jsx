import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  QrCode,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractErrorMessage, resolveBackendAssetUrl } from '../services/api';
import { BunnyMark, BunnySilhouette, EmptyBunnyIllustration } from '../components/RabbitBrand';

const PAYMENT_STATUS_STYLE = {
  'Pending Payment': 'bg-amber-50 text-amber-800 border-amber-200',
  'Payment Submitted': 'bg-sky-50 text-sky-800 border-sky-200',
  'Payment Verified': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Payment Failed': 'bg-rose/15 text-rose border-rose/30',
};

export default function PaymentPage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  const [utrNumber, setUtrNumber] = useState('');
  const [payerNote, setPayerNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadPaymentData = async () => {
    setLoading(true);
    try {
      const [orderRes, configRes] = await Promise.all([
        api.get(`/orders/${orderId}`),
        api.get('/payments/config'),
      ]);
      setOrder(orderRes.data.order);
      setPaymentConfig(configRes.data);
      if (orderRes.data.order?.payment?.utrNumber) {
        setUtrNumber(orderRes.data.order.payment.utrNumber);
      }
      if (orderRes.data.order?.payment?.payerNote) {
        setPayerNote(orderRes.data.order.payment.payerNote);
      }
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPaymentData();
  }, [orderId]);

  // Configurable via backend settings or environment overrides (never hardcoded in component)
  const effectiveUpiId =
    paymentConfig?.upiId || import.meta.env.VITE_UPI_ID || '';
  const effectivePayeeName =
    paymentConfig?.payeeName || import.meta.env.VITE_UPI_PAYEE_NAME || '';
  const effectiveQrUrl = resolveBackendAssetUrl(
    import.meta.env.VITE_UPI_QR_IMAGE_URL || paymentConfig?.qrImageUrl || ''
  );

  const handleCopyUpi = async () => {
    if (!effectiveUpiId) return;
    try {
      await navigator.clipboard.writeText(effectiveUpiId);
      setCopied(true);
      toast.success('UPI ID copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy automatically. Please select and copy the UPI ID.');
    }
  };

  const handleConfirmSubmission = async (e) => {
    e.preventDefault();
    if (!utrNumber.trim() || utrNumber.trim().length < 6) {
      toast.error('Please enter your UPI Transaction ID / UTR reference (min 6 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post(`/payments/${order._id}/submit`, {
        utrNumber: utrNumber.trim(),
        payerNote: payerNote.trim(),
      });
      setOrder(data.order);
      toast.success(data.message);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14 space-y-6 animate-pulse">
        <div className="h-12 bg-beige/40 rounded-2xl w-1/2 mx-auto" />
        <div className="h-96 bg-beige/40 rounded-3xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyBunnyIllustration
          title="Order Not Found"
          subtitle="We could not locate this order under your account."
          action={
            <Link
              to="/orders"
              className="px-6 py-2.5 rounded-full bg-rose text-white text-sm font-semibold shadow-rose"
            >
              View My Orders
            </Link>
          }
        />
      </div>
    );
  }

  const paymentStatus = order.paymentStatus || 'Pending Payment';
  const isVerified = paymentStatus === 'Payment Verified';
  const isSubmitted = paymentStatus === 'Payment Submitted';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8"
    >
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blush/70 text-xs font-bold uppercase tracking-[0.2em] text-cocoa">
          <BunnySilhouette className="w-3.5 h-3.5" />
          <span>Manual UPI Payment</span>
        </span>
        <h1 className="font-display text-4xl font-bold text-cocoa">
          Complete Your Payment
        </h1>
        <p className="text-sm text-cocoa/75">
          Order <strong className="font-mono">{order.orderNumber}</strong>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Configured QR Code + UPI ID */}
        <div className="lg:col-span-6 rounded-[36px] bg-white border border-beige p-6 sm:p-8 shadow-card flex flex-col items-center text-center space-y-5">
          <div className="w-full flex items-center justify-between border-b border-beige/70 pb-4">
            <div className="text-left">
              <span className="text-[11px] uppercase tracking-wider text-cocoa/55 block">
                Final Payable Amount
              </span>
              <span className="font-display text-3xl font-bold text-rose">
                ₹{Number(order.totalAmount).toLocaleString('en-IN')}
              </span>
            </div>
            <span
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                PAYMENT_STATUS_STYLE[paymentStatus] || 'bg-cream text-cocoa'
              }`}
            >
              {paymentStatus}
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-sm font-semibold text-cocoa flex items-center justify-center gap-1.5">
              <QrCode className="w-4 h-4 text-rose" />
              <span>Scan and Pay with any UPI App</span>
            </p>
            <p className="text-xs text-cocoa/65">GPay, PhonePe, Paytm, BHIM, or any bank UPI app</p>
          </div>

          {effectiveQrUrl ? (
            <div className="p-3 rounded-3xl bg-cream border-2 border-beige shadow-inner max-w-[300px] w-full">
              <img
                src={effectiveQrUrl}
                alt={`UPI Payment QR Code${effectivePayeeName ? ` for ${effectivePayeeName}` : ''}`}
                className="w-full h-auto rounded-2xl object-contain"
              />
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-cream border border-beige text-xs text-cocoa/75">
              UPI QR image has not been configured yet by the store administrator.
            </div>
          )}

          {/* Payee & Copy UPI ID */}
          <div className="w-full rounded-2xl bg-cream/80 border border-beige p-4 space-y-3">
            {effectivePayeeName && (
              <p className="text-xs text-cocoa/70">
                Payee Name: <strong className="text-cocoa">{effectivePayeeName}</strong>
              </p>
            )}
            {effectiveUpiId ? (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-white rounded-xl border border-beige px-3.5 py-2.5">
                <span className="font-mono text-sm font-semibold text-cocoa break-all">
                  {effectiveUpiId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose text-white text-xs font-semibold shrink-0 hover:bg-[#dc6c87] transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy UPI ID'}</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-rose font-medium">
                UPI ID is not configured in environment or admin settings yet.
              </p>
            )}
          </div>
        </div>

        {/* Right: Instructions & Payment Submission Form */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-3xl bg-white border border-beige p-6 shadow-soft space-y-4">
            <h2 className="font-serif text-2xl font-bold text-cocoa flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-rose" />
              <span>Payment Instructions</span>
            </h2>
            <ol className="space-y-3 text-sm text-cocoa/80 list-decimal list-inside">
              <li>
                Open GPay, PhonePe, Paytm, or any UPI app and scan the QR code (or copy the UPI ID).
              </li>
              <li>
                Pay the exact payable amount of{' '}
                <strong className="text-cocoa">
                  ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                </strong>
                .
              </li>
              <li>
                Copy your 12-digit <strong>UPI Reference / UTR Number</strong> from your payment
                receipt.
              </li>
              <li>
                Enter the UTR number below and click <strong>Confirm Payment Submission</strong>.
              </li>
            </ol>

            <div className="rounded-2xl bg-blush/35 border border-rose/25 p-3.5 text-xs text-cocoa/85 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose shrink-0 mt-0.5" />
              <span>
                Note: Submitting marks your payment as <strong>Payment Submitted</strong>. Our team
                manually verifies the UPI credit before updating status to{' '}
                <strong>Payment Verified</strong>.
              </span>
            </div>
          </div>

          {isVerified ? (
            <div className="rounded-3xl bg-emerald-50 border border-emerald-200 p-6 space-y-3 text-emerald-900">
              <div className="flex items-center gap-2 font-serif text-2xl font-bold">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                <span>Payment Verified!</span>
              </div>
              <p className="text-sm">
                Thank you! Our team has verified your UPI payment. Your handmade order status is{' '}
                <strong>{order.orderStatus}</strong>.
              </p>
              <Link
                to="/orders"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-700 text-white text-xs font-semibold"
              >
                Track Order Progress
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleConfirmSubmission}
              className="rounded-3xl bg-white border border-beige p-6 shadow-card space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl font-bold text-cocoa">
                  {isSubmitted ? 'Submitted for Verification' : 'Submit Payment Details'}
                </h3>
                <BunnyMark className="w-6 h-6" />
              </div>

              {isSubmitted && (
                <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 text-xs text-sky-900 flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Awaiting Admin Verification</p>
                    <p className="mt-0.5">
                      Your UTR reference (<strong className="font-mono">{order.payment?.utrNumber}</strong>) has been received. You may update it below if needed.
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">
                  UPI Transaction ID / UTR Reference Number *
                </label>
                <input
                  type="text"
                  required
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="e.g., 432198765432"
                  className="w-full px-4 py-3 rounded-xl bg-cream/60 border border-beige text-sm font-mono focus:outline-none focus:border-rose"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-cocoa mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={payerNote}
                  onChange={(e) => setPayerNote(e.target.value)}
                  placeholder="e.g., Paid via Google Pay / gift message"
                  className="w-full px-4 py-3 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-full bg-rose text-white font-semibold text-sm shadow-rose hover:bg-[#dc6c87] disabled:opacity-50 transition-all"
              >
                {submitting
                  ? 'Submitting...'
                  : isSubmitted
                  ? 'Update Submitted Payment Reference'
                  : 'Confirm Payment Submission'}
              </button>

              <Link
                to="/orders"
                className="block text-center text-xs font-semibold text-cocoa/70 hover:text-rose"
              >
                View All My Orders
              </Link>
            </form>
          )}
        </div>
      </div>
    </motion.div>
  );
}
