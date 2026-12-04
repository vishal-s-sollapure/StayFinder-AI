/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#E6EAE3',
          soft: '#F2F4EF',
          muted: '#DCE2D8',
        },
        charcoal: {
          DEFAULT: '#1A211C',
          soft: '#354038',
          muted: '#5A655D',
        },
        terracotta: {
          DEFAULT: '#9A5B3E',
          dark: '#824A30',
          light: '#EDE2DC',
        },
        sand: {
          DEFAULT: '#CBD2C5',
          light: '#DCE2D8',
          dark: '#AEB7A9',
        },
        sage: {
          DEFAULT: '#3B6E52',
          dark: '#2D553F',
          light: '#DCE5DE',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        editorial: '16px',
        'editorial-lg': '18px',
      },
      boxShadow: {
        card: '0 8px 24px -12px rgba(26, 33, 28, 0.09)',
        'card-hover': '0 16px 36px -14px rgba(26, 33, 28, 0.14)',
        pill: '0 12px 32px -12px rgba(26, 33, 28, 0.12)',
      },
    },
  },
  plugins: [],
};
