import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import api from '../services/api';
import HeroShowcase from '../components/HeroShowcase';
import FeaturesSection from '../components/FeaturesSection';
import AboutSection from '../components/AboutSection';
import ReviewsSection from '../components/ReviewsSection';
import ProductCard from '../components/ProductCard';
import { BunnySilhouette, EmptyBunnyIllustration } from '../components/RabbitBrand';

export default function HomePage() {
  const [latestProducts, setLatestProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/products?latest=true&limit=8')
      .then(({ data }) => {
        if (active) setLatestProducts(data.products || []);
      })
      .catch(() => {
        if (active) setLatestProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const previewProducts = latestProducts.slice(0, 4);
  const featuredOrLatest =
    latestProducts.find((p) => p.isFeatured) || latestProducts[0] || null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <HeroShowcase products={latestProducts} loading={loading} />
      <FeaturesSection />
      <AboutSection showcaseProduct={featuredOrLatest} />

      {/* Latest Blooms Catalogue Preview */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-rose mb-2">
              <BunnySilhouette className="w-3.5 h-3.5" />
              <span>Fresh Off The Hook</span>
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-cocoa">
              Latest Blooms Collection
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-sm font-semibold text-rose hover:text-cocoa transition-colors"
          >
            <span>Explore Full Shop</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-96 rounded-3xl bg-beige/40 animate-pulse" />
            ))}
          </div>
        ) : previewProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {previewProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyBunnyIllustration
            title="No Blooms Listed Yet"
            subtitle="New handcrafted crochet treasures added from the Admin Dashboard will appear here automatically."
            action={
              <Link
                to="/shop"
                className="px-6 py-2.5 rounded-full bg-rose text-white text-sm font-semibold shadow-rose"
              >
                Visit Shop
              </Link>
            }
          />
        )}
      </section>

      <ReviewsSection />
    </motion.div>
  );
}
