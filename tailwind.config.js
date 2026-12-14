/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        deep: {
          DEFAULT: '#18324f',
          2: '#ffffff',
        },
        surface: '#ffffff',
        foam: '#18324f',
        mist: '#637187',
        lagoon: {
          teal: '#00c8a4',
          green: '#32c76c',
          blue: '#438bff',
          pink: '#ff4f79',
          blush: '#ffb078',
          yellow: '#ffd43b',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        body: ['Outfit', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 18px 55px -34px rgba(24, 50, 79, 0.34)',
      },
    },
  },
  plugins: [],
};
