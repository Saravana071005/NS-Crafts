import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { IS_API_CONFIGURED } from './services/api';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import CartPage from './pages/CartPage';
import LoginPage from './pages/LoginPage';
import CheckoutPage from './pages/CheckoutPage';
import PaymentPage from './pages/PaymentPage';
import ProfilePage from './pages/ProfilePage';
import OrdersPage from './pages/OrdersPage';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected application error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cream text-cocoa flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-white border border-beige p-8 text-center shadow-card space-y-4">
            <h1 className="font-serif text-3xl font-bold text-cocoa">Something went wrong</h1>
            <p className="text-sm text-cocoa/75">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-full bg-rose text-white text-sm font-semibold shadow-rose"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ProtectedCustomerRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-cocoa/65">
        Loading your Bloom session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
  }

  return children;
}

function AppShell() {
  return (
    <div className="min-h-screen flex flex-col bg-cream text-cocoa">
      {!IS_API_CONFIGURED && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs text-amber-900">
          Backend API URL is not configured for this build. Set{' '}
          <code className="font-mono font-semibold">VITE_API_URL</code> in Vercel and redeploy.
        </div>
      )}
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/product/:id" element={<ProductDetailsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/checkout"
            element={
              <ProtectedCustomerRoute>
                <CheckoutPage />
              </ProtectedCustomerRoute>
            }
          />
          <Route
            path="/payment/:orderId"
            element={
              <ProtectedCustomerRoute>
                <PaymentPage />
              </ProtectedCustomerRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedCustomerRoute>
                <ProfilePage />
              </ProtectedCustomerRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedCustomerRoute>
                <OrdersPage />
              </ProtectedCustomerRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#49342F',
            border: '1px solid #EAD9C2',
            borderRadius: '16px',
            fontSize: '13px',
          },
        }}
      />
    </div>
  );
}

export default function App() {
  const rawClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const isGoogleConfigured = Boolean(rawClientId) && !rawClientId.startsWith('your_');

  const appTree = (
    <AppErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <AppShell />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );

  return isGoogleConfigured ? (
    <GoogleOAuthProvider clientId={rawClientId}>{appTree}</GoogleOAuthProvider>
  ) : (
    appTree
  );
}
