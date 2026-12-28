// The community chat draws its own approved large emblem; the shared symbol-only frame intro must not add a second one.
// Runs against the compiled public-reading artifact through the local fixture; no live reads or writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH;

for (const width of [390, 1440]) test(`community chat ${width}: exactly one visible emblem, centered on the conversation on desktop`, { timeout: 60000 }, async () => {
  const fixture = await startFixture({ deploymentCsp: true, supabase: null });
  const browser = await chromium.launch({ headless: true, executablePath, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height: 900 }, locale: 'he-IL', reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(fixture.origin + '/community/chat');
    await page.locator('.sod29-community-intro-emblem').waitFor();
    const m = await page.evaluate(() => {
      const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const emblems = [...document.querySelectorAll('.sod29-hero-symbol, .sod29-community-intro-emblem')].filter(visible);
      const r = emblems[0]?.getBoundingClientRect();
      // Beside the story column the conversation has its own column, and the emblem is the centre of that column (the state every reader gets).
      const c = document.querySelector('.sod29-community').getBoundingClientRect();
      return { count: emblems.length, own: emblems[0]?.classList.contains('sod29-community-intro-emblem'), dx: r ? (r.left + r.right) / 2 - (c.left + c.right) / 2 : null,
        shared: document.querySelectorAll('[data-intro-symbol-only]').length };
    });
    assert.equal(m.count, 1, `one visible emblem, saw ${m.count}`);
    assert.equal(m.own, true, 'the visible emblem is the community page emblem');
    assert.equal(m.shared, 0, 'no shared symbol-only intro on the community chat');
    if (width >= 1024) assert.ok(Math.abs(m.dx) <= 1, `emblem centered on the conversation (dx ${m.dx})`);
    await context.close();
  } finally { await browser.close(); await fixture.close(); }
});

// ZURIEL 24.11.2026: the home page has no shared medallion, and a page that shows one names itself right under it.
test('home has no shared medallion; the professional calculator names itself once, centred, with no medallion above its field', { timeout: 60000 }, async () => {
  const fixture = await startFixture({ deploymentCsp: true, supabase: null });
  const browser = await chromium.launch({ headless: true, executablePath, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, locale: 'he-IL', reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(fixture.origin + '/');
    await page.locator('.sod29-content').waitFor();
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('[data-intro-symbol-only]').count(), 0, 'no shared medallion on home');
    await page.goto(fixture.origin + '/gematria');
    const heading = page.getByRole('heading', { level: 1, name: 'מחשבון גימטריה מקצועי', exact: true });
    await heading.waitFor();
    // The palace calculator (22.12.2026) opens on its name and its field; the medallion does not take the first screen.
    await page.locator('#calculator-page337 :is(input,textarea)').first().waitFor();
    assert.equal(await page.locator('.sod29-content .r29-medal:visible').count(), 0, 'no medallion above the calculator');
    assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1, 'one calculator page heading');
    const m = await page.evaluate(() => {
      const h1 = document.querySelector('h1'), range = document.createRange();
      const page = document.documentElement.getBoundingClientRect();
      range.selectNodeContents(h1); const text = range.getBoundingClientRect(), field = document.querySelector('#calculator-page337 :is(input,textarea)').getBoundingClientRect();
      return { gap: field.top - text.bottom, dx: (text.left + text.right) / 2 - (page.left + page.right) / 2 };
    });
    assert.ok(m.gap >= 0 && m.gap <= 200, `the field follows the page name (gap ${m.gap})`);
    assert.ok(Math.abs(m.dx) <= 2, `the page name is centred (dx ${m.dx})`);
    await context.close();
  } finally { await browser.close(); await fixture.close(); }
});
