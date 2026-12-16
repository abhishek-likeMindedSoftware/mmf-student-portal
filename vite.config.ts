/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@shared$/, replacement: fileURLToPath(new URL('./src/shared/index.ts', import.meta.url)) },
      { find: /^@shared\//, replacement: fileURLToPath(new URL('./src/shared/', import.meta.url)) },
    ],
  },
  // /api goes to the real backend.
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: process.env.API_PROXY_TARGET ?? 'https://localhost:7101', changeOrigin: true, secure: false },
      // The live message channel (SignalR) runs over a WebSocket.
      '/hubs': { target: process.env.API_PROXY_TARGET ?? 'https://localhost:7101', changeOrigin: true, secure: false, ws: true },
    },
  },
  build: { sourcemap: true },
  test: { environment: 'jsdom', globals: true, setupFiles: ['./src/test/setup.ts'], css: false },
});
