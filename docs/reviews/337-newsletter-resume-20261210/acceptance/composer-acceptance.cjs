// 337 — קבלת מסך הדיוור בנייד ובמחשב. Synthetic admin; every server answer is local and the rest of the network is closed:
// nothing reaches Supabase, Resend or any subscriber. Run: node composer-acceptance.cjs  (needs `vite preview` on ADMIN_BASE and
// the repo's `playwright`). Screenshots go to SHOTS (default: this folder's ../shots).
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '../../../..');
const { installSyntheticAdmin } = require(path.join(root, 'tests/fixtures/synthetic-admin-session.cjs'));
const { RPC, REST } = require(path.join(root, 'tests/fixtures/admin-center-2029-fixture.cjs'));
const BASE = process.env.ADMIN_BASE || 'http://127.0.0.1:4173';
const API = 'https://linswmnnkjxvweumprav.supabase.co';
const SHOTS = process.env.SHOTS || path.resolve(__dirname, '../shots');
require('fs').mkdirSync(SHOTS, { recursive: true });

const SAMPLE_DOCUMENT = '<!doctype html><html><body><img src="https://x.invalid/brand/lockup.png" width="150" alt="סוד 1820 · כי לה׳ המלוכה"><p>גוף</p><a href="https://sod1820.co.il/updates">הצטרפו לרשימת התפוצה ←</a><p>דוגמית אישית בלבד</p><script>window.__pwned=1</script></body></html>';
const CLEAN = '<p>גוף</p><p><a data-nl-share href="https://sod1820.co.il/updates">הצטרפו לרשימת התפוצה ←</a></p>';
const fail = [];
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} · ${what}`); if (!ok) fail.push(what); };

(async () => {
  const browser = await chromium.launch();
  for (const [label, viewport] of [['mobile-390', { width: 390, height: 844 }], ['desktop-1440', { width: 1440, height: 1000 }]]) {
    const context = await browser.newContext({ viewport, locale: 'he-IL' });
    const page = await context.newPage();
    const calls = []; const bodies = [];
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00Z'));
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
    await page.route(`${API}/rest/v1/rpc/*`, route => { const n = new URL(route.request().url()).pathname.split('/').pop(); if (!(n in RPC)) return route.fallback(); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(RPC[n]) }); });
    for (const [table, rows] of Object.entries(REST)) await page.route(new RegExp(`^${API}/rest/v1/${table}\\?`), route => {
      if (route.request().method() !== 'GET' && route.request().method() !== 'HEAD') { calls.push(`WRITE:${table}`); return route.fulfill({ status: 204, body: '' }); }
      const list = rows(); return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, list.length - 1)}/${list.length}` }, body: JSON.stringify(list) });
    });
    // Stand-in for the edge function (the real one is covered by test/send-newsletter-resume-337.test.mjs).
    await page.route(`${API}/functions/v1/send-newsletter`, route => {
      const b = JSON.parse(route.request().postData() || '{}'); bodies.push(b);
      calls.push(`send-newsletter:${b.dry_run ? 'dry' : b.test_email ? 'test' : 'SEND'}`);
      const bad = /<!doctype|lockup|דוגמית אישית בלבד/i.test(b.html || '');
      const audit = { ok: !bad, findings: bad ? [{ code: 'full_document' }, { code: 'duplicate_logo' }, { code: 'test_marker' }] : [], assembled: { brand_images: bad ? 2 : 1 } };
      if (b.dry_run) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ count: 374, max_per_run: 45, audit, campaign: b.campaign_key ? { key: b.campaign_key, content: 'new', pulse_active: false, snapshot: false, done: 0, pending: 374, uncertain: 0, retry_exhausted: 0, next_batch: 45 } : undefined }) });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ campaign_key: b.campaign_key, sent: 45, failed: 0, uncertain_total: 0, retry_exhausted: 0, remaining: 329, complete: false, snapshot_total: 374 }) });
    });
    await page.route(`${BASE}/admin*`, async route => {
      const response = await page.request.get(`${BASE}/2029.html`);
      await route.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: await response.text() });
    });
    await page.addInitScript(() => { try { sessionStorage.setItem('sod_guest_signup_popup_dismissed', '1'); } catch {} });
    await page.goto(`${BASE}/admin?gate=mail`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-admin-composer="true"]', { timeout: 45000 });
    const composer = page.locator('[data-admin-composer="true"]');
    await composer.locator('select[data-admin-purpose="true"]').selectOption('general');
    await composer.locator('input').first().fill('העת הזאת');
    await page.locator('[data-admin-campaign-key="true"]').fill('et-hazot-20261210');
    await page.locator('[data-admin-raw-html="true"]').check();
    await composer.locator('textarea').fill(SAMPLE_DOCUMENT);
    await page.locator('[data-admin-dry-run="true"]').click();
    await page.waitForSelector('[data-admin-audit="fail"]');
    check(await page.locator('[data-admin-send="true"]').count() === 0 || await page.locator('[data-admin-send="true"]').isDisabled(), `${label}: a document with its own logo and a sample marker cannot be sent`);
    check(await page.evaluate(() => window.__pwned) === undefined, `${label}: pasted HTML never runs in the admin page (sandboxed preview)`);
    check(await page.locator('.adm29-preview iframe').getAttribute('sandbox') === '', `${label}: raw preview is an empty-sandbox iframe`);
    await page.locator('.adm29-preview iframe').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS, `${label}-1-audit-fail.png`) });

    await composer.locator('textarea').fill(CLEAN);
    await page.locator('[data-admin-dry-run="true"]').click();
    await page.waitForSelector('[data-admin-audit="ok"]');
    await page.waitForSelector('[data-admin-send-gate="true"]');
    check(await page.locator('[data-admin-send="true"]').isDisabled(), `${label}: send is disabled until the exact phrase is typed`);
    check(/שלח 45/.test(await page.locator('[data-admin-send-gate="true"]').innerText()), `${label}: the phrase names the pending batch (שלח 45)`);
    await page.locator('[data-admin-send-confirm="true"]').fill('שלח 45');
    check(await page.locator('[data-admin-send="true"]').isEnabled(), `${label}: the exact phrase enables the send`);
    await page.locator('.adm29-preview iframe').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS, `${label}-2-ready.png`) });
    await page.locator('[data-admin-send="true"]').click();
    await page.waitForSelector('[data-admin-send-result="true"]');
    const send = bodies.find(b => !b.dry_run && !b.test_email);
    check(!!send && send.campaign_key === 'et-hazot-20261210' && send.expected_count === 374 && !/דוגמית|<!doctype|lockup/.test(send.html) && /data-nl-share/.test(send.html), `${label}: the send carries the stable key, the confirmed count (374) and the clean fragment`);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${label}: no horizontal overflow`);
    const tiny = await page.evaluate(() => [...document.querySelectorAll('[data-admin-composer="true"] button, [data-admin-composer="true"] input:not([type=checkbox]), [data-admin-composer="true"] select')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 40).length);
    check(tiny === 0, `${label}: composer controls are at least 40px tall (${tiny} smaller)`);
    await page.locator('.adm29-preview iframe').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS, `${label}-3-sent.png`) });
    check(!calls.some(c => c.startsWith('WRITE:')), `${label}: no table write from the browser`);
    await context.close();
  }
  await browser.close();
  console.log(fail.length ? `FAILED ${fail.length}` : 'ALL PASS');
  process.exit(fail.length ? 1 : 0);
})();
