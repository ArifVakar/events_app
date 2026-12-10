import containerQueries from '@tailwindcss/container-queries';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  // Container queries let the landing page react to the width of its box, not the window,
  // so the mobile preview inside the builder really shows the mobile layout.
  plugins: [containerQueries],
};
