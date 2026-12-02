/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF7EA',
        blush: '#F8D9DF',
        rose: '#E97F98',
        beige: '#EAD9C2',
        cocoa: '#49342F',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        script: ['"Sacramento"', '"Dancing Script"', 'cursive'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 12px 35px -10px rgba(73, 52, 47, 0.08)',
        card: '0 20px 45px -15px rgba(73, 52, 47, 0.10)',
        rose: '0 12px 28px -8px rgba(233, 127, 152, 0.45)',
      },
    },
  },
  plugins: [],
};
