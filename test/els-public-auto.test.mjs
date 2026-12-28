// The native library fixture uses the real route and query adapter, with no external requests.
import { LOCAL_ONLY } from "./helpers/localNetworkOnly.mjs";
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { libraryFixturePlugin } from './fixtures/els-library-browser-fixture.mjs';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { /* optional like the native suite */ }
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : chromium?.executablePath());
test('ELS library retains credit and exposes confirmed hide to administrators only', {
  skip: !chromium || !existsSync(executablePath), timeout: 90000,
}, async t => {
  const server = await createServer({ configFile: false, plugins: [libraryFixturePlugin(), react()], server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  t.after(() => server.close());
  const browser = await chromium.launch({ ...LOCAL_ONLY, headless: true, executablePath });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => t.diagnostic(e.message));
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/fixture?library=public');
  await page.waitForFunction(() => window.__switchLibraryUser && window.__libraryCalls.length);
  await page.evaluate(async () => {
    const theme = await import('/src/lib/research/postArticleFrame2029.js');
    const frame = document.querySelector('.sod29-root');
    frame.style.cssText += ';' + theme.postArticleFramePaletteStyle2029('light') + theme.postArticleFrameConstantStyle2029();
    frame.style.gridTemplateColumns = 'minmax(0,1fr)';
    window.__libraryRows = [
      { id: 'original', title: 'אליהו', author_name: 'חוקר לדוגמה', search_term: 'אליהו', slug: 'אליהו-1820',
        skip_distance: 1820, start_index: 37550, direction: 'back', scope: 'torah', corpus_id: '0b022e8eef6f9c16',
        source: 'community', status: 'published', visibility: 'public', library_published_at: '2026-12-11T15:00:00Z' },
      { id: 'private', title: 'private fixture', status: 'draft', visibility: 'private' },
    ];
    window.__switchLibraryUser(null);
  });
  const library = page.getByRole('region', { name: 'ספריית הצפנים' });
  const hide = library.getByRole('button', { name: 'הסתר מהציבור' });
  await library.getByText('חוקר לדוגמה').waitFor();
  assert.equal(await library.locator('article').count(), 1);
  assert.equal(await hide.count(), 0);
  await page.evaluate(() => window.__switchLibraryUser('fixture-admin'));
  await hide.click();
  assert.equal(await page.evaluate(() => window.__libraryRpc?.length || 0), 0);
  for (const width of [320,360,390,1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    if (process.env.ELS_PROOF_DIR) await page.screenshot({ path: process.env.ELS_PROOF_DIR + '/library-' + width + '.png', fullPage: true });
  }
  await library.getByRole('button', { name: 'אישור הסתרה' }).click();
  await library.getByText('חוקר לדוגמה').waitFor({ state: 'detached' });
  assert.deepEqual(await page.evaluate(() => window.__libraryRpc), [{ name:'moderate_els_matrix', body:{p_id:'original',p_status:'hidden'} }]);
});
