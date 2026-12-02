import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  CheckCircle2,
  AlertTriangle,
  ShoppingCart,
  Clock,
  Users,
  ShieldCheck,
  Plus,
} from 'lucide-react';
import adminApi from '../services/adminApi';

export default function DashboardOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};
  const cards = [
    {
      label: 'Total Products',
      value: stats.totalProducts ?? 0,
      icon: Package,
      accent: 'bg-blush/55 text-rose',
      to: '/products',
    },
    {
      label: 'Active Products',
      value: stats.activeProducts ?? 0,
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-700',
      to: '/products',
    },
    {
      label: 'Out-of-Stock Products',
      value: stats.outOfStockProducts ?? 0,
      icon: AlertTriangle,
      accent: 'bg-amber-50 text-amber-700',
      to: '/products',
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders ?? 0,
      icon: ShoppingCart,
      accent: 'bg-sky-50 text-sky-700',
      to: '/orders',
    },
    {
      label: 'Pending Orders',
      value: stats.pendingOrders ?? 0,
      icon: Clock,
      accent: 'bg-orange-50 text-orange-700',
      to: '/orders',
    },
    {
      label: 'Total Customers',
      value: stats.totalCustomers ?? 0,
      icon: Users,
      accent: 'bg-purple-50 text-purple-700',
      to: '/customers',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold text-cocoa">Dashboard Overview</h1>
          <p className="text-sm text-cocoa/70">
            Live inventory, order flow, and manual UPI verifications across NS Craft Blooms.
          </p>
        </div>

        <Link
          to="/products/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87]"
        >
          <Plus className="w-4 h-4" />
          <span>Upload New Product</span>
        </Link>
      </div>

      {/* Pending UPI Verification Banner */}
      {(stats.pendingPaymentVerifications || 0) > 0 && (
        <div className="rounded-3xl bg-sky-50 border border-sky-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sky-900">
            <ShieldCheck className="w-5 h-5 text-sky-700 shrink-0" />
            <p className="text-sm font-medium">
              <strong>{stats.pendingPaymentVerifications}</strong> customer UPI payment submission
              {stats.pendingPaymentVerifications === 1 ? ' is' : 's are'} waiting for admin verification.
            </p>
          </div>
          <Link
            to="/orders?paymentStatus=Payment%20Submitted"
            className="px-4 py-2 rounded-full bg-sky-700 text-white text-xs font-semibold"
          >
            Review Payments
          </Link>
        </div>
      )}

      {/* 6 Required Metric Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-32 rounded-3xl bg-beige/40 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {cards.map((card) => (
            <Link
              key={card.label}
              to={card.to}
              className="rounded-3xl bg-white border border-beige p-6 shadow-soft hover:shadow-card transition-shadow flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-cocoa/60">
                  {card.label}
                </p>
                <p className="font-display text-4xl font-bold text-cocoa mt-1">{card.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${card.accent}`}>
                <card.icon className="w-6 h-6" />
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-8 rounded-3xl bg-white border border-beige p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-cocoa">Recent Orders</h2>
            <Link to="/orders" className="text-xs font-semibold text-rose hover:underline">
              View All
            </Link>
          </div>

          {!data?.recentOrders?.length ? (
            <p className="text-sm text-cocoa/65 py-6 text-center">No customer orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-beige text-xs text-cocoa/60 uppercase">
                    <th className="py-2.5 pr-3">Order</th>
                    <th className="py-2.5 pr-3">Customer</th>
                    <th className="py-2.5 pr-3">Total</th>
                    <th className="py-2.5 pr-3">Payment</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige/50">
                  {data.recentOrders.map((ord) => (
                    <tr key={ord._id} className="hover:bg-cream/50">
                      <td className="py-3 pr-3 font-mono text-xs font-semibold">
                        <Link to={`/orders/${ord._id}`} className="text-rose hover:underline">
                          {ord.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3 pr-3">{ord.customerSnapshot?.fullName || 'Customer'}</td>
                      <td className="py-3 pr-3 font-semibold">
                        ₹{Number(ord.totalAmount).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pr-3 text-xs">{ord.paymentStatus}</td>
                      <td className="py-3 text-xs font-semibold">{ord.orderStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Products */}
        <div className="lg:col-span-4 rounded-3xl bg-white border border-beige p-6 shadow-soft space-y-4">
          <h2 className="font-serif text-2xl font-bold text-cocoa">Low Stock Alerts</h2>
          {!data?.lowStockProducts?.length ? (
            <p className="text-sm text-cocoa/65 py-6 text-center">
              All listed products have healthy stock levels.
            </p>
          ) : (
            <div className="space-y-3">
              {data.lowStockProducts.map((p) => (
                <Link
                  key={p._id}
                  to={`/products/edit/${p._id}`}
                  className="flex items-center justify-between p-3 rounded-2xl bg-cream/70 border border-beige hover:border-rose/50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={p.images?.[0]}
                      alt={p.name}
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-cocoa truncate">{p.name}</p>
                      <p className="text-[11px] font-mono text-cocoa/60">{p.productId}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold shrink-0">
                    {p.stock} left
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
