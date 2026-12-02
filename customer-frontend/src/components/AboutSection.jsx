import React from 'react';
import { motion } from 'framer-motion';
import { BunnyMark, BunnySilhouette } from './RabbitBrand';

export default function AboutSection({ showcaseProduct = null }) {
  const highlights = [
    'Handmade crochet crafted with premium, skin-friendly cotton & acrylic yarn',
    'Lightweight, soft texture & easy to carry on bags, keys, or desks',
    'Long-lasting, eco-friendly & colorfast finishes made to brighten every day',
  ];

  return (
    <section id="about" className="py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Visual Frame */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-5"
        >
          <div className="relative rounded-[32px] overflow-hidden bg-gradient-to-br from-[#EFE2D0] to-[#F8D9DF]/60 border-4 border-white shadow-card aspect-[4/3] flex items-center justify-center">
            {showcaseProduct?.images?.[0] ? (
              <img
                src={showcaseProduct.images[0]}
                alt={showcaseProduct.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-8 text-center">
                <BunnyMark className="w-20 h-20 mb-3" />
                <p className="font-script text-3xl text-rose">Handmade Craft Studio</p>
                <p className="text-xs text-cocoa/70 mt-1">
                  Every stitch carries warmth & artisanal care
                </p>
              </div>
            )}
            <div className="absolute bottom-3 left-3 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-sm border border-beige text-xs font-semibold text-cocoa flex items-center gap-1.5 shadow-sm">
              <BunnySilhouette className="w-3.5 h-3.5" />
              <span>NS Craft Blooms Studio</span>
            </div>
          </div>
        </motion.div>

        {/* Right Craft Story */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-7 space-y-6"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-rose mb-2">
              <BunnySilhouette className="w-3.5 h-3.5" />
              <span>Our Craft Philosophy</span>
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-cocoa leading-tight">
              Every Loop,{' '}
              <span className="font-script text-5xl sm:text-6xl text-rose font-normal inline-flex items-center gap-2">
                <span>A Labor of Love.</span>
                <BunnyMark className="w-7 h-7" />
              </span>
            </h2>
          </div>

          <p className="text-base sm:text-lg text-cocoa/80 leading-relaxed">
            Every product at NS Craft Blooms is carefully handcrafted with creativity, patience,
            and love. Each creation is unique, making every gift special.
          </p>

          <div className="space-y-4 pt-2">
            {highlights.map((text) => (
              <div
                key={text}
                className="flex items-start gap-3.5 p-4 rounded-2xl bg-white/75 border border-beige/70 shadow-sm"
              >
                <span className="w-7 h-7 rounded-full bg-blush/70 flex items-center justify-center shrink-0 mt-0.5">
                  <BunnySilhouette className="w-3.5 h-3.5" />
                </span>
                <p className="text-sm sm:text-base text-cocoa/85 font-medium leading-relaxed">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
