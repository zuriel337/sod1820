// Personal-area mobile button audit (READ-ONLY, synthetic member, every Supabase/API call answered locally, nothing leaves the sandbox).
const { chromium, devices } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const LOOK = process.argv[3] || '';
const BASE = 'http://127.0.0.1:4173', API = 'https://linswmnnkjxvweumprav.supabase.co', KEY = 'sb-linswmnnkjxvweumprav-auth-token';
const UID = '00000000-0000-4000-8000-0000000000aa';
const user = { id: UID, aud: 'authenticated', role: 'authenticated', email: 'rachel.member@example.invalid', app_metadata: { provider: 'email' }, user_metadata: { full_name: 'רחל לוי' }, created_at: '2026-03-01T00:00:00Z' };
const profile = { id: UID, username: 'rachel', display_name: 'רחל לוי', avatar_url: null, tier: 'free', role: 'user', credits: 120, level: 3, created_at: '2026-03-01T00:00:00Z' };
const self = { state: 'ready', accountAvatar: null, stats: { contributions: 37, saved: 14, follows: 6, days: 41 },
  writer: { state: 'ready', name: 'רחל לוי', bio: 'חוקרת גימטריה ומסורת.', href: '/researcher/rachel-levi', publicVisible: true, avatar: null } };
async function setup(page, preset) {
  await page.addInitScript(({ KEY, user, preset, LOOK }) => {
    const s = { access_token: 'synthetic.test.token', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };
    try { localStorage.setItem(KEY, JSON.stringify(s)); localStorage.setItem('sod2029:theme-preset', preset); localStorage.setItem('sod2029:theme-preset-seeded', '1');
      sessionStorage.setItem('sod_guest_signup_popup_dismissed', '1'); if (LOOK) localStorage.setItem('sod2029:personal-look', LOOK); } catch {}
  }, { KEY, user, preset, LOOK });
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin === BASE) return route.fallback();
    if (u.origin === API) {
      if (u.pathname.startsWith('/rest/v1/rpc/')) return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' });
    }
    return route.abort('blockedbyclient');
  });
  await page.route(`${API}/auth/v1/user*`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) }));
  await page.route(`${API}/rest/v1/users*`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(profile) }));
  await page.route(`${API}/rest/v1/profiles*`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(profile) }));
  await page.route(`${API}/rest/v1/user_notifications*`, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/3' }, body: '[]' }));
  await page.route(`${API}/rest/v1/rpc/dm_inbox`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ counterpart: '11111111-1111-4111-8111-111111111111', name: 'דוד כהן', avatar: null, last_body: 'ראיתי את הממצא שלך', last_at: '2026-12-01T09:00:00Z', unread: 2 }]) }));
  await page.route(`${BASE}/api/contributor-self*`, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(self) }));
  await page.route(u => new URL(u).origin === BASE && !/\.[a-z0-9]+$/i.test(new URL(u).pathname) && !new URL(u).pathname.startsWith('/api/'), async route => {
    if (route.request().resourceType() !== 'document') return route.fallback();
    const r = await page.request.get(`${BASE}/2029.html`); await route.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: await r.text() });
  });
}

const state = { email: false, calls: [] };
async function mockServer(page, { consent = true } = {}) {
  await page.route(`${API}/rest/v1/notification_prefs*`, r => {
    const row = { topics: ['author:רחל לוי'], channels: state.email ? ['email'] : [], email: null, intensity: 'normal', muted_until: null };
    const obj = /pgrst\.object/.test(r.request().headers()['accept'] || '');
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(obj ? row : [row]) });
  });
  await page.route(`${API}/rest/v1/user_notifications*`, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-1/2' }, body: JSON.stringify([
    { id: 'a1', kind: 'post_new', title: 'פוסט חדש', body: 'x', link: '/post/x', read_at: null, created_at: '2026-12-02T08:00:00Z', source_topic: 'author:רחל לוי', channels_sent: ['in_app', 'email'] },
    { id: 'a2', kind: 'reply', title: 'תגובה', body: 'y', link: '/post/y', read_at: '2026-12-02T09:00:00Z', created_at: '2026-12-01T08:00:00Z', source_topic: null, channels_sent: ['in_app'] }]) }));
  await page.route(`${API}/rest/v1/rpc/notification_channel_state_v1`, r => consent
    ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ channels: {
        email: { preferred: state.email, consent_last: state.email ? { action: 'grant', at: '2026-12-02T12:00:00Z' } : null, sent_30d: 2 },
        push: { preferred: false, consent_last: null, sent_30d: 0 }, whatsapp: { preferred: false, consent_last: null, sent_30d: 0 } }, push: { subscriptions: 0 }, whatsapp: { linked: false } }) })
    : r.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function public.notification_channel_state_v1 in the schema cache' }) }));
  await page.route(`${API}/rest/v1/rpc/notification_channel_set_v1`, async r => {
    const body = JSON.parse(r.request().postData() || '{}'); state.calls.push(body);
    if (body.p_channel === 'email') state.email = body.p_on;
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, channel: body.p_channel, on: body.p_on, at: '2026-12-02T12:00:00Z' }) });
  });
}
(async () => {
  const browser = await chromium.launch(); const out = {};
  const mk = async (consent) => { const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'he-IL' }); const page = await ctx.newPage(); await setup(page, 'dark'); await mockServer(page, { consent }); return [ctx, page]; };
  // A. server not ready: nothing is switchable
  { const [ctx, page] = await mk(false); await page.goto(`${BASE}/2029/me/notifications`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(6500);
    const sec = page.locator('#fc-channel-title').locator('xpath=ancestor::section[1]');
    out.A = { visible: await sec.isVisible().catch(() => false), buttons: await sec.getByRole('button').allInnerTexts().catch(() => null), rows: await sec.locator('.fc-chan').count().catch(() => null), text: (await sec.innerText().catch(() => '')).slice(0, 700) };
    await sec.scrollIntoViewIfNeeded().catch(() => {}); await page.screenshot({ path: `${OUT}/A-server-not-ready.png` }); await ctx.close(); }
  // B. server ready: explicit consent (two steps), read-back, revoke
  { state.email = false; state.calls = []; const [ctx, page] = await mk(true); await page.goto(`${BASE}/2029/me/notifications`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(6500);
    const sec = page.locator('#fc-channel-title').locator('xpath=ancestor::section[1]'); const email = sec.locator('.fc-chan[data-channel=email]');
    out.B = {}; out.B.before = (await email.innerText()).replace(/\s+/g, ' ');
    await email.getByRole('button', { name: 'הפעלת מייל' }).click(); await page.waitForTimeout(500);
    out.B.consentShown = (await email.locator('.fc-chan-consent').innerText()).slice(0, 80); out.B.callsBeforeConfirm = state.calls.length;
    await sec.scrollIntoViewIfNeeded().catch(() => {}); await page.screenshot({ path: `${OUT}/B1-consent-step.png` });
    await email.getByRole('button', { name: 'אישור הסכמה' }).click(); await page.waitForTimeout(2500);
    out.B.afterConfirm = (await email.innerText()).replace(/\s+/g, ' '); out.B.calls = JSON.parse(JSON.stringify(state.calls));
    await page.screenshot({ path: `${OUT}/B2-after-grant.png` });
    await email.getByRole('button', { name: 'ביטול הסכמה: מייל' }).click(); await page.waitForTimeout(2500);
    out.B.afterRevoke = (await email.innerText()).replace(/\s+/g, ' '); out.B.calls2 = JSON.parse(JSON.stringify(state.calls)); await ctx.close(); }
  // B3. cancel the consent step: nothing is written
  { state.email = false; state.calls = []; const [ctx, page] = await mk(true); await page.goto(`${BASE}/2029/me/notifications`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(6500);
    const email = page.locator('.fc-chan[data-channel=email]'); await email.getByRole('button', { name: 'הפעלת מייל' }).click(); await email.getByRole('button', { name: 'לא עכשיו' }).click(); await page.waitForTimeout(400);
    out.B3 = { calls: state.calls.length, startAgain: await email.getByRole('button', { name: 'הפעלת מייל' }).count() }; await ctx.close(); }
  // C. footer sign-up strip is hidden inside the personal area and still present elsewhere
  { const [ctx, page] = await mk(true); out.C = {};
    for (const path of ['/2029/me/notifications', '/2029/me/profile', '/post']) { await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(5500);
      out.C[path] = { mail: await page.getByText('עדכונים במייל', { exact: true }).count(), wa: await page.getByText('עדכונים בוואטסאפ').count(), strip: await page.locator('.f29-updates').count(), footer: await page.locator('footer.f29').count() }; }
    await ctx.close(); }
  await browser.close(); fs.writeFileSync(`${OUT}/flows.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
})();
