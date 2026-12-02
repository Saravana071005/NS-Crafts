import React from 'react';

/**
 * Cute minimalist rabbit outline icon used in place of heart decorations across NS Craft Blooms.
 */
export function BunnyMark({ className = 'w-4 h-4', stroke = '#E97F98', fill = '#F8D9DF' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="11.5" cy="8.5" rx="3" ry="6.5" transform="rotate(-8 11.5 8.5)" fill={fill} stroke={stroke} strokeWidth="1.8" />
      <ellipse cx="20.5" cy="8.5" rx="3" ry="6.5" transform="rotate(8 20.5 8.5)" fill={fill} stroke={stroke} strokeWidth="1.8" />
      <circle cx="16" cy="20" r="8" fill="#FFFFFF" stroke={stroke} strokeWidth="1.8" />
      <circle cx="13" cy="19" r="1.1" fill="#49342F" />
      <circle cx="19" cy="19" r="1.1" fill="#49342F" />
      <ellipse cx="16" cy="21.4" rx="1.4" ry="1" fill={stroke} />
      <circle cx="10.8" cy="21" r="1.4" fill={fill} opacity="0.9" />
      <circle cx="21.2" cy="21" r="1.4" fill={fill} opacity="0.9" />
    </svg>
  );
}

/**
 * Tiny double-ear bunny silhouette bullet replacing hearts on feature/detail lines.
 */
export function BunnySilhouette({ className = 'w-3.5 h-3.5', color = '#E97F98' }) {
  return (
    <svg viewBox="0 0 24 24" fill={color} className={className} aria-hidden="true">
      <path d="M8.5 2C7.1 2 6 4.4 6 7.4c0 1.4.3 2.7.7 3.7C5.6 12.1 5 13.5 5 15c0 3.3 3.1 6 7 6s7-2.7 7-6c0-1.5-.6-2.9-1.7-3.9.4-1 .7-2.3.7-3.7C18 4.4 16.9 2 15.5 2c-1.2 0-2.2 1.8-2.4 4.3-.3-.1-.7-.1-1.1-.1s-.8 0-1.1.1C10.7 3.8 9.7 2 8.5 2z" />
    </svg>
  );
}

/**
 * Handwritten-style NS Craft Blooms brand logo with cute rabbit emblem and tagline.
 */
export function RabbitBrandLogo({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      <div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-blush/60 border border-rose/30 shadow-sm transition-transform duration-300 group-hover:scale-105">
        <BunnyMark className="w-7 h-7" stroke="#49342F" fill="#F8D9DF" />
      </div>
      <div className="flex flex-col leading-none">
        <span className="font-script text-2xl sm:text-[1.75rem] text-cocoa tracking-wide -mb-0.5">
          NS Craft Blooms
        </span>
        {!compact && (
          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.22em] text-rose font-semibold pl-0.5">
            <span>With Love</span>
            <BunnySilhouette className="w-2.5 h-2.5" color="#E97F98" />
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Charming empty-state illustration featuring a cozy rabbit & yarn ball.
 */
export function EmptyBunnyIllustration({ title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-3xl bg-white/70 border border-beige/70 shadow-soft max-w-lg mx-auto">
      <svg
        viewBox="0 0 180 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-40 h-32 mb-4"
        aria-hidden="true"
      >
        <ellipse cx="90" cy="122" rx="64" ry="10" fill="#EAD9C2" opacity="0.6" />
        {/* Yarn ball */}
        <circle cx="122" cy="96" r="20" fill="#F8D9DF" stroke="#49342F" strokeWidth="2.2" />
        <path d="M106 88C115 84 128 89 138 99" stroke="#E97F98" strokeWidth="2" strokeLinecap="round" />
        <path d="M104 98C116 95 129 102 135 111" stroke="#E97F98" strokeWidth="2" strokeLinecap="round" />
        <path d="M113 78C121 86 123 102 117 115" stroke="#49342F" strokeWidth="1.6" strokeLinecap="round" opacity="0.45" />
        <path d="M140 105C154 106 158 118 148 122" stroke="#E97F98" strokeWidth="2" strokeLinecap="round" />
        {/* Rabbit */}
        <ellipse cx="64" cy="38" rx="8" ry="20" transform="rotate(-10 64 38)" fill="#F8D9DF" stroke="#49342F" strokeWidth="2.2" />
        <ellipse cx="86" cy="37" rx="8" ry="20" transform="rotate(10 86 37)" fill="#F8D9DF" stroke="#49342F" strokeWidth="2.2" />
        <ellipse cx="75" cy="92" rx="26" ry="24" fill="#FFFFFF" stroke="#49342F" strokeWidth="2.2" />
        <circle cx="75" cy="64" r="20" fill="#FFFFFF" stroke="#49342F" strokeWidth="2.2" />
        <circle cx="67" cy="62" r="2.2" fill="#49342F" />
        <circle cx="83" cy="62" r="2.2" fill="#49342F" />
        <ellipse cx="75" cy="67" rx="2.8" ry="2" fill="#E97F98" />
        <circle cx="62" cy="67" r="3" fill="#F8D9DF" />
        <circle cx="88" cy="67" r="3" fill="#F8D9DF" />
        <circle cx="48" cy="108" r="6" fill="#FFFFFF" stroke="#49342F" strokeWidth="2" />
        {/* Sparkles */}
        <path d="M35 50L37 44L39 50L45 52L39 54L37 60L35 54L29 52L35 50Z" fill="#E97F98" opacity="0.6" />
        <path d="M142 42L144 38L146 42L150 44L146 46L144 50L142 46L138 44L142 42Z" fill="#E97F98" opacity="0.6" />
      </svg>
      <h3 className="font-serif text-2xl font-semibold text-cocoa mb-2">{title}</h3>
      <p className="text-sm text-cocoa/75 mb-5 max-w-sm leading-relaxed">{subtitle}</p>
      {action}
    </div>
  );
}
