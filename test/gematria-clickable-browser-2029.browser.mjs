// REAL-BROWSER acceptance of the binding rule (ZURIEL 7.12.2026): in a Post, the expression and the number of a gematria are separate controls; a click opens the one Number window,
// the window carries the expression, the number and the stated METHOD, and closing it returns the visitor to the controls' place in the reading (focus and scroll).
// Built public artifact + its real worker, local fixture for the data (no request leaves the machine):
//   node scripts/build-public-reading-production.mjs
//   CHROMIUM_PATH=/usr/bin/chromium node --test test/gematria-clickable-browser-2029.browser.mjs
// A historical statement in a registered non-regular method ("התגלות בגימטריה מסתתר 1237") has its expression identified by the existing engine in THAT method (exactly one verified run):
// nothing is guessed, so a statement the engine cannot match stays a number-only control and the window says nothing about an expression.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { METHODS } from '../src/lib/gematria.js';

const require = createRequire(import.meta.url);
let pw; for (const name of ['playwright', '@playwright/test']) { try { pw = require(name); break; } catch {} }
assert.ok(pw, 'Install the pinned browser tooling; this acceptance test must not skip.');
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH;

const filler = '<p>פסקת מילוי שמאפשרת גלילה אמיתית בעמוד הקריאה.</p>'.repeat(30);
const row = { id: 90077, slug: 'gematria-clickable-browser', title: 'גימטריות לחיצות בדפדפן', source: 'sod1820', categories: [], status: 'publish',
  content: `<p>פתיחה</p>${filler}<p>הנה התגלות בגימטריה מסתתר 1237 כך נאמר.</p><p>משה = 345</p><p>הערך בגימטריה מסתתר 999 לא מתאים לאף ביטוי.</p>${filler}` };

async function visit(width, run) {
  const fixture = await startFixture({ supabase: async ({ url, body }) => {
    // the method values the calculator window waits for, computed by the site's own engine
    if (url.pathname === '/rest/v1/rpc/fn_method_profile') { const phrase = JSON.parse(body).p_phrase; return { body: METHODS.map(m => ({ method_key: m.key, display_label: m.label || m.key, computed_value: m.fn(phrase) })) }; }
    if (url.pathname === '/rest/v1/gematria_methods') return { body: [] };
    if (url.pathname === '/rest/v1/posts') { const slug = url.searchParams.get('slug') || ''; return { body: slug && slug.includes(row.slug) ? [row] : [] }; }
    return null;
  } });
  const browser = await pw.chromium.launch({ executablePath, headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height: 900 }, locale: 'he-IL' });
    const page = await context.newPage();
    await page.goto(fixture.origin + '/post/' + row.slug, { waitUntil: 'domcontentloaded' });
    await page.locator('article', { hasText: 'הנה התגלות' }).first().waitFor({ timeout: 40000 });
    return await run(page);
  } finally { await browser.close(); await fixture.close(); }
}
const windowOf = page => page.locator('[role=dialog],[aria-modal=true]').first();
// the window's tools load lazily ("טוען כלי מספרים…"): the text is read once the number is in it
const loadedWindow = async (page, needle) => { await page.waitForFunction(n => { const w = document.querySelector('[role=dialog],[aria-modal=true]'); return !!w && w.innerText.includes(n) && !/טוען כלי מספרים|פותח מחשבון/.test(w.innerText); }, needle, { timeout: 20000 }); return windowOf(page).innerText(); };

for (const width of [390, 1280]) {
  test(`[${width}px] the expression and the number of a historical gematria in a stated method open the Number window with that method and return to the reading place`, { timeout: 90000 }, async () => {
    await visit(width, async page => {
      const expression = page.locator('button.sod29-gematria-expression[data-stated-method="מסתתר"]').first();
      await expression.waitFor({ timeout: 20000 });                                  // identified by the engine after the article is on screen
      assert.equal(await expression.textContent(), 'התגלות');
      const number = page.locator('button.sod29-gematria-value[data-gem="1237"]').first();
      assert.equal(await number.getAttribute('data-stated-method'), 'מסתתר');
      for (const [name, control] of [['expression', expression], ['number', number]]) {
        await control.scrollIntoViewIfNeeded();
        const before = await page.evaluate(() => window.scrollY);
        await control.focus(); await control.click();
        await windowOf(page).waitFor({ timeout: 15000 });
        // ZURIEL 22.12.2026: every gematria opens the one calculator window. It opens on the clicked expression, with the stated method as its current method.
        const calculator = windowOf(page).locator('#calculator-sheet337');
        const current = calculator.locator('button.chip[aria-current="true"]');
        await current.filter({ hasText: '1,237' }).waitFor({ timeout: 20000 });
        assert.equal(await calculator.locator('input,textarea').first().inputValue(), 'התגלות', `${name}: the window carries the expression, and nothing of another gematria`);
        assert.equal(await current.count(), 1, `${name}: one current method`);
        assert.equal(await current.getAttribute('data-m'), 'מסתתר', `${name}: the stated method is kept in the window`);
        assert.equal(await current.isEnabled(), true, `${name}: the method's value comes from the engine, not from the fast preview`);
        await page.keyboard.press('Escape');
        await windowOf(page).waitFor({ state: 'detached', timeout: 15000 });
        assert.equal(await page.evaluate(() => window.scrollY), before, `${name}: closing returns to the same place in the reading`);
        const gem = await control.getAttribute('data-gem');
        await page.waitForFunction(g => document.activeElement?.dataset?.gem === g, gem, { timeout: 5000 }).catch(() => {});
        assert.equal(await page.evaluate(() => document.activeElement?.dataset?.gem), gem, `${name}: focus returns to the control that opened the window`);
      }
    });
  });

  test(`[${width}px] a regular equality line: the number opens the window from the keyboard; its expression is never silent (no method is guessed, the engine check is an explicit step)`, { timeout: 90000 }, async () => {
    await visit(width, async page => {
      const number = page.locator('button.sod29-gematria-value[data-gem="345"]').first();
      await number.scrollIntoViewIfNeeded(); await number.focus();
      await page.keyboard.press('Enter');
      await windowOf(page).waitFor({ timeout: 15000 });
      assert.match(await loadedWindow(page, '345'), /345/);
      await page.keyboard.press('Escape');
      await windowOf(page).waitFor({ state: 'detached', timeout: 15000 });
      const expression = page.locator('button.sod29-gematria-expression[data-gem="משה"]').first();
      await expression.scrollIntoViewIfNeeded(); await expression.focus();
      await page.keyboard.press('Enter');
      await page.getByText('לא נבחרה שיטה', { exact: false }).first().waitFor({ timeout: 15000 });
      assert.equal(await page.locator('[role=dialog],[aria-modal=true]').count(), 0, 'no calculation is shown as verified without a documented method');
    });
  });

  test(`[${width}px] a stated method the engine cannot match to the words is NOT guessed: the number opens the window, no expression is made up`, { timeout: 90000 }, async () => {
    await visit(width, async page => {
      await page.locator('button.sod29-gematria-expression[data-stated-method="מסתתר"]').first().waitFor({ timeout: 20000 });   // the resolver has run
      const number = page.locator('button.sod29-gematria-value[data-gem="999"]').first();
      assert.equal(await number.getAttribute('data-stated-method'), 'מסתתר');
      assert.equal(await number.getAttribute('data-stated-expression'), null, 'no expression was attached to 999');
      assert.equal(await page.locator('button.sod29-gematria-expression[data-stated-value="999"]').count(), 0);
      await number.scrollIntoViewIfNeeded(); await number.click();
      await windowOf(page).waitFor({ timeout: 15000 });
      assert.match(await loadedWindow(page, '999'), /999/);
      await page.keyboard.press('Escape');
    });
  });
}
