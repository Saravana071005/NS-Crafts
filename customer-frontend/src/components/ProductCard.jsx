import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, ShoppingBag } from 'lucide-react';
import { BunnyMark } from './RabbitBrand';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const isInStock = product.isAvailable && product.stock > 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className="group rounded-3xl bg-white border border-beige/80 shadow-soft hover:shadow-card overflow-hidden flex flex-col justify-between transition-shadow"
    >
      <div>
        <Link to={`/product/${product._id}`} className="block relative aspect-[4/4.2] bg-cream overflow-hidden">
          <img
            src={product.images?.[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {product.isNewArrival && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose text-white text-[10px] font-bold uppercase tracking-wider shadow">
                <BunnyMark className="w-3 h-3" stroke="#FFFFFF" fill="#F8D9DF" />
                New Arrival
              </span>
            )}
            {product.category?.name && (
              <span className="px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-cocoa text-[10px] font-semibold border border-beige/60">
                {product.category.name}
              </span>
            )}
          </div>

          <span
            className={`absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-sm ${
              isInStock
                ? 'bg-white/90 text-emerald-700 border border-emerald-200'
                : 'bg-cocoa/80 text-white'
            }`}
          >
            {isInStock ? `In Stock (${product.stock})` : 'Out of Stock'}
          </span>
        </Link>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-cocoa/55 uppercase tracking-wider">
            <span>ID: {product.productId}</span>
          </div>

          <Link to={`/product/${product._id}`}>
            <h3 className="font-serif text-xl font-bold text-cocoa group-hover:text-rose transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>

          <p className="text-xs text-cocoa/70 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-2 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-display text-2xl font-bold text-cocoa">
            ₹{Number(product.price).toLocaleString('en-IN')}
          </span>
          <span className="text-xs text-cocoa/60">
            {isInStock ? 'Ready to ship' : 'Restocking soon'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Link
            to={`/product/${product._id}`}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-cream border border-beige text-cocoa text-xs font-semibold hover:border-rose/60 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>View Details</span>
          </Link>
          <button
            type="button"
            disabled={!isInStock}
            onClick={() => addItem(product, 1)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose text-white text-xs font-semibold shadow-sm hover:bg-[#dc6c87] disabled:bg-beige disabled:text-cocoa/50 disabled:cursor-not-allowed transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{isInStock ? 'Add to Cart' : 'Sold Out'}</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
