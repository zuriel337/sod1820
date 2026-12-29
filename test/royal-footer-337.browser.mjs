// The royal footer on the built site (ZURIEL 28.12.2026): one component in every room, four groups with "כלים" first, the diamond that travels to the
// chosen group, a full list that opens in place, and a reader who is never thrown to another place in the page.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
let fixture, browser;
before(async () => {
  fixture = await startFixture({ supabase: ({ url }) => url.pathname.endsWith('/site_flags')
    ? { body: ['lock_world', 'lock_number', 'lock_books', 'lock_els', 'lock_heichal'].map(key => ({ key, enabled: false, mode: 'all', message: null })) } : null });
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: fixture.chromiumArgs, env: fixture.browserEnv });
});
after(async () => { await browser?.close(); await fixture?.close(); });

async function open(path, { width = 390, height = 844, theme = 'dark', reducedMotion = 'reduce' } = {}) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height }, locale: 'he-IL', reducedMotion });
  await context.addInitScript(name => { localStorage.setItem('sod2029:theme-preset', name); localStorage.setItem('sod2029:theme-preset-seeded', '1'); }, theme);
  const page = await context.newPage();
  page.errors = []; page.on('pageerror', error => page.errors.push(String(error)));
  await page.goto(fixture.origin + path, { waitUntil: 'domcontentloaded' });
  await page.locator('.f29-tabs').waitFor({ state: 'visible', timeout: 25000 });
  return { context, page };
}
const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const top = locator => locator.evaluate(node => node.getBoundingClientRect().top);
const steady = async (page, locator) => { // the end of the page, once its height stopped changing
  let last = -1;
  for (let n = 0; n < 40; n++) {
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(150);
    const now = await top(locator); if (n > 4 && Math.abs(now - last) < .5) return now; last = now;
  }
  return last;
};
const shown = page => page.locator('.f29-panel:not([hidden]) li:visible').evaluateAll(rows => rows.map(row => row.querySelector('a,span').textContent));

test('tools first, four groups from the right, a full list in place, and the page does not move under the reader', async () => {
  const { context, page } = await open('/community/calculator');
  assert.deepEqual(await page.getByRole('tab').allTextContents().then(all => all.filter(name => ['לגלות', 'כלים', 'שלי', 'מידע'].includes(name))), ['לגלות', 'כלים', 'שלי', 'מידע']);
  assert.equal(await tab(page, 'כלים').getAttribute('aria-selected'), 'true');
  assert.deepEqual(await shown(page), ['מחשבון גימטריה', 'דף המספר', 'היכל', 'דילוגי אותיות']);
  const x = await page.locator('.f29-tabs button').evaluateAll(all => all.map(node => node.getBoundingClientRect().left));
  assert.ok(x[0] > x[1] && x[1] > x[2] && x[2] > x[3], 'the first group stands on the right');

  const more = page.locator('.f29-panel:not([hidden]) button');
  await steady(page, more);
  await more.click();
  assert.equal(await more.getAttribute('aria-expanded'), 'true'); assert.equal(await more.textContent(), 'הצג פחות');
  assert.equal((await shown(page)).length, 8);
  await more.scrollIntoViewIfNeeded(); const at = await top(more);
  await more.click(); await page.waitForTimeout(80);
  assert.ok(Math.abs(await top(more) - at) < 2, 'the pressed control stays under the finger when the list closes');

  await tab(page, 'לגלות').click(); await page.locator('.f29-panel:not([hidden]) button').click();
  assert.equal((await shown(page)).length, 7);
  await steady(page, tab(page, 'לגלות')); await page.evaluate(() => { const box = document.querySelector('.f29-tabs').getBoundingClientRect(); window.scrollBy({ top: box.top - 200, behavior: 'instant' }); }); await page.waitForTimeout(80);
  for (const name of ['שלי', 'מידע', 'כלים', 'לגלות']) {
    const was = await top(tab(page, name)); await tab(page, name).click(); await page.waitForTimeout(80);
    assert.ok(Math.abs(await top(tab(page, name)) - was) < 2, `${name}: the tabs do not jump`);
  }
  assert.deepEqual(page.errors, []);
  await context.close();
});

test('the keyboard walks the groups in reading direction, one stop for the whole row', async () => {
  const { context, page } = await open('/community/calculator', { width: 1440, height: 900 });
  await tab(page, 'כלים').focus();
  for (const [key, name] of [['ArrowLeft', 'שלי'], ['ArrowLeft', 'מידע'], ['ArrowLeft', 'לגלות'], ['ArrowRight', 'מידע'], ['Home', 'לגלות'], ['End', 'מידע']]) {
    await page.keyboard.press(key);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), name, key);
    assert.equal(await tab(page, name).getAttribute('aria-selected'), 'true');
  }
  assert.equal(await page.locator('.f29-tabs button[tabindex="0"]').count(), 1);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'כאן מתחילים', 'the next stop is the first link of the open group');
  await context.close();
});

test('the diamond stands at the centre of the chosen group and travels there; with reduced motion it is simply there', async () => {
  const centre = page => page.evaluate(() => { const c = node => { const box = node.getBoundingClientRect(); return box.left + box.width / 2; }; return Math.abs(c(document.querySelector('.f29-gem')) - c(document.querySelector('.f29-tabs [aria-selected=true]'))); });
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const { context, page } = await open('/community/calculator', { reducedMotion });
    await steady(page, tab(page, 'כלים'));
    assert.ok(await centre(page) < 1.5);
    await tab(page, 'מידע').click();
    const early = await centre(page);
    if (reducedMotion === 'reduce') assert.ok(early < 1.5, 'no travel'); else assert.ok(early > 3, 'it is on its way');
    await page.waitForTimeout(600);
    assert.ok(await centre(page) < 1.5, 'and it arrives');
    await context.close();
  }
});

test('a row is one whole target, the way back finds the footer as it was left, and a new page opens on the tools', async () => {
  const { context, page } = await open('/community/calculator');
  await tab(page, 'מידע').click(); await steady(page, tab(page, 'מידע'));
  const row = await page.locator('.f29-panel:not([hidden]) li').filter({ hasText: 'מדיניות פרטיות' }).boundingBox();
  assert.ok(row.height >= 44);
  await page.mouse.click(row.x + 24, row.y + row.height / 2); // the arrow at the far end
  await page.waitForURL('**/privacy');
  await page.locator('#f29-t-research[aria-selected=true]').waitFor({ timeout: 5000 });
  await page.goBack(); await page.waitForURL('**/community/calculator');
  await page.locator('#f29-t-info[aria-selected=true]').waitFor({ timeout: 5000 });
  await context.close();
});

test('one component in every room, in three lights, on a phone and a desktop: same groups, no overflow, readable, clear of the bottom bar', async () => {
  const rooms = ['/', '/number/533', '/world', '/heichal', '/code', '/community/chat', '/books', '/post', '/privacy', '/2029/me/research'];
  const looks = [['dark', 390], ['light', 390], ['parchment', 390], ['dark', 1440], ['light', 320]];
  const jobs = rooms.map((path, n) => [path, ...looks[n % looks.length]]);
  await Promise.all([0, 1, 2].map(async () => {
    for (let job; (job = jobs.shift());) {
      const [path, theme, width] = job, { context, page } = await open(path, { theme, width });
      await steady(page, tab(page, 'כלים'));
      const seen = await page.evaluate(() => {
        const footer = document.querySelector('.f29'), box = node => node.getBoundingClientRect();
        const bar = document.querySelector('.sod29-command-island');
        const small = [...footer.querySelectorAll('.f29-tabs button,.f29-panel>button,.f29-social a,.f29-quick a,.f29-updates .sod29-action-row>:is(a,button)')].filter(node => node.getClientRects().length && Math.min(box(node).height, box(node).width) < 43.5).map(node => node.textContent || node.getAttribute('aria-label'));
        const twins = [...footer.querySelectorAll('.f29-updates .sod29-action-row>:is(a,button)')].filter(node => node.getClientRects().length).map(node => { const s = getComputedStyle(node); return [node.textContent.split(' — ')[0].trim(), Math.round(box(node).top), Math.round(box(node).height), s.fontSize, s.borderTopWidth === '0px' ? 'no line' : s.borderTopColor, s.backgroundColor, node.querySelectorAll('svg').length].join('|'); });
        return { twins, footers: document.querySelectorAll('[data-footer-2029]').length, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, tabs: footer.querySelectorAll('[role=tab]').length,
          line: footer.querySelector('.f29-line').textContent, crown: footer.querySelector('.f29-name img').getBoundingClientRect().width, small, gap: bar ? box(bar).top - box(footer.querySelector('.f29-meta')).bottom : 1, wide: box(footer.querySelector('.f29-nav')).width };
      });
      const where = `${path} ${theme} ${width}`;
      // One small line everywhere: WhatsApp and beside it mail, of one shape.
      assert.deepEqual(seen.twins.map(twin => twin.split('|')[0]), ['עדכונים בוואטסאפ', 'עדכונים במייל'], where);
      assert.equal(seen.twins[0].split('|').slice(1).join('|'), seen.twins[1].split('|').slice(1).join('|'), where); assert.match(seen.twins[0], /\|14px\|(?:no line|rgba\(0, 0, 0, 0\))\|rgba\(0, 0, 0, 0\)\|/, where);
      assert.equal(seen.footers, 1, where); assert.equal(seen.tabs, 4, where); assert.ok(seen.over <= 0, `${where} overflows by ${seen.over}`);
      assert.equal(seen.line, 'כי לה׳ המלוכה - אתר רמזי הגאולה הגדול בעולם'); assert.ok(seen.crown >= 60, where);
      assert.deepEqual(seen.small, [], where); assert.ok(seen.gap > 0, `${where}: under the bottom bar (${seen.gap})`); assert.ok(seen.wide <= 651, where);
      await context.close();
    }
  }));
});
