// Built public artifact + its real worker, for the community calculator's privacy and exact return. Every host resolves to a local
// fixture; no request leaves the machine. All names and accounts are invented. Used by the two community-calculator-*-acceptance-337 files.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './authBrowserFixture.mjs';
import { siteAction } from '../../scripts/lib/pageActions2029.mjs';

const require = createRequire(import.meta.url);
export let pw; for (const name of ['playwright', '@playwright/test']) { try { pw = require(name); break; } catch {} }
assert.ok(pw, 'Install the pinned browser tooling; this acceptance test must not skip.');
export const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH;
export const PAGE = '/community/calculator', PASSWORD = 'correct horse battery';
export const WIDTHS = [[390, 844], [1280, 900]];
// The search log skips browsers that declare themselves automatic (src/lib/botVerdict.js); this local page stands for a person.
export const AGENT = width => width < 500 ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36'
  : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36';
export const SETTLE = 4200; // the search log waits 1.5 s after the last word, then the trends and the measurement follow

export async function community(width, height, run, { initScript } = {}) {
  const sent = [];
  // `profile.hold()` keeps every answer about the account's profile waiting, as on a slow connection, until `profile.release()`.
  let gate = null, open = () => {};
  const profile = { hold() { gate = new Promise(done => { open = done; }); }, release() { gate = null; open(); }, waiting: 0 };
  const fixture = await startFixture({ supabase: async ({ url, method, body }) => {
    sent.push({ method, path: url.pathname, text: decodeURIComponent(url.search.replace(/\+/g, ' ')) + ' ' + body.toString('utf8') });
    if (gate && url.pathname === '/rest/v1/users') { profile.waiting += 1; await gate; }
    return null;
  } });
  // `identity.hold(id)` keeps every answer about that account's own identity waiting: the check of its token and the renewal of an expired one.
  // `identity.end(outcome)` ends the wait: 'ok' as the server would answer, an [http status, error code], or 'offline' (the connection breaks).
  const real = fixture.auth.handle, identity = { id: null, outcome: null, waiting: 0,
    hold(id) { Object.assign(identity, { id, outcome: new Promise(done => { identity.settle = done; }), waiting: 0 }); }, end(outcome) { identity.settle?.(outcome); } };
  fixture.auth.handle = async request => {
    const url = new URL(request.url), renewal = url.pathname.endsWith('/token') && url.searchParams.get('grant_type') === 'refresh_token';
    let asked = null;
    if (url.pathname.endsWith('/user')) try { asked = JSON.parse(Buffer.from(request.headers.get('authorization').split('.')[1], 'base64url').toString()).sub; } catch { /* no account */ }
    if (!identity.id || !(renewal || asked === identity.id)) return real(request);
    identity.waiting += 1;
    const outcome = await identity.outcome;
    if (outcome === 'offline') return Response.error();
    if (outcome === 'ok') return real(request);
    return new Response(JSON.stringify({ code: outcome[0], error_code: outcome[1], msg: outcome[1] }), { status: outcome[0], headers: { 'content-type': 'application/json' } });
  };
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
      page, fixture, errors, field, sent, profile, identity,
      // What the page keeps for the exact return: its history entry and this tab's storage.
      kept: () => page.evaluate(() => JSON.stringify([history.state, Object.entries(sessionStorage).filter(([key]) => key.startsWith('sod2029-community-form:'))])),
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
  } finally { profile.release(); identity.end('ok'); await browser.close(); await fixture.close(); }
}

export async function signIn({ page, fixture }, email) {
  await page.goto(fixture.origin + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => navigator.serviceWorker.controller && document.querySelector('[data-auth-state]'), null, { timeout: 40000 });
  await siteAction(page, 'signin.switch').click();
  await siteAction(page, 'signin.email').fill(email);
  await siteAction(page, 'signin.password').fill(PASSWORD);
  await siteAction(page, 'signin.submit').click();
  await page.waitForFunction(() => Object.keys(localStorage).some(key => /auth-token$/.test(key) || key === 'sod-public-reading-account'), null, { timeout: 20000 });
}
export async function signOut({ page, fixture }) {
  await page.goto(fixture.origin + '/login', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-auth-state="signed-in"]').waitFor({ timeout: 30000 });
  await siteAction(page, 'account.leave').click();
  await page.locator('[data-auth-state="guest"]').waitFor({ timeout: 30000 });
}
