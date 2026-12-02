import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, UploadCloud, X } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi, { extractErrorMessage } from '../services/adminApi';

export default function ProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    productId: '',
    description: '',
    price: '',
    category: '',
    stock: '10',
    isAvailable: true,
    isFeatured: false,
    isNewArrival: true,
    material: 'Premium Soft Cotton & Acrylic Yarn',
    dimensions: 'Handcrafted artisan sizing',
    careInstructions: 'Gentle spot clean only; keep away from excessive heat.',
  });

  const [retainedImages, setRetainedImages] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  useEffect(() => {
    adminApi
      .get('/admin/categories')
      .then(({ data }) => {
        const list = data.categories || [];
        setCategories(list);
        if (!isEditing && list.length > 0) {
          setForm((prev) => ({ ...prev, category: prev.category || list[0]._id }));
        }
      })
      .catch(() => {});
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing) return;
    adminApi
      .get(`/admin/products/${id}`)
      .then(({ data }) => {
        const p = data.product;
        setForm({
          name: p.name || '',
          productId: p.productId || '',
          description: p.description || '',
          price: String(p.price ?? ''),
          category: p.category?._id || p.category || '',
          stock: String(p.stock ?? 0),
          isAvailable: Boolean(p.isAvailable),
          isFeatured: Boolean(p.isFeatured),
          isNewArrival: Boolean(p.isNewArrival),
          material: p.material || '',
          dimensions: p.dimensions || '',
          careInstructions: p.careInstructions || '',
        });
        setRetainedImages(p.images || []);
      })
      .catch((err) => {
        toast.error(extractErrorMessage(err));
        navigate('/products');
      })
      .finally(() => setLoading(false));
  }, [id, isEditing, navigate]);

  // Clean up object URLs on unmount/update
  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const totalCount = retainedImages.length + selectedFiles.length + files.length;
    if (totalCount > 6) {
      toast.error('Maximum 6 images per product.');
      return;
    }

    const nextPreviews = files.map((file) => URL.createObjectURL(file));
    setSelectedFiles((prev) => [...prev, ...files]);
    setPreviews((prev) => [...prev, ...nextPreviews]);
  };

  const removeNewFile = (idx) => {
    URL.revokeObjectURL(previews[idx]);
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const removeExistingImage = (url) => {
    setRetainedImages((prev) => prev.filter((item) => item !== url));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (retainedImages.length + selectedFiles.length === 0) {
      toast.error('Please select at least one product image to upload.');
      return;
    }
    if (!form.category) {
      toast.error('Please select or create a category first.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', form.name.trim());
      formData.append('productId', form.productId.trim().toUpperCase());
      formData.append('description', form.description.trim());
      formData.append('price', form.price);
      formData.append('category', form.category);
      formData.append('stock', form.stock);
      formData.append('isAvailable', String(form.isAvailable));
      formData.append('isFeatured', String(form.isFeatured));
      formData.append('isNewArrival', String(form.isNewArrival));
      formData.append('material', form.material);
      formData.append('dimensions', form.dimensions);
      formData.append('careInstructions', form.careInstructions);

      if (isEditing) {
        formData.append('retainedImages', JSON.stringify(retainedImages));
      }

      selectedFiles.forEach((file) => {
        formData.append('images', file);
      });

      if (isEditing) {
        await adminApi.put(`/admin/products/${id}`, formData);
        toast.success('Product updated successfully!');
      } else {
        await adminApi.post('/admin/products', formData);
        toast.success('Product uploaded to Cloudinary & saved!');
      }

      navigate('/products');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-cocoa/60">Loading product form...</div>;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-xs font-semibold text-cocoa/70 hover:text-rose"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Inventory</span>
      </Link>

      <div>
        <h1 className="font-serif text-4xl font-bold text-cocoa">
          {isEditing ? 'Edit Product' : 'Upload New Product'}
        </h1>
        <p className="text-sm text-cocoa/70">
          Images upload securely to Cloudinary and save directly to MongoDB Atlas.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white border border-beige p-6 sm:p-8 shadow-soft space-y-6"
      >
        {/* Core Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Product Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., Bloom Jellyfish Keychain"
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">
              Unique Product ID *
            </label>
            <input
              type="text"
              required
              value={form.productId}
              onChange={(e) =>
                setForm((f) => ({ ...f, productId: e.target.value.toUpperCase() }))
              }
              placeholder="e.g., NSCB-JELLY-001"
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm font-mono uppercase focus:outline-none focus:border-rose"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-cocoa mb-1">
            Product Description *
          </label>
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Describe the crochet craftsmanship, colors, charm details, and gifting appeal..."
            className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">
              Product Price (₹) *
            </label>
            <input
              type="number"
              required
              min="0"
              step="1"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              placeholder="349"
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Category *</label>
            <select
              required
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
            >
              {categories.length === 0 ? (
                <option value="">No categories — create one first</option>
              ) : (
                categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">
              Available Stock *
            </label>
            <input
              type="number"
              required
              min="0"
              step="1"
              value={form.stock}
              onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
            />
          </div>
        </div>

        {/* Craft Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Material</label>
            <input
              type="text"
              value={form.material}
              onChange={(e) => setForm((f) => ({ ...f, material: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-xs focus:outline-none focus:border-rose"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Dimensions</label>
            <input
              type="text"
              value={form.dimensions}
              onChange={(e) => setForm((f) => ({ ...f, dimensions: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-xs focus:outline-none focus:border-rose"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Care Instructions</label>
            <input
              type="text"
              value={form.careInstructions}
              onChange={(e) => setForm((f) => ({ ...f, careInstructions: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-xs focus:outline-none focus:border-rose"
            />
          </div>
        </div>

        {/* Image Upload & Live Previews */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-cocoa">
            Product Images (Preview Before Uploading — Max 6) *
          </label>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-rose/40 rounded-3xl bg-cream/50 p-6 cursor-pointer hover:bg-blush/20 transition-colors">
            <ImagePlus className="w-8 h-8 text-rose mb-2" />
            <span className="text-sm font-semibold text-cocoa">
              Click to select product photos (JPG, PNG, WEBP)
            </span>
            <span className="text-xs text-cocoa/60 mt-1">
              Up to 5MB per image • Uploaded to Cloudinary upon submit
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {(retainedImages.length > 0 || previews.length > 0) && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 pt-2">
              {retainedImages.map((url) => (
                <div key={url} className="relative aspect-square rounded-2xl overflow-hidden border border-beige group">
                  <img src={url} alt="Existing product" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(url)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-cocoa/80 text-white flex items-center justify-center hover:bg-rose"
                    title="Remove image"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {previews.map((url, idx) => (
                <div key={url} className="relative aspect-square rounded-2xl overflow-hidden border-2 border-rose/50">
                  <img src={url} alt="Upload preview" className="w-full h-full object-cover" />
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-rose text-white text-[9px] font-bold">
                    NEW
                  </span>
                  <button
                    type="button"
                    onClick={() => removeNewFile(idx)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-cocoa/80 text-white flex items-center justify-center hover:bg-rose"
                    title="Remove selected image"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Status & Feature Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <label className="flex items-center justify-between p-4 rounded-2xl bg-cream/70 border border-beige cursor-pointer">
            <div>
              <p className="text-xs font-bold text-cocoa">Product Status</p>
              <p className="text-[11px] text-cocoa/65">Visible on storefront</p>
            </div>
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.checked }))}
              className="w-4 h-4 accent-rose"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-2xl bg-cream/70 border border-beige cursor-pointer">
            <div>
              <p className="text-xs font-bold text-cocoa">Featured Product</p>
              <p className="text-[11px] text-cocoa/65">Highlight on studio showcase</p>
            </div>
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
              className="w-4 h-4 accent-rose"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-2xl bg-cream/70 border border-beige cursor-pointer">
            <div>
              <p className="text-xs font-bold text-cocoa">New Arrival</p>
              <p className="text-[11px] text-cocoa/65">Show New Arrival badge</p>
            </div>
            <input
              type="checkbox"
              checked={form.isNewArrival}
              onChange={(e) => setForm((f) => ({ ...f, isNewArrival: e.target.checked }))}
              className="w-4 h-4 accent-rose"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/products"
            className="px-6 py-3 rounded-full bg-cream border border-beige text-sm font-semibold text-cocoa"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87] disabled:opacity-50"
          >
            <UploadCloud className="w-4 h-4" />
            <span>
              {submitting
                ? 'Uploading & Saving...'
                : isEditing
                ? 'Save Product Changes'
                : 'Publish Product'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
