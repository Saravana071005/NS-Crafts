import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { BunnySilhouette, EmptyBunnyIllustration } from '../components/RabbitBrand';

export default function ShopPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('latest');
  const [availability, setAvailability] = useState('all');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 280);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    api
      .get('/products/categories')
      .then(({ data }) => setCategories(data.categories || []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (category !== 'all') params.set('category', category);
    if (sort) params.set('sort', sort);
    if (availability !== 'all') params.set('availability', availability);

    api
      .get(`/products?${params.toString()}`)
      .then(({ data }) => {
        if (active) setProducts(data.products || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, category, sort, availability]);

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setSort('latest');
    setAvailability('all');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8"
    >
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blush/70 text-xs font-bold uppercase tracking-[0.2em] text-cocoa">
          <BunnySilhouette className="w-3.5 h-3.5" />
          <span>Handmade Catalogue</span>
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-cocoa">
          Shop Our <span className="font-script text-5xl sm:text-6xl text-rose font-normal">Craft Blooms</span>
        </h1>
        <p className="text-sm sm:text-base text-cocoa/75">
          Every crochet keychain, floral bouquet, and handmade keepsake is crafted in small loving batches.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-3xl bg-white border border-beige/80 shadow-soft p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
          {/* Search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-cocoa/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, description, or ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream/70 border border-beige text-sm focus:outline-none focus:border-rose"
            />
          </div>

          {/* Category */}
          <div className="md:col-span-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream/70 border border-beige text-sm text-cocoa focus:outline-none focus:border-rose"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Availability */}
          <div className="md:col-span-3">
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              aria-label="Filter by availability"
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream/70 border border-beige text-sm text-cocoa focus:outline-none focus:border-rose"
            >
              <option value="all">All Availability</option>
              <option value="in_stock">In Stock Only</option>
              <option value="new_arrivals">New Arrivals</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream/70 border border-beige text-sm text-cocoa focus:outline-none focus:border-rose"
            >
              <option value="latest">Latest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-cocoa/70 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-rose" />
            Showing {products.length} handmade bloom{products.length === 1 ? '' : 's'}
          </span>
          {(search || category !== 'all' || availability !== 'all' || sort !== 'latest') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-rose font-semibold hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-96 rounded-3xl bg-beige/40 animate-pulse" />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        <EmptyBunnyIllustration
          title="No Matching Blooms Found"
          subtitle="We couldn't find any handmade crafts matching your current filters, or no products have been published yet."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-2.5 rounded-full bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87]"
            >
              Clear Filters
            </button>
          }
        />
      )}
    </motion.div>
  );
}
