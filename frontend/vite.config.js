import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In development the Vite server forwards /api and /uploads to the Express API,
// so the browser sees one origin and the login cookie just works.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
});
