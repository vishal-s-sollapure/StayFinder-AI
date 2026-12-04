/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        limestone: {
          DEFAULT: '#F6F4EF',
          white: '#FFFFFF',
          sand: '#EBE7DF',
        },
        olive: {
          DEFAULT: '#2E3A2F',
          hover: '#1F2720',
          charcoal: '#1F2720',
          sage: '#4A5D4E',
        },
        /* Backward-compatible semantic token aliases mapped cleanly to Limestone & Olive */
        ivory: {
          DEFAULT: '#F6F4EF',
          soft: '#FFFFFF',
          muted: '#EBE7DF',
        },
        charcoal: {
          DEFAULT: '#1F2720',
          soft: '#3B463C',
          muted: '#5D665E',
        },
        terracotta: {
          DEFAULT: '#2E3A2F',
          dark: '#1F2720',
          light: '#EBE7DF',
        },
        sand: {
          DEFAULT: '#DDD7CC',
          light: '#EBE7DF',
          dark: '#C4BCB0',
        },
        sage: {
          DEFAULT: '#4A5D4E',
          dark: '#2E3A2F',
          light: '#EBE7DF',
          900: '#2E3A2F',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 30px -15px rgba(31, 39, 32, 0.08)',
        'card-hover': '0 18px 42px -16px rgba(31, 39, 32, 0.14)',
        pill: '0 20px 50px -15px rgba(31, 39, 32, 0.14)',
      },
    },
  },
  plugins: [],
};
