// Foundation 16, the phone's speed (ZURIEL, 29.12.2026: a permanent check against a slowdown in future releases). What the reader's phone calls "the page has loaded" is the moment its
// largest element stood on the first screen. On 22.12.2026 one decorative picture became that element and came only after all of the application's code: about four seconds were added on
// a phone without one test failing. Time depends on the machine; order does not. So each public address is held at its document, with the application's code not there yet, and then let
// go: the largest picture of the site's own on the settled first screen must already have stood there in the document. On the Home and on a number, whose words the document brings, that
// holds for words too. What readers wrote and uploaded is not judged: the fixture has none. No threshold and no stopwatch; the weekly run keeps those.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { firstWordsHtml2029, withFirstWords2029 } from '../public-reading-deploy/first-words.js';
import { withRoutePreloads2029 } from '../public-reading-deploy/route-preload.js';
import { ROOM_OPENINGS, withRoomOpening2029 } from '../public-reading-deploy/room-opening.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const manifest = JSON.parse(await readFile(new URL('../public-reading-deploy/dist/.vite/manifest.json', import.meta.url), 'utf8'));
const entry = `/${manifest['2029.html'].file}`, entrySheets = (manifest['2029.html'].css || []).map(file => `/${file}`), askedAgain = [];
assert.equal(entrySheets.length, 1, 'the entry has one stylesheet, and its bytes stand in the document');
const open = ['lock_books', 'lock_els', 'lock_heichal', 'lock_world', 'lock_number', 'lock_number_reading', 'lock_name_reading', 'lock_reality'];
// A number brings its own words in the document and has no drawn room; sample words, neutral and few.
const NUMBER = '/number/358', words = path => path === '/' ? firstWordsHtml2029({ kind: 'home' }) : path === NUMBER ? firstWordsHtml2029({ kind: 'number', value: 358, phrases: ['משיח', 'נחש'].map(phrase => ({ phrase, ragil: 358 })), anchor: null, posts: [] }) : '';
let held = null, ringSeen = null;
const fixture = await startFixture({ deploymentCsp: true,
  asset: async ({ path }) => { if (path === entry) await held?.promise; return null; },
  // The timeline's own read is answered once its waiting ring was seen (or 15 s passed): on a busy machine an instant answer took the ring away before the browser had named it.
  supabase: async ({ url }) => url.pathname === '/rest/v1/topic_cards_public' && url.searchParams.get('occurred_at') === 'not.is.null' ? (await ringSeen?.promise, null) : url.pathname === '/rest/v1/site_flags' ? { body: open.map(key => ({ key, enabled: false })) } : null,
  documentFor: async ({ path, template }) => (await withRoomOpening2029(withFirstWords2029(withRoutePreloads2029(template, { path, status: 200 }), words(path)).html, { path, status: 200, open: true })).html });
const browser = await chromium.launch({ executablePath: [process.env.CHROMIUM_PATH, chromium.executablePath(), '/usr/bin/chromium'].find(path => path && existsSync(path)), args: fixture.chromiumArgs, env: fixture.browserEnv });
after(async () => { held?.resolve(); ringSeen?.resolve(); await browser.close(); await fixture.close(); });

async function visit(path, theme) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true, serviceWorkers: 'allow', reducedMotion: 'reduce' });
  await context.addInitScript(preset => {
    localStorage.setItem('sod2029:theme-preset', preset); localStorage.setItem('sod2029:theme-preset-seeded', '1'); window.__largest = [];
    new PerformanceObserver(list => { for (const { size, url, element, startTime } of list.getEntries()) window.__largest.push({ size, at: Math.round(startTime), picture: Boolean(url) && new URL(url, location.href).origin === location.origin,
      what: url ? decodeURI(url.startsWith('data:') ? 'a drawing in the document' : url.replace(location.origin, '')) : `the words "${(element?.innerText || '').trim().slice(0, 40)}"` }); }).observe({ type: 'largest-contentful-paint', buffered: true });
  }, theme);
  const page = await context.newPage();
  page.on('request', request => { if (entrySheets.includes(new URL(request.url()).pathname)) askedAgain.push(path); });
  await page.goto(fixture.origin + path, { waitUntil: 'commit' });
  return { path, page, close: () => context.close() };
}
// What still comes late, with its reason. The list only shrinks: a line that is no longer true fails.
const WAITS = {
  '/heichal': "the Hall's own night picture weighs 309 KB: in the first frame it would hold back the code for more than a second",
  '/timeline': 'the ring of the waiting line, which leaves when the pages arrive',
};
const largest = page => page.evaluate(() => window.__largest);

const ADDRESSES = ['/', NUMBER, ...ROOM_OPENINGS.map(room => room.path)];
for (const theme of ['dark', 'parchment']) test(`the largest thing on a phone's first screen stands there before the application's code (${theme})`, { timeout: 240000 }, async () => {
  const late = [], came = new Set();
  for (let start = 0; start < ADDRESSES.length; start += 6) {
    held = Promise.withResolvers(); ringSeen = Promise.withResolvers();
    const pages = await Promise.all(ADDRESSES.slice(start, start + 6).map(path => visit(path, theme)));
    try {
      await Promise.all(pages.map(async one => {
        await one.page.locator(one.path === '/' ? '.ho-doors a >> nth=2' : one.path === NUMBER ? '[data-first-words] h1' : '#sod29-room h1').first().waitFor({ timeout: 30000 });
        await one.page.evaluate(() => document.fonts.ready); await one.page.waitForTimeout(600);
        one.before = await largest(one.page);
        assert.ok(one.before.length, `${one.path}: the browser named no largest element, so nothing was checked`);
      }));
      held.resolve();
      // The rooms settle side by side: one that never falls quiet holds back only itself, not the rooms after it.
      await Promise.all(pages.map(async ({ path, page, before }) => {
        await page.waitForFunction(() => document.querySelector('#root .sod29-root h1'), null, { timeout: 60000 }); await page.locator('#sod29-room').waitFor({ state: 'detached', timeout: 30000 });
        if (path === '/timeline') { await page.waitForFunction(count => window.__largest.length > count, before.length, { timeout: 15000 }).catch(() => {}); ringSeen.resolve(); }
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(600);
        assert.equal(await page.locator('[data-first-words]').count(), 0, `${path}: the document's words are gone once the page itself stands`);
        const now = (await largest(page)).slice(before.length).filter(one => one.picture || path === '/' || path === NUMBER);
        if (now.length) came.add(path);
        if (now.length && !WAITS[path]) late.push(`${path}: ${now.at(-1).what} (${now.at(-1).size}) came after the code; the document's largest was ${before.at(-1).what} (${before.at(-1).size})`);
      }));
    } finally { held.resolve(); ringSeen.resolve(); held = null; await Promise.all(pages.map(one => one.close())); }
  }
  assert.deepEqual(Object.keys(WAITS).filter(path => !came.has(path)), [], 'nothing comes late here any more: take the line out of the list');
  assert.deepEqual(askedAgain, [], 'the stylesheet that already stands in the document is asked for again, and the page waits for it before it opens (scripts/build-public-reading-production.mjs)');
  assert.deepEqual(late, [], 'show it in the document (public-reading-deploy/room-opening.js, scripts/lib/royal-home-opening.mjs), or let it be smaller than what the document already shows');
});
