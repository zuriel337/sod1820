// The owner's recording from a real phone (26.12.2026): words, then curtains, then an empty place, then the Home. Here the same address is held at
// each of its three moments (the document alone, the frame with the Home still loading, the settled page) and measured: the opening stands in its place,
// size, colour, words and addresses from the first paint, in the three lights, and is never missing in between.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { firstWordsHtml2029, withFirstWords2029 } from '../public-reading-deploy/first-words.js';
import { withRoutePreloads2029 } from '../public-reading-deploy/route-preload.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const manifest = JSON.parse(await readFile(new URL('../public-reading-deploy/dist/.vite/manifest.json', import.meta.url), 'utf8'));
const entry = `/${manifest['2029.html'].file}`, living = `/${manifest['src/components/experience2029/HomeLiving2029.jsx'].file}`;
const open = ['lock_books', 'lock_els', 'lock_heichal', 'lock_world', 'lock_number', 'lock_number_reading', 'lock_name_reading', 'lock_reality'];
let held = {};
const fixture = await startFixture({ deploymentCsp: true,
  asset: async ({ path }) => { await held[path]?.promise; return null; },
  supabase: ({ url }) => url.pathname === '/rest/v1/site_flags' ? { body: open.map(key => ({ key, enabled: false })) } : null,
  documentFor: ({ path, template }) => withFirstWords2029(withRoutePreloads2029(template, { path, status: 200 }), path === '/' ? firstWordsHtml2029({ kind: 'home' }) : '').html });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: fixture.chromiumArgs, env: fixture.browserEnv });
after(async () => { for (const hold of Object.values(held)) hold.resolve(); await browser.close(); await fixture.close(); });

const context = (width, height, theme, extra = {}) => browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, ignoreHTTPSErrors: true, serviceWorkers: 'allow', reducedMotion: 'reduce', ...extra })
  .then(async made => { await made.addInitScript(preset => { localStorage.setItem('sod2029:theme-preset', preset); localStorage.setItem('sod2029:theme-preset-seeded', '1'); }, theme); return made; });

const PARTS = [['.ho-title', '.entry337 h1'], ['.ho-gates a:nth-child(1)', '.entry337 a[href="/start"]'], ['.ho-gates a:nth-child(2)', '.entry337 a[href*="mafteach"]'], ['.ho-open', '#news337'],
  ...[1, 2, 3].flatMap(i => ['', '>:is(strong)', '>:is(span):last-child'].map(part => [`.ho-doors>a:nth-child(${i})${part}`, `.passages337>a:nth-child(${i})${part}`]))];
const read = (page, side) => page.evaluate(([parts, side]) => parts.map(pair => {
  const node = document.querySelector(pair[side]);
  if (!node) return null;
  const { left, top, width, height } = node.getBoundingClientRect(), style = getComputedStyle(node);
  return { box: [left, top, width, height], look: [style.color, style.fontSize, style.fontWeight, style.letterSpacing, style.fontFamily.split(',')[0]], words: node.innerText.replace(/\s+/g, ' ').trim(), href: decodeURI(node.getAttribute('href') || '') };
}), [PARTS, side]);

for (const [width, height, theme] of [[320, 640, 'parchment'], [390, 844, 'dark'], [980, 1700, 'light'], [1440, 900, 'dark'], [1440, 900, 'parchment']])
  test(`the Home's opening stands in its place from the first paint at ${width}px in ${theme}`, { timeout: 60000 }, async () => {
    held = { [entry]: Promise.withResolvers(), [living]: Promise.withResolvers() };
    const made = await context(width, height, theme);
    try {
      const page = await made.newPage();
      await page.goto(`${fixture.origin}/`, { waitUntil: 'commit' });
      await page.locator('.ho-doors a').nth(2).waitFor();
      await page.evaluate(() => { window.gone = 0; const look = () => { if (![...document.querySelectorAll('.ho-title,.entry337 h1')].some(node => node.getClientRects().length)) window.gone++; requestAnimationFrame(look); }; look(); return document.fonts.ready; });
      await page.waitForTimeout(200);
      const drawn = await read(page, 0);
      const words = await page.locator('[data-first-words] h1').evaluate(node => ({ top: node.getBoundingClientRect().top, seen: node.checkVisibility({ opacityProperty: true, visibilityProperty: true }), wide: document.documentElement.scrollWidth - innerWidth }));
      assert.ok(words.seen && words.top >= height, `the public words continue below the first screen (${words.top}) and are not hidden`);
      assert.ok(words.wide <= 0, 'no sideways scroll');
      held[entry].resolve();
      await page.locator('.h29-living-reserve .ho').waitFor();
      await page.locator('.h29-living-reserve [data-first-words] h1').waitFor();
      await page.waitForTimeout(200);
      const waiting = await read(page, 0);
      held[living].resolve();
      await page.locator('.passages337>a').nth(2).waitFor();
      await page.waitForTimeout(700);
      const real = await read(page, 1);
      for (const [i, [name]] of PARTS.entries()) for (const [moment, seen] of [['document', drawn[i]], ['frame', waiting[i]]]) {
        assert.ok(seen && real[i], `${name}: present`);
        const off = Math.max(...seen.box.map((value, k) => Math.abs(value - real[i].box[k])));
        assert.ok(off <= 1.5, `${moment} ${name}: ${seen.box} → ${real[i].box}`);
        assert.deepEqual([seen.look, seen.words, seen.href], [real[i].look, real[i].words, real[i].href], `${moment} ${name}`);
      }
      assert.equal(await page.evaluate(() => window.gone), 0, 'no frame without the opening');
      assert.equal(await page.locator('.ho,[data-first-words]').count(), 0, 'the drawing and the words leave with the real opening in place');
    } finally { for (const hold of Object.values(held)) hold.resolve(); await made.close(); }
  });

test('without scripts, and when the tools cannot load, the words follow the rooms at once', { timeout: 60000 }, async () => {
  held = {};
  const below = page => page.evaluate(() => document.querySelector('[data-first-words] h1').getBoundingClientRect().top - document.querySelector('.ho-doors').getBoundingClientRect().bottom);
  const plain = await context(390, 844, 'dark', { javaScriptEnabled: false }), broken = await context(390, 844, 'dark');
  try {
    const page = await plain.newPage();
    await page.goto(`${fixture.origin}/`);
    const gap = await below(page);
    assert.ok(gap >= 0 && gap < 120, `words ${gap}px below the rooms`);
    await page.locator('.ho-doors a').nth(1).focus();
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '/gematria');
    const reading = await broken.newPage();
    await reading.route('**/assets/2029-*.js', route => route.abort());
    await reading.goto(`${fixture.origin}/`, { waitUntil: 'commit' });
    await reading.locator('[data-sod-reading-only]').waitFor({ timeout: 45000 });
    const left = await below(reading);
    assert.ok(left >= 0 && left < 120, `words ${left}px below the rooms`);
  } finally { await plain.close(); await broken.close(); }
});
