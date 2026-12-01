import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// The lab builds to dist/lab/. The codelab is built into dist/codelab/ by scripts/build-codelab.mjs.
// In dev only, a local GEMINI_API_KEY is injected for testing. A build never contains a key.
export default defineConfig(({command}) => ({
  root: path.join(import.meta.dirname, 'lab'),
  base: './',
  plugins: [react()],
  server: {port: 5174, strictPort: true},
  build: {outDir: path.join(import.meta.dirname, 'dist/lab'), emptyOutDir: true, chunkSizeWarningLimit: 2000},
  define: {__DEV_KEY__: JSON.stringify(command === 'serve' ? process.env.GEMINI_API_KEY ?? '' : '')},
}));
