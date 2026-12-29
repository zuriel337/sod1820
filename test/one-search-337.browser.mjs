// Package 17 on the built palace: the header, the Home and the Hall give the same results in the same order; a number leads to its own page, "היכל" to the
// Hall, and an area that its owner closed is offered nowhere. The content readers answer from a small synthetic catalogue.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { frameAction } from '../scripts/lib/frameActions2029.mjs';
import { siteAction } from '../scripts/lib/pageActions2029.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
let fixture, browser, closed = [], errors = [];
const FLAGS = ['lock_world', 'lock_number', 'lock_gematria', 'lock_books', 'lock_els', 'lock_heichal'];
const PICTURE = (n) => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`, GALLERY = { id: PICTURE(90), wp_gallery_id: 105, name: 'זרם לדוגמה' };
const pictures = Array.from({ length: 4 }, (_, n) => ({ id: PICTURE(n + 1), gallery_id: GALLERY.id, wp_gallery_id: 105, ordering: n, published: 1, min_tier: 0, curator_hidden: false, source: 'update',
  image_url: `https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/fixture/${n}.png`, image_type: 'gematria', primary_value: 456, all_values: [456], name: 'תמונה לדוגמה', description: 'כיתוב לדוגמה', stream_at: '2026-12-01T10:00:00Z', created_at: '2026-12-01T10:00:00Z' }));
const post = (id, title) => ({ id, slug: `one-search-${id}`, title, author: 'כותב לדוגמה', tags: [], published: true, status: 'published', created_at: '2026-12-01T00:00:00Z' });
before(async () => {
  fixture = await startFixture({ supabase: ({ url }) => {
    if (url.pathname.endsWith('/site_flags')) return { body: FLAGS.map((key) => ({ key, enabled: closed.includes(key), mode: 'all', message: null })) };
    if (url.pathname.endsWith('/topic_cards_public')) return { body: [{ id: 'a0000000-0000-4000-8000-000000000001', slug: 'one-search-topic', title: 'נושא על היכל ומשיח 358', subtitle: 'נושא לדוגמה' }] };
    if (/\/(?:posts|public_posts\w*)$/.test(url.pathname) && url.searchParams.has('title')) return { body: [post(901, 'היכל 358 ומשיח בפוסט לדוגמה')] };
    if (url.pathname.endsWith('/gallery_images')) return { body: pictures };
    if (url.pathname.endsWith('/galleries')) return { body: [GALLERY] };
    return null;
  } });
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: fixture.chromiumArgs, env: fixture.browserEnv });
});
after(async () => { await browser?.close(); await fixture?.close(); });

async function open(width, path) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height: width < 800 ? 844 : 900 }, locale: 'he-IL', reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`${path}: ${error.message}`));
  await page.goto(fixture.origin + path, { waitUntil: 'domcontentloaded' });
  await frameAction(page, 'more.open').waitFor({ timeout: 20000 });
  return { context, page };
}
const RESULTS = { home: '.ssi29[data-at=home]', hall: '.ssi29[data-at=hall]', header: '.sod29-site-search' };
async function results(page, place, word) {
  if (place === 'header' && !(await siteAction(page, 'search.query').count())) {
    if (page.viewportSize().width < 800) { await frameAction(page, 'more.open').click(); await frameAction(page, 'more.search').click(); } else await frameAction(page, 'search.open').click();
  }
  const field = place === 'home' ? page.locator('.h29-royal-search input') : siteAction(page, place === 'hall' ? 'hall.search' : 'search.query');
  await field.fill(''); await field.fill(word);
  const box = page.locator(RESULTS[place]);
  await box.getByRole('status').filter({ hasText: /הצעות|לא נמצאו|אינן זמינות/ }).waitFor({ timeout: 20000 });
  return box.locator('[data-action-id="search.result"]').evaluateAll((links) => links.map((a) => decodeURIComponent(a.getAttribute('href'))));
}
const inHall = (href) => href === '/heichal' || href.startsWith('/heichal?room=');

for (const width of [390, 1440]) test(`${width}: one word, one answer in the header, the Home and the Hall`, async () => {
  closed = [];
  const { context, page } = await open(width, '/');
  await page.locator('.h29-royal-search input').waitFor();
  // ZURIEL 24.12.2026: the search does not lead the Home. The first screen is the name, the two doors and the open rooms; the field waits below them.
  assert.equal(await page.locator('.entry337 .h29-royal-search').count(), 0);
  const order = await page.evaluate(() => ['.entry337 h1', '.doors337', '.review337', '#arrivals', '.h29-royal-search'].map((selector) => document.querySelector(selector).getBoundingClientRect().top + scrollY));
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'name, doors, rooms, stream, search');
  assert.ok(order.at(-1) >= page.viewportSize().height, `the field is below the first screen: ${order.at(-1)}`);
  await page.locator('.h29-royal-search').scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
  const place = () => page.locator('.h29-royal-search').evaluate((el) => { const b = el.getBoundingClientRect(); return { x: b.x, y: Math.round(b.y + scrollY), width: b.width, height: b.height }; });
  const before = await place();
  for (const word of ['358', 'היכל', 'משיח', 'צפנים']) {
    const home = await results(page, 'home', word);
    if (word === '358') { assert.equal(home[0], '/number/358'); assert.ok(home.some((href) => href.startsWith('/topic/'))); }
    if (word === 'היכל') assert.equal(home[0], '/heichal');
    if (word === 'משיח') assert.equal(home.at(-1), '/gematria?q=משיח');
    if (word === 'צפנים') assert.equal(home[0], '/codes');
    const header = await results(page, 'header', word);
    assert.deepEqual(header, home, `${word}: the header`);
    await page.keyboard.press('Escape');
    await siteAction(page, 'search.query').waitFor({ state: 'detached' });
    const hall = await open(width, '/heichal');
    assert.deepEqual(await results(hall.page, 'hall', word), home.filter((href) => !inHall(href)), `${word}: the Hall lists its own rooms above`);
    await hall.context.close();
  }
  // The list lies over the page: the field, its scope choice and what is below do not move.
  await results(page, 'home', 'היכל');
  assert.deepEqual(await place(), before);
  const list = await page.locator(RESULTS.home).boundingBox(), form = await page.locator('.h29-royal-search').boundingBox();
  assert.ok(list.x >= 0 && list.x + list.width <= width && list.y >= form.y + form.height, JSON.stringify(list));
  const hit = await page.locator(`${RESULTS.home} a`).first().evaluate((a) => { const b = a.getBoundingClientRect(); return a.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); });
  assert.ok(hit, 'the first result is on top and can be pressed');
  // Keyboard: down into the list, up back to the field, Escape closes.
  const field = page.locator('.h29-royal-search input');
  await field.focus(); await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '/heichal');
  await page.keyboard.press('ArrowUp'); assert.ok(await field.evaluate((el) => el === document.activeElement));
  await page.keyboard.press('Escape'); assert.equal(await page.locator(RESULTS.home).count(), 0); assert.equal(await field.inputValue(), 'היכל');
  await results(page, 'home', '358'); await page.locator('h1').first().click({ force: true }); assert.equal(await page.locator(RESULTS.home).count(), 0, 'a press elsewhere closes it');
  await results(page, 'home', '358'); await page.locator(`${RESULTS.home} a`).first().click();
  await page.waitForURL('**/number/358');
  await context.close();
  assert.deepEqual(errors, []);
});

for (const width of [390, 1440]) test(`${width}: the book stands on the Home after the stream, keeps its place, loads when it comes near and leads into the book`, async () => {
  closed = [];
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height: width < 800 ? 844 : 900 }, locale: 'he-IL' });
  const page = await context.newPage(), asked = [];
  page.on('request', (request) => { if (/\/(?:HomeBookPromo|leaf-1[67]-|cover-)/i.test(request.url())) asked.push(request.url()); });
  page.on('pageerror', (error) => errors.push(`book: ${error.message}`));
  await page.goto(fixture.origin + '/', { waitUntil: 'domcontentloaded' });
  const row = page.locator('#ahavat-torah'), below = () => page.locator('.seek337').evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY));
  await row.waitFor({ state: 'attached', timeout: 20000 }); await page.waitForTimeout(1500);
  // ZURIEL 29.12.2026: a book that opened may stand in the latest updates with its cover. That one picture is all; the scene of the book is not asked for.
  const scene = () => asked.filter((url) => !/\/cover-/.test(url));
  assert.deepEqual(scene(), [], 'the first screen pays nothing for the scene of the book');
  assert.ok(new Set(asked).size <= 1, `one cover at most: ${asked}`);
  if (asked.length) assert.equal(await page.locator('[data-home-top-updates="live"] .is-book img').count(), 1, 'the cover is asked for only by the updates that show it');
  assert.ok(await page.evaluate(() => ['#arrivals', '#ahavat-torah', '.seek337'].map((s) => document.querySelector(s).getBoundingClientRect().top).every((top, i, all) => !i || top > all[i - 1])), 'stream, book, search');
  const top = () => row.evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY)), first = await top();
  await page.locator('#arrivals').scrollIntoViewIfNeeded(); await page.locator('#reality-stream .r29-picture').first().waitFor({ timeout: 20000 }); await page.waitForTimeout(800);
  assert.ok(Math.abs(await top() - first) <= 2, `the pictures of the stream do not push the book: ${first} → ${await top()}`);
  await row.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight - 340)); await page.waitForTimeout(300);
  const held = await below(); await row.scrollIntoViewIfNeeded();
  await row.locator('h2').waitFor({ timeout: 20000 });
  assert.ok(scene().length > 0);
  assert.ok(Math.abs(await below() - held) <= 2, `the search below keeps its place: ${held} → ${await below()}`);
  const box = await row.locator('.hbp').boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= width, JSON.stringify(box));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await row.getByRole('button', { name: 'המגדל' }).click();
  await row.getByRole('group', { name: 'חמישה חומשי תורה' }).getByRole('button', { name: /בראשית/ }).click();
  await row.locator('.hbp-words strong').filter({ hasText: 'בראשית' }).waitFor();
  assert.equal(await row.getByRole('link', { name: 'לכל הספרייה' }).getAttribute('href'), '/books');
  await row.getByRole('link', { name: 'להיכנס לספר' }).click();
  await page.waitForURL('**/book/ahavat-torah');
  await context.close(); assert.deepEqual(errors, []);
});

test('while the Books are closed the Home does not show the book', async () => {
  closed = ['lock_books'];
  const { context, page } = await open(390, '/');
  await page.locator('#arrivals').waitFor({ state: 'attached' });
  await page.waitForFunction(() => !document.querySelector('#ahavat-torah'), null, { timeout: 15000 });
  await context.close(); closed = [];
});

test('an area its owner closed is offered in none of the three', async () => {
  closed = ['lock_heichal', 'lock_world', 'lock_books', 'lock_number'];
  const { context, page } = await open(390, '/');
  await page.locator('.h29-royal-search input').waitFor();
  for (const [word, gone] of [['היכל', '/heichal'], ['העולם', '/world'], ['ספרים', '/books'], ['358', '/number/358']]) {
    for (const place of ['home', 'header']) {
      const hrefs = await results(page, place, word);
      assert.ok(hrefs.every((href) => !href.startsWith(gone)), `${place} ${word}: ${hrefs}`);
      if (place === 'header') { await page.keyboard.press('Escape'); await siteAction(page, 'search.query').waitFor({ state: 'detached' }); }
    }
  }
  await context.close(); closed = [];
});
