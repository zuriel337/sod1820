// One menu from the first frame (foundation 27, ZURIEL 28.12.2026). The menu a reader opens before the application is ready is measured against the live menu
// of the same page: the same words, the same places, the same colours; and it stays open, with its branch, when the application takes over.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { withRoutePreloads2029 } from '../public-reading-deploy/route-preload.js';
import { withRoomOpening2029 } from '../public-reading-deploy/room-opening.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const OPEN = ['lock_books', 'lock_els', 'lock_heichal', 'lock_world', 'lock_number', 'lock_number_reading', 'lock_name_reading', 'lock_reality'];
const shots = process.env.OPENING_MENU_SHOTS;   // a folder: the pictures of both menus, to be looked at
let fixture, browser, entry, held = null;

before(async () => {
  entry = `/${JSON.parse(await readFile(new URL('../public-reading-deploy/dist/.vite/manifest.json', import.meta.url), 'utf8'))['2029.html'].file}`;
  fixture = await startFixture({ deploymentCsp: true,
    supabase: ({ url }) => url.pathname === '/rest/v1/site_flags' ? { body: OPEN.map(key => ({ key, enabled: false })) } : null,
    documentFor: async ({ path, template }) => (await withRoomOpening2029(withRoutePreloads2029(template, { path, status: 200 }), { path, status: 200, open: true })).html });
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: fixture.chromiumArgs, env: fixture.browserEnv });
});
after(async () => { await browser?.close(); await fixture?.close(); });

// The application's code is held in the browser itself, so every page has its own slow connection.
async function visit(path, { width = 390, theme = 'dark', motion = 'reduce', scripts = true, hold = true } = {}) {
  const phone = width < 700, context = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone, ignoreHTTPSErrors: true, reducedMotion: motion, javaScriptEnabled: scripts, serviceWorkers: 'allow' });
  await context.addInitScript(preset => { localStorage.setItem('sod2029:theme-preset', preset); localStorage.setItem('sod2029:theme-preset-seeded', '1'); }, theme);
  const gate = Promise.withResolvers();
  if (hold) await context.route(url => url.pathname === entry, async route => { await gate.promise; await route.continue(); });
  const page = await context.newPage(), faults = []; page.on('pageerror', error => faults.push(String(error)));
  await page.goto(fixture.origin + path, { waitUntil: hold ? 'commit' : 'load' });
  const done = async () => { gate.resolve(); await page.close(); await context.close(); };
  return { page, faults, release: gate.resolve, done };
}
const button = '.sod29-opening-actions > details > summary', early = 'aside', drawer = '.ff-menu aside:visible', live = '#root .sod29-mobile-drawer';
async function openEarly(page) { await page.locator(button).waitFor(); await page.locator('.sod29-opening-actions .ff-menu').waitFor({ state: 'attached' }); await page.locator(button).click(); await page.locator(drawer).waitFor(); }
async function openLive(page, width = 390) {
  await page.locator('#root .sod29-root').first().waitFor(); await page.waitForFunction(() => !document.documentElement.hasAttribute('data-room-opening')); await page.waitForTimeout(700);
  await page.locator(width > 980 ? '#root .sod29-logo-toggle' : '#root .sod29-mobile-menu-trigger').click(); await page.locator(width > 980 ? '#root .sod29-sidebar .rs-branch' : `${live} .rs-branch`).first().waitFor();
  // The Hall's own branches load by themselves: the menu is whole once the sentence that holds their place is gone.
  await page.locator('#root .rs-children > span', { hasText: 'פותח שערים' }).waitFor({ state: 'detached' }); await page.waitForTimeout(500);
}
// What a reader sees in a menu: every control and heading with its words, address, state, place and look.
const seen = (page, where) => page.evaluate(selector => {
  const menu = selector === 'aside' ? document.querySelector('.ff-menu').shadowRoot.querySelector('aside') : document.querySelector(selector), box = menu.getBoundingClientRect();
  const look = (node, part) => { const s = getComputedStyle(node, part); return [s.color, s.backgroundColor, s.backgroundImage, s.fontSize, s.fontWeight, s.borderTopColor, s.opacity].join('|'); };
  const rows = [...menu.querySelectorAll('a,button,summary,strong,.sod29-nav-group-title,span[aria-disabled],.sod29-nav-icon')].filter(node => node.getClientRects().length).map(node => {
    const r = node.getBoundingClientRect(); return { what: `${node.tagName} ${node.textContent.trim()}`, to: node.getAttribute('href'), current: node.getAttribute('aria-current'), off: node.disabled || node.getAttribute('aria-disabled'), place: [r.left, r.top + menu.scrollTop, r.width, r.height].map(Math.round), look: look(node) }; });
  return { box: [box.left, box.top, box.width, box.height].map(Math.round), look: look(menu), rows };
}, where);
function same(first, second, name) {
  assert.deepEqual(first.rows.map(row => row.what), second.rows.map(row => row.what), `${name}: the same words in the same order`);
  first.rows.forEach((row, at) => { const other = second.rows[at]; assert.deepEqual([row.to, row.off], [other.to, other.off], `${name}: ${row.what}`); assert.equal(row.current === 'page', other.current === 'page', `${name}: ${row.what} is marked alike`);
    row.place.forEach((value, side) => assert.ok(Math.abs(value - other.place[side]) <= 1, `${name}: ${row.what} stands at ${row.place}, the live one at ${other.place}`)); assert.equal(row.look, other.look, `${name}: ${row.what} looks alike`); });
  first.box.forEach((value, side) => assert.ok(Math.abs(value - second.box[side]) <= 1, `${name}: the menu stands at ${first.box}, the live one at ${second.box}`)); assert.equal(first.look, second.look, `${name}: the menu's own look`);
}
const all = async (jobs, width = 4) => { const left = [...jobs]; await Promise.all(Array.from({ length: width }, async () => { while (left.length) await left.shift()(); })); };

test('the menu before the application is the live menu: words, places and colours', { timeout: 120000 }, async () => {
  const pages = [['/', 'dark'], ['/', 'parchment'], ['/stats', 'dark'], ['/stats', 'light'], ['/heichal', 'parchment'], ['/code', 'dark'], ['/community', 'light'], ['/2029/posts', 'dark'], ['/number/358', 'light'], ['/world', 'dark'], ['/gematria', 'light'], ['/books', 'parchment']];
  const faults = [];
  await all(pages.map(([path, theme]) => async () => {
    const { page, release, done } = await visit(path, { theme }), name = `${path} ${theme}`, file = name.replace(/\W+/g, '-');
    try {
      await openEarly(page); await page.waitForTimeout(350); const first = await seen(page, early); if (shots) await page.screenshot({ path: `${shots}/${file}-1.png` });
      await page.locator(button).click(); release(); await openLive(page); const second = await seen(page, live); if (shots) await page.screenshot({ path: `${shots}/${file}-2.png` });
      same(first, second, name);
    } catch (error) { faults.push(`${name}: ${error.message.slice(0, 700)}`); } finally { await done(); }
  }));
  assert.deepEqual(faults, []);
});

test('a menu that is open when the application arrives stays open, with its branch, its place and its focus', { timeout: 60000 }, async () => {
  const faults = [];
  await all([['/', 'posts', 'no-preference'], ['/stats', 'community', 'reduce'], ['/number/358', 'heichal', 'no-preference'], ['/heichal', null, 'reduce']].map(([path, branch, motion]) => async () => {
    const { page, release, done, faults: errors } = await visit(path, { motion });
    try {
      await openEarly(page);
      if (branch) await page.locator(`.ff-menu .rs-node[data-room=${branch}] .rs-branch`).click(); else await page.locator('.ff-menu .rs-branch[aria-expanded=true]').click();
      await page.locator(drawer).evaluate(menu => { menu.scrollTop = 60; });
      const link = page.locator('.ff-menu a.sod29-nav-link', { hasText: 'פוסטים' }); await link.focus();
      // Every frame of the change-over: there is one menu to see, all the time.
      await page.evaluate(() => { const holder = document.querySelector('.sod29-opening-actions'); window.__gaps = 0; window.__twice = 0; (function look() { const own = holder.isConnected && holder.querySelector('details').open && getComputedStyle(holder).display !== 'none', other = document.querySelector('#root .sod29-mobile-drawer'), shown = other && Number(getComputedStyle(other).opacity) > 0.9; if (!own && !shown) window.__gaps++; if (own && shown) window.__twice++; requestAnimationFrame(look); })(); });
      release(); await page.locator('.sod29-opening-actions').waitFor({ state: 'detached', timeout: 25000 }); await page.waitForTimeout(400);
      const state = await page.evaluate(selector => { const menu = document.querySelector(selector); return { open: !!menu, branch: menu?.querySelector('.rs-branch[aria-expanded=true]')?.closest('.rs-node').dataset.room || null, scroll: menu?.scrollTop, focus: document.activeElement.textContent.trim(), gaps: window.__gaps, twice: window.__twice, left: document.documentElement.hasAttribute('data-menu-handover') }; }, live);
      assert.deepEqual(state, { open: true, branch, scroll: 60, focus: 'פוסטים', gaps: 0, twice: 0, left: false }); assert.deepEqual(errors, []);
      await page.keyboard.press('Escape'); await page.locator(live).waitFor({ state: 'detached' });
    } catch (error) { faults.push(`${path}: ${error.message.slice(0, 700)}`); } finally { await done(); }
  }));
  assert.deepEqual(faults, []);
});

test('before the application: links open, the menu closes like the live one, and a waiting press is answered', { timeout: 60000 }, async () => {
  const faults = [], run = (name, work) => async () => { try { await work(); } catch (error) { faults.push(`${name}: ${error.message.slice(0, 700)}`); } };
  await all([
    run('link, direct and after a refresh', async () => { const { page, done } = await visit('/stats'); await page.locator(button).waitFor(); await page.reload({ waitUntil: 'commit' }); await openEarly(page); await page.locator('.ff-menu .rs-node[data-room=community] .rs-branch').click(); await page.locator('.ff-menu a', { hasText: 'הכתבים' }).click(); await page.waitForURL('**/community/researchers'); await done(); }),
    run('close', async () => { const { page, done } = await visit('/'), menu = page.locator(drawer);
      assert.equal(await page.locator(button).getAttribute('aria-label'), 'פתח ניווט'); await openEarly(page); assert.equal(await page.locator(button).getAttribute('aria-label'), 'סגור ניווט');
      assert.equal(await page.evaluate(() => document.querySelector('.ff-menu').shadowRoot.activeElement.getAttribute('aria-label')), 'סגור ניווט'); await page.keyboard.press('Shift+Tab');
      assert.match(await page.evaluate(() => document.querySelector('.ff-menu').shadowRoot.activeElement.textContent), /דווח על בעיה/); await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.querySelector('.ff-menu').shadowRoot.activeElement.getAttribute('aria-label')), 'סגור ניווט');
      await page.keyboard.press('Escape'); await menu.waitFor({ state: 'hidden' }); await page.locator(button).click(); await menu.waitFor(); await page.mouse.click(12, 400); await menu.waitFor({ state: 'hidden' });
      await page.locator(button).click(); await page.locator('.ff-menu .sod29-mobile-close').click(); await menu.waitFor({ state: 'hidden' }); await done(); }),
    run('a press', async () => { const { page, release, done } = await visit('/number/358'); await openEarly(page); const press = page.locator('.ff-menu button', { hasText: 'דווח על בעיה' }); await press.click(); assert.equal(await press.getAttribute('aria-busy'), 'true'); release(); await page.locator('#root .sod29-frame-panel', { hasText: 'דווח' }).waitFor({ timeout: 20000 }); await done(); }),
    run('without scripts', async () => { const { page, done } = await visit('/2029/posts', { scripts: false, hold: false }); await page.locator(button).click(); await page.locator(drawer).waitFor(); assert.equal(await page.locator('.ff-menu .sod29-sidebar').isVisible(), false); await page.locator('.ff-menu a.sod29-nav-link:visible', { hasText: 'היכל' }).click(); await page.waitForURL('**/heichal'); await done(); }),
  ]);
  assert.deepEqual(faults, []);
});

test('on a desktop the same button opens the same full rail, in a room and outside one', { timeout: 60000 }, async () => {
  const faults = [];
  await all([['/2029/posts', 'dark'], ['/', 'light'], ['/stats', 'dark']].map(([path, theme]) => async () => {
    const { page, release, done } = await visit(path, { width: 1440, theme }), name = `${path} ${theme} 1440`;
    try {
      const own = path === '/stats' ? page.locator('#sod29-room .sod29-logo-toggle') : page.locator(button); await own.waitFor(); await own.click(); await page.locator(drawer).waitFor(); await page.waitForTimeout(400);
      const first = await seen(page, early); if (shots) await page.screenshot({ path: `${shots}/${name.replace(/\W+/g, '-')}-1.png` });
      release(); await page.locator('.sod29-opening-actions').waitFor({ state: 'detached', timeout: 25000 }); await page.waitForTimeout(700); if (shots) await page.screenshot({ path: `${shots}/${name.replace(/\W+/g, '-')}-2.png` });
      same(first, await seen(page, '#root .sod29-sidebar'), name);
    } catch (error) { faults.push(`${name}: ${error.message.slice(0, 700)}`); } finally { await done(); }
  }));
  assert.deepEqual(faults, []);
});
