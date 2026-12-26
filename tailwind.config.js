/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  // Gates every `hover:` utility behind `@media (hover: hover) and
  // (pointer: fine)` at the CSS level. Without this, hover states (used
  // pervasively across this app -- nav tabs, calendar day cells, buttons)
  // fire as a stuck highlight on tap on the tablets this app runs on
  // in-store, since touch devices report a synthetic hover on tap.
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      colors: {
        // Rebuilt around the brand's three greens (600/500/300 are their
        // exact hex; the rest interpolated in HSL at the same ~140° hue
        // for a smooth, coherent ramp). "hunter" kept as the token name —
        // still an accurate description of this deeper forest green.
        hunter: {
          50:  '#F7F8F7',
          100: '#E8EDEA',
          200: '#C4D4C9',
          300: '#98B5A1',
          400: '#589D6F',
          500: '#306F44',
          600: '#183F26',
          700: '#12301C',
          800: '#0E2516',
          900: '#091A0F',
          950: '#06110A',
        },
        gold: '#E8B14D',
        // Neutrals carry a little of the brand green instead of Tailwind's blue,
        // at the same lightness, so contrast is unchanged.
        slate: {
          50:  '#F7F9F7',
          100: '#EFF3F0',
          200: '#DFE6E1',
          300: '#C8D2CB',
          400: '#93A298',
          500: '#62736A',
          600: '#46554C',
          700: '#324039',
          800: '#1D2A22',
          900: '#111C15',
        },
      },
      borderRadius: { sm: '5px' },
      boxShadow: { sm: '0 1px 2px rgba(18,48,28,0.05), 0 4px 14px rgba(18,48,28,0.05)' },
    },
  },
  plugins: [],
}

