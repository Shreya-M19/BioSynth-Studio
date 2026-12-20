/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#080d1a',
        panel: '#0f172a',
        elevated: '#1e293b',
        bioteal: '#14b8a6',
      },
    },
  },
  plugins: [],
};
