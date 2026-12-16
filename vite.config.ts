import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  // Use '/Bonaval/' for GitHub Pages production builds and '/' for local dev
  base: command === 'build' ? '/Bonaval/' : '/',
  server: {
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
}));
