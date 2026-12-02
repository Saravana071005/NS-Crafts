import React from 'react';
import { motion } from 'framer-motion';
import { Feather, Gift, Sparkles, Scissors } from 'lucide-react';
import { BunnyMark } from './RabbitBrand';

export default function FeaturesSection() {
  const features = [
    {
      icon: Scissors,
      title: '100% Handmade',
      description: 'Carefully crocheted stitch by stitch with love',
      isBunnyAccent: false,
    },
    {
      icon: Feather,
      title: 'Soft & Durable',
      description: 'Premium breathable yarn for a cozy feel',
      isBunnyAccent: false,
    },
    {
      icon: Gift,
      title: 'Ideal Gift',
      description: 'Perfect for birthdays, return gifts & milestones',
      isBunnyAccent: false,
    },
    {
      icon: Sparkles,
      title: 'Cute & Unique',
      description: "Adorable rabbit-kissed designs you'll treasure",
      isBunnyAccent: true,
    },
  ];

  return (
    <section id="features" className="relative z-20 -mt-14 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.55 }}
        className="max-w-6xl mx-auto rounded-[32px] bg-white border border-beige/70 shadow-card px-6 py-8 sm:px-10"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 divide-y sm:divide-y-0 sm:divide-x divide-beige/60">
          {features.map((feat, idx) => (
            <div
              key={feat.title}
              className={`flex flex-col items-center text-center px-3 ${
                idx > 0 ? 'pt-6 sm:pt-0' : ''
              }`}
            >
              <div className="w-14 h-14 rounded-2xl bg-blush/45 border border-rose/20 flex items-center justify-center text-rose mb-3.5 relative">
                {feat.isBunnyAccent ? (
                  <BunnyMark className="w-7 h-7" />
                ) : (
                  <feat.icon className="w-6 h-6" strokeWidth={1.6} />
                )}
              </div>
              <h3 className="font-serif text-xl font-bold text-cocoa mb-1">{feat.title}</h3>
              <p className="text-xs sm:text-sm text-cocoa/70 leading-relaxed max-w-[200px]">
                {feat.description}
              </p>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
