// Built public artifact + its real worker; every host resolves to a local fixture. No request leaves the machine.
// Acceptance of the community calculator's privacy and exact return (independent review ff5c5ca4 of #1936). Every check reads what
// the page really sends to the database host, not the shape of the code. All names are invented.
// VITE_GA_ID=G-TEST node scripts/build-public-reading-production.mjs
// CHROMIUM_PATH=/usr/bin/chromium node --test test/community-calculator-private-acceptance-337.browser.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { siteAction } from '../scripts/lib/pageActions2029.mjs';

const require = createRequire(import.meta.url);
let pw; for (const name of ['playwright', '@playwright/test']) { try { pw = require(name); break; } catch {} }
assert.ok(pw, 'Install the pinned browser tooling; this acceptance test must not skip.');
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH;
const PAGE = '/community/calculator', PASSWORD = 'correct horse battery';
const WIDTHS = [[390, 844], [1280, 900]];
// The search log skips browsers that declare themselves automatic (src/lib/botVerdict.js); this local page stands for a person.
const AGENT = width => width < 500 ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36'
  : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36';
const SETTLE = 4200; // the search log waits 1.5 s after the last word, then the trends and the measurement follow

async function community(width, height, run, { initScript } = {}) {
  const sent = [];
  const fixture = await startFixture({ supabase: ({ url, method, body }) => { sent.push({ method, path: url.pathname, text: decodeURIComponent(url.search.replace(/\+/g, ' ')) + ' ' + body.toString('utf8') }); return null; } });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height }, locale: 'he-IL', serviceWorkers: 'allow', userAgent: AGENT(width) });
    await context.addInitScript(() => { try { localStorage.setItem('sod_legacy_newsletter_invite_until', String(Date.now() + 86400000)); } catch {} });
    if (initScript) await context.addInitScript(initScript);
    await context.route('https://www.googletagmanager.com/**', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(String(error.message || error)));
    const field = page.locator('#community-calculator-name');
    const tool = {
      page, fixture, errors, field, sent,
      async open(address = PAGE) { await page.goto(fixture.origin + address, { waitUntil: 'domcontentloaded' }); await field.waitFor({ timeout: 40000 }); await page.waitForTimeout(1200); },
      async reload() { await page.reload({ waitUntil: 'domcontentloaded' }); await field.waitFor({ timeout: 40000 }); await page.waitForTimeout(1500); },
      async type(word) { await field.fill(''); await field.pressSequentially(word, { delay: 30 }); },
      async privacy(on) { const control = page.locator('[role="switch"]:visible').first(); if (await control.getAttribute('aria-checked') !== String(on)) await control.click(); assert.equal(await control.getAttribute('aria-checked'), String(on)); },
      async use() { await page.locator('.sod29-community-calc-method > button').first().click(); await page.waitForTimeout(SETTLE); },
      logged: () => sent.filter(call => call.path.endsWith('/rpc/log_search_2029')).map(call => JSON.parse(call.text.trim()).p_term),
      // Every request that carries the text, except the calculation itself (gematria_method_trace computes and keeps nothing).
      carrying: part => sent.filter(call => call.text.includes(part) && !call.path.endsWith('/rpc/gematria_method_trace')).map(call => call.method + ' ' + call.path),
    };
    await run(tool);
    assert.deepEqual(errors, [], 'no page error');
  } finally { await browser.close(); await fixture.close(); }
}

async function calculator(width, height) {
  const sent = [];
  const fixture = await startFixture({ supabase: ({ url, body }) => {
    sent.push({ path: url.pathname, text: decodeURIComponent(url.search.replace(/\+/g, ' ')) + ' ' + body.toString('utf8') });
    // The calculator records a word only once it has a result.
    return url.pathname.endsWith('/rpc/fn_method_profile') ? { body: [{ method_key: 'רגיל', display_label: 'רגיל', computed_value: 486, lifecycle_active: true }] } : null;
  } });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try {
    const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height }, locale: 'he-IL', serviceWorkers: 'allow', userAgent: AGENT(width) })).newPage();
    const field = page.locator('input[type="search"]:visible, .sod29-calcpro-command input:visible, form[role="search"] input:visible').first();
    const privacy = () => page.locator('[role="switch"]:visible').first().click();
    const type = async word => { await field.fill(''); await field.pressSequentially(word, { delay: 30 }); await page.waitForTimeout(SETTLE); };
    const logged = () => sent.filter(call => call.path.endsWith('/rpc/log_search_2029')).map(call => JSON.parse(call.text.trim()).p_term);
    await page.goto(fixture.origin + '/gematria', { waitUntil: 'domcontentloaded' });
    await field.waitFor({ timeout: 40000 }); await page.waitForTimeout(1500);
    await privacy(); await type('אמנוןפרטי'); await privacy();
    await page.reload({ waitUntil: 'domcontentloaded' }); await field.waitFor({ timeout: 40000 }); await page.waitForTimeout(3000);
    assert.equal(await field.inputValue(), 'אמנוןפרטי', 'the exact return stays');
    await field.press('End'); await field.pressSequentially('ם'); await page.waitForTimeout(SETTLE);
    assert.deepEqual(logged(), []);
    assert.deepEqual(sent.filter(call => call.path.endsWith('/rest/v1/gematria_words') && call.text.includes('אמנוןפרטי')), []);
    await type('רחלה ציבורית');
    assert.deepEqual(logged(), ['רחלה ציבורית'], 'control: a new word is public and is recorded');
  } finally { await browser.close(); await fixture.close(); }
}

async function signIn({ page, fixture }, email) {
  await page.goto(fixture.origin + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => navigator.serviceWorker.controller && document.querySelector('[data-auth-state]'), null, { timeout: 40000 });
  await siteAction(page, 'signin.switch').click();
  await siteAction(page, 'signin.email').fill(email);
  await siteAction(page, 'signin.password').fill(PASSWORD);
  await siteAction(page, 'signin.submit').click();
  await page.waitForFunction(() => Object.keys(localStorage).some(key => /auth-token$/.test(key) || key === 'sod-public-reading-account'), null, { timeout: 20000 });
}
async function signOut({ page, fixture }) {
  await page.goto(fixture.origin + '/login', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-auth-state="signed-in"]').waitFor({ timeout: 30000 });
  await siteAction(page, 'account.leave').click();
  await page.locator('[data-auth-state="guest"]').waitFor({ timeout: 30000 });
}

for (const [width, height] of WIDTHS) {
  // The main calculator keeps the word in its address, so a reload brings it back: the same rule holds there.
  test(`[${width}] the main calculator keeps a privately typed word private after a reload`, { timeout: 120000 }, () => calculator(width, height));

  test(`[${width}] the capture sees a public search (control for every check below)`, { timeout: 120000 }, () => community(width, height, async tool => {
    await tool.open();
    await tool.type('גבעוני ציבורי');
    await tool.use();
    assert.deepEqual(tool.logged(), ['גבעוני ציבורי']);
  }));

  test(`[${width}] a member's form is not shown to a guest or to another account, by going back or by its return key`, { timeout: 180000 }, () => community(width, height, async tool => {
    const { page, field, fixture } = tool;
    for (const email of ['first.member@example.invalid', 'second.member@example.invalid']) fixture.auth.newUser(email, true, PASSWORD);
    await signIn(tool, 'first.member@example.invalid');
    await tool.open();
    await tool.privacy(true);
    await tool.type('אמנוןפרטי');
    await tool.privacy(false);
    const back = await page.evaluate(() => history.state.communityBack);
    assert.match(back, /^[a-z0-9]{6,20}$/);
    await tool.reload();
    await page.waitForFunction(() => document.querySelector('#community-calculator-name')?.value === 'אמנוןפרטי', null, { timeout: 20000 });   // the member's own exact return stays
    await signOut(tool);
    await page.goBack(); await field.waitFor({ timeout: 40000 }); await page.waitForTimeout(2500);
    assert.equal(await field.inputValue(), '', 'going back after leaving the account shows an empty form');
    await tool.open(PAGE + '?back=' + back);
    assert.equal(await field.inputValue(), '', 'the return key gives a guest nothing');
    await signIn(tool, 'second.member@example.invalid');
    await tool.open(PAGE + '?back=' + back);
    await page.waitForTimeout(2500);
    assert.equal(await field.inputValue(), '', 'the return key gives another account nothing');
    await tool.reload();
    assert.equal(await field.inputValue(), '');
    assert.deepEqual(tool.carrying('אמנוןפרטי'), [], 'the name left the device in no request');
  }));

  test(`[${width}] a restored name and its edits stay private until a new start`, { timeout: 180000 }, () => community(width, height, async tool => {
    const { page, field } = tool;
    await tool.open();
    await page.getByRole('button', { name: /השוואה|שני שמות/ }).first().click();
    const other = page.locator('#community-calculator-other');
    await tool.privacy(true);
    await tool.type('אמנוןפרטי');
    await other.pressSequentially('זבולוןסמוי', { delay: 30 });
    await tool.privacy(false);
    const back = await page.evaluate(() => history.state.communityBack);
    for (const restore of [() => tool.reload(), () => tool.open(PAGE + '?back=' + back)]) {
      await restore();
      await page.waitForFunction(() => document.querySelector('#community-calculator-name')?.value.startsWith('אמנוןפרטי'), null, { timeout: 20000 });
      await field.press('End'); await field.pressSequentially('ם');
      await other.press('End'); await other.pressSequentially('ם');
      await tool.use();
    }
    assert.deepEqual(tool.logged(), []);
    for (const part of ['אמנוןפרטי', 'זבולוןסמוי']) assert.deepEqual(tool.carrying(part), [], part);
    // An explicit new start is public again.
    await tool.type('רחלה ציבורית');
    await tool.use();
    assert.ok(tool.logged().includes('רחלה ציבורית'), 'a cleared field starts a new public word');
  }));

  test(`[${width}] pasting around a privately typed name, in the same field, keeps it private`, { timeout: 120000 }, () => community(width, height, async tool => {
    const { page, field } = tool;
    await tool.open();
    await tool.privacy(true);
    await tool.type('אבנר שלום');
    await tool.privacy(false);
    for (const pasted of ['מר אבנר  שלום לוי', 'משפחת  שלום, אבנר־לוי']) {
      await field.press('Control+a');
      await page.keyboard.insertText(pasted);
      await tool.use();
    }
    assert.deepEqual(tool.logged(), []);
    for (const part of ['אבנר', 'שלום לוי']) assert.deepEqual(tool.carrying(part), [], part);
  }));

  test(`[${width}] the calculator opens and works when the browser refuses session storage`, { timeout: 120000 }, () => community(width, height, async tool => {
    await tool.open();
    await tool.type('אור');
    await tool.page.locator('.sod29-community-calc-method').first().waitFor({ timeout: 20000 });
  }, { initScript: () => Object.defineProperty(window, 'sessionStorage', { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }) }));

  test(`[${width}] sharing adds names only while ticked, and an old link loses every field but the measurement keys`, { timeout: 120000 }, () => community(width, height, async tool => {
    const { page, field } = tool;
    await tool.open();
    await tool.type('אמנוןפרטי');
    const box = page.locator('.sod29-community-calc-check input');
    await box.check();
    await field.press('End'); await field.pressSequentially('ם'); await field.press('Backspace');
    assert.equal(await box.isChecked(), false, 'an edit withdraws the choice, also when the text returns to what it was');
    await page.goto(tool.fixture.origin + PAGE + '?w=%D7%90%D7%95%D7%A8&sourceName=x&fbclid_note=y&utm_source=z', { waitUntil: 'commit' });
    await field.waitFor({ timeout: 40000 });
    assert.equal(await page.evaluate(() => location.search), '?utm_source=z');
  }));
}
