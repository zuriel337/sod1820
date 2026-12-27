// Preview of the live calculator with a royal skin. The product source is imported as-is; nothing here ships.
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { mergeConfig } from 'vite';
import base from '../../../../vite.config.js';
const here = fileURLToPath(new URL('.', import.meta.url));
const repo = resolve(here, '../../../..');
export default {
  root: here,
  base: './',
  publicDir: resolve(repo, 'public'),
  resolve: { alias: [{ find: /^\.\/recorded\.json$/, replacement: process.env.REC || resolve(here, 'recorded.json') }, { find: /^.*\/FusionNumberStage2029\.jsx$/, replacement: resolve(here, 'FusionNumberStageRoyal.jsx') }, { find: /^.*\/CalculatorDiamond2029\.jsx$/, replacement: resolve(here, 'CalculatorDiamondRoyal.jsx') }, ...base.resolve.alias] },
  plugins: base.plugins.filter(p => !p || Array.isArray(p) || !p.name?.startsWith('royal-')),
  define: { ...base.define, 'import.meta.env.VITE_PUBLIC_READING_RELEASE': JSON.stringify('public-reading-20261101'),
    'import.meta.env.VITE_MAP_READING_RELEASE': JSON.stringify('true'), __SOD_PUBLIC_READING_PRODUCTION_ARTIFACT__: 'false' },
  server: { fs: { allow: [repo] } },
  build: { outDir: process.env.LAB_OUT || resolve(here, 'dist'), emptyOutDir: true, copyPublicDir: false, chunkSizeWarningLimit: 9000, cssCodeSplit: false, modulePreload: false, rollupOptions: { output: { codeSplitting: false } } },
};
