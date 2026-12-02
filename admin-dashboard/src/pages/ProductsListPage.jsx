import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Plus, Search, Trash2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi, { extractErrorMessage } from '../services/adminApi';

export default function ProductsListPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'all') params.set('category', category);
      if (status !== 'all') params.set('status', status);

      const { data } = await adminApi.get(`/admin/products?${params.toString()}`);
      setProducts(data.products || []);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    adminApi
      .get('/admin/categories')
      .then(({ data }) => setCategories(data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 250);
    return () => clearTimeout(timer);
  }, [search, category, status]);

  const handleToggleField = async (product, field) => {
    try {
      const { data } = await adminApi.put(`/admin/products/${product._id}`, {
        [field]: !product[field],
      });
      setProducts((prev) => prev.map((p) => (p._id === product._id ? data.product : p)));
      toast.success('Product updated.');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  const handleQuickStockChange = async (product, delta) => {
    const nextStock = Math.max(0, Number(product.stock) + delta);
    try {
      const { data } = await adminApi.put(`/admin/products/${product._id}`, {
        stock: nextStock,
      });
      setProducts((prev) => prev.map((p) => (p._id === product._id ? data.product : p)));
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  const handleDelete = async (product) => {
    if (
      !window.confirm(
        `Delete "${product.name}" (${product.productId})? This will also delete its Cloudinary images.`
      )
    ) {
      return;
    }

    try {
      await adminApi.delete(`/admin/products/${product._id}`);
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
      toast.success('Product & Cloudinary images deleted.');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold text-cocoa">Products Inventory</h1>
          <p className="text-sm text-cocoa/70">
            Changes sync immediately to the live customer storefront.
          </p>
        </div>

        <Link
          to="/products/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87]"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-3xl bg-white border border-beige p-4 grid grid-cols-1 md:grid-cols-12 gap-3 shadow-soft">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-cocoa/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or ID..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active & In Stock</option>
            <option value="out_of_stock">Out of Stock</option>
            <option value="unavailable">Marked Unavailable</option>
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="rounded-3xl bg-white border border-beige shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-cocoa/60">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="font-serif text-2xl font-bold text-cocoa">No products found</p>
            <Link
              to="/products/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Upload First Product
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-cream/70 border-b border-beige text-xs uppercase text-cocoa/60">
                  <th className="py-3.5 px-5">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-4">Badges & Visibility</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige/60">
                {products.map((prod) => (
                  <tr key={prod._id} className="hover:bg-cream/40">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.images?.[0]}
                          alt={prod.name}
                          className="w-12 h-12 rounded-xl object-cover border border-beige shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-cocoa">{prod.name}</p>
                          <p className="text-xs font-mono text-cocoa/60">{prod.productId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">{prod.category?.name || '—'}</td>
                    <td className="py-3.5 px-4 font-bold">
                      ₹{Number(prod.price).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-2 bg-cream rounded-full px-2 py-1 border border-beige">
                        <button
                          type="button"
                          onClick={() => handleQuickStockChange(prod, -1)}
                          className="w-6 h-6 rounded-full bg-white text-xs font-bold hover:bg-blush"
                        >
                          -
                        </button>
                        <span
                          className={`text-xs font-bold min-w-[20px] text-center ${
                            prod.stock === 0 ? 'text-rose' : 'text-cocoa'
                          }`}
                        >
                          {prod.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickStockChange(prod, 1)}
                          className="w-6 h-6 rounded-full bg-white text-xs font-bold hover:bg-blush"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleField(prod, 'isAvailable')}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            prod.isAvailable
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-gray-100 text-gray-600 border-gray-200'
                          }`}
                        >
                          {prod.isAvailable ? 'Available' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleField(prod, 'isNewArrival')}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            prod.isNewArrival
                              ? 'bg-blush text-rose border-rose/30'
                              : 'bg-cream text-cocoa/55 border-beige'
                          }`}
                        >
                          New Arrival
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleField(prod, 'isFeatured')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            prod.isFeatured
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-cream text-cocoa/55 border-beige'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          Featured
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/products/edit/${prod._id}`}
                          className="p-2 rounded-xl bg-cream border border-beige text-cocoa hover:border-rose"
                          title="Edit Product"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(prod)}
                          className="p-2 rounded-xl bg-blush/50 text-rose hover:bg-rose hover:text-white transition-colors"
                          title="Delete Product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
