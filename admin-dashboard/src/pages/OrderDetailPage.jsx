import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, MapPin, ShieldCheck, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi, { extractErrorMessage } from '../services/adminApi';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const [verificationNote, setVerificationNote] = useState('');
  const [orderStatus, setOrderStatus] = useState('Pending');
  const [statusNote, setStatusNote] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.get(`/admin/orders/${id}`);
      setOrder(data.order);
      setOrderStatus(data.order.orderStatus);
      setVerificationNote(data.order.payment?.verificationNote || '');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const handlePaymentDecision = async (status) => {
    setSavingPayment(true);
    try {
      const { data } = await adminApi.put(`/admin/payments/${order._id}/verify`, {
        status,
        verificationNote,
      });
      setOrder(data.order);
      toast.success(data.message);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSavingPayment(false);
    }
  };

  const handleUpdateOrderStatus = async (e) => {
    e.preventDefault();
    setSavingStatus(true);
    try {
      const { data } = await adminApi.put(`/admin/orders/${order._id}/status`, {
        orderStatus,
        note: statusNote,
      });
      setOrder(data.order);
      setStatusNote('');
      toast.success(data.message);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSavingStatus(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-cocoa/60">Loading order details...</div>;
  }
  if (!order) {
    return <div className="p-10 text-center text-sm text-rose">Order not found.</div>;
  }

  return (
    <div className="space-y-6">
      <Link
        to="/orders"
        className="inline-flex items-center gap-2 text-xs font-semibold text-cocoa/70 hover:text-rose"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Orders</span>
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold text-cocoa">
            Order <span className="font-mono text-2xl">{order.orderNumber}</span>
          </h1>
          <p className="text-xs text-cocoa/65">
            Created {new Date(order.createdAt).toLocaleString('en-IN')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="px-3.5 py-1.5 rounded-full bg-white border border-beige text-xs font-bold">
            Order Status: {order.orderStatus}
          </span>
          <span className="px-3.5 py-1.5 rounded-full bg-blush/60 border border-rose/30 text-xs font-bold text-cocoa">
            Payment: {order.paymentStatus}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Items + Customer + Shipping */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl bg-white border border-beige p-6 shadow-soft space-y-4">
            <h2 className="font-serif text-2xl font-bold text-cocoa">Ordered Products</h2>
            <div className="divide-y divide-beige/60">
              {order.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-cover border border-beige"
                    />
                    <div>
                      <p className="font-semibold text-sm text-cocoa">{item.name}</p>
                      <p className="text-xs font-mono text-cocoa/60">
                        {item.productId} • Qty: {item.quantity} × ₹{item.price}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-sm">
                    ₹{Number(item.lineTotal).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-beige text-sm space-y-1.5">
              <div className="flex justify-between text-cocoa/75">
                <span>Subtotal</span>
                <span>₹{Number(order.subtotal).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-cocoa/75">
                <span>Delivery Charges</span>
                <span>₹{Number(order.deliveryCharges).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between font-bold text-lg text-rose pt-1">
                <span>Total Payable</span>
                <span>₹{Number(order.totalAmount).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-beige p-6 shadow-soft grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1.5 text-sm">
              <h3 className="font-serif text-xl font-bold text-cocoa">Customer Info</h3>
              <p className="font-semibold">{order.customerSnapshot?.fullName}</p>
              <p className="text-xs font-mono text-cocoa/65">{order.customerSnapshot?.customerId}</p>
              {order.customerSnapshot?.email && (
                <p className="text-xs text-cocoa/75">{order.customerSnapshot.email}</p>
              )}
              {order.customerSnapshot?.mobile && (
                <p className="text-xs text-cocoa/75">{order.customerSnapshot.mobile}</p>
              )}
            </div>

            <div className="space-y-1.5 text-sm">
              <h3 className="font-serif text-xl font-bold text-cocoa flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose" />
                <span>Shipping Address</span>
              </h3>
              <p className="font-semibold">{order.shippingAddress?.fullName}</p>
              <p className="text-xs text-cocoa/75">{order.shippingAddress?.phone}</p>
              <p className="text-xs text-cocoa/80 leading-relaxed">
                {order.shippingAddress?.addressLine1}
                {order.shippingAddress?.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ''}
                <br />
                {order.shippingAddress?.city}, {order.shippingAddress?.state} —{' '}
                {order.shippingAddress?.pincode}
                {order.shippingAddress?.landmark ? ` (${order.shippingAddress.landmark})` : ''}
              </p>
            </div>
          </div>

          {/* Order History Log */}
          <div className="rounded-3xl bg-white border border-beige p-6 shadow-soft space-y-4">
            <h3 className="font-serif text-2xl font-bold text-cocoa flex items-center gap-2">
              <Clock className="w-5 h-5 text-rose" />
              <span>Order & Payment Timeline</span>
            </h3>
            <div className="space-y-3">
              {(order.statusHistory || []).map((entry, idx) => (
                <div
                  key={`${entry.status}-${idx}`}
                  className="p-3 rounded-2xl bg-cream/70 border border-beige/70 text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-cocoa">{entry.status}</p>
                    <p className="text-cocoa/75 mt-0.5">{entry.note}</p>
                    <p className="text-cocoa/50 mt-0.5">By: {entry.updatedBy}</p>
                  </div>
                  <span className="text-cocoa/55 shrink-0">
                    {new Date(entry.updatedAt).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Independent Payment Verification & Order Status Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* Manual UPI Verification Card */}
          <div className="rounded-3xl bg-white border border-beige p-6 shadow-card space-y-4">
            <h2 className="font-serif text-2xl font-bold text-cocoa flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-rose" />
              <span>Manual UPI Verification</span>
            </h2>

            <div className="rounded-2xl bg-cream/80 border border-beige p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-cocoa/65">Payment Status:</span>
                <strong className="text-cocoa">{order.paymentStatus}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-cocoa/65">UPI ID Used:</span>
                <span className="font-mono">{order.payment?.upiIdUsed || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-cocoa/65">Customer UTR / Ref:</span>
                <strong className="font-mono text-rose">
                  {order.payment?.utrNumber || 'Not submitted yet'}
                </strong>
              </div>
              {order.payment?.payerNote && (
                <div>
                  <span className="text-cocoa/65 block">Customer Note:</span>
                  <span className="text-cocoa">{order.payment.payerNote}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">
                Admin Verification Note
              </label>
              <input
                type="text"
                value={verificationNote}
                onChange={(e) => setVerificationNote(e.target.value)}
                placeholder="e.g., Credited in HDFC bank statement"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={savingPayment}
                onClick={() => handlePaymentDecision('Payment Verified')}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Verify Payment</span>
              </button>
              <button
                type="button"
                disabled={savingPayment}
                onClick={() => handlePaymentDecision('Payment Failed')}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-rose/15 text-rose border border-rose/30 text-xs font-semibold hover:bg-rose hover:text-white disabled:opacity-50 transition-colors"
              >
                <XCircle className="w-4 h-4" />
                <span>Mark Failed</span>
              </button>
            </div>
          </div>

          {/* Independent Order Fulfillment Status */}
          <form
            onSubmit={handleUpdateOrderStatus}
            className="rounded-3xl bg-white border border-beige p-6 shadow-card space-y-4"
          >
            <h2 className="font-serif text-2xl font-bold text-cocoa">Update Order Status</h2>
            <p className="text-xs text-cocoa/65">
              Managed independently from payment verification. Cancelling automatically restores stock.
            </p>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Order Status</label>
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">
                Status Update Note (Optional)
              </label>
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="e.g., Dispatched via India Post / Tracking #"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
            </div>

            <button
              type="submit"
              disabled={savingStatus}
              className="w-full py-3 rounded-full bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87] disabled:opacity-50"
            >
              {savingStatus ? 'Updating...' : 'Save Order Status'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
