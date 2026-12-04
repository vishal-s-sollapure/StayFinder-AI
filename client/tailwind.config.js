/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#FAF7F2',
          soft: '#FFFFFF',
          muted: '#F3EDE3',
        },
        charcoal: {
          DEFAULT: '#1E1B18',
          soft: '#46403A',
          muted: '#6B635B',
        },
        terracotta: {
          DEFAULT: '#9A5B3E',
          dark: '#7E472E',
          light: '#F6ECE7',
        },
        sand: {
          DEFAULT: '#E8E0D5',
          light: '#F2ECE3',
          dark: '#CFC3B3',
        },
        sage: {
          DEFAULT: '#3F5E4D',
          dark: '#2F493B',
          light: '#EBF1ED',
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
        card: '0 8px 24px -12px rgba(30, 27, 24, 0.08)',
        'card-hover': '0 16px 36px -14px rgba(30, 27, 24, 0.13)',
        pill: '0 12px 32px -12px rgba(30, 27, 24, 0.12)',
      },
    },
  },
  plugins: [],
};
