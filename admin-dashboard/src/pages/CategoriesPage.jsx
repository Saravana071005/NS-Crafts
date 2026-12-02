import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi, { extractErrorMessage } from '../services/adminApi';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCategories = async () => {
    try {
      const { data } = await adminApi.get('/admin/categories');
      setCategories(data.categories || []);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await adminApi.post('/admin/categories', { name, description });
      toast.success('Category added!');
      setName('');
      setDescription('');
      await loadCategories();
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (cat) => {
    try {
      await adminApi.put(`/admin/categories/${cat._id}`, { isActive: !cat.isActive });
      await loadCategories();
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await adminApi.delete(`/admin/categories/${cat._id}`);
      toast.success('Category deleted.');
      await loadCategories();
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-serif text-4xl font-bold text-cocoa">Product Categories</h1>
        <p className="text-sm text-cocoa/70">
          Organize your handmade collections dynamically across the storefront.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-3xl bg-white border border-beige p-6 shadow-soft grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-4">
          <label className="block text-xs font-semibold text-cocoa mb-1">Category Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Crochet Keychains"
            className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-cocoa mb-1">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description..."
            className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87]"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Adding...' : 'Add Category'}</span>
          </button>
        </div>
      </form>

      <div className="rounded-3xl bg-white border border-beige shadow-soft divide-y divide-beige/60">
        {categories.length === 0 ? (
          <p className="p-8 text-center text-sm text-cocoa/60">No categories yet.</p>
        ) : (
          categories.map((cat) => (
            <div key={cat._id} className="p-5 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-cocoa">{cat.name}</p>
                <p className="text-xs text-cocoa/65">
                  /{cat.slug} {cat.description ? `• ${cat.description}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleToggle(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    cat.isActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-gray-100 text-gray-600 border-gray-200'
                  }`}
                >
                  {cat.isActive ? 'Active' : 'Inactive'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="p-2 rounded-xl bg-blush/50 text-rose hover:bg-rose hover:text-white"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
