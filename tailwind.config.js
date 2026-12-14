/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        deep: {
          DEFAULT: '#242631',
          2: '#ffffff',
        },
        surface: '#ffffff',
        foam: '#242631',
        mist: '#6f7180',
        lagoon: {
          teal: '#1bc0ba',
          green: '#febd17',
          blue: '#8095e4',
          pink: '#f94680',
          blush: '#fdb8d9',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        body: ['Outfit', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 18px 55px -34px rgba(36, 38, 49, 0.34)',
      },
    },
  },
  plugins: [],
};
