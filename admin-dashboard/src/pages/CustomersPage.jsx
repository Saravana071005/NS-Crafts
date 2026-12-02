import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import adminApi from '../services/adminApi';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .get('/admin/customers')
      .then(({ data }) => setCustomers(data.customers || []))
      .catch(() => setCustomers([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl font-bold text-cocoa">Registered Customers</h1>
        <p className="text-sm text-cocoa/70">
          Customers authenticated via Google OAuth or verified Mobile OTP.
        </p>
      </div>

      <div className="rounded-3xl bg-white border border-beige shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-cocoa/60">Loading customers...</div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center text-sm text-cocoa/65 flex flex-col items-center gap-2">
            <Users className="w-8 h-8 text-rose/60" />
            <span>No registered customers yet.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-cream/70 border-b border-beige text-xs uppercase text-cocoa/60">
                  <th className="py-3.5 px-5">Customer ID</th>
                  <th className="py-3.5 px-4">Name</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Auth Methods</th>
                  <th className="py-3.5 px-4">Orders</th>
                  <th className="py-3.5 px-5">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige/60">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-cream/40">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-cocoa">
                      {c.customerId}
                    </td>
                    <td className="py-3.5 px-4 font-semibold">{c.fullName}</td>
                    <td className="py-3.5 px-4 text-xs text-cocoa/75">
                      {c.email && <div>{c.email}</div>}
                      {c.mobile && <div>{c.mobile}</div>}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex gap-1.5">
                        {(c.authMethods || []).map((m) => (
                          <span
                            key={m}
                            className="px-2 py-0.5 rounded-full bg-blush/50 text-[11px] font-semibold uppercase text-cocoa"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold">{c.orderCount}</td>
                    <td className="py-3.5 px-5 font-bold text-rose">
                      ₹{Number(c.totalSpent || 0).toLocaleString('en-IN')}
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
