/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Vite dev server proxies API calls to the Express backend so the frontend
// always uses relative /api URLs (works in dev, preview and production).
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    // Allow any host so the app works behind sandbox preview proxies.
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    css: true,
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
