import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['./tests/setup.ts'],
    hookTimeout: 60000,
    testTimeout: 20000,
    clearMocks: true,
    restoreMocks: true,
    server: {
      deps: {
        inline: ['mathpix-markdown-it'],
      },
    },
  },
});
