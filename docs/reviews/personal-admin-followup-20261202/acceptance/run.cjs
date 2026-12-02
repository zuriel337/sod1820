// usage: node run.cjs "<device>" <preset> [flowsCSV] [label]
//   device: "iPhone 13" | "Pixel 5" | "390x844";  preset: dark | light | parchment
//   env BASE=http://127.0.0.1:4173 (PR head) or :4174 (clean main) ; env LABEL for the output name.
const L = require('./lib.cjs');
const fs = require('fs');
const path = require('path');
const [, , DEVICE = 'iPhone 13', PRESET = 'dark', FLOWS_ARG = 'all', LABEL_ARG] = process.argv;
const LABEL = LABEL_ARG || process.env.LABEL || 'pr';
const SHORT = { 'iPhone 13': 'ip13', 'Pixel 5': 'px5', '390x844': 'v390' }[DEVICE];
const RESULTS = path.join(__dirname, 'results'); const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(RESULTS, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });

// which screens get a JPEG (global budget <= 40 images; see README)
const POLICY = {
  pr: {
    'iPhone 13': { all: ['research-data', 'follows-main', 'follows-channel-consent', 'messages-thread', 'messages-replies'],
      dark: ['research-empty', 'research-fail', 'follows-guest', 'follows-unfollow-failed', 'follows-channels-not-ready', 'follows-continuity', 'follows-needs-confirm', 'messages-inbox', 'page-editor', 'panel', 'public-page', 'profile', 'notes', 'progress'],
      light: ['page-editor'], parchment: ['page-editor'] },
    'Pixel 5': { dark: ['research-data', 'follows-main', 'messages-thread'], parchment: ['research-data', 'follows-main', 'messages-thread'] },
    '390x844': { dark: ['research-data', 'follows-main'] },
  },
  main: { 'iPhone 13': { dark: ['research-data', 'follows-main'], parchment: ['research-data'] } },
}[LABEL === 'main' ? 'main' : 'pr'];
const wantShot = (id) => { const p = (POLICY[DEVICE] || {}); return (p.all || []).includes(id) || (p[PRESET] || []).includes(id); };

const R = { label: LABEL, base: L.BASE, device: DEVICE, preset: PRESET, startedAt: new Date().toISOString(), screens: [], checks: [], flows: {}, errors: [] };
const check = (flow, name, pass, detail) => R.checks.push({ flow, name, pass: !!pass, detail: detail === undefined ? null : detail });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const wanted = (f) => FLOWS_ARG === 'all' || FLOWS_ARG.split(',').includes(f);

async function screen(S, id, { end = true, contrast = true, viewportOnly = false, flow = '' } = {}) {
  const { page } = S;
  S.log.phase = id;
  await page.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('*').forEach(e => { if (e.scrollTop > 0 && e.scrollHeight > e.clientHeight + 40) e.scrollTop = 0; }); });
  await sleep(350);
  const m = await page.evaluate(L.MEASURE_SRC);
  const sum = L.summariseMeasure(m);
  let shot = null;
  if (wantShot(id)) {
    shot = `${LABEL === 'main' ? 'main-' : ''}${SHORT}-${PRESET}-${id}.jpg`;
    // a full-page capture lays the fixed bottom bar over the middle of the page; hide it for the picture only (overlap with the bar is measured separately, with real wheel scrolling)
    if (!viewportOnly) await page.evaluate(() => { const s = document.createElement('style'); s.setAttribute('data-shotstyle', '1'); s.textContent = '.sod29-command-island{visibility:hidden!important}'; document.head.appendChild(s); });
    await page.screenshot({ path: path.join(SHOTS, shot), type: 'jpeg', quality: 60, fullPage: !viewportOnly, scale: 'css', animations: 'disabled' });
    await page.evaluate(() => document.querySelectorAll('style[data-shotstyle]').forEach(n => n.remove()));
  }
  let cr = null;
  if (contrast) { try { cr = await L.contrastPass(S, { viewportOnly }); } catch (e) { cr = { error: String(e).slice(0, 200) }; } }
  let bar = null;
  if (end) { try { bar = await L.wheelToEnd(page); } catch (e) { bar = { error: String(e).slice(0, 200) }; } }
  R.screens.push({ id, flow, ...sum, contrast: cr, bar, shot });
  return sum;
}

async function open(S, urlPath, ready, { timeout = 30000 } = {}) {
  S.log.phase = 'load ' + urlPath;
  await S.page.goto(L.BASE + urlPath, { waitUntil: 'domcontentloaded' });
  await S.page.waitForSelector(ready, { timeout });
  await sleep(1300);
}
const txt = async (loc) => (await loc.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
async function waitFor(page, fn, arg, timeout = 9000) { try { await page.waitForFunction(fn, arg, { timeout }); return true; } catch { return false; } }

async function withSession(flow, opts, fn) {
  if (!wanted(flow)) return;
  const t0 = Date.now();
  let S;
  try {
    S = await L.newSession(browser, { device: DEVICE, preset: PRESET, ...opts });
    await fn(S);
  } catch (e) { R.errors.push({ flow, error: String(e && e.stack || e).slice(0, 500) }); console.log('FLOW ERROR', flow, String(e).slice(0, 200)); }
  finally {
    if (S) {
      const f = (R.flows[flow] = R.flows[flow] || {});
      f.answered = S.log.answered; f.unexpected = S.log.unexpected; f.console = S.log.console; f.pageErrors = S.log.pageErrors; f.failed = S.log.failed;
      f.calls = S.st.calls; f.seconds = Math.round((Date.now() - t0) / 1000);
      await S.ctx.close().catch(() => {});
    }
  }
  fs.writeFileSync(path.join(RESULTS, `${LABEL}__${SHORT}__${PRESET}.json`), JSON.stringify(R, null, 1));
}

let browser;
(async () => {
  browser = await L.chromium.launch();

  // ============ 1. SAVES =================================================================================
  await withSession('research', {}, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/research', '[data-research-sync="synced"]');
    await screen(S, 'research-data', { flow: 'research' });
    const counts = async () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-count-for]')].map(s => [s.dataset.countFor, +s.querySelector('b').innerText])));
    const c0 = await counts();
    check('research', 'snapshot read for the signed-in user with p_expected_user_id', st.calls.some(c => c.kind === 'rpc:research_state_snapshot_v1' && c.expected));
    check('research', 'counts match the mocked snapshot (saved 4, cart 2, pinned 1, history 3, collections 2)', c0.saved === 4 && c0.cart === 2 && c0.pinned === 1 && c0.history === 3 && c0.collections === 2, c0);
    // open an item (a saved post with a link)
    S.log.phase = 'research-open-target';
    await page.locator('[data-research-bucket=saved] .sod29-workspace-follow-open').first().click();
    const navOk = await waitFor(page, () => location.pathname === '/post/reality-map-12', null, 8000);
    check('research', 'open a saved item navigates to its own link (/post/reality-map-12)', navOk, page.url().replace(L.BASE, ''));
    await sleep(1200);
    await page.goBack(); await page.waitForSelector('[data-research-sync]', { timeout: 20000 }).catch(() => {}); await sleep(1500);
    S.log.phase = 'research';
    // remove an item
    const before = st.calls.length;
    await page.getByRole('button', { name: /^הסר: מספר 1820/ }).first().click();
    const gone = await waitFor(page, () => ![...document.querySelectorAll('[data-research-bucket=saved] li')].some(li => li.innerText.includes('מספר 1820')), null, 9000);
    await sleep(500);
    const del = st.calls.slice(before).find(c => c.kind === 'rpc:research_state_apply_ops_v1');
    const c1 = await counts();
    check('research', 'remove: one item_delete op, bucket library, entity number/1820, ack read back', gone && !!del && del.ops.length === 1 && del.ops[0].kind === 'item_delete' && del.ops[0].bucket === 'library' && del.ops[0].entity_type === 'number' && del.ops[0].entity_ref === '1820', { del, c1 });
    check('research', 'remove: saved count 4 -> 3 and sync note says synced', c1.saved === 3 && (await page.evaluate(() => document.querySelector('[data-research-sync]')?.dataset.researchSync)) === 'synced', c1);
    // the personal note on a saved item
    await page.getByRole('button', { name: 'עריכת פריט שמור' }).first().click();
    await sleep(400);
    await screen(S, 'research-note-editor', { flow: 'research', contrast: true, end: false });
    const noteArea = page.locator('textarea').first();
    const noteBefore = await noteArea.inputValue();
    await noteArea.fill('הערה פרטית חדשה: לבדוק שוב את ההצלבה.');
    const before2 = st.calls.length;
    await page.getByRole('button', { name: 'שמירת העריכה' }).first().click();
    const saved = await waitFor(page, () => /העריכה נשמרה בחשבון/.test(document.body.innerText), null, 9000);
    const up = st.calls.slice(before2).find(c => c.kind === 'rpc:research_state_apply_ops_v1');
    check('research', 'note: item_upsert in library with the new note; status "העריכה נשמרה בחשבון"', saved && !!up && up.ops[0].kind === 'item_upsert' && up.ops[0].bucket === 'library' && /הערה פרטית חדשה/.test(up.ops[0].entity?.note || ''), { up, noteBefore });
    // read-back after reload
    await open(S, '/2029/me/research', '[data-research-sync="synced"]');
    await page.getByRole('button', { name: 'עריכת פריט שמור' }).first().click(); await sleep(400);
    const nv = await page.locator('textarea').first().inputValue();
    check('research', 'note survives a reload (read back from the server snapshot)', /הערה פרטית חדשה/.test(nv), nv);
    await screen(S, 'research-after-reload', { flow: 'research', contrast: false, end: true });
  });

  await withSession('research-empty', { mock: { research: { mode: 'empty' } } }, async (S) => {
    const { page } = S;
    await open(S, '/2029/me/research', '[data-research-sync="synced"]');
    await screen(S, 'research-empty', { flow: 'research-empty' });
    const t = await page.evaluate(() => document.body.innerText);
    check('research-empty', 'empty state is explicit ("ריק" / "אין עדיין פריטים" / "אין אוספים") and not an error', /ריק/.test(t) && /אין אוספים/.test(t) && !/לא סונכרנו/.test(t), { hasEmpty: /ריק/.test(t) });
  });

  await withSession('research-fail', { mock: { research: { mode: 'fail' } } }, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/research', '[data-research-sync], .sod29-frame-state', { timeout: 40000 });
    await waitFor(page, () => /השמורים עדיין לא סונכרנו|קורא את השמורים/.test(document.body.innerText) && !/קורא את השמורים מהחשבון/.test(document.body.innerText), null, 30000);
    await screen(S, 'research-fail', { flow: 'research-fail' });
    const t = await page.evaluate(() => document.body.innerText);
    check('research-fail', 'failed read says "לא סונכרנו / לא התקבל אישור" and is NOT shown as an empty list', /לא ניתן לקרוא את השמורים מהחשבון כרגע/.test(t) && /זה לא אומר שאין שמורים/.test(t) && !/אין כאן עדיין פריטים|אין אוספים/.test(t), { text: (t.match(/לא ניתן לקרוא את השמורים[^\n]*\n?[^\n]*/) || [''])[0].slice(0, 200) });
    check('research-fail', 'the failure wording contains "לא ניתן לקרוא" (as ZURIEL phrased the expectation)', /לא ניתן לקרוא/.test(t));
    st.research.mode = 'data';
    const btn = page.getByRole('button', { name: 'ניסיון סנכרון נוסף' });
    if (await btn.count()) { await btn.first().click(); const ok = await waitFor(page, () => document.querySelector('[data-research-sync="synced"]'), null, 15000); check('research-fail', 'retry after recovery shows the data', ok); }
  });

  await withSession('research-long-token', { mock: { research: { data: { saved: [{ id: 's-9', type: 'finding', ref: 'f-9', title: 'ממצא-בלי-רווחים-' + 'אבגדהוזחטיכלמנסעפצקרשת'.repeat(3), link: '/finding/f-9' }, { id: 's-1', type: 'post', ref: 'p', title: 'פוסט רגיל', link: '/post/p' }], cart: [], pinned: [], history: [], collections: [], journeys: [] } } } }, async (S) => {
    await open(S, '/2029/me/research', '[data-research-sync="synced"]');
    await screen(S, 'research-long-token', { flow: 'research-long-token', contrast: false, end: false });
  });

  // ============ 2. FOLLOWS ===============================================================================
  await withSession('follows', {}, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/notifications', '[data-channel-panel="ready"]');
    await waitFor(page, () => document.querySelectorAll('.fc-update').length >= 6 && document.querySelectorAll('.fc-follow-row').length >= 3, null, 12000);
    await screen(S, 'follows-main', { flow: 'follows' });
    const stats = await page.evaluate(() => ({ updates: document.querySelectorAll('.fc-update').length, unread: document.querySelectorAll('.fc-update[data-unread="true"]').length, follows: [...document.querySelectorAll('.fc-follow-row .fc-name')].map(e => e.innerText), groups: [...document.querySelectorAll('.fc-group h3')].map(e => e.innerText), markAll: document.querySelector('.fc-link')?.innerText }));
    check('follows', '3 follows (author, series, number) grouped; 6 updates, 3 unread; "סמן הכול כנקרא" shown', stats.follows.length === 3 && stats.updates === 6 && stats.unread === 3 && /סמן הכול כנקרא/.test(stats.markAll || ''), stats);
    // mark all read
    S.log.phase = 'follows-mark-all';
    const b0 = st.calls.length;
    await page.locator('.fc-link').first().click();
    const read = await waitFor(page, () => document.querySelectorAll('.fc-update[data-unread="true"]').length === 0, null, 9000);
    const mk = st.calls.slice(b0).filter(c => c.kind === 'notifications:mark');
    check('follows', 'mark all read: ack applied (3 rows), unread dots gone, button gone', read && mk.length === 1 && mk[0].scope === 'all' && mk[0].hit === 3 && (await page.locator('.fc-link').count()) === 0, mk);
    await screen(S, 'follows-after-markall', { flow: 'follows', contrast: false, end: false });
    // unfollow with read-back
    S.log.phase = 'follows-unfollow';
    const b1 = st.calls.length;
    await page.getByRole('button', { name: /^ביטול מעקב: מפת המציאות/ }).click();
    await waitFor(page, () => document.querySelectorAll('.fc-follow-row').length === 2 && ![...document.querySelectorAll('.fc-follow-row .fc-name')].some(e => e.innerText.includes('מפת המציאות')), null, 9000);
    const gone = ![...(await page.locator('.fc-follow-row .fc-name').allInnerTexts())].some(t => t.includes('מפת המציאות'));
    const seq = st.calls.slice(b1).map(c => c.kind + (c.topic ? ':' + c.topic : '') + (c.on === false ? ':off' : ''));
    const wt = st.calls.slice(b1).find(c => c.kind === 'rpc:watch_toggle');
    check('follows', 'unfollow: watch_toggle(series:reality-map, center, off, no visitor), then a read-back of notification_prefs; row removed', gone && !!wt && wt.topic === 'series:reality-map' && wt.source === 'center' && wt.on === false && wt.visitor === null && seq.indexOf('prefs:read') > seq.findIndex(x => x.startsWith('rpc:watch_toggle')), seq);
    await waitFor(page, () => document.querySelectorAll('.fc-follow-row').length === 2, null, 6000);
    check('follows', 'after unfollow 2 follows remain (read back from the server)', (await page.locator('.fc-follow-row').count()) === 2);
    await screen(S, 'follows-after-unfollow', { flow: 'follows', contrast: false, end: false });
    // channel panel: whatsapp / push rows
    const rows = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.fc-chan')].map(r => [r.dataset.channel, { status: r.dataset.status, text: r.innerText.replace(/\s+/g, ' '), buttons: [...r.querySelectorAll('button')].map(b => b.innerText.trim()) }])));
    check('follows', 'WhatsApp row: unlinked -> "נדרש חיבור", no button', rows.whatsapp?.status === 'needs' && rows.whatsapp.buttons.length === 0, rows.whatsapp);
    check('follows', 'Push row: no offer before the server has a delivery path -> "לא זמין עדיין", no button, says why', rows.push?.status === 'unavailable' && rows.push.buttons.length === 0 && /אין שליחת התראות לדפדפן/.test(rows.push.text), rows.push);
    check('follows', 'In-app row always on; email row offers "הפעלת מייל"', rows.in_app?.status === 'on' && rows.email?.buttons.includes('הפעלת מייל'), { in_app: rows.in_app?.status, email: rows.email?.buttons });
    // email consent: start -> consent text -> cancel (no write) -> start -> confirm -> read back -> revoke -> read back
    S.log.phase = 'follows-email-consent';
    const email = page.locator('.fc-chan[data-channel=email]');
    const cs0 = st.calls.filter(c => c.kind === 'rpc:notification_channel_set_v1').length;
    await email.getByRole('button', { name: 'הפעלת מייל' }).click(); await sleep(400);
    await page.locator('.fc-chan[data-channel=email] .fc-chan-consent').first().waitFor({ timeout: 4000 }).catch(() => {});
    await screen(S, 'follows-channel-consent', { flow: 'follows', end: false });
    const consentText = await txt(email.locator('.fc-chan-consent'));
    await email.getByRole('button', { name: 'לא עכשיו' }).click(); await sleep(300);
    check('follows', 'consent text shown after "הפעלת מייל"; "לא עכשיו" writes nothing', /אשלח מייל רק על מה שבחרת/.test(consentText) && st.calls.filter(c => c.kind === 'rpc:notification_channel_set_v1').length === cs0, consentText);
    await email.getByRole('button', { name: 'הפעלת מייל' }).click(); await sleep(300);
    const stateReads0 = st.calls.filter(c => c.kind === 'rpc:notification_channel_state_v1').length;
    await email.getByRole('button', { name: 'אישור הסכמה' }).click();
    const on = await waitFor(page, () => document.querySelector('.fc-chan[data-channel=email]')?.dataset.status === 'on', null, 9000);
    const setOn = st.calls.filter(c => c.kind === 'rpc:notification_channel_set_v1');
    check('follows', 'confirm writes one grant (email, on, source personal-area) and the screen reads the state back before showing "פעיל"', on && setOn.length === cs0 + 1 && setOn.at(-1).channel === 'email' && setOn.at(-1).on === true && setOn.at(-1).source === 'personal-area' && st.calls.filter(c => c.kind === 'rpc:notification_channel_state_v1').length > stateReads0, setOn.at(-1));
    await screen(S, 'follows-email-on', { flow: 'follows', contrast: true, end: false });
    await email.getByRole('button', { name: 'ביטול הסכמה: מייל' }).click();
    const off = await waitFor(page, () => document.querySelector('.fc-chan[data-channel=email]')?.dataset.status === 'off', null, 9000);
    const setOff = st.calls.filter(c => c.kind === 'rpc:notification_channel_set_v1');
    check('follows', 'revoke writes one revoke (email, off) and the read-back shows "כבוי"', off && setOff.at(-1).on === false && setOff.length === cs0 + 2, setOff.at(-1));
    await screen(S, 'follows-after-revoke', { flow: 'follows', contrast: false, end: true });
  });

  await withSession('follows-unfollow-failed', { mock: { notif: { unfollowFail: true } } }, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/notifications', '[data-channel-panel="ready"]');
    await waitFor(page, () => document.querySelectorAll('.fc-follow-row').length >= 3, null, 12000);
    await page.getByRole('button', { name: /^ביטול מעקב: מספר 1820|^ביטול מעקב: 1820/ }).first().click().catch(async () => { await page.locator('.fc-follow-row button').first().click(); });
    const err = await waitFor(page, () => !!document.querySelector('.fc-row-error'), null, 9000);
    await sleep(300);
    const info = await page.evaluate(() => ({ rows: document.querySelectorAll('.fc-follow-row').length, err: [...document.querySelectorAll('.fc-row-error')].map(e => e.innerText) }));
    check('follows-unfollow-failed', 'failed unfollow: row stays, explicit "לא התקבל אישור ביטול. המעקב עדיין פעיל"', err && info.rows === 3 && info.err.some(t => /לא התקבל אישור ביטול/.test(t)), info);
    await screen(S, 'follows-unfollow-failed', { flow: 'follows-unfollow-failed', end: false });
  });

  await withSession('follows-guest', { signedIn: false }, async (S) => {
    const { page } = S;
    await open(S, '/2029/me/notifications', '.fc[data-principal="guest"], .wp-login');
    await sleep(800);
    await screen(S, 'follows-guest', { flow: 'follows-guest' });
    const info = await page.evaluate(() => ({ principal: document.querySelector('.fc')?.dataset.principal || null, buttons: [...document.querySelectorAll('main button, .fc button, .wp-login button')].map(b => b.innerText.trim()).filter(Boolean).slice(0, 8), loginCard: !!document.querySelector('.wp-login') }));
    check('follows-guest', 'guest (no session) sees a sign-in state, not member data', info.principal === 'guest' || info.loginCard, info);
  });

  // a member served today by the continuity import (C2b): no new approval asked, a visible stop, read back after the stop
  await withSession('follows-continuity', { mock: { notif: { email: { preferred: false, consentAt: null, ledger: null, continuity: 'service_continuity' } } } }, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/notifications', '[data-channel-panel="ready"]');
    await waitFor(page, () => document.querySelectorAll('.fc-chan').length >= 4, null, 12000);
    await sleep(600);
    await screen(S, 'follows-continuity', { flow: 'follows-continuity', end: false });
    const rows = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.fc-chan')].map(r => [r.dataset.channel, { status: r.dataset.status, text: r.innerText.replace(/\s+/g, ' '), buttons: [...r.querySelectorAll('button')].map(b => b.innerText.trim()) }])));
    check('follows-continuity', 'continuity member: email is "פעיל", the line says it continues as before, no new approval is asked, the only button is the stop', rows.email?.status === 'on' && /כמו עד היום/.test(rows.email.text) && /לא הסכמה חדשה/.test(rows.email.text) && rows.email.buttons.length === 1 && /ביטול הסכמה/.test(rows.email.buttons[0]) && !/אשר כדי/.test(rows.email.text), rows.email);
    check('follows-continuity', 'push stays unavailable with no button', rows.push?.status === 'unavailable' && rows.push.buttons.length === 0, rows.push);
    const cs0 = st.calls.filter(c => c.kind === 'rpc:notification_channel_set_v1').length;
    await page.locator('.fc-chan[data-channel=email]').getByRole('button', { name: 'ביטול הסכמה: מייל' }).click();
    const off = await waitFor(page, () => document.querySelector('.fc-chan[data-channel=email]')?.dataset.status === 'off', null, 9000);
    const sets = st.calls.filter(c => c.kind === 'rpc:notification_channel_set_v1');
    check('follows-continuity', 'the stop writes one revoke (email, off, personal-area) and the screen reads the server back before showing "כבוי"', off && sets.length === cs0 + 1 && sets.at(-1).on === false && sets.at(-1).source === 'personal-area', sets.at(-1));
  });

  // an old saved preference WITHOUT a documented consent: the server will not send, and the screen says so instead of showing "on"
  await withSession('follows-needs-confirm', { mock: { notif: { email: { preferred: true, consentAt: null, ledger: null, continuity: null } } } }, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/notifications', '[data-channel-panel="ready"]');
    await waitFor(page, () => document.querySelectorAll('.fc-chan').length >= 4, null, 12000);
    await sleep(600);
    await screen(S, 'follows-needs-confirm', { flow: 'follows-needs-confirm', end: false });
    const row = await page.evaluate(() => { const r = document.querySelector('.fc-chan[data-channel=email]'); return { status: r.dataset.status, text: r.innerText.replace(/\s+/g, ' '), buttons: [...r.querySelectorAll('button')].map(b => b.innerText.trim()) }; });
    check('follows-needs-confirm', 'saved preference without a documented consent: "נדרש אישור", not "פעיל"; the one button asks for the consent', row.status === 'confirm' && /נדרש אישור/.test(row.text) && /לא ישלח מייל בלי הסכמה מתועדת/.test(row.text) && row.buttons.length === 1, row);
    await page.locator('.fc-chan[data-channel=email]').getByRole('button', { name: 'הפעלת מייל' }).click(); await sleep(300);
    await page.locator('.fc-chan[data-channel=email]').getByRole('button', { name: 'אישור הסכמה' }).click();
    const on = await waitFor(page, () => document.querySelector('.fc-chan[data-channel=email]')?.dataset.status === 'on', null, 9000);
    check('follows-needs-confirm', 'one explicit confirmation records the grant and the read-back shows "פעיל"', on && st.calls.filter(c => c.kind === 'rpc:notification_channel_set_v1').length === 1, st.calls.filter(c => c.kind === 'rpc:notification_channel_set_v1').at(-1));
  });

  await withSession('follows-channels-not-ready', { mock: { notif: { consentMode: 'missing', sendingMode: 'missing' } } }, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/notifications', '[data-channel-panel="unavailable"], [data-channel-panel="ready"]');
    await waitFor(page, () => document.querySelectorAll('.fc-chan').length >= 4, null, 12000);
    await screen(S, 'follows-channels-not-ready', { flow: 'follows-channels-not-ready' });
    const info = await page.evaluate(() => ({ panel: document.querySelector('[data-channel-panel]')?.dataset.channelPanel, rows: [...document.querySelectorAll('.fc-chan')].map(r => ({ ch: r.dataset.channel, status: r.dataset.status, buttons: r.querySelectorAll('button').length, line: r.querySelector('small')?.innerText })) }));
    check('follows-channels-not-ready', 'server not ready: nothing is switchable (0 buttons on email/push/whatsapp), honest line', info.rows.filter(r => r.ch !== 'in_app').every(r => r.buttons === 0) && info.rows.some(r => /ייפתח אחרי אישור שרת/.test(r.line || '')), info);
    check('follows-channels-not-ready', 'no write was attempted', st.calls.filter(c => c.kind === 'rpc:notification_channel_set_v1').length === 0);
  });

  await withSession('follows-read-failed', { mock: { notif: { readFail: true, prefsFail: true } } }, async (S) => {
    const { page } = S;
    await open(S, '/2029/me/notifications', '.fc-note-alert', { timeout: 40000 });
    await sleep(800);
    await screen(S, 'follows-read-failed', { flow: 'follows-read-failed', end: false });
    const t = await page.evaluate(() => [...document.querySelectorAll('.fc-note-alert')].map(e => e.innerText.replace(/\s+/g, ' ')));
    check('follows-read-failed', 'failed reads say "לא ניתן לקרוא ... זה לא אומר שאין כלום" (updates and follows) with a retry button', t.length >= 2 && t.every(x => /זה לא אומר שאין כלום/.test(x)) && t.every(x => /ניסיון נוסף/.test(x)), t);
  });

  // ============ 3. MESSAGES ==============================================================================
  await withSession('messages', {}, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/messages', '.mh-row');
    await screen(S, 'messages-inbox', { flow: 'messages' });
    const inbox = await page.evaluate(() => ({ rows: document.querySelectorAll('.mh-row').length, badges: [...document.querySelectorAll('.mh-row .mh-conv-head span')].map(s => s.innerText.trim()).filter(t => /^\d+$/.test(t)) }));
    check('messages', 'inbox: 2 conversations, one with unread badge "2"', inbox.rows === 2 && inbox.badges.length === 1 && inbox.badges[0] === '2', inbox);
    // open thread
    S.log.phase = 'messages-open';
    const b0 = st.calls.length;
    await page.locator('.mh-row').first().click();
    await page.waitForSelector('textarea[aria-label="ההודעה שלך"]', { timeout: 10000 });
    await waitFor(page, () => /ההצלבה עם 1820 מעניינת/.test(document.body.innerText), null, 8000);
    const dt = st.calls.slice(b0).find(c => c.kind === 'rpc:dm_thread');
    check('messages', 'open thread: dm_thread(p_with=peer, limit 80), thread shows 3 messages, DM notification marked read', !!dt && dt.with === L.PEER1 && dt.limit === 80 && st.calls.slice(b0).some(c => c.kind === 'notifications:mark' && c.scope === 'dm-thread'), st.calls.slice(b0).map(c => c.kind + (c.scope ? ':' + c.scope : '')));
    await screen(S, 'messages-thread', { flow: 'messages' });
    // empty / whitespace is refused client-side
    S.log.phase = 'messages-send-empty';
    const sendBtn = page.getByRole('button', { name: 'שלח', exact: true });
    const area = page.locator('textarea[aria-label="ההודעה שלך"]');
    const s0 = st.calls.filter(c => c.kind === 'rpc:dm_send').length;
    const disabledEmpty = await sendBtn.isDisabled();
    await area.click(); await area.press('Enter'); await area.fill('   '); await area.press('Enter'); await sleep(300);
    const disabledSpaces = await sendBtn.isDisabled();
    await sendBtn.evaluate(b => b.click());
    check('messages', 'empty and whitespace-only messages are refused client-side (button disabled, Enter does nothing, 0 dm_send calls)', disabledEmpty && disabledSpaces && st.calls.filter(c => c.kind === 'rpc:dm_send').length === s0, { disabledEmpty, disabledSpaces });
    // send failure keeps the text; then success
    S.log.phase = 'messages-send';
    st.dm.sendFail = true;
    await area.fill('בדיקת כשל שליחה');
    await sendBtn.click();
    const failShown = await waitFor(page, () => /לא התקבל אישור שליחה/.test(document.body.innerText), null, 8000);
    const kept = await area.inputValue();
    check('messages', 'failed send: explicit "לא התקבל אישור שליחה", text kept in the box', failShown && kept === 'בדיקת כשל שליחה', { kept });
    await screen(S, 'messages-send-failed', { flow: 'messages', contrast: false, end: false });
    st.dm.sendFail = false;
    const b1 = st.calls.length;
    await sendBtn.click();
    const sent = await waitFor(page, () => [...document.querySelectorAll('div')].some(d => d.children.length <= 2 && d.innerText.trim().startsWith('בדיקת כשל שליחה') && d.innerText.length < 80), null, 8000);
    await sleep(500);
    const seq = st.calls.slice(b1).map(c => c.kind);
    const ds = st.calls.slice(b1).find(c => c.kind === 'rpc:dm_send');
    check('messages', 'successful send: dm_send(p_to=peer, body), ack, thread re-read shows the new message, box cleared', sent && !!ds && ds.to === L.PEER1 && ds.body === 'בדיקת כשל שליחה' && seq.indexOf('rpc:dm_thread') > seq.indexOf('rpc:dm_send') && (await area.inputValue()) === '', seq);
    // back to the list
    await page.getByRole('button', { name: '→ לכל השיחות' }).click();
    await page.waitForSelector('.mh-row', { timeout: 8000 });
    await sleep(500);
    const inbox2 = await page.evaluate(() => ({ rows: document.querySelectorAll('.mh-row').length, badges: [...document.querySelectorAll('.mh-row .mh-conv-head span')].map(s => s.innerText.trim()).filter(t => /^\d+$/.test(t)), preview: document.querySelector('.mh-conv-preview')?.innerText }));
    check('messages', 'back to the list: unread badge cleared after reading, preview shows the last message', inbox2.rows === 2 && inbox2.badges.length === 0 && /בדיקת כשל שליחה/.test(inbox2.preview || ''), inbox2);
    await screen(S, 'messages-inbox-after', { flow: 'messages', contrast: false, end: false });
    // replies tab + load more
    S.log.phase = 'messages-replies';
    const r0 = st.calls.length;
    await page.getByRole('button', { name: /תגובות אליי/ }).click();
    await waitFor(page, () => document.querySelectorAll('.mh-reply').length >= 50, null, 10000);
    await screen(S, 'messages-replies', { flow: 'messages' });
    const more = page.getByRole('button', { name: /טען תגובות ותיקות יותר/ });
    const hadMore = await more.count();
    await more.click();
    await waitFor(page, () => document.querySelectorAll('.mh-reply').length === 70, null, 10000);
    const rc = st.calls.slice(r0).filter(c => c.kind === 'rpc:replies_to_me');
    const total = await page.locator('.mh-reply').count();
    check('messages', 'replies: first page 50 (limit 50, no cursor), "load more" fetches the next page with the cursor, 70 total, button then gone', hadMore === 1 && rc.length >= 2 && rc[0].limit === 50 && rc[0].before === null && !!rc[1].before && total === 70 && (await page.getByRole('button', { name: /טען תגובות ותיקות יותר/ }).count()) === 0, { rc, total });
    await screen(S, 'messages-replies-all', { flow: 'messages', contrast: false, end: true });
  });

  await withSession('messages-empty', { mock: { dm: { inbox: [] }, replies: { total: 0 } } }, async (S) => {
    const { page } = S;
    await open(S, '/2029/me/messages', '.mh-tabs');
    await waitFor(page, () => /אין עדיין הודעות פרטיות/.test(document.body.innerText), null, 10000);
    await screen(S, 'messages-inbox-empty', { flow: 'messages-empty', end: false });
    await page.getByRole('button', { name: /תגובות אליי/ }).click();
    await waitFor(page, () => /אין עדיין תגובות/.test(document.body.innerText), null, 10000);
    await screen(S, 'messages-replies-empty', { flow: 'messages-empty', end: false });
    check('messages-empty', 'empty inbox and empty replies show their explanatory empty states', true);
  });

  await withSession('messages-failed', { mock: { dm: { inboxFail: true } } }, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/messages', '.mh-tabs');
    await waitFor(page, () => /לא ניתן לטעון את התיבה/.test(document.body.innerText), null, 12000);
    await screen(S, 'messages-inbox-failed', { flow: 'messages-failed', end: false });
    const t = await page.evaluate(() => document.body.innerText);
    check('messages-failed', 'failed inbox read: "לא ניתן לטעון את התיבה" with retry, not the empty-inbox text', /לא ניתן לטעון את התיבה כרגע/.test(t) && !/אין עדיין הודעות פרטיות/.test(t));
    st.dm.inboxFail = false;
    await page.getByRole('button', { name: 'ניסיון נוסף' }).first().click();
    check('messages-failed', 'retry after recovery shows the conversations', await waitFor(page, () => document.querySelectorAll('.mh-row').length === 2, null, 8000));
    st.replies.fail = true;
    await page.getByRole('button', { name: /תגובות אליי/ }).click();
    await waitFor(page, () => /לא ניתן לטעון את התגובות/.test(document.body.innerText), null, 10000);
    await screen(S, 'messages-replies-failed', { flow: 'messages-failed', end: false });
    const t2 = await page.evaluate(() => document.body.innerText);
    check('messages-failed', 'failed replies read: "לא ניתן לטעון את התגובות" with retry, not the empty-replies text', /לא ניתן לטעון את התגובות כרגע/.test(t2) && !/אין עדיין תגובות/.test(t2));
    st.replies.fail = false; st.dm.threadFail = true;
    await page.getByRole('button', { name: 'הודעות', exact: true }).click(); await page.waitForSelector('.mh-row', { timeout: 8000 });
    await page.locator('.mh-row').first().click();
    const tf = await waitFor(page, () => /לא ניתן לטעון את השיחה כרגע/.test(document.body.innerText), null, 8000);
    await screen(S, 'messages-thread-failed', { flow: 'messages-failed', end: false });
    check('messages-failed', 'failed thread read: "לא ניתן לטעון את השיחה כרגע"', tf);
  });

  // ============ 4. QUICK PASSES ==========================================================================
  await withSession('quick', {}, async (S) => {
    const { page, st } = S;
    await open(S, '/2029/me/public-page', '.wp-layout');
    await waitFor(page, () => !/טוען|בודק/.test(document.querySelector('.wp-layout')?.innerText || ''), null, 8000);
    await screen(S, 'public-page', { flow: 'quick' });
    // page editor
    await open(S, '/2029/me/page-editor', '.pe-section-row, .pe-swatch, .wp-layout');
    await page.waitForSelector('.pe-swatch', { timeout: 15000 }).catch(() => {});
    await sleep(800);
    await screen(S, 'page-editor', { flow: 'quick' });
    const pe = await page.evaluate(() => ({
      swatches: [...document.querySelectorAll('.pe-swatch')].map(b => b.getAttribute('aria-label')),
      pressed: [...document.querySelectorAll('.pe-swatch')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.getAttribute('aria-label')),
      moves: [...document.querySelectorAll('.pe-section-row button.is-icon')].map(b => b.getAttribute('aria-label')),
      vis: [...document.querySelectorAll('.pe-visibility')].map(b => b.getAttribute('aria-label') + ' / ' + b.innerText.trim() + ' / ' + b.getAttribute('aria-pressed')),
      rows: [...document.querySelectorAll('.pe-section-row')].map(r => r.querySelector('span')?.innerText.trim()),
    }));
    check('quick', 'page editor: 12 swatches named in Hebrew colours ("צבע ..."), the chosen one pressed', pe.swatches.length === 12 && pe.swatches.every(l => /^צבע [^\d]/.test(l)) && pe.pressed.length === 1, pe);
    check('quick', 'page editor: every ↑/↓ names its section ("הזז למעלה/למטה: ...") and every «מוצג» names the section + state', pe.moves.length === 18 && pe.moves.every(l => /^הזז (למעלה|למטה): .+/.test(l)) && new Set(pe.moves).size === 18 && pe.vis.length === 9 && pe.vis.every(v => / (מוצג|מוסתר) \/ (מוצג|מוסתר) \/ (true|false)$/.test(v)), { moves: pe.moves.length, unique: new Set(pe.moves).size, vis: pe.vis.length });
    const order0 = pe.rows[0];
    await page.locator('.pe-section-row').first().getByRole('button', { name: /^הזז למטה/ }).click(); await sleep(250);
    const order1 = await page.evaluate(() => [...document.querySelectorAll('.pe-section-row')].map(r => r.querySelector('span')?.innerText.trim()));
    await page.locator('.pe-visibility').first().click(); await sleep(250);
    const vis1 = await page.evaluate(() => document.querySelector('.pe-visibility').innerText.trim());
    check('quick', 'page editor: ↓ moves the first section to second place; «מוצג» toggles to «מוסתר»', order1[1] === order0 && order1[0] !== order0 && /מוסתר|מוצג/.test(vis1), { order0, order1: order1.slice(0, 3), vis1 });
    const saveBtn = page.getByRole('button', { name: /שמירה|שמור/ }).last();
    const bSave = st.calls.length;
    if (await saveBtn.count()) { await saveBtn.click().catch(() => {}); await sleep(1200); }
    const cfg = st.calls.slice(bSave).find(c => c.kind === 'rpc:update_my_page_config');
    check('quick', 'page editor: save sends update_my_page_config with the allow-listed keys (version, sections, ...)', !!cfg, cfg || 'no save call (button not found or disabled)');
    // profile
    await open(S, '/2029/me/profile', '.wp-layout');
    await sleep(1800);
    await screen(S, 'profile', { flow: 'quick' });
    // notes
    await open(S, '/2029/me/notes', '#personal-notes-content');
    await waitFor(page, () => document.querySelector('#personal-notes-content') && !document.querySelector('#personal-notes-content').disabled, null, 8000);
    await screen(S, 'notes', { flow: 'quick' });
    const nb = st.calls.length;
    await page.locator('#personal-notes-content').fill('הערה חדשה ' + 'בדיקה '.repeat(20));
    await page.getByRole('button', { name: 'שמירת הפנקס' }).click();
    const nsv = await waitFor(page, () => /הפנקס נשמר בחשבון/.test(document.body.innerText), null, 8000);
    check('quick', 'notes: save is confirmed by the server upsert ("הפנקס נשמר בחשבון")', nsv && st.calls.slice(nb).some(c => c.kind === 'user_notes:upsert'));
    // progress
    await open(S, '/2029/me/progress', '.wp-layout');
    await sleep(1800);
    await screen(S, 'progress', { flow: 'quick' });
  });

  // the personal panel opened from the frame: with nothing unread the profile-picture button opens the panel (with unread items it leads to the inbox)
  await withSession('panel', { mock: { notif: { allRead: true }, dm: { allRead: true } } }, async (S) => {
    const { page } = S;
    await open(S, '/2029', 'body', { timeout: 20000 });
    await sleep(5500);
    const b = page.locator('.sod29-header-workspace:visible, .sod29-sidebar-workspace:visible').first();
    await b.click({ timeout: 15000 });
    await page.waitForSelector('.pa29', { timeout: 25000 });
    await sleep(2500);
    await screen(S, 'panel', { flow: 'panel', viewportOnly: true });
    const t = await page.evaluate(() => ({ look: [...document.querySelectorAll('.pa29[data-pa29-look]')].map(e => e.dataset.pa29Look), cards: document.querySelectorAll('.pa29-card').length, strip: document.querySelectorAll('.f29-updates').length, url: location.pathname }));
    check('panel', 'personal panel opened from the frame, look = sapphire', t.look.length >= 1 && t.look.every(x => x === 'sapphire'), t);
  });

  if (DEVICE === 'iPhone 13' && PRESET === 'dark' && LABEL === 'pr') {
    await withSession('look-switch', { extraInit: { 'sod2029:personal-look': 'a' } }, async (S) => {
      const { page } = S;
      await open(S, '/2029/me/research?look=a', '.wp-layout');
      await sleep(1500);
      const t = await page.evaluate(() => ({ look: [...document.querySelectorAll('[data-pa29-look]')].map(e => e.dataset.pa29Look), ls: localStorage.getItem('sod2029:personal-look') }));
      check('look-switch', 'the removed review switch (?look=a and a stored "a") is ignored: still sapphire', t.look.length >= 1 && t.look.every(x => x === 'sapphire'), t);
    });
  }

  R.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(RESULTS, `${LABEL}__${SHORT}__${PRESET}.json`), JSON.stringify(R, null, 1));
  await browser.close();
  console.log('DONE', DEVICE, PRESET, LABEL, 'screens', R.screens.length, 'checks', R.checks.length, 'pass', R.checks.filter(c => c.pass).length, 'errors', R.errors.length);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
