// Standalone preview build. BUILT = the assets folder of a current public build (for the site's own shell CSS).
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = resolve(here, '../../../..');
const prior = resolve(here, '../../number-page-live-337-20261224/app');
const built = process.env.BUILT || resolve(repo, 'public-reading-deploy/dist/assets');
// The number page's stylesheets as the site builds them, picked by chunk name (file names carry a hash).
const SHELL = ['2029', 'Sod2029Shell', 'SpatialMethodStage2029', 'royal2029', 'gematriaFindingIdentity', 'SignatureResearchIcon', 'CurationMark2029', 'MethodLens2029',
  'CanonicalVerseCards2029', 'NumberCore2029', 'worldJourneyProjection', 'ResearchActions2029', 'Number2029Page', 'royalShell2029', 'Timeline2029', 'worldFindingShare',
  'NumberLivingWorld2029', 'ZviFindingCards2029', 'NumberMaterialOrbit2029'];
// The preview reuses the real calculation box and crossings view from the earlier preview folders, without copying them.
const reuse = {
  name: 'reuse-preview-parts', enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/number-page-live-337-20261224/app/Stage.jsx')) return { code: code + '\nexport { Parts, scene };\n', map: null };
    if (id.endsWith('/number-crossings-337-20261224/app/App.jsx')) {
      if (!code.includes('const wide = useWide();')) throw new Error('crossings view changed: column override no longer applies');
      return { code: code.replace('const wide = useWide();', 'const wide = 1;') + '\nexport { Both };\n', map: null };
    }
    return null;
  },
};
const shellCss = {
  name: 'shell-css',
  resolveId: id => (id === 'virtual:shell-css' ? '\0shell-css.js' : null),
  load(id) {
    if (id !== '\0shell-css.js') return null;
    const files = readdirSync(built);
    return SHELL.map(name => {
      const file = files.find(f => f.startsWith(name + '-') && f.endsWith('.css') && f.slice(name.length + 1).length <= 13);
      if (!file) throw new Error('shell stylesheet not found in BUILT: ' + name);
      return `import ${JSON.stringify(resolve(built, file))};`;
    }).join('\n');
  },
};

export default defineConfig({
  root: here, base: './', publicDir: false, plugins: [reuse, shellCss, react()],
  define: { 'import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW': JSON.stringify('true') },
  resolve: { alias: [
    { find: /^.*\/GemOperand2029\.jsx$/, replacement: resolve(prior, 'stubs/gem.jsx') },
    { find: /^.*\/RoyalMotion2029\.jsx$/, replacement: resolve(prior, 'stubs/motion.jsx') },
    { find: /^.*\/RoyalProduct2029\.jsx$/, replacement: resolve(prior, 'stubs/motion.jsx') },
    { find: /^\.\/stubs\/api\.js$/, replacement: resolve(here, 'stubs/api.js') },
    { find: /^\.\/stubs\/verses\.js$/, replacement: resolve(here, 'stubs/verses.js') },
  ] },
  build: { outDir: process.env.LAB_OUT || resolve(here, 'dist'), emptyOutDir: true, assetsInlineLimit: 20000, chunkSizeWarningLimit: 5000 },
  server: { fs: { allow: [repo, built] } },
});
