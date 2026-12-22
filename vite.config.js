import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The API runs on :4000 (backend/). Proxying keeps the dashboard same-origin in development.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5174, proxy: { '/api': 'http://localhost:4000' } },
  preview: { port: 4174, proxy: { '/api': 'http://localhost:4000' } },
});
