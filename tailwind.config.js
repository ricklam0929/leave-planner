/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        hunter: {
          50:  '#F0F7F1',
          100: '#D9EADB',
          200: '#B3D5B8',
          300: '#7AB882',
          400: '#4E9A58',
          500: '#3E7045',
          600: '#355E3B',
          700: '#2D4F33',
          800: '#253F2A',
          900: '#1A2E1D',
          950: '#0F1C11',
        },
      },
    },
  },
  plugins: [],
}

