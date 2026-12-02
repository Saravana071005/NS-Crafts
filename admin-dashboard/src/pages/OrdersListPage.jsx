import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import adminApi from '../services/adminApi';

const ORDER_STATUS_OPTIONS = [
  'all',
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUS_OPTIONS = [
  'all',
  'Pending Payment',
  'Payment Submitted',
  'Payment Verified',
  'Payment Failed',
];

const PAYMENT_STYLE = {
  'Pending Payment': 'bg-amber-50 text-amber-800 border-amber-200',
  'Payment Submitted': 'bg-sky-50 text-sky-800 border-sky-200',
  'Payment Verified': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Payment Failed': 'bg-rose/15 text-rose border-rose/30',
};

export default function OrdersListPage() {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState(searchParams.get('orderStatus') || 'all');
  const [paymentStatus, setPaymentStatus] = useState(searchParams.get('paymentStatus') || 'all');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (orderStatus !== 'all') params.set('orderStatus', orderStatus);
        if (paymentStatus !== 'all') params.set('paymentStatus', paymentStatus);

        const { data } = await adminApi.get(`/admin/orders?${params.toString()}`);
        if (active) setOrders(data.orders || []);
      } catch {
        if (active) setOrders([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, orderStatus, paymentStatus]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl font-bold text-cocoa">Orders & UPI Verification</h1>
        <p className="text-sm text-cocoa/70">
          Review submitted UPI UTR references, verify payments, and update order fulfillment status.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-3xl bg-white border border-beige p-4 grid grid-cols-1 md:grid-cols-12 gap-3 shadow-soft">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-cocoa/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer name, email, or phone..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
          >
            {PAYMENT_STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'all' ? 'All Payment Statuses' : opt}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
          >
            {ORDER_STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'all' ? 'All Order Statuses' : opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-3xl bg-white border border-beige shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-cocoa/60">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-sm text-cocoa/65">
            No orders match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-cream/70 border-b border-beige text-xs uppercase text-cocoa/60">
                  <th className="py-3.5 px-5">Order #</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">UPI Ref / Payment</th>
                  <th className="py-3.5 px-4">Order Status</th>
                  <th className="py-3.5 px-5 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige/60">
                {orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-cream/40">
                    <td className="py-3.5 px-5">
                      <p className="font-mono text-xs font-bold text-cocoa">{ord.orderNumber}</p>
                      <p className="text-[11px] text-cocoa/55">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-cocoa">
                        {ord.customerSnapshot?.fullName || ord.shippingAddress?.fullName}
                      </p>
                      <p className="text-xs text-cocoa/60">
                        {ord.shippingAddress?.phone || ord.customerSnapshot?.mobile}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {ord.items.reduce((sum, i) => sum + i.quantity, 0)} item(s)
                    </td>
                    <td className="py-3.5 px-4 font-bold">
                      ₹{Number(ord.totalAmount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 space-y-1">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          PAYMENT_STYLE[ord.paymentStatus] || 'bg-cream'
                        }`}
                      >
                        {ord.paymentStatus}
                      </span>
                      {ord.payment?.utrNumber && (
                        <p className="text-[11px] font-mono text-cocoa/70">
                          UTR: {ord.payment.utrNumber}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-xs">{ord.orderStatus}</td>
                    <td className="py-3.5 px-5 text-right">
                      <Link
                        to={`/orders/${ord._id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-cream border border-beige text-xs font-semibold hover:border-rose"
                      >
                        <Eye className="w-3.5 h-3.5 text-rose" />
                        <span>Inspect</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
