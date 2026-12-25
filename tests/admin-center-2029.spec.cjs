const { test, expect } = require('@playwright/test');
const { installSyntheticAdmin } = require('./fixtures/synthetic-admin-session.cjs');
const { RPC, REST } = require('./fixtures/admin-center-2029-fixture.cjs');

// /admin acceptance (ADMIN_CENTER_UNIFIED_337). Synthetic admin; every server answer is local and the rest of the network is
// closed, so nothing here reaches the live database, Resend or the AI. Screenshots go to ADMIN_SHOTS when it is set.
const BASE = process.env.ADMIN_BASE || 'http://127.0.0.1:4173';
const API = 'https://linswmnnkjxvweumprav.supabase.co';
const SHOTS = process.env.ADMIN_SHOTS || null;
test.setTimeout(120_000);

async function mockServer(page, calls) {
  // The fixture's days are fixed to 1.12.2026 (Israel); a fixed browser clock keeps "today" on that day whenever the test runs.
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00Z'));
  // Registered first = consulted last: anything not answered below is closed, never forwarded.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(BASE).origin) return route.fallback();
    if (url.origin === API) {
      if (url.pathname.startsWith('/rest/v1/rpc/')) return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
      if (url.pathname.startsWith('/rest/v1/')) return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    }
    return route.abort('blockedbyclient');
  });
  await installSyntheticAdmin(page);
  await page.route(`${API}/rest/v1/rpc/*`, route => {
    const name = new URL(route.request().url()).pathname.split('/').pop();
    calls.push(name);
    if (!(name in RPC)) return route.fallback();
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(RPC[name]) });
  });
  for (const [table, rows] of Object.entries(REST)) await page.route(new RegExp(`^${API}/rest/v1/${table}\\?`), route => {
    if (route.request().method() !== 'GET' && route.request().method() !== 'HEAD') { calls.push(`WRITE:${table}`); return route.fulfill({ status: 204, body: '' }); }
    // Answered in pages, as the server does (the mailing list is read page by page against an exact count).
    // Equality filters are honoured, so an exact count of one state (unread, pending) is the count of that state.
    const q = new URL(route.request().url()).searchParams, equal = [...q].filter(([, value]) => value.startsWith('eq.'));
    const all = rows().filter(row => equal.every(([column, value]) => !(column in row) || String(row[column]) === value.slice(3))), from = Number(q.get('offset') || 0), list = all.slice(from, from + Number(q.get('limit') || 1000));
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': `${list.length ? `${from}-${from + list.length - 1}` : '*'}/${all.length}`, 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' }, body: JSON.stringify(list) });
  });
  await page.route(`${API}/functions/v1/send-newsletter`, route => {
    const body = JSON.parse(route.request().postData() || '{}');
    calls.push(`send-newsletter:${body.dry_run ? 'dry' : body.test_email ? 'test' : 'SEND'}:${body.purpose || 'general'}`);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body.dry_run ? { count: body.purpose === 'site-updates' ? 3 : 365, max_per_run: 45 } : body.test_email ? { test: true, ok: true } : { error: 'blocked_in_test' }) });
  });
  await page.route(`${API}/functions/v1/raziel-attention`, route => {
    const body = JSON.parse(route.request().postData() || '{}');
    calls.push(`raziel:${body.digest?.mode || 'none'}`);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'test-fixture', answer: `תשובת בדיקה (לא מודל אמיתי). קיבלתי את תמונת המצב: ${Object.entries(body.digest?.by_source || {}).map(([k, v]) => `${k} ${v}`).join(' · ')}.` }) });
  });
  await page.route(`${BASE}/admin*`, async route => {
    const response = await page.request.get(`${BASE}/2029.html`);
    await route.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: await response.text() });
  });
  await page.addInitScript(() => { try { sessionStorage.setItem('sod_guest_signup_popup_dismissed', '1'); } catch {} });
}

async function shot(page, name) {
  if (!SHOTS) return;
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
}

for (const look of ['a']) for (const [vp, viewport] of [['mobile-390', { width: 390, height: 844 }], ['desktop-1440', { width: 1440, height: 1000 }]]) {
  const label = `${look}-${vp}`;
  test(`admin centre: front, gates and depth (look ${look}, ${vp})`, async ({ page }) => {
    const calls = [];
    await mockServer(page, calls);
    await page.setViewportSize(viewport);
    await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-admin-center="true"]')).toBeVisible({ timeout: 45_000 });
    await expect(page.locator('[data-admin-center="true"]')).toHaveAttribute('data-adm-look', 'hall');
    await expect(page.locator('[data-admin-raziel-presence]')).toHaveAttribute('data-admin-raziel-presence', 'oracle');
    await expect(page.locator('[data-admin-tile="today"] .cr-fact-value')).toHaveText('154', { timeout: 30_000 });
    await expect(page.locator('[data-admin-tile="inbox"] .cr-fact-value')).toHaveText('14');
    // Everything that waits for a decision: 23 of Metatron, 9 subjects of the detectors, 3 hints, 2 contributions, one cipher and one fault report. The 801 automatic drafts are beside the sum.
    await expect(page.locator('[data-admin-tile="approvals"] .cr-fact-value')).toHaveText('39');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await shot(page, `${label}-1-front`);

    // Every number opens its source first; the source drawer leads on to the existing gate.
    await page.locator('[data-admin-tile="today"]').click();
    await expect(page.locator('[data-admin-source="today"]')).toBeVisible();
    await page.locator('[data-admin-source="today"] .cr-panel-actions .r29-btn.is-gold').click();
    await expect(page.locator('[data-admin-analytics="true"]')).toBeVisible({ timeout: 30_000 });
    await page.locator('[data-admin-range="month"]').click();
    await expect(page.locator('[data-admin-range-summary="month"]')).toBeVisible();
    await shot(page, `${label}-2-analytics`);

    await page.goto(`${BASE}/admin?gate=mail`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-admin-purposes="true"]')).toBeVisible({ timeout: 45_000 });
    await page.locator('[data-admin-composer="true"] input').first().fill('עדכון מהאתר · דצמבר');
    await page.locator('[data-admin-composer="true"] textarea').fill('שלום,\n\nנפתחו השבוע הצופן והעולם.\nhttps://sod1820.co.il/code');
    await page.locator('[data-admin-dry-run="true"]').click();
    await expect(page.locator('[data-admin-dry-count="3"]')).toBeVisible();
    await expect(page.locator('[data-admin-send="true"]')).toBeDisabled();
    await shot(page, `${label}-3-mail`);

    await page.goto(`${BASE}/admin?gate=inbox`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-admin-message]').first()).toBeVisible({ timeout: 45_000 });
    await expect(page.locator('[data-decision-type="all"] b')).toHaveText('53', { timeout: 30_000 });   // the same 39, and the 14 letters that were not read
    await expect(page.locator('[data-admin-family-chip="inbox"] b')).toHaveText('53');
    await shot(page, `${label}-4-inbox`);

    await page.goto(`${BASE}/admin?gate=raziel`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-admin-ask="true"]')).toBeVisible({ timeout: 45_000 });
    await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-admin-tile="today"] .cr-fact-value')).toHaveText('154', { timeout: 30_000 });
    await page.locator('[data-admin-raziel-presence] .r29-chip').first().click();
    await expect(page.locator('[data-admin-ask="true"] input')).toHaveValue(/מה מצב האתר/);   // the question waits; nothing is sent by itself
    expect(calls.filter(c => c.startsWith('raziel:'))).toEqual([]);
    await page.locator('[data-admin-ask="true"] button[type="submit"]').click();
    await expect(page.locator('.adm29-bubble.raziel')).toContainText('תשובת בדיקה', { timeout: 30_000 });
    await shot(page, `${label}-5-raziel`);

    for (const gate of ['users', 'content', 'health', 'settings']) {
      await page.goto(`${BASE}/admin?gate=${gate}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator(`[data-admin-gate-open="${gate}"]`)).toBeVisible({ timeout: 45_000 });
      if (gate === 'settings') {
        await expect(page.locator('[data-admin-closure-freeze="true"]')).toBeVisible({ timeout: 30_000 });
        await expect(page.locator('[data-admin-closure-task]')).toHaveCount(4);   // five synthetic tasks, one closed
        await expect(page.locator('[data-admin-closure-class]').first()).toBeVisible();
      }
      await page.waitForTimeout(800);
      await shot(page, `${label}-6-${gate}`);
    }

    await page.goto(`${BASE}/admin?layer=depth`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-admin-census="true"]')).toBeVisible({ timeout: 45_000 });
    await shot(page, `${label}-7-depth`);

    expect(calls.filter(c => c.startsWith('WRITE:') || c.includes(':SEND:'))).toEqual([]);
    expect(calls).toContain('send-newsletter:dry:site-updates');
    expect(calls).toContain('raziel:admin_front');
  });
}

test('a guest never sees the admin centre', async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(BASE).origin ? route.fallback() : route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route(`${BASE}/admin*`, async route => { const r = await page.request.get(`${BASE}/2029.html`); await route.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: await r.text() }); });
  await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000);
  await expect(page.locator('[data-admin-center="true"]')).toHaveCount(0);
});
