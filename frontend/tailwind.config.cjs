/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        slateInk: '#1D2A34',
        ocean: '#0A6E8A',
        ember: '#D35C37',
        mist: '#F2F5F7',
      },
      boxShadow: {
        card: '0 14px 40px rgba(17, 37, 49, 0.08)',
      },
    },
  },
  plugins: [],
};
