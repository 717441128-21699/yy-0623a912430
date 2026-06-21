/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        brand: {
          50: '#E8F0FE',
          100: '#C5D9FC',
          200: '#9FBFF9',
          300: '#78A5F6',
          400: '#5A8FF4',
          500: '#1B2A4A',
          600: '#162240',
          700: '#111A33',
          800: '#0C1226',
          900: '#070A19',
        },
        coral: {
          50: '#FFF1ED',
          100: '#FFDDD4',
          200: '#FFC4B4',
          300: '#FFA98E',
          400: '#FF8D6A',
          500: '#FF6B4A',
          600: '#E5553A',
          700: '#C0402C',
          800: '#9C2E1F',
          900: '#781E14',
        },
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
        },
        amber: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
        },
        slate: {
          750: '#293548',
        }
      },
      fontFamily: {
        sans: ['"Noto Sans SC"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
