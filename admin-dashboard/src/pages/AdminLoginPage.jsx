import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminAuth } from '../context/AdminAuthContext';
import { extractErrorMessage } from '../services/adminApi';
import { AdminBunnyIcon } from '../components/AdminLayout';

export default function AdminLoginPage() {
  const { login } = useAdminAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back to NS Craft Blooms Admin Studio!');
      navigate('/', { replace: true });
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-[36px] bg-white border border-beige p-8 sm:p-10 shadow-card space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full bg-blush/60 border border-rose/30 flex items-center justify-center mx-auto">
            <AdminBunnyIcon className="w-10 h-10" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-cocoa">Admin Studio Login</h1>
          <p className="text-xs text-cocoa/70">
            Authorized administrators only — NS Craft Blooms
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-rose absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@nscraftblooms.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-rose absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-rose text-white font-semibold text-sm shadow-rose hover:bg-[#dc6c87] disabled:opacity-50 transition-all"
          >
            {loading ? 'Signing In...' : 'Access Admin Dashboard'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
