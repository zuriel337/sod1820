// Package 7 on the built palace: the owner closes one area in the flag table, and with no new build the footer and the page itself close
// together for a visitor, on the frame's existing read. Reopening the row opens them again on the next page.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { frameAction } from '../scripts/lib/frameActions2029.mjs';
import { siteAction } from '../scripts/lib/pageActions2029.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
let fixture, browser, closed = [], reads = 0, broken = false, held = null;
const NOTICE = 'העולם נסגר לעבודה לכמה דקות';
const rows = () => ['lock_world', 'lock_number', 'lock_gematria', 'lock_books', 'lock_els', 'lock_heichal']
  .map((key) => ({ key, enabled: closed.includes(key), mode: 'all', message: closed.includes(key) ? NOTICE : null }));
before(async () => {
  fixture = await startFixture({ supabase: async ({ url }) => {
    if (!url.pathname.endsWith('/site_flags')) return null;
    await held;
    reads++; return broken ? { status: 503, body: { message: 'synthetic outage' } } : { body: rows() };
  } });
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: fixture.chromiumArgs, env: fixture.browserEnv });
});
after(async () => { await browser?.close(); await fixture?.close(); });

const footerWorld = (page) => page.locator('[data-footer-2029] .f29-nav li').filter({ hasText: /^העולם/ }).first();
async function open(width, height, path) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height }, locale: 'he-IL', reducedMotion: 'reduce' });
  const page = await context.newPage(); reads = 0;
  await page.goto(fixture.origin + path, { waitUntil: 'domcontentloaded' });
  await frameAction(page, 'more.open').waitFor({ timeout: 15000 });
  return { context, page };
}
const footerState = async (page) => {
  await page.locator('[data-footer-2029]').waitFor({ state: 'attached', timeout: 15000 });
  return (await footerWorld(page).locator('a').count()) ? 'open' : 'closed';
};
const until = async (read, wanted) => { for (let n = 0; n < 150 && await read() !== wanted; n++) await new Promise((done) => setTimeout(done, 100)); return read(); };

for (const [device, width, height] of [['phone', 390, 844], ['desktop', 1440, 900]]) test(`${device}: one row closes the area in the footer and on the page, and opens it again`, async () => {
  closed = []; broken = false;
  let { context, page } = await open(width, height, '/number/533');
  assert.equal(await until(() => footerState(page), 'open'), 'open');
  assert.equal(reads, 1, 'the frame makes one flag read, as before');
  await context.close();

  closed = ['lock_world'];
  ({ context, page } = await open(width, height, '/number/533'));
  assert.equal(await until(() => footerState(page), 'closed'), 'closed');
  assert.equal(reads, 1);
  await page.goto(fixture.origin + '/world', { waitUntil: 'domcontentloaded' });
  await page.getByText(NOTICE).first().waitFor({ timeout: 15000 });
  closed = [];
  await page.goto(fixture.origin + '/world', { waitUntil: 'domcontentloaded' });
  assert.equal(await until(() => footerState(page), 'open'), 'open');
  assert.equal(await page.getByText(NOTICE).count(), 0);
  await context.close();
});

test('an unreadable table closes no reading page, and the hall stays closed', async () => {
  broken = true; closed = [];
  const { context, page } = await open(390, 844, '/number/533');
  await until(async () => reads > 0, true);
  assert.equal(await footerState(page), 'open');
  // The read is retried before it fails; until it has failed the switch is unread, and after it the hall is closed.
  assert.equal(await until(() => page.locator('[data-footer-2029] .f29-nav li').filter({ hasText: 'היכל' }).first().locator('a').count(), 0), 0);
  await context.close(); broken = false;
});

// Each move inside the Hall makes the frame read the table again. The page that is open must stay the same one: a gate that starts over takes
// the room off the screen, with whatever was typed in it.
test('moving between the rooms of the Hall keeps the page in place', async () => {
  closed = []; broken = false;
  const { context, page } = await open(1440, 900, '/heichal?wing=labs');
  const area = page.locator('main.sod29-content');
  await siteAction(area, 'hall.room').first().waitFor({ timeout: 15000 });
  await area.evaluate((element) => {
    window.hallPage = element; window.hallLeft = 0;
    new MutationObserver(() => { if (!element.isConnected) window.hallLeft++; }).observe(document, { subtree: true, childList: true });
  });
  // The way back from a room is the wing on the golden thread of the frame.
  const control = { room: siteAction(area, 'hall.room').first(), back: area.locator('.kg-thread a[href="/heichal?wing=labs"]').filter({ visible: true }).first() };
  for (const [press, shown] of [['room', 'back'], ['back', 'room'], ['room', 'back']]) {
    const before = reads;
    await control[press].click();
    await control[shown].waitFor({ timeout: 15000 });
    assert.equal(await until(async () => reads > before, true), true, 'the frame read the table again');
    await page.waitForTimeout(400);
    assert.deepEqual(await page.evaluate(() => [window.hallPage.isConnected, window.hallLeft]), [true, 0], `${press}: the page stayed in place`);
  }
  await context.close();
});

// ZURIEL 28.12.2026: the Hall is open, so nothing may say "בבנייה" or "נעול" about it while the switch is still on its way.
for (const row of ['open', 'closed']) test(`a slow switch says nothing about the hall until it is read (${row})`, async () => {
  broken = false; closed = row === 'closed' ? ['lock_heichal'] : [];
  let release; held = new Promise((done) => { release = done; });
  const { context, page } = await open(390, 844, '/privacy');
  const hall = page.locator('[data-footer-2029] .f29-nav li').filter({ hasText: /^היכל/ }).first();
  await hall.waitFor({ state: 'attached', timeout: 15000 });
  assert.equal(await hall.locator('a[href="/heichal"]').count(), 1, 'a door while the switch is being read');
  await page.getByRole('button', { name: 'פתח ניווט' }).click();
  const menu = page.locator('.sod29-nav-link:visible').filter({ hasText: 'היכל' }).first();
  await menu.waitFor();
  assert.doesNotMatch(await menu.innerText(), /נעול|בבנייה/);
  held = null; release();
  const said = () => hall.locator('a').count().then((links) => links ? 'open' : 'closed');
  assert.equal(await until(said, row), row, 'the read switch decides');
  if (row === 'closed') assert.match(await menu.innerText(), /נעול/);
  await context.close();
});
