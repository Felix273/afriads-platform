/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#edf4ed',
          100: '#dceadc',
          200: '#bdd5c0',
          500: '#4b7f5a',
          600: '#2f6f4e',
          700: '#275b40',
          900: '#183f2c',
        },
        indigo: {
          50: '#edf4ed',
          100: '#dceadc',
          200: '#bdd5c0',
          300: '#9ab99f',
          400: '#73977d',
          500: '#4b7f5a',
          600: '#2f6f4e',
          700: '#275b40',
          800: '#214a36',
          900: '#183f2c',
          950: '#122d20',
        },
        slate: {
          50: '#f8f8f5',
          100: '#f1f2ed',
          200: '#e4e6de',
          300: '#d1d4ca',
          400: '#a0a597',
          500: '#777d70',
          600: '#5d6457',
          700: '#454c40',
          800: '#2c322a',
          900: '#171b16',
          950: '#10140f',
        },
        fintech: {
          50: '#edf4ed',
          100: '#dceadc',
          200: '#bdd5c0',
          500: '#4b7f5a',
          600: '#2f6f4e',
          700: '#275b40',
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'system-ui',
          'sans-serif'
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'monospace'
        ]
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        'card': '0 1px 3px 0 rgba(23, 27, 22, 0.04), 0 1px 2px -1px rgba(23, 27, 22, 0.04)',
        'card-hover': '0 8px 24px -8px rgba(23, 27, 22, 0.12), 0 2px 8px -2px rgba(23, 27, 22, 0.05)',
        'glow-brand': '0 0 16px -2px rgba(47, 111, 78, 0.22)',
      }
    },
  },
  plugins: [],
}
