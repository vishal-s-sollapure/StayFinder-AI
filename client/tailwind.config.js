/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#F8F5EF',
          soft: '#FCFBF8',
          muted: '#EFE9DD',
        },
        charcoal: {
          DEFAULT: '#292722',
          soft: '#4B473F',
          muted: '#6B665C',
        },
        terracotta: {
          DEFAULT: '#A65F45',
          dark: '#8A4932',
          light: '#F4EAE5',
        },
        sand: {
          DEFAULT: '#D8C7B0',
          light: '#EAE0D2',
          dark: '#B8A386',
        },
        sage: {
          DEFAULT: '#657563',
          dark: '#4A5748',
          light: '#EBF0EA',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 30px -12px rgba(41, 39, 34, 0.08)',
        'card-hover': '0 18px 38px -14px rgba(41, 39, 34, 0.14)',
        pill: '0 16px 40px -14px rgba(41, 39, 34, 0.14)',
      },
    },
  },
  plugins: [],
};
