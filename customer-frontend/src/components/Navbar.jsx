import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShoppingBag,
  User,
  Menu,
  X,
  LogOut,
  Package,
  ChevronDown,
} from 'lucide-react';
import { RabbitBrandLogo, BunnySilhouette } from './RabbitBrand';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionLink = (hash) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 180);
    } else {
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navItems = [
    { label: 'Home', type: 'route', to: '/' },
    { label: 'Shop', type: 'route', to: '/shop' },
    { label: 'About', type: 'hash', hash: 'about' },
    { label: 'Features', type: 'hash', hash: 'features' },
    { label: 'Reviews', type: 'hash', hash: 'reviews' },
  ];

  const isActiveRoute = (item) => {
    if (item.type === 'route') {
      return location.pathname === item.to;
    }
    return false;
  };

  return (
    <header className="sticky top-0 z-50 bg-cream/90 backdrop-blur-md border-b border-beige/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        <Link to="/" onClick={() => setMobileOpen(false)} aria-label="NS Craft Blooms Home">
          <RabbitBrandLogo />
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-8">
          {navItems.map((item) =>
            item.type === 'route' ? (
              <Link
                key={item.label}
                to={item.to}
                className={`text-sm font-medium transition-colors relative py-1 ${
                  isActiveRoute(item)
                    ? 'text-rose font-semibold'
                    : 'text-cocoa/80 hover:text-rose'
                }`}
              >
                {item.label}
                {isActiveRoute(item) && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-rose rounded-full"
                  />
                )}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSectionLink(item.hash)}
                className="text-sm font-medium text-cocoa/80 hover:text-rose transition-colors py-1"
              >
                {item.label}
              </button>
            )
          )}
        </nav>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Cart Icon */}
          <Link
            to="/cart"
            className="relative p-2.5 rounded-full bg-white/80 border border-beige hover:border-rose/60 text-cocoa transition-all hover:shadow-sm"
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {itemCount > 0 && (
              <motion.span
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                key={itemCount}
                className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-rose text-white text-[11px] font-bold flex items-center justify-center shadow"
              >
                {itemCount}
              </motion.span>
            )}
          </Link>

          {/* Login / Profile */}
          {isAuthenticated ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full bg-white/85 border border-beige hover:border-rose/50 transition-all text-sm font-medium"
              >
                {user?.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.fullName}
                    className="w-7 h-7 rounded-full object-cover border border-blush"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-blush flex items-center justify-center text-cocoa font-semibold text-xs">
                    {(user?.fullName || 'B')[0].toUpperCase()}
                  </span>
                )}
                <span className="max-w-[100px] truncate text-cocoa">
                  {(user?.fullName || 'Profile').split(' ')[0]}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-cocoa/60" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 mt-2 w-52 rounded-2xl bg-white border border-beige shadow-card py-2 z-50"
                    onMouseLeave={() => setProfileMenuOpen(false)}
                  >
                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-cocoa hover:bg-cream transition-colors"
                    >
                      <User className="w-4 h-4 text-rose" />
                      <span>My Profile</span>
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-cocoa hover:bg-cream transition-colors"
                    >
                      <Package className="w-4 h-4 text-rose" />
                      <span>My Orders</span>
                    </Link>
                    <div className="my-1 border-t border-beige/60" />
                    <button
                      type="button"
                      onClick={async () => {
                        setProfileMenuOpen(false);
                        await logout();
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose hover:bg-blush/30 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/85 border border-beige hover:border-rose/60 text-sm font-medium text-cocoa transition-all"
            >
              <User className="w-4 h-4 text-rose" />
              <span>Login</span>
            </Link>
          )}

          {/* Shop Now Button */}
          <Link
            to="/shop"
            className="hidden md:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87] transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Shop Now</span>
            <BunnySilhouette className="w-3.5 h-3.5" color="#FFFFFF" />
          </Link>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2.5 rounded-full bg-white/85 border border-beige text-cocoa"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden bg-cream border-t border-beige/70"
          >
            <div className="px-4 py-5 space-y-2">
              {navItems.map((item) =>
                item.type === 'route' ? (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-2.5 rounded-xl text-sm font-medium text-cocoa hover:bg-white"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleSectionLink(item.hash)}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium text-cocoa hover:bg-white"
                  >
                    {item.label}
                  </button>
                )
              )}

              <div className="pt-3 border-t border-beige/70 flex flex-col gap-2.5">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="px-4 py-2.5 rounded-xl bg-white border border-beige text-sm font-medium flex items-center gap-2"
                    >
                      <User className="w-4 h-4 text-rose" />
                      <span>My Profile ({user?.fullName})</span>
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setMobileOpen(false)}
                      className="px-4 py-2.5 rounded-xl bg-white border border-beige text-sm font-medium flex items-center gap-2"
                    >
                      <Package className="w-4 h-4 text-rose" />
                      <span>My Orders</span>
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        setMobileOpen(false);
                        await logout();
                        navigate('/');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-blush/50 text-rose text-sm font-semibold text-left flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-white border border-beige text-sm font-semibold text-center"
                  >
                    Login / Create Account
                  </Link>
                )}

                <Link
                  to="/shop"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-3 rounded-full bg-rose text-white text-sm font-semibold text-center shadow-rose"
                >
                  Shop Now
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
