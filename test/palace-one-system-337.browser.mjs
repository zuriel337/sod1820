// The palace as one system (gate G4, ZURIEL 27.12.2026), on the built site with its own worker and an in-memory backend.
// 1. A general outage: every room opens, says that something was not read, and never turns a failed reading into a finding of "there is none".
// 2. One walk through the rooms by the site's own links, in one page: the same application all the way, and Back returns through the same places.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const open = ['lock_books', 'lock_els', 'lock_heichal', 'lock_world', 'lock_number', 'lock_number_reading', 'lock_name_reading', 'lock_reality'];
let down = false;
const fixture = await startFixture({ supabase: ({ url }) => down ? { status: 503, body: { message: 'upstream unavailable' } }
  : url.pathname === '/rest/v1/site_flags' ? { body: open.map(key => ({ key, enabled: false })) } : null,
  // the outage takes the files of the books as well, so /books has something it could not read
  staticAsset: ({ path }) => down && path.startsWith('/book-data/') ? { status: 503, type: 'text/plain', body: 'unavailable' } : null });
const browser = await chromium.launch({ executablePath: [process.env.CHROMIUM_PATH, chromium.executablePath(), '/usr/bin/chromium'].find(path => path && existsSync(path)), args: fixture.chromiumArgs, env: fixture.browserEnv });
after(async () => { await browser.close(); await fixture.close(); });

async function visit(path) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true, serviceWorkers: 'allow', reducedMotion: 'reduce' });
  await context.addInitScript(() => { localStorage.setItem('sod2029:theme-preset', 'dark'); localStorage.setItem('sod2029:theme-preset-seeded', '1'); });
  const page = await context.newPage(), errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto(fixture.origin + path, { waitUntil: 'commit' });
  return { page, errors, close: () => context.close() };
}
const heading = page => page.locator('#root h1').filter({ visible: true }).first();
const words = page => page.evaluate(() => document.querySelector('#root').innerText.replace(/\s+/g, ' '));

// What each room says when nothing could be read. The Hall keeps its closed door: an unread lock counts as closed.
const ROOMS = [['/', 'העדכונים לא נטענו כרגע.'], ['/number/424', 'הפסוקים לא נטענו כרגע.'], ['/heichal', 'האזור נעול זמנית'], ['/books', 'מפת העמודים לא נטענה'], ['/community/chat', 'טעינת השיחות נכשלה'],
  ['/stats', 'הנתונים לא נקראו הפעם'], ['/world', null], ['/code', null], ['/gematria', null]];
const INVENTED = /אין פסוק שלם|אין כרגע עדכונים|לא נמצאו ממצאים|0 ממצאים/;
test('a general outage: every room opens, says what was not read, and claims no emptiness', { timeout: 180000 }, async () => {
  down = true;
  try {
    for (let at = 0; at < ROOMS.length; at += 3) await Promise.all(ROOMS.slice(at, at + 3).map(async ([path, says]) => {
      const { page, errors, close } = await visit(path);
      try {
        await heading(page).waitFor({ timeout: 45000 });
        if (says) await page.waitForFunction(text => document.querySelector('#root').innerText.replace(/\s+/g, ' ').includes(text), says, { timeout: 45000 }).catch(() => assert.fail(`${path} does not say "${says}"`));
        assert.doesNotMatch(await words(page), INVENTED, path); assert.deepEqual(errors, [], path);
      } finally { await close(); }
    }));
  } finally { down = false; }
});

test('the backend returns: the reader asks again on the same page and the failure is gone', { timeout: 90000 }, async () => {
  down = true; const { page, errors, close } = await visit('/number/424');
  try {
    const failure = page.getByText('המקורות והחיבורים לא נטענו'); await failure.waitFor({ timeout: 45000 });
    down = false; await page.getByRole('button', { name: 'ניסיון נוסף' }).first().click();
    await failure.waitFor({ state: 'hidden', timeout: 45000 }); assert.equal(new URL(page.url()).pathname, '/number/424'); assert.deepEqual(errors, []);
  } finally { down = false; await close(); }
});

test('one walk: Home, a number, the Hall, a book, the cipher, and back through the same places', { timeout: 180000 }, async () => {
  const { page, errors, close } = await visit('/');
  try {
    await heading(page).waitFor({ timeout: 45000 }); await page.evaluate(() => { window.__same = 'one application'; });
    const NAME = { '/': 'סוד 1820', '/number/424': '424', '/heichal': 'היכל המחקר', '/books': 'היכל הספרים', '/code': 'ELS' };
    // The address changes before the room does, so arriving means the room's own heading is there.
    const at = async path => { await page.waitForURL(url => decodeURIComponent(url.pathname) === path, { timeout: 45000 });
      await page.locator('#root h1').filter({ visible: true, hasText: NAME[path] }).first().waitFor({ timeout: 45000 }).catch(() => assert.fail(`${path} did not open`)); };
    const search = page.locator('#root form:has(input[name="q"])').first(), chip = page.getByRole('button', { name: 'מספר או גימטריה', exact: true });
    await chip.click(); const field = search.locator('input[name="q"]'); await field.fill('424'); await field.press('Enter');
    await at('/number/424');
    for (const path of ['/heichal', '/books', '/code']) {
      const link = page.locator(`#root a[href="${path}"]`).filter({ visible: true }).last(); await link.click(); await at(path);
    }
    for (const path of ['/books', '/heichal', '/number/424', '/']) { await page.goBack(); await at(path); }
    assert.equal(await page.evaluate(() => window.__same), 'one application', 'no room reloaded the site'); assert.deepEqual(errors, []);
  } finally { await close(); }
});
