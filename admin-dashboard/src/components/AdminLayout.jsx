import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  ShoppingCart,
  Tags,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

export function AdminBunnyIcon({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <ellipse cx="11.5" cy="8.5" rx="3" ry="6.5" transform="rotate(-8 11.5 8.5)" fill="#F8D9DF" stroke="#49342F" strokeWidth="1.8" />
      <ellipse cx="20.5" cy="8.5" rx="3" ry="6.5" transform="rotate(8 20.5 8.5)" fill="#F8D9DF" stroke="#49342F" strokeWidth="1.8" />
      <circle cx="16" cy="20" r="8" fill="#FFFFFF" stroke="#49342F" strokeWidth="1.8" />
      <circle cx="13" cy="19" r="1.1" fill="#49342F" />
      <circle cx="19" cy="19" r="1.1" fill="#49342F" />
      <ellipse cx="16" cy="21.4" rx="1.4" ry="1" fill="#E97F98" />
    </svg>
  );
}

export default function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/products', label: 'Products', icon: Package, end: true },
    { to: '/products/new', label: 'Upload Product', icon: PlusCircle },
    { to: '/categories', label: 'Categories', icon: Tags },
    { to: '/orders', label: 'Orders & UPI', icon: ShoppingCart },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/settings', label: 'UPI & Store Settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-cream text-cocoa">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-cocoa/30 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-beige flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-20 px-5 border-b border-beige/70 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-blush/60 border border-rose/30 flex items-center justify-center">
                <AdminBunnyIcon className="w-7 h-7" />
              </div>
              <div>
                <p className="font-script text-2xl text-cocoa leading-none">NS Craft Blooms</p>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose">
                  Admin Studio
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-cream"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1.5">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-rose text-white shadow-rose font-semibold'
                      : 'text-cocoa/80 hover:bg-cream hover:text-cocoa'
                  }`
                }
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-beige/70 space-y-3">
          <div className="rounded-2xl bg-cream/80 border border-beige px-4 py-3">
            <p className="text-xs font-bold text-cocoa truncate">{admin?.name}</p>
            <p className="text-[11px] text-cocoa/65 truncate">{admin?.email}</p>
            <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-blush text-[10px] font-bold uppercase tracking-wider text-cocoa">
              {admin?.role}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blush/50 text-rose text-sm font-semibold hover:bg-blush transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-beige px-4 sm:px-8 flex items-center justify-between lg:justify-end sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl bg-cream border border-beige"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-xs font-semibold text-cocoa/65">
            NS Craft Blooms — Admin Backend Control Panel
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
