import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base path allows deploying dist/ cleanly on any GitHub Pages subpath
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/katex/')) {
            return 'katex';
          }
          if (id.includes('/node_modules/')) {
            return 'vendor';
          }
          return undefined;
        },
      },
    },
  },
});
