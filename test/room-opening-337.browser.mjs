// Foundation 27 across the palace (ZURIEL, 26.12.2026): every room of the shared opening, held at its first frame (the application is not there yet) and
// then settled. The heading and the frame stand in the same place, size and colour, nothing jumps, and what a reader did before the application was ready
// is not lost. A room without its own opening gets its document as it is.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { withRoutePreloads2029 } from '../public-reading-deploy/route-preload.js';
import { ROOM_OPENINGS, withRoomOpening2029 } from '../public-reading-deploy/room-opening.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const manifest = JSON.parse(await readFile(new URL('../public-reading-deploy/dist/.vite/manifest.json', import.meta.url), 'utf8'));
const entry = `/${manifest['2029.html'].file}`;
const open = ['lock_books', 'lock_els', 'lock_heichal', 'lock_world', 'lock_number', 'lock_number_reading', 'lock_name_reading', 'lock_reality'];
// Sample chapters: with none at all the chat closes the side column it keeps for them.
const now = new Date().toISOString(), chapters = Array.from({ length: 6 }, (_, i) => ({ id: `0000000${i}-0000-4000-8000-000000000000`, channel: 'or-geula', status: 'live', page_only: false, expires_at: null, created_at: now,
  text: `פרק לדוגמה ${i + 1}`, seo_title: `סיפור הדרך אל הגאולה, חלק ${i + 1}`, image_url: 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/sample.webp', link_url: null }));
// The gallery opens on its river; with no finding at all it shows another, much lower page.
const river = Array.from({ length: 12 }, (_, i) => ({ id: `1000000${i % 10}-0000-4000-8000-0000000000${10 + i}`, image_url: 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/sample.webp', thumb_url: null, name: `תיעוד לדוגמה ${i + 1}`,
  description: 'טקסט לדוגמה', primary_value: 100 + i, all_values: [100 + i], occurred_at: now, created_at: now, stream_at: now, importance: 1, ocr_meta: null, image_type: 'photo' }));
let held = null;
const fixture = await startFixture({ deploymentCsp: true,
  asset: async ({ path }) => { if (path === entry) await held?.promise; return null; },
  supabase: ({ url }) => url.pathname === '/rest/v1/site_flags' ? { body: open.map(key => ({ key, enabled: false })) } : url.pathname === '/rest/v1/channel_updates' ? { body: chapters }
    : url.pathname === '/rest/v1/gallery_images' && url.searchParams.get('source') === 'eq.update' ? { body: river } : null,
  documentFor: async ({ path, template }) => (await withRoomOpening2029(withRoutePreloads2029(template, { path, status: 200 }), { path, status: 200, open: true })).html });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: fixture.chromiumArgs, env: fixture.browserEnv });
after(async () => { held?.resolve(); await browser.close(); await fixture.close(); });

async function visit(path, { width, theme }) {
  const context = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, isMobile: width < 700, hasTouch: width < 700, ignoreHTTPSErrors: true, serviceWorkers: 'allow', reducedMotion: 'reduce' });
  await context.addInitScript(preset => {
    localStorage.setItem('sod2029:theme-preset', preset); localStorage.setItem('sod2029:theme-preset-seeded', '1');
    window.__shift = 0; new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true });
  }, theme);
  const page = await context.newPage(), errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto(fixture.origin + path, { waitUntil: 'commit' });
  return { page, errors, close: () => context.close() };
}
const look = (page, scope) => page.evaluate(scope => {
  const at = document.querySelector(scope), root = at.shadowRoot || at, heading = root.querySelector('h1'), box = heading.getBoundingClientRect(), style = getComputedStyle(heading);
  const bar = [...root.querySelectorAll('header')].find(node => node.getClientRects().length)?.getBoundingClientRect();
  return { text: heading.textContent.trim(), top: Math.round(box.top + scrollY), left: Math.round(box.left), width: Math.round(box.width), height: Math.round(box.height), size: style.fontSize, colour: style.color,
    bar: bar && [Math.round(bar.top), Math.round(bar.height)], ground: getComputedStyle(document.body).backgroundColor };
}, scope);

for (const [width, theme] of [[390, 'dark'], [1440, 'parchment']]) test(`the first frame of every room is the room itself (${width}, ${theme})`, { timeout: 240000 }, async () => {
  const wrong = [];
  for (let start = 0; start < ROOM_OPENINGS.length; start += 6) {
    held = Promise.withResolvers();
    const pages = await Promise.all(ROOM_OPENINGS.slice(start, start + 6).map(async room => ({ room, ...await visit(room.path, { width, theme }) })));
    try {
      for (const one of pages) { await one.page.locator('#sod29-room h1').first().waitFor({ timeout: 30000 }); await one.page.evaluate(() => document.fonts.ready); one.first = await look(one.page, '#sod29-room'); assert.equal(await one.page.evaluate(() => document.querySelectorAll('#root .sod29-root').length), 0, `${one.room.path} is held`); }
      held.resolve();
      for (const { page, room, first, errors } of pages) {
        await page.waitForFunction(() => document.querySelector('#root .sod29-root h1'), null, { timeout: 60000 }); await page.locator('#sod29-room').waitFor({ state: 'detached', timeout: 30000 });
        const settled = await look(page, '#root'), shift = await page.evaluate(() => window.__shift);
        for (const key of Object.keys(settled)) if (JSON.stringify(first[key]) !== JSON.stringify(settled[key])) wrong.push(`${room.path} ${key}: ${JSON.stringify(first[key])} -> ${JSON.stringify(settled[key])}`);
        // The empty chat of this fixture closes above its footer once, by 0.036, with or without the opening. No room adds a movement.
        if (shift > 0.04) wrong.push(`${room.path} moved by ${shift.toFixed(4)}`);
        for (const error of errors) wrong.push(`${room.path} ${error}`);
      }
    } finally { held.resolve(); held = null; await Promise.all(pages.map(one => one.close())); }
  }
  assert.deepEqual(wrong, []);
});

test('words typed in the Hall before the application is ready are in the live field', { timeout: 60000 }, async () => {
  held = Promise.withResolvers();
  const { page, close } = await visit('/heichal', { width: 390, theme: 'dark' });
  try {
    const field = page.locator('#sod29-room input[type=search],#sod29-room input[type=text],#sod29-room input:not([type])').first();
    await field.waitFor(); await field.fill('משיח'); const name = await field.getAttribute('aria-label') || await field.getAttribute('placeholder');
    held.resolve(); await page.locator('#sod29-room').waitFor({ state: 'detached', timeout: 40000 });
    assert.equal(await page.locator(`#root input[aria-label="${name}"],#root input[placeholder="${name}"]`).first().inputValue(), 'משיח');
  } finally { held?.resolve(); held = null; await close(); }
});

test('a number is not in the table: its document is the one it had', async () => {
  const template = '<body><div id="root"></div></body>';
  assert.equal((await withRoomOpening2029(template, { path: '/number/358', status: 200, open: true })).html, template);
});
