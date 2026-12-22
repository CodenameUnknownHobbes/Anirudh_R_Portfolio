import { defineConfig } from 'vite';
import { plainViewPlugin } from './build/plain-view.js';

export default defineConfig({
  plugins: [plainViewPlugin()],
  build: {
    outDir: 'dist',
    // Keep fonts as files: the CSP does not allow data: URLs.
    assetsInlineLimit: 0,
    // The polyfill calls fetch(), which the CSP blocks.
    modulePreload: { polyfill: false },
  },
});
