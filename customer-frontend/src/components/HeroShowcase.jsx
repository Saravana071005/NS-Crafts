import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gift,
  Leaf,
  Sparkles,
} from 'lucide-react';
import { BunnyMark, BunnySilhouette, EmptyBunnyIllustration } from './RabbitBrand';

function splitTitleAccent(title = '') {
  const words = title.trim().split(/\s+/);
  if (words.length <= 1) return { main: title, accent: '' };
  const accent = words.pop();
  return { main: words.join(' '), accent };
}

export default function HeroShowcase({ products = [], loading = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);

  // Subtle 3D tilt & parallax motion values
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { stiffness: 140, damping: 18 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const parallaxBgX = useTransform(smoothX, [-0.5, 0.5], [-16, 16]);
  const parallaxBgY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);
  const parallaxFrontX = useTransform(smoothX, [-0.5, 0.5], [14, -14]);
  const parallaxFrontY = useTransform(smoothY, [-0.5, 0.5], [10, -10]);

  useEffect(() => {
    if (activeIndex >= products.length && products.length > 0) {
      setActiveIndex(0);
    }
  }, [products.length, activeIndex]);

  useEffect(() => {
    if (products.length <= 1 || isPaused) return undefined;
    const timer = setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % products.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [products.length, isPaused]);

  const handleStageMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleStageMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setIsPaused(false);
  };

  const goToSlide = (nextIdx) => {
    if (!products.length) return;
    const target = ((nextIdx % products.length) + products.length) % products.length;
    setDirection(nextIdx > activeIndex ? 1 : -1);
    setActiveIndex(target);
  };

  const handleDragEnd = (_event, info) => {
    if (products.length <= 1) return;
    if (info.offset.x < -55 || info.velocity.x < -300) {
      goToSlide(activeIndex + 1);
    } else if (info.offset.x > 55 || info.velocity.x > 300) {
      goToSlide(activeIndex - 1);
    }
  };

  const activeProduct = products[activeIndex] || null;
  const { main: headingMain, accent: headingAccent } = splitTitleAccent(
    activeProduct?.name || 'Handmade Craft Blooms'
  );

  const slideVariants = {
    enter: (dir) => ({
      x: dir > 0 ? 110 : -110,
      opacity: 0,
      scale: 0.9,
      rotateY: dir > 0 ? 14 : -14,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      rotateY: 0,
      transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
    },
    exit: (dir) => ({
      x: dir > 0 ? -110 : 110,
      opacity: 0,
      scale: 0.9,
      rotateY: dir > 0 ? -14 : 14,
      transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
    }),
  };

  const highlights = [
    { icon: Sparkles, label: '100% Handmade', bg: 'bg-blush/80 text-rose' },
    { icon: Leaf, label: 'Eco-Friendly Materials', bg: 'bg-[#F8E7BE]/80 text-cocoa' },
    { icon: Gift, label: 'Perfect for Gifting', bg: 'bg-blush/80 text-rose' },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-cream via-cream to-[#FBF1E3] pt-8 pb-24 lg:pt-12 lg:pb-28">
      {/* Subtle Pastel Ambient Blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-blush/40 blur-3xl" />
      <div className="pointer-events-none absolute top-20 right-0 w-96 h-96 rounded-full bg-beige/40 blur-3xl" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* LEFT SIDE — Synchronized Product Info */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blush/70 border border-rose/25 text-[11px] font-bold tracking-[0.18em] uppercase text-cocoa">
                <span>HANDMADE WITH LOVE</span>
                <BunnyMark className="w-4 h-4" />
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 border border-beige text-[11px] font-bold tracking-[0.2em] uppercase text-rose">
                <BunnySilhouette className="w-3 h-3" />
                <span>LATEST BLOOMS</span>
              </span>
            </div>

            {loading ? (
              <div className="space-y-4 animate-pulse py-4">
                <div className="h-14 bg-beige/60 rounded-2xl w-4/5 mx-auto lg:mx-0" />
                <div className="h-6 bg-beige/50 rounded-xl w-3/4 mx-auto lg:mx-0" />
                <div className="h-6 bg-beige/40 rounded-xl w-1/2 mx-auto lg:mx-0" />
              </div>
            ) : activeProduct ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeProduct._id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-center lg:justify-start gap-3 text-xs font-semibold text-cocoa/65">
                    {activeProduct.category?.name && (
                      <span className="px-2.5 py-0.5 rounded-full bg-beige/60 text-cocoa">
                        {activeProduct.category.name}
                      </span>
                    )}
                    <span>ID: {activeProduct.productId}</span>
                  </div>

                  <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-bold text-cocoa leading-[1.06]">
                    <span className="text-rose">{headingMain.split(' ')[0]} </span>
                    <span>{headingMain.split(' ').slice(1).join(' ')}</span>
                    {headingAccent && (
                      <span className="font-script text-5xl sm:text-6xl text-rose font-normal mt-1 flex items-center justify-center lg:justify-start gap-2">
                        <span>{headingAccent}</span>
                        <BunnyMark className="w-6 h-6 inline-block" />
                      </span>
                    )}
                  </h1>

                  <p className="text-base sm:text-lg text-cocoa/80 max-w-xl mx-auto lg:mx-0 leading-relaxed line-clamp-3">
                    {activeProduct.description}
                  </p>

                  <div className="flex items-center justify-center lg:justify-start gap-4 pt-1">
                    <span className="font-display text-3xl font-bold text-cocoa">
                      ₹{Number(activeProduct.price).toLocaleString('en-IN')}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        activeProduct.stock > 0
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose/15 text-rose border border-rose/30'
                      }`}
                    >
                      {activeProduct.stock > 0
                        ? `In Stock (${activeProduct.stock})`
                        : 'Out of Stock'}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="space-y-4">
                <h1 className="font-display text-4xl sm:text-5xl font-bold text-cocoa leading-tight">
                  Handcrafted Crochet{' '}
                  <span className="font-script text-5xl sm:text-6xl text-rose font-normal block">
                    Blooms & Keepsakes
                  </span>
                </h1>
                <p className="text-base text-cocoa/75 max-w-xl mx-auto lg:mx-0">
                  Our artisans are crocheting new blooms right now. Once products are uploaded via the Admin Dashboard, they appear live in this interactive showcase!
                </p>
              </div>
            )}

            {/* Three Hero Features */}
            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto lg:mx-0 pt-2">
              {highlights.map((item) => (
                <div key={item.label} className="flex flex-col items-center lg:items-start gap-1.5">
                  <div
                    className={`w-11 h-11 rounded-full ${item.bg} flex items-center justify-center border border-white shadow-sm`}
                  >
                    <item.icon className="w-5 h-5" strokeWidth={1.7} />
                  </div>
                  <span className="text-xs font-medium text-cocoa/85 leading-snug text-center lg:text-left">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
              <Link
                to={activeProduct ? `/product/${activeProduct._id}` : '/shop'}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-rose text-white font-semibold text-sm shadow-rose hover:bg-[#dc6c87] transition-all hover:scale-[1.03] active:scale-[0.98]"
              >
                <span>Shop Now</span>
                <span className="w-5 h-5 rounded-full bg-white/25 flex items-center justify-center">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/85 border border-beige text-cocoa font-semibold text-sm hover:border-rose/60 transition-all"
              >
                <span>Browse All Blooms</span>
                <BunnySilhouette className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* RIGHT SIDE — 3D Interactive Product Showcase Carousel */}
          <div
            className="lg:col-span-6 relative flex flex-col items-center"
            onMouseMove={handleStageMouseMove}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={handleStageMouseLeave}
          >
            {/* Organic Arched Backdrop with Parallax */}
            <motion.div
              style={{ x: parallaxBgX, y: parallaxBgY }}
              className="relative w-full max-w-[460px] aspect-[4/4.6] rounded-t-[230px] rounded-b-[40px] bg-gradient-to-b from-[#EDE0CF] via-[#F2E5D5] to-[#E6D1B8] border-4 border-white/85 shadow-card overflow-visible flex items-center justify-center p-6 sm:p-8"
            >
              {/* Parallax Decorative Sparkles & Rabbit Silhouettes */}
              <motion.div
                style={{ x: parallaxFrontX, y: parallaxFrontY }}
                className="pointer-events-none absolute inset-0"
              >
                <BunnyMark className="w-7 h-7 absolute top-14 left-8 opacity-75 rotate-[-12deg]" />
                <BunnyMark className="w-6 h-6 absolute bottom-24 right-8 opacity-70 rotate-[14deg]" />
                <Sparkles className="w-5 h-5 text-white absolute top-24 right-12 opacity-90" />
                <Sparkles className="w-4 h-4 text-rose/60 absolute bottom-32 left-10" />
              </motion.div>

              {loading ? (
                <div className="w-64 h-64 rounded-3xl bg-white/50 animate-pulse" />
              ) : activeProduct ? (
                <div
                  className="relative w-full h-full flex items-center justify-center"
                  style={{ perspective: 1100 }}
                >
                  <AnimatePresence initial={false} custom={direction} mode="wait">
                    <motion.div
                      key={activeProduct._id}
                      custom={direction}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      drag={products.length > 1 ? 'x' : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.35}
                      onDragEnd={handleDragEnd}
                      style={{
                        rotateX,
                        rotateY,
                        transformStyle: 'preserve-3d',
                      }}
                      className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing"
                    >
                      {/* Continuous subtle 3D levitation */}
                      <motion.div
                        animate={{ y: [0, -10, 0], rotateZ: [0, 1.1, 0, -1.1, 0] }}
                        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                        className="relative w-full h-full flex items-center justify-center"
                      >
                        <Link
                          to={`/product/${activeProduct._id}`}
                          className="block relative w-[86%] h-[86%] rounded-[36px] overflow-hidden bg-white/75 border-2 border-white shadow-2xl group"
                          draggable={false}
                        >
                          <img
                            src={activeProduct.images[0]}
                            alt={activeProduct.name}
                            draggable={false}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {/* Soft top sheen & bottom price chip */}
                          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-cocoa/70 via-cocoa/20 to-transparent text-white flex items-end justify-between">
                            <div>
                              <p className="text-[11px] uppercase tracking-wider text-blush font-semibold">
                                Tap to View
                              </p>
                              <p className="font-serif text-lg font-semibold leading-tight">
                                {activeProduct.name}
                              </p>
                            </div>
                            <span className="px-3 py-1 rounded-full bg-white text-cocoa font-bold text-sm shadow">
                              ₹{Number(activeProduct.price).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </Link>
                      </motion.div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              ) : (
                <div className="w-full px-2">
                  <EmptyBunnyIllustration
                    title="Fresh Blooms Soon"
                    subtitle="Upload handmade products in the Admin Dashboard to showcase them here."
                  />
                </div>
              )}

              {/* Scalloped Rabbit Sticker Badge */}
              <motion.div
                style={{ x: parallaxFrontX, y: parallaxFrontY }}
                animate={{ rotate: [-3, 3, -3] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="scallop-badge absolute -bottom-4 -right-3 sm:-right-6 w-28 h-28 rounded-full border-2 border-dashed border-rose/40 flex flex-col items-center justify-center text-center p-3 z-20"
              >
                <BunnyMark className="w-5 h-5 mb-0.5" />
                <span className="text-[11px] leading-tight font-medium text-cocoa">
                  Carry a little{' '}
                  <span className="font-script text-base text-rose block -my-0.5">
                    happiness
                  </span>
                  everywhere!
                </span>
              </motion.div>

              {/* Previous & Next Arrow Buttons */}
              {products.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => goToSlide(activeIndex - 1)}
                    aria-label="Previous product"
                    className="absolute left-2 sm:-left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/95 border border-beige text-cocoa shadow-card flex items-center justify-center hover:bg-rose hover:text-white transition-all z-20"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToSlide(activeIndex + 1)}
                    aria-label="Next product"
                    className="absolute right-2 sm:-right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/95 border border-beige text-cocoa shadow-card flex items-center justify-center hover:bg-rose hover:text-white transition-all z-20"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </motion.div>

            {/* Pagination Dots */}
            {products.length > 1 && (
              <div className="flex items-center gap-2.5 mt-7">
                {products.map((prod, idx) => (
                  <button
                    key={prod._id}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`Show ${prod.name}`}
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      idx === activeIndex
                        ? 'w-8 bg-rose shadow-rose'
                        : 'w-2.5 bg-beige hover:bg-rose/50'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
