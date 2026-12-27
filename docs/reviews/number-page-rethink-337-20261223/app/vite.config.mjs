// Standalone comparison preview. It imports the canonical engine, symbols, palette and sheet; nothing here ships.
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import react from '../../../../node_modules/@vitejs/plugin-react/dist/index.js';
const here = fileURLToPath(new URL('.', import.meta.url));
const repo = resolve(here, '../../../..');
export default {
  root: here, base: './', publicDir: false, plugins: [react()],
  resolve: { dedupe: ['react', 'react-dom'], alias: [{ find: /^.*\/(RoyalMotion2029|RoyalProduct2029)\.jsx$/, replacement: resolve(here, 'stub-motion.js') }] },
  server: { fs: { allow: [repo] } },
  build: { outDir: process.env.LAB_OUT || resolve(here, 'dist'), emptyOutDir: true, assetsInlineLimit: 1_000_000, chunkSizeWarningLimit: 9000, cssCodeSplit: false, modulePreload: false },
};
