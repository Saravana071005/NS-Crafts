import React from 'react';
import { Link } from 'react-router-dom';
import { Truck, ShieldCheck, Sparkles, Smile } from 'lucide-react';
import { BunnyMark, BunnySilhouette, RabbitBrandLogo } from './RabbitBrand';

export default function Footer() {
  const trustItems = [
    { icon: Truck, label: 'Careful Handmade Packaging' },
    { icon: ShieldCheck, label: 'Verified UPI Checkout' },
    { icon: Sparkles, label: '100% Handcrafted Quality' },
    { icon: Smile, label: 'Joyful Gift Unboxing' },
  ];

  return (
    <footer className="mt-16">
      {/* Pastel Trust Bar */}
      <div className="bg-blush/70 border-y border-rose/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-5">
          {trustItems.map((item) => (
            <div key={item.label} className="flex items-center justify-center lg:justify-start gap-3">
              <div className="w-10 h-10 rounded-full bg-white/85 flex items-center justify-center text-rose shadow-sm shrink-0">
                <item.icon className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <span className="text-xs sm:text-sm font-medium text-cocoa">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Footer */}
      <div className="bg-cream border-t border-beige/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
          <div className="space-y-3">
            <RabbitBrandLogo />
            <p className="text-sm text-cocoa/75 leading-relaxed max-w-xs">
              Delicate handmade crochet blooms, adorable rabbit-inspired keepsakes, keychains, and customized gifts crafted with patience and care.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 text-sm">
            <div className="space-y-2.5">
              <h4 className="font-serif text-lg font-semibold text-cocoa flex items-center gap-1.5">
                <span>Explore</span>
                <BunnySilhouette className="w-3.5 h-3.5" />
              </h4>
              <ul className="space-y-2 text-cocoa/75">
                <li><Link to="/" className="hover:text-rose transition-colors">Home</Link></li>
                <li><Link to="/shop" className="hover:text-rose transition-colors">Shop Blooms</Link></li>
                <li><Link to="/cart" className="hover:text-rose transition-colors">Shopping Basket</Link></li>
                <li><Link to="/orders" className="hover:text-rose transition-colors">Track Orders</Link></li>
              </ul>
            </div>
            <div className="space-y-2.5">
              <h4 className="font-serif text-lg font-semibold text-cocoa flex items-center gap-1.5">
                <span>Account</span>
                <BunnySilhouette className="w-3.5 h-3.5" />
              </h4>
              <ul className="space-y-2 text-cocoa/75">
                <li><Link to="/login" className="hover:text-rose transition-colors">Customer Login</Link></li>
                <li><Link to="/profile" className="hover:text-rose transition-colors">My Profile</Link></li>
                <li><Link to="/checkout" className="hover:text-rose transition-colors">Checkout</Link></li>
              </ul>
            </div>
          </div>

          <div className="rounded-2xl bg-white/80 border border-beige/80 p-5 shadow-soft space-y-2">
            <div className="flex items-center gap-2 text-rose font-semibold text-xs uppercase tracking-widest">
              <BunnyMark className="w-5 h-5" />
              <span>Crafted With Love</span>
            </div>
            <p className="text-sm text-cocoa/80 leading-relaxed">
              Every loop is crocheted by hand, making each bloom and keychain subtly one-of-a-kind for someone special.
            </p>
          </div>
        </div>

        <div className="border-t border-beige/60 py-4 text-center text-xs text-cocoa/65 flex items-center justify-center gap-1.5">
          <span>© {new Date().getFullYear()} NS Craft Blooms — With Love</span>
          <BunnySilhouette className="w-3.5 h-3.5" />
        </div>
      </div>
    </footer>
  );
}
