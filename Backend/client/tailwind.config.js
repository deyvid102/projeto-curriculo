/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: {
        ink: '#172033',
        muted: '#778196',
        brand: { DEFAULT: '#6258e8', dark: '#5045d4', pale: '#efedff' },
      },
      boxShadow: {
        card: '0 12px 40px rgba(32, 38, 70, .06)',
        soft: '0 6px 20px rgba(32, 38, 70, .05)',
      },
    },
  },
  plugins: [],
};
