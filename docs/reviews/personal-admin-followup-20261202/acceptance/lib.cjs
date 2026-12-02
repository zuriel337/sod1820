// Mobile acceptance harness for the personal area (PR #1641). READ-ONLY w.r.t. the product.
// A synthetic signed-in member; EVERY Supabase / API request is answered locally by page.route and nothing leaves the sandbox.
// Anything the mock does not answer explicitly is recorded as an UNEXPECTED request (and answered with a benign empty default).
const { chromium, devices } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const API = 'https://linswmnnkjxvweumprav.supabase.co';
const KEY = 'sb-linswmnnkjxvweumprav-auth-token';
const UID = '00000000-0000-4000-8000-0000000000aa';
const PEER1 = '11111111-1111-4111-8111-111111111111';
const PEER2 = '22222222-2222-4222-8222-222222222222';
const SYNTH = { devices, chromium };

const user = { id: UID, aud: 'authenticated', role: 'authenticated', email: 'rachel.member@example.invalid', app_metadata: { provider: 'email' }, user_metadata: { full_name: 'רחל לוי' }, created_at: '2026-03-01T00:00:00Z' };
const profile = { id: UID, user_id: UID, username: 'rachel', display_name: 'רחל לוי', avatar_url: null, tier: 'free', role: 'user', credits: 120, xp: 640, level: 3, streak: 5, created_at: '2026-03-01T00:00:00Z' };
const selfApi = { state: 'ready', accountAvatar: null, stats: { contributions: 37, saved: 14, follows: 6, days: 41 },
  writer: { state: 'ready', name: 'רחל לוי', bio: 'חוקרת גימטריה ומסורת.', href: '/researcher/rachel-levi', publicVisible: true, avatar: null } };

// ---- device table (by NAME, no deviceScaleFactor set by us) -------------------------------------------------
function deviceOptions(name) {
  if (name === '390x844') return { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: devices['Pixel 5'].userAgent, locale: 'he-IL' };
  if (!devices[name]) throw new Error('unknown device ' + name);
  return { ...devices[name], locale: 'he-IL' };
}

// ---- server-side logic reused from the real code (pure module, no imports besides crypto) ---------------------
let _sync = null;
async function syncMod() { if (!_sync) _sync = await import('file://' + path.resolve(process.env.SRC || '/tmp/claude-0/-home-user-sod1820/8c74f408-d657-58a5-8310-ed19fede1846/scratchpad/pamerge') + '/src/lib/research/researchSyncState.js'); return _sync; }

// ---- mock state ----------------------------------------------------------------------------------------------
const NOW = '2026-12-02T09:00:00Z';
const iso = (minsAgo) => new Date(Date.parse(NOW) - minsAgo * 60000).toISOString();
function defaultState() {
  return {
    research: { mode: 'data', revision: 7, data: {
      cart: [{ id: 'c-1', type: 'number', ref: '613', title: 'מספר 613 — תרי״ג מצוות', link: '/number/613' }, { id: 'c-2', type: 'phrase', ref: 'שמע ישראל', title: 'שמע ישראל' }],
      saved: [
        { id: 's-1', type: 'post', ref: 'reality-map-12', title: 'מפת המציאות — פרק 12: הבחירות לכנסת ה־26 והמספרים שמאחוריהן', link: '/post/reality-map-12', coll: 'cl-1', note: 'לחזור לפסקה על 1820 ולבדוק את ההצלבה.' },
        { id: 's-2', type: 'number', ref: '1820', title: 'מספר 1820', link: '/number/1820', coll: 'cl-1' },
        { id: 's-3', type: 'phrase', ref: 'והאר עינינו בתורתך', title: 'והאר עינינו בתורתך' },
        { id: 's-4', type: 'finding', ref: 'f-77', title: 'ממצא ארוך במיוחד: הצלבה בין שמות המספרים והביטויים בפרשת השבוע, עם עשרות מופעים בכמה שפות', link: '/finding/f-77' },
      ],
      pinned: [{ id: 'p-1', type: 'number', ref: '26', title: 'מספר 26 — שם הוי״ה', link: '/number/26' }],
      history: [{ id: 'h-1', type: 'number', ref: '18', title: 'מספר 18 — חי', link: '/number/18', t: 1 }, { id: 'h-2', type: 'post', ref: 'x', title: 'פוסט קודם שנקרא', link: '/post/x', t: 2 }, { id: 'h-3', type: 'phrase', ref: 'אור', title: 'אור' }],
      collections: [{ id: 'cl-1', name: 'ימי הבחירות והמספרים', topic: null, world: null, number: null, year: null }, { id: 'cl-2', name: 'אוסף ריק', topic: null, world: null, number: null, year: null }],
      journeys: [],
    } },
    notif: {
      items: [
        { id: 'a1', kind: 'post_new', title: 'פוסט חדש: מפת המציאות — פרק 12', body: 'פרק חדש בסדרה על המספרים שמאחורי הבחירות.', link: '/reality-map-12', read_at: null, created_at: iso(30), source_topic: 'series:reality-map', channels_sent: ['in_app', 'email'] },
        { id: 'a2', kind: 'reply', title: 'תגובה חדשה על התרומה שלך', body: 'יעקב: ההצלבה עם 1820 מעניינת מאוד.', link: '/number/1820', read_at: null, created_at: iso(180), source_topic: null, channels_sent: ['in_app'] },
        { id: 'a3', kind: 'dm', title: 'הודעה חדשה מדוד כהן', body: 'ראיתי את הממצא שלך', link: `/me?tab=messages&dm=${PEER1}`, read_at: null, created_at: iso(300), source_topic: null, channels_sent: ['in_app'] },
        { id: 'a4', kind: 'post_new', title: 'רחל לוי פרסמה פוסט חדש', body: 'ביטוי ומספר: הלכה למשה מסיני.', link: '/halacha-lemoshe', read_at: iso(100), created_at: iso(2000), source_topic: 'author:רחל לוי', channels_sent: ['in_app', 'email'] },
        { id: 'a5', kind: 'new_follower', title: 'עוקב חדש אחריך', body: '', link: null, read_at: iso(1000), created_at: iso(3000), source_topic: null, channels_sent: ['in_app'] },
        { id: 'a6', kind: 'or_geula_new', title: 'סרטון חדש באור הגאולה', body: 'שיעור חדש.', link: '/or-geula', read_at: iso(1000), created_at: iso(4000), source_topic: 'channel:or-geula', channels_sent: ['in_app'] },
      ],
      readFail: false, prefsFail: false, topics: ['author:רחל לוי', 'series:reality-map', 'number:1820'], channels: [],
      unfollowFail: false, consentMode: 'ready', // ready | missing | failed
      sendingMode: 'ready', // ready | missing | failed  (notification_channel_sending_v1, C2 v2)
      email: { preferred: false, consentAt: null, ledger: null, continuity: null }, waLinked: false,
    },
    dm: {
      inbox: [
        { counterpart: PEER1, name: 'דוד כהן', avatar: null, last_body: 'ראיתי את הממצא שלך, מעניין מאוד ההצלבה עם 1820', last_at: iso(60), unread: 2 },
        { counterpart: PEER2, name: 'שרה מזרחי-אברמוביץ׳ בן־דוד', avatar: null, last_body: 'תודה רבה על ההסבר', last_at: iso(60 * 30), unread: 0 },
      ],
      threads: {
        [PEER1]: [
          { id: 'm1', from_user: PEER1, to_user: UID, body: 'שלום רחל, ראיתי את הממצא שלך.', created_at: iso(120) },
          { id: 'm2', from_user: UID, to_user: PEER1, body: 'תודה! זה עדיין בבדיקה.', created_at: iso(100) },
          { id: 'm3', from_user: PEER1, to_user: UID, body: 'ההצלבה עם 1820 מעניינת מאוד, שווה לפרסם.', created_at: iso(60) },
        ],
        [PEER2]: [{ id: 'm4', from_user: PEER2, to_user: UID, body: 'תודה רבה על ההסבר', created_at: iso(1800) }],
      },
      inboxFail: false, threadFail: false, sendFail: false,
    },
    replies: { total: 70, rows: null, fail: false },
    notes: { content: 'הערה ראשונה בפנקס הפרטי.', fail: false },
    pageConfig: { sections: null },
    calls: [],
  };
}
function makeReplies(total) {
  return Array.from({ length: total }, (_, i) => ({
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`, author_name: i % 3 === 0 ? 'יעקב בן־דוד' : i % 3 === 1 ? 'מרים' : 'משתמש',
    body: i % 4 === 0 ? 'תגובה ארוכה מאוד שמרחיבה על ההצלבה בין המספרים והביטויים, כדי לבדוק גלישת שורות בנייד ובדיקת קיצוץ לשתי שורות בלבד בתצוגה.' : 'תגובה קצרה ' + (i + 1),
    created_at: iso(10 + i * 40), origin: i % 2 ? 'community_2029' : 'research',
    thread_root_id: i % 2 ? `00000000-0000-4000-8000-${String(900 + i).padStart(12, '0')}` : null, thread_path: [],
    target_type: i % 2 ? null : 'number', target_id: i % 2 ? null : '1820', convergence_slug: null, parent_title: i % 5 === 0 ? 'מפת המציאות — פרק 12' : null,
  }));
}

// ---- the mock server -----------------------------------------------------------------------------------------
const J = (route, body, status = 200, headers = {}) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-expose-headers': 'content-range', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
function createMock(overrides = {}) {
  const st = defaultState();
  for (const [k, v] of Object.entries(overrides)) { if (v && typeof v === 'object' && !Array.isArray(v) && st[k]) Object.assign(st[k], v); else st[k] = v; }
  if (!st.replies.rows) st.replies.rows = makeReplies(st.replies.total);
  if (st.notif.allRead) st.notif.items.forEach(i => { i.read_at = i.read_at || iso(5); });
  if (st.dm.allRead) st.dm.inbox.forEach(c => { c.unread = 0; });
  return st;
}

async function install(page, st, log, { signedIn = true } = {}) {
  const phase = () => log.phase || 'screen';
  const note = (key) => { log.answered[key] = (log.answered[key] || 0) + 1; };
  const unexpected = (kind, req, extra = '') => { log.unexpected.push({ phase: phase(), kind, method: req.method(), url: req.url().replace(API, '').slice(0, 160) + extra }); };
  // 1) catch-all (lowest priority). BASE static -> pass through; everything else is logged.
  await page.route('**/*', route => {
    const req = route.request(), u = new URL(req.url());
    if (u.origin === BASE) {
      if (u.pathname.startsWith('/api/')) { unexpected('base-api', req); return J(route, '{}'); }
      return route.fallback();
    }
    if (u.origin === API) {
      unexpected('supabase-unmocked', req);
      if (u.pathname.startsWith('/rest/v1/rpc/')) return J(route, 'null');
      return J(route, '[]', 200, { 'content-range': '*/0' });
    }
    unexpected('external-blocked', req);
    return route.abort('blockedbyclient');
  });
  const acceptsObject = req => /pgrst\.object/.test(req.headers()['accept'] || '');
  const obj = (route, req, row) => acceptsObject(req) ? (row ? J(route, row) : J(route, { code: 'PGRST116', message: 'no rows' }, 406)) : J(route, row ? [row] : []);
  const rec = (kind, data) => st.calls.push({ phase: phase(), kind, ...data });

  // SPA documents -> 2029.html
  await page.route(u => new URL(u).origin === BASE && !/\.[a-z0-9]+$/i.test(new URL(u).pathname) && !new URL(u).pathname.startsWith('/api/'), async route => {
    if (route.request().resourceType() !== 'document') return route.fallback();
    const r = await page.request.get(`${BASE}/2029.html`); await route.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: await r.text() });
  });
  await page.route(u => { const x = new URL(u); return x.origin === BASE && x.pathname === '/api/contributor-self'; }, r => { note('api/contributor-self'); return J(r, selfApi); });
  await page.route(u => { const x = new URL(u); return x.origin === API && x.pathname === '/auth/v1/user'; }, r => { note('auth/user'); return signedIn ? J(r, user) : J(r, { msg: 'no session' }, 401); });

  // ---- tables
  await page.route(u => { const x = new URL(u); return x.origin === API && x.pathname.startsWith('/rest/v1/') && !x.pathname.startsWith('/rest/v1/rpc/'); }, async route => {
    const req = route.request(), u = new URL(req.url()), p = u.searchParams;
    const m = /^\/rest\/v1\/([a-z_]+)$/.exec(u.pathname); if (!m) return route.fallback();
    const t = m[1], method = req.method();
    const body = () => { try { return JSON.parse(req.postData() || 'null'); } catch { return null; } };
    if (t === 'users' || t === 'profiles') { note(t); return obj(route, req, profile); }
    if (t === 'user_notes') {
      note('user_notes');
      if (method === 'POST') { const b = body(); const row = Array.isArray(b) ? b[0] : b; rec('user_notes:upsert', { len: String(row?.content || '').length });
        if (st.notes.fail) return J(route, { code: 'XX000', message: 'boom' }, 500);
        st.notes.content = row.content; return J(route, acceptsObject(req) ? row : [row], 201); }
      if (st.notes.fail) return J(route, { code: 'XX000', message: 'boom' }, 500);
      return obj(route, req, { content: st.notes.content });
    }
    if (t === 'notification_prefs') {
      note('notification_prefs'); rec('prefs:read', {});
      if (st.notif.prefsFail) return J(route, { code: 'XX000', message: 'boom' }, 500);
      const channels = [...st.notif.channels, ...(st.notif.email.preferred ? ['email'] : [])];
      return obj(route, req, { topics: st.notif.topics, channels, email: null, intensity: 'normal', muted_until: null });
    }
    if (t === 'user_notifications') {
      note('user_notifications');
      const sel = p.get('select') || '';
      if (method === 'HEAD') return route.fulfill({ status: 200, headers: { 'content-range': `*/${st.notif.items.filter(i => !i.read_at).length}`, 'access-control-expose-headers': 'content-range' }, body: '' });
      if (method === 'PATCH') {
        const id = (p.get('id') || '').replace(/^eq\./, ''), link = (p.get('link') || '').replace(/^eq\./, ''), kind = (p.get('kind') || '').replace(/^eq\./, '');
        const at = new Date(Date.parse(NOW) + 1000).toISOString();
        const hit = st.notif.items.filter(i => !i.read_at && (!id || i.id === id) && (!kind || i.kind === kind) && (!link || i.link === link));
        rec('notifications:mark', { id: id || null, scope: id ? 'one' : kind ? 'dm-thread' : 'all', hit: hit.length });
        if (st.notif.markFail) return J(route, { code: 'XX000', message: 'boom' }, 500);
        hit.forEach(i => { i.read_at = at; });
        return J(route, hit.map(i => ({ id: i.id, read_at: i.read_at })));
      }
      if (/channels_sent/.test(sel)) return J(route, st.notif.items.map(i => ({ channels_sent: i.channels_sent, created_at: i.created_at })));
      if (st.notif.readFail) return J(route, { code: 'XX000', message: 'boom' }, 500);
      const unreadOnly = (p.get('read_at') || '') === 'is.null';
      return J(route, st.notif.items.filter(i => !unreadOnly || !i.read_at), 200, { 'content-range': `0-${st.notif.items.length - 1}/${st.notif.items.length}` });
    }
    if (t === 'wa_account_links') { note('wa_account_links'); return J(route, st.notif.waLinked ? [{ verified_at: '2026-11-20T10:00:00Z' }] : []); }
    if (t === 'contributors') {
      note('contributors'); const sel = p.get('select') || '';
      const row = { slug: 'rachel-levi', code: 'rachel-levi', display_name: 'רחל לוי', bio: 'חוקרת גימטריה ומסורת.', avatar_url: null, active: true, locked: false, building: false, visibility: 'public' };
      if (/page_config/.test(sel)) {
        const defaultSections = null;
        return obj(route, req, { page_config: { version: 1, accent: '#2b6f9c', emblem: '👑', bio: 'חוקרת גימטריה ומסורת.', sections: st.pageConfig.sections || [{ id: 'posts', visible: true }, { id: 'highlights', visible: false }, { id: 'links', visible: true }], highlights: [], links: [{ label: 'האתר שלי', url: 'https://example.invalid/me' }] }, accent: '#2b6f9c', emblem: '👑', bio: 'חוקרת גימטריה ומסורת.', display_name: 'רחל לוי' });
      }
      return J(route, [row]);
    }
    if (['site_flags', 'topic_cards_public', 'user_activity', 'research_leads', 'visitor_events', 'posts'].includes(t)) { note('baseline:' + t); return method === 'POST' ? J(route, [], 201) : J(route, [], 200, { 'content-range': '*/0' }); }
    return route.fallback(); // -> catch-all logs it
  });

  // ---- rpc
  await page.route(u => { const x = new URL(u); return x.origin === API && x.pathname.startsWith('/rest/v1/rpc/'); }, async route => {
    const req = route.request(), u = new URL(req.url());
    const name = u.pathname.replace('/rest/v1/rpc/', '');
    let b = null; try { b = JSON.parse(req.postData() || 'null'); } catch { b = null; }
    const boom = () => J(route, { code: 'XX000', message: 'boom' }, 500);
    const miss = () => J(route, { code: 'PGRST202', message: 'Could not find the function public.' + name + ' in the schema cache' }, 404);
    switch (name) {
      case 'research_state_snapshot_v1': {
        note(name); rec('rpc:' + name, { expected: b?.p_expected_user_id === UID });
        if (st.research.mode === 'fail') return boom();
        const d = st.research.mode === 'empty' ? { cart: [], saved: [], pinned: [], history: [], collections: [], journeys: [] } : st.research.data;
        return J(route, { ...JSON.parse(JSON.stringify(d)), revision: st.research.revision, context: null });
      }
      case 'research_state_apply_ops_v1': {
        note(name); const mod = await syncMod();
        rec('rpc:' + name, { ops: (b?.p_ops || []).map(o => ({ kind: o.kind, bucket: o.bucket, entity_type: o.entity_type, entity_ref: o.entity_ref, entity: o.entity ? { id: o.entity.id, note: o.entity.note, title: o.entity.title } : undefined })), expected_revision: b?.p_expected_revision });
        if (st.research.applyFail) return boom();
        if (b?.p_expected_revision !== st.research.revision) return J(route, { code: 'P0001', message: 'RESEARCH_SYNC_CONFLICT' }, 409);
        const next = mod.applyResearchOps(st.research.mode === 'empty' ? mod.emptyResearchState() : st.research.data, b.p_ops);
        st.research.data = { cart: next.cart, saved: next.saved, pinned: next.pinned, history: next.history, collections: next.collections, journeys: next.journeys };
        st.research.revision += 1;
        return J(route, { ok: true, batch_id: b.p_batch_id, applied_revision: st.research.revision, snapshot: { ...JSON.parse(JSON.stringify(st.research.data)), revision: st.research.revision, context: null } });
      }
      case 'dm_inbox': { note(name); rec('rpc:dm_inbox', {}); return st.dm.inboxFail ? boom() : J(route, st.dm.inbox); }
      case 'dm_thread': {
        note(name); rec('rpc:dm_thread', { with: b?.p_with, limit: b?.p_limit });
        if (st.dm.threadFail) return boom();
        const conv = st.dm.inbox.find(c => c.counterpart === b?.p_with); if (conv) conv.unread = 0;
        return J(route, st.dm.threads[b?.p_with] || []);
      }
      case 'dm_send': {
        note(name); rec('rpc:dm_send', { to: b?.p_to, body: b?.p_body });
        if (st.dm.sendFail) return J(route, { ok: false, error: 'rate_limited' });
        const arr = (st.dm.threads[b.p_to] = st.dm.threads[b.p_to] || []);
        arr.push({ id: 'm' + (arr.length + 100), from_user: UID, to_user: b.p_to, body: b.p_body, created_at: new Date().toISOString() });
        const conv = st.dm.inbox.find(c => c.counterpart === b.p_to); if (conv) { conv.last_body = b.p_body; conv.last_at = new Date().toISOString(); }
        return J(route, { ok: true, id: 'm' + arr.length });
      }
      case 'dm_unread_count': { note(name); return J(route, st.dm.inbox.reduce((n, c) => n + (c.unread || 0), 0)); }
      case 'replies_to_me': {
        note(name); rec('rpc:replies_to_me', { limit: b?.p_limit, before: b?.p_before });
        if (st.replies.fail) return boom();
        const all = st.replies.rows; const start = b?.p_before ? all.findIndex(r => r.created_at === b.p_before) + 1 : 0;
        return J(route, all.slice(start, start + (b?.p_limit || 50)));
      }
      case 'watch_toggle': {
        note(name); rec('rpc:watch_toggle', { topic: b?.p_topic, source: b?.p_source, on: b?.p_on, visitor: b?.p_visitor });
        if (st.notif.unfollowFail) return boom();
        if (b?.p_on === false) st.notif.topics = st.notif.topics.filter(t => t !== b.p_topic);
        return J(route, { ok: true, topic: b?.p_topic, on: !!b?.p_on });
      }
      case 'notification_channel_state_v1': {
        note(name); rec('rpc:' + name, {});
        if (st.notif.consentMode === 'missing') return miss();
        if (st.notif.consentMode === 'failed') return boom();
        const e = st.notif.email;
        return J(route, { channels: {
          email: { preferred: e.preferred, consent_last: e.consentAt ? { action: e.ledger || (e.preferred ? 'grant' : 'revoke'), at: e.consentAt } : null, sent_30d: 2 },
          push: { preferred: false, consent_last: null, sent_30d: 0 }, whatsapp: { preferred: false, consent_last: null, sent_30d: 0 } },
          push: { subscriptions: 0 }, whatsapp: { linked: st.notif.waLinked } });
      }
      case 'notification_channel_set_v1': {
        note(name); rec('rpc:' + name, { channel: b?.p_channel, on: b?.p_on, source: b?.p_source });
        if (st.notif.consentMode === 'missing') return miss();
        if (st.notif.setFail) return boom();
        if (b.p_channel === 'email') { st.notif.email = { preferred: b.p_on, consentAt: '2026-12-02T12:00:00Z', ledger: b.p_on ? 'grant' : 'revoke', continuity: st.notif.email.continuity }; }
        return J(route, { ok: true, channel: b.p_channel, on: b.p_on, at: '2026-12-02T12:00:00Z' });
      }
      case 'notification_channel_sending_v1': {
        note(name); rec('rpc:' + name, {});
        if (st.notif.sendingMode === 'missing') return miss();
        if (st.notif.sendingMode === 'failed') return boom();
        const e = st.notif.email, explicit = e.ledger === 'grant', cont = e.continuity && e.ledger !== 'revoke' ? e.continuity : null;
        // the server rule (C2 v2): the member's explicit consent (needs the channel in preferences) OR an active continuity decision; the two are reported separately
        const explicitActive = explicit && e.preferred, allowed = explicitActive || !!cont;
        return J(route, { ok: true, contract: 'notification_channel_sending_v1', generated_at: '2026-12-03T09:00:00Z',
          email: { allowed, explicit_consent: explicit, continuity: cont, basis: explicitActive ? 'explicit' : cont, since: explicitActive ? (e.consentAt || null) : cont ? '2026-12-03T08:00:00Z' : null },
          whatsapp: { allowed: false, explicit_consent: false, linked: st.notif.waLinked }, push: { allowed: false, delivery_path: false, reason: 'no_member_event_sender' } });
      }
      case 'update_my_page_config': { note(name); rec('rpc:' + name, { keys: Object.keys(b?.p_config || {}), sections: (b?.p_config?.sections || []).map(s => s.id + ':' + s.visible).join(',') }); return J(route, { ok: true }); }
      case 'link_identity': case 'ingest_event': case 'track_visit': case 'claim_research_lead': case 'claim_daily_credit': case 'claim_my_founding_grants': case 'claim_wa_activity_credits': case 'world_group_source_arrivals_v2': note('baseline:' + name); return J(route, 'null');
      default: return route.fallback(); // logged by the catch-all
    }
  });
}

// ---- session -------------------------------------------------------------------------------------------------
async function newSession(browser, { device, preset, signedIn = true, mock = {}, extraInit = null } = {}) {
  const ctx = await browser.newContext(deviceOptions(device));
  const page = await ctx.newPage();
  const log = { phase: 'screen', answered: {}, unexpected: [], console: [], pageErrors: [], failed: [] };
  const st = createMock(mock);
  await page.addInitScript(({ KEY, user, preset, signedIn, extraInit }) => {
    try {
      if (signedIn) {
        const s = { access_token: 'synthetic.test.token', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };
        localStorage.setItem(KEY, JSON.stringify(s));
      }
      localStorage.setItem('sod2029:theme-preset', preset); localStorage.setItem('sod2029:theme-preset-seeded', '1');
      sessionStorage.setItem('sod_guest_signup_popup_dismissed', '1');
      if (extraInit) for (const [k, v] of Object.entries(extraInit)) localStorage.setItem(k, v);
    } catch {}
  }, { KEY, user, preset, signedIn, extraInit });
  page.on('console', m => { if (m.type() === 'error') log.console.push({ phase: log.phase, text: m.text().slice(0, 240), url: (m.location()?.url || '').replace(BASE, '').replace(API, '').slice(0, 120) }); });
  page.on('pageerror', e => log.pageErrors.push({ phase: log.phase, text: String(e && e.message || e).slice(0, 240) }));
  page.on('requestfailed', r => log.failed.push({ phase: log.phase, url: r.url().replace(BASE, '').replace(API, '').slice(0, 120), err: r.failure()?.errorText }));
  await install(page, st, log, { signedIn });
  return { ctx, page, st, log, device, preset };
}

// ---- measuring -----------------------------------------------------------------------------------------------
const MEASURE_SRC = () => {
  const SEL = 'button, a[href], [role="button"], [role="switch"], [role="tab"], [role="checkbox"], input:not([type="hidden"]), select, textarea, summary';
  const bar = document.querySelector('.sod29-command-island');
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0' && !el.closest('[inert]') && !el.closest('[hidden]'); };
  const label = el => (el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('title') || el.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 56);
  const cls = el => String(typeof el.className === 'string' ? el.className : '').split(/\s+/).slice(0, 3).join(' ');
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const out = { vw, vh, sw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth, ctrls: [], clipped: [], offscreen: [] };
  const rootEl = document.querySelector('.sod29-root');
  out.rootSw = rootEl ? rootEl.scrollWidth : null; out.rootCw = rootEl ? rootEl.clientWidth : null;
  out.overflowX = out.sw > vw + 0.5 || out.bodySw > vw + 0.5 || !!(rootEl && rootEl.scrollWidth > rootEl.clientWidth + 1);
  const clippedByAncestor = (el) => { for (let a = el.parentElement; a && a !== document.body && a !== rootEl && a !== document.documentElement; a = a.parentElement) { if (/hidden|auto|scroll|clip/.test(getComputedStyle(a).overflowX) && a.clientWidth < a.scrollWidth + 1 && a.getBoundingClientRect().left >= -1 && a.getBoundingClientRect().right <= vw + 1) return true; } return false; };
  out.culprits = [];
  if (out.overflowX) {
    const found = [];
    for (const el of document.querySelectorAll('body *')) {
      if (found.some(f => f.contains(el))) continue;
      const r = el.getBoundingClientRect(); const cs0 = getComputedStyle(el);
      if (r.width > 0 && (r.right > vw + 1 || r.left < -1) && cs0.position !== 'fixed' && cs0.display !== 'none' && !el.closest('.sod29-command-island, [aria-hidden="true"], .sod29-visually-hidden') && !clippedByAncestor(el)) {
        found.push(el); out.culprits.push({ tag: el.tagName.toLowerCase(), cls: cls(el), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), t: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 30) }); if (out.culprits.length >= 8) break; }
    }
  }
  for (const el of document.querySelectorAll(SEL)) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    const inBar = !!(bar && bar.contains(el));
    const fixed = !!el.closest('.sod29-command-island, .sod29-frame-header, header.sod29-header, .sod29-sidebar');
    out.ctrls.push({ tag: el.tagName.toLowerCase(), type: el.getAttribute('type') || '', label: label(el), cls: cls(el), x: Math.round(r.left * 10) / 10, y: Math.round((r.top + scrollY) * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
      inBar, frame: fixed && !inBar, inline: el.tagName === 'A' && cs.display === 'inline', disabled: el.disabled === true || el.getAttribute('aria-disabled') === 'true', right: Math.round(r.right), left: Math.round(r.left) });
  }
  // clipped text (overflow hidden/clip without ellipsis / line clamp)
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('.sod29-command-island, .sod29-visually-hidden, [class*="visually-hidden"], .sr-only')) continue;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const ox = cs.overflowX, oy = cs.overflowY;
    if (!/hidden|clip/.test(ox + oy)) continue;
    if (!(el.innerText || '').trim()) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const clampN = cs.webkitLineClamp && cs.webkitLineClamp !== 'none';
    const ell = cs.textOverflow === 'ellipsis';
    const hx = /hidden|clip/.test(ox) && el.scrollWidth > el.clientWidth + 1, hy = /hidden|clip/.test(oy) && el.scrollHeight > el.clientHeight + 2;
    if (hx || hy) out.clipped.push({ tag: el.tagName.toLowerCase(), cls: cls(el), dir: (hx ? 'x' : '') + (hy ? 'y' : ''), intended: (clampN && hy && !hx) || (ell && hx && !hy) ? (clampN ? 'line-clamp' : 'ellipsis') : null, sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight, t: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 34) });
  }
  // text lines: overlap and off-screen
  const lines = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; let guard = 0;
  while ((n = walker.nextNode()) && guard++ < 6000) {
    if (!n.nodeValue.trim()) continue; const el = n.parentElement; if (!el || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
    if (el.closest('.sod29-command-island, [inert], [hidden], [aria-hidden="true"], .sod29-visually-hidden, [class*="visually-hidden"], .sr-only')) continue;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
    if (!(el.innerText || '').trim()) continue; // not rendered (closed <details>, skipped content)
    const range = document.createRange(); range.selectNodeContents(n);
    for (const rc of range.getClientRects()) {
      if (rc.width < 2 || rc.height < 4) continue;
      // text clipped away by an overflow:hidden/clip ancestor (e.g. -webkit-line-clamp) is not painted: skip rects wholly outside it
      let hiddenAway = false; for (let a = el; a && a !== document.body; a = a.parentElement) { const ac = getComputedStyle(a); if (/hidden|clip/.test(ac.overflowY) && a !== document.querySelector('.sod29-root')) { const ar = a.getBoundingClientRect(); if (rc.top >= ar.bottom - 0.5 || rc.bottom <= ar.top + 0.5) { hiddenAway = true; break; } } }
      if (hiddenAway) continue;
      // triage (2.12.2026): a fixed/sticky layer (header, bar, modal panel) over scrolling content is layering by design, not an overlap; only same-layer pairs count
      let layered = false; for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const ps = getComputedStyle(a).position; if (ps === 'fixed' || ps === 'sticky') { layered = true; break; } }
      lines.push({ el, layered, x: rc.left, y: rc.top + scrollY, w: rc.width, h: rc.height });
    }
  }
  out.nLines = lines.length;
  out.overlaps = [];
  for (let i = 0; i < lines.length && out.overlaps.length < 12; i++) for (let j = i + 1; j < lines.length; j++) {
    const a = lines[i], b = lines[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    if (a.layered !== b.layered) continue;   // a fixed layer over scrolling content: by design
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 4 && oy > 4 && (ox * oy) / Math.min(a.w * a.h, b.w * b.h) > 0.3) { out.overlaps.push({ a: (a.el.innerText || '').replace(/\s+/g, ' ').slice(0, 24), b: (b.el.innerText || '').replace(/\s+/g, ' ').slice(0, 24), ox: Math.round(ox), oy: Math.round(oy) }); if (out.overlaps.length >= 12) break; }
  }
  for (const l of lines) if ((l.x + l.w > vw + 1 || l.x < -1) && !clippedByAncestor(l.el)) out.offscreen.push({ t: (l.el.innerText || '').replace(/\s+/g, ' ').slice(0, 30), l: Math.round(l.x), r: Math.round(l.x + l.w) });
  out.offscreen = out.offscreen.slice(0, 8);
  out.look = [...document.querySelectorAll('[data-pa29-look]')].map(e => e.getAttribute('data-pa29-look'));
  const root = document.querySelector('.sod29-root'); out.presetApplied = root ? root.getAttribute('data-frame-theme-preset') : null;
  out.scrollH = document.scrollingElement.scrollHeight; out.url = location.pathname + location.search;
  out.lsLook = (() => { try { return localStorage.getItem('sod2029:personal-look'); } catch { return null; } })();
  return out;
};

function summariseMeasure(m, opts = {}) {
  const ctrls = m.ctrls.filter(c => !c.inBar);
  const small = ctrls.filter(c => !c.inline && (c.w < 43.5 || c.h < 43.5) && !c.frame);
  const smallFrame = ctrls.filter(c => !c.inline && (c.w < 43.5 || c.h < 43.5) && c.frame);
  const barSmall = m.ctrls.filter(c => c.inBar && (c.w < 43.5 || c.h < 43.5));
  // pairwise overlap of controls (non-nested)
  const ov = [];
  for (let a = 0; a < ctrls.length; a++) for (let b = a + 1; b < ctrls.length; b++) {
    const A = ctrls[a], B = ctrls[b]; if (A.inline || B.inline) continue;
    if (!!(A.frame || A.inBar) !== !!(B.frame || B.inBar)) continue;   // a fixed layer (header, bar, panel) over scrolling content: by design
    const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
    const nested = (A.x <= B.x && A.x + A.w >= B.x + B.w && A.y <= B.y && A.y + A.h >= B.y + B.h) || (B.x <= A.x && B.x + B.w >= A.x + A.w && B.y <= A.y && B.y + B.h >= A.y + A.h);
    if (ox > 4 && oy > 4 && !nested) ov.push(`${A.label} <> ${B.label}`);
  }
  const counts = {}; for (const c of ctrls) { if (!c.label || c.inline) continue; (counts[c.label] = counts[c.label] || 0) + 1; }
  return {
    nCtrls: ctrls.length, overflowX: m.overflowX, sw: m.sw, rootSw: m.rootSw, rootCw: m.rootCw, vw: m.vw, culprits: m.culprits,
    small: small.map(c => ({ label: c.label || `[${c.tag}${c.type ? ':' + c.type : ''}]`, w: c.w, h: c.h, cls: c.cls, disabled: c.disabled })),
    smallFrame: smallFrame.map(c => ({ label: c.label, w: c.w, h: c.h, cls: c.cls })),
    barSmall: barSmall.map(c => ({ label: c.label, w: c.w, h: c.h })),
    ctrlOverlap: ov, dupLabels: Object.entries(counts).filter(([, n]) => n > 1).map(([k, n]) => `${k} x${n}`),
    clippedBad: m.clipped.filter(c => !c.intended), clippedIntended: m.clipped.filter(c => c.intended).length,
    textOverlap: m.overlaps, offscreenText: m.offscreen, look: [...new Set(m.look)], nLook: m.look.length, presetApplied: m.presetApplied, lsLook: m.lsLook, scrollH: m.scrollH, url: m.url,
  };
}

// real wheel scrolling to the very end; returns bar metrics
async function wheelToEnd(page) {
  const vp = page.viewportSize();
  await page.mouse.move(vp.width / 2, Math.min(vp.height - 120, vp.height / 2));
  const pos = () => page.evaluate(() => {
    let best = 0; for (const e of document.querySelectorAll('*')) { if (e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 150) best = Math.max(best, e.scrollTop); }
    return Math.round(scrollY * 10) / 10 + best;
  });
  let last = -1, same = 0;
  for (let i = 0; i < 90; i++) {
    await page.mouse.wheel(0, 500); await page.waitForTimeout(70);
    const y = await pos(); if (y === last) { if (++same >= 4) break; } else { same = 0; last = y; }
  }
  await page.waitForTimeout(250);
  return page.evaluate(() => {
    const bar = document.querySelector('.sod29-command-island'); const bR = bar ? bar.getBoundingClientRect() : null;
    const vh = innerHeight;
    const els = [...document.querySelectorAll('button, a[href], [role="button"], input, select, textarea, summary')].filter(el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !(bar && bar.contains(el)) && !el.closest('[inert]') && !el.closest('.sod29-frame-header, .sod29-sidebar'); });
    const hit = [];
    let lowest = null;
    for (const el of els) {
      const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) continue;
      if (!lowest || r.bottom > lowest.r.bottom) lowest = { el, r };
      if (bR && r.bottom > bR.top && r.top < bR.bottom && r.right > bR.left && r.left < bR.right) {
        const cx = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), cy = Math.min(Math.max(r.top + r.height / 2, 0), vh - 1);
        const top = document.elementFromPoint(cx, cy);
        hit.push({ label: (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40), overlapPx: Math.round(Math.min(r.bottom, bR.bottom) - Math.max(r.top, bR.top)), coveredByBar: !!(top && bar && bar.contains(top)) });
      }
    }
    // lowest visible content (any text-bearing leaf) not in a fixed layer
    let lowContent = 0;
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = tw.nextNode())) { if (!n.nodeValue.trim()) continue; const e = n.parentElement; if (!e || e.closest('.sod29-command-island, .sod29-frame-header, .sod29-sidebar, [inert], script, style')) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const rc of rg.getClientRects()) if (rc.height > 3 && rc.top < vh + 5) lowContent = Math.max(lowContent, rc.bottom); }
    let scrolled = 0; for (const e of document.querySelectorAll('*')) { if (e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 150) scrolled = Math.max(scrolled, e.scrollTop); }
    return { vh, barTop: bR ? Math.round(bR.top) : null, barH: bR ? Math.round(bR.height) : null, scrollY: Math.round(scrollY), innerScroll: Math.round(scrolled), lowestCtrl: lowest ? (lowest.el.getAttribute('aria-label') || lowest.el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 36) : null,
      lowestCtrlBottom: lowest ? Math.round(lowest.r.bottom) : null, ctrlGapToBar: bR && lowest ? Math.round(bR.top - lowest.r.bottom) : null, lowestContentBottom: Math.round(lowContent), contentGapToBar: bR ? Math.round(bR.top - lowContent) : null, overlaps: hit };
  });
}

// ---- contrast (viewport-step method: what a person sees, with the fixed backdrop, header and bottom bar in place) ----
// For each scroll step: collect the text that is fully visible (not covered by another layer), hide all text, take a viewport capture
// (= the real background under every glyph), and compare the computed text colour with the sampled background (WCAG 2.x relative luminance).
const COLLECT_SRC = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
  const toRGBA = (s) => { if (!s) return null; g.clearRect(0, 0, 1, 1); g.fillStyle = '#010203'; g.fillStyle = s; const after = g.fillStyle; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; if (after === '#010203' && s.replace(/\s/g, '') !== '#010203' && !/^rgb\(1,\s*2,\s*3\)$/.test(s)) return null; return [d[0], d[1], d[2], d[3] / 255]; };
  const host = document.querySelector('.wp-layout[data-pa29-look], .pa29[data-pa29-look]') || document.querySelector('.sod29-root') || document.body;
  const named = {};
  for (const k of ['--s29-ink', '--pa29-muted', '--pa29-gold-ink', '--s29-brand-gold', '--s29-page', '--s29-panel']) { const t = document.createElement('span'); t.style.color = `var(${k})`; host.appendChild(t); named[k] = toRGBA(getComputedStyle(t).color); t.remove(); }
  const scroller = (() => { let best = null, bestMax = 0; for (const e of document.querySelectorAll('*')) { if (e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 150) { const m = e.scrollHeight - e.clientHeight; if (m > bestMax) { best = e; bestMax = m; } } } return best; })();
  const pos = scroller ? scroller.scrollTop : scrollY;
  const vh = innerHeight, vw = innerWidth;
  const items = []; let id = 0;
  const eq = (a, b) => a && b && Math.abs(a[0] - b[0]) <= 2 && Math.abs(a[1] - b[1]) <= 2 && Math.abs(a[2] - b[2]) <= 2;
  const byEl = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = walker.nextNode())) {
    if (!n.nodeValue.trim()) continue; const el = n.parentElement; if (!el || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION'].includes(el.tagName)) continue;
    if (el.closest('[inert], [hidden], [aria-hidden="true"], .sod29-visually-hidden, [class*="visually-hidden"], .sr-only')) continue;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
    if (!(el.innerText || el.value || '').trim()) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const rc of range.getClientRects()) {
      if (rc.width < 2 || rc.height < 4) continue;
      byEl.set(el, [...(byEl.get(el) || []), rc]);
    }
  }
  for (const el of document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea, select')) {
    if (el.closest('[inert]')) continue; if (!(el.value || '').trim()) continue; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
    byEl.set(el, [{ left: r.left + 6, top: r.top + 4, width: Math.max(4, r.width - 12), height: Math.max(4, r.height - 8), right: r.right - 6, bottom: r.bottom - 4, form: true }]);
  }
  for (const [el, rcs] of byEl) {
    // fully inside the viewport and not covered by another layer
    if (rcs.some(rc => rc.top < 0 || rc.bottom > vh || rc.left < -1 || rc.right > vw + 1)) continue;
    let covered = false;
    for (const rc of rcs) { const cx = Math.min(vw - 1, Math.max(0, rc.left + rc.width / 2)), cy = Math.min(vh - 1, Math.max(0, rc.top + rc.height / 2)); const top = document.elementFromPoint(cx, cy); if (!top || !(el === top || el.contains(top) || top.contains(el))) { covered = true; break; } }
    if (covered) continue;
    const cs = getComputedStyle(el);
    const fgColor = toRGBA(cs.color), fillRaw = cs.webkitTextFillColor || cs.color; const fg = toRGBA(fillRaw);
    let op = 1, node = el; while (node && node.nodeType === 1) { op *= parseFloat(getComputedStyle(node).opacity); node = node.parentElement; }
    const clipText = (cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text');
    const fixedLayer = !!el.closest('.sod29-command-island, .sod29-frame-header, .sod29-sidebar, header, .sod29-frame-panel-head');
    const zone = el.closest('footer') ? 'footer' : el.closest('.sod29-command-island') ? 'bar' : el.closest('header, .sod29-frame-header, .sod29-sidebar, .sod29-frame-panel-head') ? 'header' : 'area';
    const chain = []; for (let a = el, i = 0; a && i < 4; a = a.parentElement, i++) chain.push(a.tagName.toLowerCase() + (typeof a.className === 'string' && a.className ? '.' + a.className.split(/\s+/)[0] : ''));
    const btn = el.closest('button, a.r29-btn, [role="button"]'); const bcls = btn ? String(btn.className) : '';
    let kind = 'other';
    if (btn && /\bis-primary\b/.test(bcls)) kind = 'button-primary'; else if (btn && /\bis-gold\b/.test(bcls)) kind = 'button-gold'; else if (btn && /\bis-quiet\b/.test(bcls)) kind = 'button-quiet'; else if (btn && /\br29-chip\b/.test(bcls)) kind = 'chip'; else if (btn) kind = 'button-other';
    else if (eq(fgColor, named['--pa29-muted'])) kind = 'secondary'; else if (eq(fgColor, named['--s29-ink'])) kind = 'main'; else if (eq(fgColor, named['--pa29-gold-ink'])) kind = 'gold-ink';
    const px = parseFloat(cs.fontSize), w = parseInt(cs.fontWeight, 10) || 400;
    const large = px >= 24 || (px >= 18.66 && w >= 700);
    const rects = rcs.map(rc => [Math.round(rc.left), Math.round(rc.top), Math.max(1, Math.round(rc.width)), Math.max(1, Math.round(rc.height))]);
    items.push({ id: id++, key: [el.tagName, String(typeof el.className === 'string' ? el.className : '').slice(0, 40), (el.innerText || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 40), fixedLayer ? 'F' : Math.round(rcs[0].top + pos), Math.round(rcs[0].left)].join('|'),
      text: (el.innerText || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 40), cls: String(typeof el.className === 'string' ? el.className : '').split(/\s+/).slice(0, 2).join(' '), tag: el.tagName.toLowerCase(), rects, fg, fgColor, op, clipText, fixedLayer, zone, chain: chain.join('<'), kind, px, w, large,
      disabled: !!(btn && (btn.disabled || btn.getAttribute('aria-disabled') === 'true')) || el.disabled === true });
  }
  const clipEls = [...document.querySelectorAll('*')].filter(e => { const c = getComputedStyle(e); return c.webkitBackgroundClip === 'text' || c.backgroundClip === 'text'; });
  clipEls.forEach(e => e.setAttribute('data-hide-clip', '1'));
  const regionEl = document.querySelector('.wp-layout[data-pa29-look], .pa29[data-pa29-look]'); let region = null;
  if (regionEl) { const rr = regionEl.getBoundingClientRect(); const y0 = Math.max(0, rr.top), y1 = Math.min(vh, rr.bottom); if (y1 > y0) region = [Math.max(0, Math.round(rr.left)), Math.round(y0), Math.round(Math.min(rr.width, vw)), Math.round(y1 - y0)]; }
  return { items, named, region, scrollMax: scroller ? scroller.scrollHeight - scroller.clientHeight : document.scrollingElement.scrollHeight - vh, pos, hasScroller: !!scroller };
};

const ANALYSE_SRC = async ({ png, lit, items, region }) => {
  const load = async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; };
  const A = await load(png); const L = lit ? await load(lit) : null;
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const med = arr => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  const out = [];
  for (const it of items) {
    const samples = [];
    for (const [x, y, w, h] of it.rects) {
      const nx = Math.min(14, Math.max(2, Math.ceil(w / 5))), ny = Math.min(6, Math.max(2, Math.ceil(h / 4)));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const px = Math.min(A.w - 1, Math.max(0, Math.floor(x + (i + .5) * w / nx))), py = Math.min(A.h - 1, Math.max(0, Math.floor(y + (j + .5) * h / ny))); const o = (py * A.w + px) * 4; samples.push([A.d[o], A.d[o + 1], A.d[o + 2]]); }
    }
    if (!samples.length) { out.push({ id: it.id, skip: 'nosample' }); continue; }
    const bg = [med(samples.map(s => s[0])), med(samples.map(s => s[1])), med(samples.map(s => s[2]))];
    let ratioMed, worst, est = false;
    const fg = it.fg;
    if (!fg || it.clipText || fg[3] === 0) {
      if (!L) { out.push({ id: it.id, skip: 'gradient-no-lit' }); continue; }
      const rs = []; for (const [x, y, w, h] of it.rects) for (let yy = Math.max(0, y); yy < Math.min(L.h, y + h); yy++) for (let xx = Math.max(0, x); xx < Math.min(L.w, x + w); xx++) { const o = (yy * L.w + xx) * 4; rs.push(ratio([L.d[o], L.d[o + 1], L.d[o + 2]], bg)); }
      rs.sort((a, b) => b - a); const k = rs[Math.floor(rs.length * 0.25)] || rs[0] || 1; ratioMed = k; worst = k; est = true;
    } else {
      const a = Math.min(1, fg[3] * it.op);
      const blend = (b) => [fg[0] * a + b[0] * (1 - a), fg[1] * a + b[1] * (1 - a), fg[2] * a + b[2] * (1 - a)];
      ratioMed = ratio(blend(bg), bg); worst = Math.min(...samples.map(s => ratio(blend(s), s)));
    }
    out.push({ id: it.id, bg, ratio: Math.round(ratioMed * 100) / 100, worst: Math.round(worst * 100) / 100, est });
  }
  let n = 0, blue = 0, gold = 0, brown = 0;
  const [rx, ry, rw, rh] = region || [0, 0, 0, 0];
  for (let yy = Math.max(0, ry); yy < Math.min(A.h, ry + rh); yy += 2) for (let xx = Math.max(0, rx); xx < Math.min(A.w, rx + rw); xx += 2) {
    const i = (yy * A.w + xx) * 4; const r = A.d[i] / 255, g = A.d[i + 1] / 255, b = A.d[i + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const v = mx, s = mx ? (mx - mn) / mx : 0; let h = 0; const d = mx - mn;
    if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    n++;
    if (s > 0.25 && h >= 200 && h <= 265 && v > 0.12) blue++;
    else if (s > 0.45 && h >= 36 && h <= 56 && v > 0.62) gold++;
    else if (s > 0.25 && h >= 12 && h < 45 && v >= 0.12 && v <= 0.62) brown++;
  }
  return { results: out, pal: { n, blue, gold, brown } };
};

async function contrastPass(S, opts = {}) {
  const first = await contrastPassOnce(S, opts);
  if (!first.fails.length && !first.frameFails.length) return { ...first, confirmed: true };
  const second = await contrastPassOnce(S, opts);
  const keyOf = f => f.text + '|' + f.chain;
  const keep = (a, b) => a.filter(f => b.some(g => keyOf(g) === keyOf(f)));
  return { ...first, fails: keep(first.fails, second.fails), frameFails: keep(first.frameFails, second.frameFails), unconfirmedDropped: (first.fails.length - keep(first.fails, second.fails).length) + (first.frameFails.length - keep(first.frameFails, second.frameFails).length), confirmed: true };
}
async function contrastPassOnce(S, { viewportOnly = false, maxSteps = 12 } = {}) {
  const { page } = S;
  if (!S.analysis) { S.analysis = await S.ctx.newPage(); await S.analysis.goto('about:blank'); }
  const vp = page.viewportSize();
  const setPos = (y) => page.evaluate((y) => { let best = null, bm = 0; for (const e of document.querySelectorAll('*')) { if (e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 150) { const m = e.scrollHeight - e.clientHeight; if (m > bm) { best = e; bm = m; } } } if (best) best.scrollTop = y; else window.scrollTo(0, y); }, y);
  const merged = new Map(); let named = null; const pal = { n: 0, blue: 0, gold: 0, brown: 0 }; let steps = 0;
  const startMeta = await page.evaluate(COLLECT_SRC); await page.evaluate(() => document.querySelectorAll('[data-hide-clip]').forEach(e => e.removeAttribute('data-hide-clip')));
  const total = startMeta.scrollMax; const stepPx = Math.max(200, Math.floor(vp.height * 0.7));
  const positions = viewportOnly ? [startMeta.pos] : []; if (!viewportOnly) { for (let y = 0; y < total + stepPx && positions.length < maxSteps; y += stepPx) positions.push(Math.min(y, total)); }
  const uniq = [...new Set(positions)];
  for (const y of uniq) {
    if (!viewportOnly) { await setPos(y); await page.waitForTimeout(y === uniq[0] ? 450 : 650); } else await page.waitForTimeout(300);
    const col = await page.evaluate(COLLECT_SRC); named = named || col.named; steps++;
    const needLit = col.items.some(i => i.clipText || (i.fg && i.fg[3] === 0));
    await page.addStyleTag({ content: '*,*::before,*::after{-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke:0!important;caret-color:transparent!important}::placeholder{-webkit-text-fill-color:transparent!important}[data-hide-clip]{background:none!important;filter:none!important}' }).then(h => h.evaluate(n => n.setAttribute('data-hidestyle', '1')));
    await page.waitForTimeout(100);
    const hidden = await page.screenshot({ type: 'png', scale: 'css', animations: 'allow' });
    await page.evaluate(() => document.querySelectorAll('style[data-hidestyle]').forEach(n => n.remove()));
    await page.evaluate(() => document.querySelectorAll('[data-hide-clip]').forEach(e => e.removeAttribute('data-hide-clip')));
    let lit = null; if (needLit) { await page.waitForTimeout(80); lit = await page.screenshot({ type: 'png', scale: 'css', animations: 'allow' }); }
    const res = await S.analysis.evaluate(ANALYSE_SRC, { png: hidden.toString('base64'), lit: lit ? lit.toString('base64') : null, items: col.items, region: col.region });
    const byId = Object.fromEntries(res.results.map(r => [r.id, r]));
    for (const it of col.items) { const r = byId[it.id]; if (!r || r.ratio == null) continue; if (!viewportOnly && y !== uniq[0] && (it.zone === 'header' || it.zone === 'bar')) continue; const row = { ...it, ...r }; const prev = merged.get(it.key); if (!prev || row.ratio < prev.ratio) merged.set(it.key, row); }
    pal.n += res.pal.n; pal.blue += res.pal.blue; pal.gold += res.pal.gold; pal.brown += res.pal.brown;
  }
  const rows = [...merged.values()];
  const need = r => (r.large ? 3 : 4.5);
  const fails = rows.filter(r => !r.disabled && r.ratio < need(r));
  const cat = {};
  for (const r of rows) { const k = r.zone !== 'area' ? r.zone + ':' + r.kind : r.kind; const c = (cat[k] = cat[k] || { n: 0, min: 99, minText: '', fails: 0 }); c.n++; if (r.ratio < c.min) { c.min = r.ratio; c.minText = r.text; } if (!r.disabled && r.ratio < need(r)) c.fails++; }
  const own = fails.filter(r => r.zone === 'area'), frame = fails.filter(r => r.zone !== 'area');
  const pct = (x) => pal.n ? +(x / pal.n * 100).toFixed(1) : null;
  return { named, steps, nItems: rows.length, byKind: cat, palette: { blue: pct(pal.blue), gold: pct(pal.gold), brownWarm: pct(pal.brown) },
    fails: own.map(r => ({ text: r.text, kind: r.kind, cls: r.cls, chain: r.chain, ratio: r.ratio, worst: r.worst, need: need(r), px: r.px, est: r.est, bg: r.bg })),
    frameFails: frame.map(r => ({ text: r.text, zone: r.zone, kind: r.kind, cls: r.cls, chain: r.chain, ratio: r.ratio, need: need(r) })) };
}

module.exports = { chromium, devices, BASE, API, UID, PEER1, PEER2, newSession, install, createMock, MEASURE_SRC, summariseMeasure, wheelToEnd, contrastPass, deviceOptions, J, user, profile, iso };
