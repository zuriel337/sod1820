// Foundation 27 across the palace (ZURIEL, 26.12.2026): every room of the shared opening, held at its first frame (the application is not there yet) and
// then settled. The heading and the frame stand in the same place, size and colour, nothing jumps, and what a reader did before the application was ready
// is not lost. A room without its own opening gets its document as it is.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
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
// The gallery opens on its river; with no finding at all it is another, much shorter page.
const river = Array.from({ length: 12 }, (_, i) => ({ id: `1000000${i % 10}-0000-4000-8000-0000000000${10 + i}`, image_url: `https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/river-${i}.webp`, thumb_url: null,
  gallery_id: '20000000-0000-4000-8000-000000000000', wp_gallery_id: 24, wp_image_id: 100 + i, ordering: i, source: 'update', published: 1, min_tier: 0, curator_hidden: false, name: `תיעוד לדוגמה ${i + 1}`,
  description: 'טקסט לדוגמה', primary_value: 100 + i, all_values: [100 + i], occurred_at: now, created_at: now, stream_at: now, importance: 1, ocr_meta: null, image_type: 'photo' }));
let held = null, today = false;
const fixture = await startFixture({ deploymentCsp: true,
  asset: async ({ path }) => { if (path === entry) await held?.promise; return null; },
  supabase: ({ url }) => url.pathname === '/rest/v1/site_flags' ? { body: open.map(key => ({ key, enabled: false })) } : url.pathname === '/rest/v1/channel_updates' ? { body: chapters }
    : url.pathname === '/rest/v1/gallery_images' && /source|id|image_url/.test([...url.searchParams.keys()].join()) ? { body: river }
    : url.pathname === '/rest/v1/galleries' && url.searchParams.has('id') ? { body: [{ id: river[0].gallery_id, wp_gallery_id: 24, name: 'גלריה לדוגמה' }] } : null,
  documentFor: async ({ path, template }) => { const page = withRoutePreloads2029(template, { path, status: 200 }); return today ? page : (await withRoomOpening2029(page, { path, status: 200, open: true })).html; } });
const browser = await chromium.launch({ executablePath: [process.env.CHROMIUM_PATH, chromium.executablePath(), '/usr/bin/chromium'].find(path => path && existsSync(path)), args: fixture.chromiumArgs, env: fixture.browserEnv });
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
  const at = document.querySelector(scope), root = at.shadowRoot || at, seen = node => node.getClientRects().length && node.getBoundingClientRect().top < innerHeight,
    // The heading of the first screen: the gallery's own stands below its river, whose height follows its captions.
    heading = [...root.querySelectorAll('h1')].find(seen) || [...root.querySelectorAll('h2')].find(seen), box = heading.getBoundingClientRect(), style = getComputedStyle(heading);
  const bar = [...root.querySelectorAll('header')].find(node => node.getClientRects().length)?.getBoundingClientRect();
  // The bar says one name from the first frame on, in one place and one size; the golden thread stands on one line in every room, 16px under the ticker.
  const name = [...root.querySelectorAll('.kg-namebar b,.sod29-orientation b')].find(node => node.getClientRects().length), named = name?.getBoundingClientRect();
  const seat = [...root.querySelectorAll('.kg-seat')].find(node => node.getClientRects().length), ticker = [...root.querySelectorAll('.sod29-discovery-slot')].find(node => node.getClientRects().length);
  return { name: name && [name.textContent, Math.round(named.right), Math.round((named.top + named.bottom) / 2), getComputedStyle(name).fontSize], line: seat && ticker ? Math.round(seat.getBoundingClientRect().top - ticker.getBoundingClientRect().bottom) : 16,
    text: heading.textContent.trim(), top: Math.round(box.top + scrollY), left: Math.round(box.left), width: Math.round(box.width), height: Math.round(box.height), size: style.fontSize, colour: style.color,
    bar: bar && [Math.round(bar.top), Math.round(bar.height)], ground: getComputedStyle(document.body).backgroundColor };
}, scope);

for (const [width, theme] of [[390, 'dark'], [1440, 'parchment']]) test(`the first frame of every room is the room itself (${width}, ${theme})`, { timeout: 240000 }, async () => {
  const wrong = [], moved = [];
  for (let start = 0; start < ROOM_OPENINGS.length; start += 6) {
    held = Promise.withResolvers();
    const pages = await Promise.all(ROOM_OPENINGS.slice(start, start + 6).map(async room => ({ room, ...await visit(room.path, { width, theme }) })));
    try {
      for (const one of pages) { await one.page.locator('#sod29-room h1').first().waitFor({ timeout: 30000 }); await one.page.evaluate(() => document.fonts.ready); one.first = await look(one.page, '#sod29-room'); assert.equal(await one.page.evaluate(() => document.querySelectorAll('#root .sod29-root').length), 0, `${one.room.path} is held`); }
      held.resolve();
      for (const { page, room, first, errors } of pages) {
        await page.waitForFunction(() => document.querySelector('#root .sod29-root h1'), null, { timeout: 60000 }); await page.locator('#sod29-room').waitFor({ state: 'detached', timeout: 30000 });
        // A movement is reported a moment after it happened; asked at once, the same page was seen moving in one run and still in the next (27.12.2026).
        if (first.name) await page.locator('#root .kg-namebar').first().waitFor({ timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(400);
        const settled = await look(page, '#root'), shift = await page.evaluate(() => window.__shift);
        for (const key of Object.keys(settled)) if (JSON.stringify(first[key]) !== JSON.stringify(settled[key])) wrong.push(`${room.path} ${key}: ${JSON.stringify(first[key])} -> ${JSON.stringify(settled[key])}`);
        if (settled.line !== 16) wrong.push(`${room.path} the golden thread stands ${settled.line}px under the ticker`);
        if (shift > 0.01) moved.push([room.path, shift]);
        for (const error of errors) wrong.push(`${room.path} ${error}`);
      }
    } finally { held.resolve(); held = null; await Promise.all(pages.map(one => one.close())); }
  }
  // A page may move by itself (the chat's footer takes its place late). The opening never adds a movement to it.
  today = true;
  try {
    // How much a page moves by itself depends on when its content arrives (the gallery's catalogue: 0.04 to 0.10; the statistics' first band: 0 or 0.49), so it is asked
    // under the same load, six pages side by side, up to three times before the opening is blamed. Three quiet visits alone never met that moment (27.12.2026).
    for (const [path, shift] of moved) {
      let own = 0;
      for (let n = 0; n < 3 && shift > own + 0.01; n += 1) {
        const pages = await Promise.all(Array.from({ length: 6 }, () => visit(path, { width, theme })));
        try {
          own = Math.max(own, ...await Promise.all(pages.map(async ({ page }) => { await page.waitForFunction(() => document.querySelector('#root .sod29-root h1'), null, { timeout: 60000 }); await page.waitForTimeout(1500); return page.evaluate(() => window.__shift); })));
        } finally { await Promise.all(pages.map(one => one.close())); }
      }
      if (shift > own + 0.01) wrong.push(`${path} moved by ${shift.toFixed(4)}, today ${own.toFixed(4)}`);
    }
  } finally { today = false; }
  assert.deepEqual(wrong, []);
});

test('a press made before the application is ready is answered in every room', { timeout: 240000 }, async () => {
  // The cipher's page brings its own tools bar in the place of this button as soon as it is live; there is no such button to answer.
  const lost = [], rooms = ROOM_OPENINGS.filter(room => room.path !== '/code'), more = 'button[aria-label^="עוד ·"]';
  for (let start = 0; start < rooms.length; start += 6) {
    held = Promise.withResolvers();
    const pages = await Promise.all(rooms.slice(start, start + 6).map(async room => ({ room, ...await visit(room.path, { width: 390, theme: 'dark' }) })));
    try {
      for (const { page } of pages) { await page.locator(`#sod29-room ${more}`).first().tap({ timeout: 30000 }); }
      held.resolve();
      for (const { page, room } of pages) await page.waitForFunction(more => !document.getElementById('sod29-room') && document.querySelector(`#root ${more}`)?.getAttribute('aria-expanded') === 'true', more, { timeout: 30000 }).catch(() => lost.push(room.path));
    } finally { held.resolve(); held = null; await Promise.all(pages.map(one => one.close())); }
  }
  assert.deepEqual(lost, []);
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
