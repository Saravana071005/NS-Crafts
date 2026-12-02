import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CreditCard, Package } from 'lucide-react';
import api from '../services/api';
import { BunnySilhouette, EmptyBunnyIllustration } from '../components/RabbitBrand';

const ORDER_BADGE = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  Processing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Shipped: 'bg-purple-50 text-purple-800 border-purple-200',
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-rose/15 text-rose border-rose/30',
};

const PAYMENT_BADGE = {
  'Pending Payment': 'bg-amber-50 text-amber-800 border-amber-200',
  'Payment Submitted': 'bg-sky-50 text-sky-800 border-sky-200',
  'Payment Verified': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Payment Failed': 'bg-rose/15 text-rose border-rose/30',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders')
      .then(({ data }) => setOrders(data.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8"
    >
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-rose">
          <BunnySilhouette className="w-3.5 h-3.5" />
          <span>Order History</span>
        </span>
        <h1 className="font-display text-4xl font-bold text-cocoa">My Handmade Orders</h1>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-40 rounded-3xl bg-beige/40 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyBunnyIllustration
          title="No Orders Yet"
          subtitle="Once you place an order for our handcrafted blooms, you can track payment verification and delivery status here."
          action={
            <Link
              to="/shop"
              className="px-6 py-2.5 rounded-full bg-rose text-white text-sm font-semibold shadow-rose"
            >
              Start Shopping
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order._id}
              className="rounded-3xl bg-white border border-beige p-5 sm:p-6 shadow-soft space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-beige/60">
                <div>
                  <p className="font-mono text-sm font-bold text-cocoa flex items-center gap-2">
                    <Package className="w-4 h-4 text-rose" />
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-cocoa/60">
                    Placed on {new Date(order.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      ORDER_BADGE[order.orderStatus] || 'bg-cream text-cocoa'
                    }`}
                  >
                    Order: {order.orderStatus}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      PAYMENT_BADGE[order.paymentStatus] || 'bg-cream text-cocoa'
                    }`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-beige/40">
                {order.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover border border-beige"
                      />
                      <div>
                        <p className="text-sm font-semibold text-cocoa">{item.name}</p>
                        <p className="text-xs text-cocoa/65">
                          Qty: {item.quantity} × ₹{Number(item.price).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold text-sm text-cocoa">
                      ₹{Number(item.lineTotal).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-beige/60 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-cocoa/60">Total Amount: </span>
                  <span className="font-display text-2xl font-bold text-rose">
                    ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                  </span>
                  {order.payment?.utrNumber && (
                    <p className="text-xs text-cocoa/65 mt-0.5">
                      UTR Ref: <span className="font-mono">{order.payment.utrNumber}</span>
                    </p>
                  )}
                </div>

                {order.orderStatus !== 'Cancelled' && order.paymentStatus !== 'Payment Verified' && (
                  <Link
                    to={`/payment/${order._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose text-white text-xs font-semibold shadow-rose hover:bg-[#dc6c87]"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>
                      {order.paymentStatus === 'Pending Payment'
                        ? 'Pay via UPI'
                        : 'View / Update Payment'}
                    </span>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
