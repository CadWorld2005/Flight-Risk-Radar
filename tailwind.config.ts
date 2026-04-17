import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'display':  ['3.75rem', { lineHeight: '1', letterSpacing: '-0.025em', fontWeight: '700' }],
        'display-sm': ['3rem', { lineHeight: '1', letterSpacing: '-0.025em', fontWeight: '700' }],
        'heading':  ['2rem', { lineHeight: '1.2', letterSpacing: '-0.025em', fontWeight: '600' }],
        'title':    ['1.25rem', { lineHeight: '1.4', letterSpacing: '-0.01em', fontWeight: '600' }],
        'body-lg':  ['1.125rem', { lineHeight: '1.75' }],
        'body':     ['0.9375rem', { lineHeight: '1.7' }],
        'detail':   ['0.8125rem', { lineHeight: '1.5' }],
        'caption':  ['0.75rem', { lineHeight: '1.5' }],
        'micro':    ['0.6875rem', { lineHeight: '1.4' }],
      },
      colors: {
        brand: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        surface: {
          DEFAULT: '#0a0a0a',
          muted:   '#0f0f0f',
          subtle:  '#141414',
          elevated: '#171717',
          card:    'rgba(38, 38, 38, 0.7)',
        },
        neutral: {
          50:  '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5',
          300: '#d4d4d4',
          400: '#a3a3a3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717',
          950: '#0a0a0a',
        },
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        'soft':     '0 1px 2px 0 rgb(0 0 0 / 0.2)',
        'card':     '0 1px 3px 0 rgb(0 0 0 / 0.3), 0 1px 2px -1px rgb(0 0 0 / 0.2)',
        'elevated': '0 4px 6px -1px rgb(0 0 0 / 0.4), 0 2px 4px -2px rgb(0 0 0 / 0.2)',
        'float':    '0 8px 30px rgb(0 0 0 / 0.4)',
        'glow':     '0 0 20px rgb(99 102 241 / 0.25)',
        'glow-lg':  '0 0 40px rgb(99 102 241 / 0.15), 0 0 80px rgb(99 102 241 / 0.05)',
        'glow-sm':  '0 0 10px rgb(99 102 241 / 0.2)',
        'inner-glow': 'inset 0 1px 0 0 rgb(255 255 255 / 0.05)',
      },
      animation: {
        'fadeIn':     'fadeIn 0.6s ease-out both',
        'slideUp':    'slideUp 0.5s ease-out both',
        'slideDown':  'slideDown 0.3s ease-out both',
        'scaleIn':    'scaleIn 0.2s ease-out both',
      },
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%':   { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%':   { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '200% center' },
          '100%': { backgroundPosition: '-200% center' },
        },
      },
    },
  },
  plugins: [],
}

export default config
