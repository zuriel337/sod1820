// 337_NEWSLETTER_BATCH_CONTINUATION_20261208 — send-newsletter: stable campaign, claim-before-send, resume, uncertain outcomes,
// enforced retry cap, atomic one-pulse-per-campaign lock bound to content + audience, content audit.
// Fully offline: the real function source is bundled and run against an in-memory database that enforces the REAL unique
// indexes (campaign,email) and (token), atomic compare-and-set updates, and interleaves concurrent callers at every DB call.
// The mail provider is a stub. No subscriber is contacted, nothing leaves the process.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const FN = process.env.SEND_NEWSLETTER_SOURCE || 'supabase/functions/send-newsletter/index.ts';
const KEY = 'et-hazot-20261210';
const SUBJECT = 'העת הזאת';
const HTML = '<p>שלום</p><a href="https://sod1820.co.il/2029/posts/5107">לפוסט</a>';
const OLD = '2026-01-01T00:00:00.000Z';
let bundle;
async function source() {
  bundle ||= (await build({ entryPoints: [FN], bundle: true, write: false, format: 'iife', platform: 'neutral', plugins: [{ name: 'offline-supabase', setup(b) {
    b.onResolve({ filter: /^jsr:/ }, () => ({ path: 'client', namespace: 'test' }));
    b.onLoad({ filter: /.*/, namespace: 'test' }, () => ({ contents: 'export const createClient = globalThis.offlineClient;' }));
  } }] })).outputFiles[0].text;
  return bundle;
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

// ---- in-memory Postgres stand-in ------------------------------------------------------------
function makeDb({ subscribers = [], role = 'admin' } = {}) {
  const t = { subscribers, newsletter_sends: [], newsletter_campaigns: [], users: [{ id: 'admin-1', role }] };
  const db = { t, writes: 0, faults: { update: () => null, readSends: false }, hooks: { beforeInsert: () => {}, beforeUpdate: () => {} }, clock: { now: Date.now() }, nextId: 1000 };
  const iso = () => new Date(db.clock.now).toISOString();
  const like = (value, pattern) => new RegExp('^' + pattern.replace(/[.*+?^${}()|[\]\\]/g, (c) => (c === '%' ? c : '\\' + c)).replace(/%/g, '.*') + '$').test(String(value ?? ''));
  function builder(table) {
    const q = { op: 'select', filters: [], payload: null, returning: false, limit: Infinity, one: null };
    const test = (row) => q.filters.every((f) => f(row));
    const run = () => {
      const rows = t[table];
      if (!rows) return { data: null, error: { message: `no table ${table}` } };
      if (table === 'newsletter_sends' && q.op === 'select' && db.faults.readSends) return { data: null, error: { message: 'read failed' } };
      if (q.op === 'insert') {
        if (Array.isArray(q.payload)) { // one statement, all or nothing, like Postgres
          if (db.faults.insertMany) return { data: null, error: { message: 'insert failed' } };
          const batch = q.payload.map((p) => ({ ...p }));
          for (const row of batch) if (rows.some((r) => r.campaign === row.campaign && r.email === row.email) || rows.some((r) => r.token && r.token === row.token)) return { data: null, error: { code: '23505', message: 'duplicate key' } };
          for (const row of batch) { row.id = crypto.randomUUID(); row.queued_at ??= iso(); row.sent_at ??= null; row.failed_at ??= null; row.error ??= null; rows.push(row); }
          db.writes++; db.batchInserts = (db.batchInserts || 0) + 1;
          return { data: null, error: null };
        }
        db.hooks.beforeInsert(table, q.payload);
        const row = { ...q.payload };
        if (table === 'newsletter_sends') {
          if (rows.some((r) => r.campaign === row.campaign && r.email === row.email) || rows.some((r) => r.token && r.token === row.token)) return { data: null, error: { code: '23505', message: 'duplicate key' } };
          row.id = crypto.randomUUID(); row.queued_at ??= iso(); row.sent_at ??= null; row.failed_at ??= null; row.error ??= null;
        } else row.id = db.nextId++;
        rows.push(row); db.writes++;
        return q.one ? { data: { ...row }, error: null } : { data: q.returning ? [{ ...row }] : null, error: null };
      }
      if (q.op === 'update') {
        db.hooks.beforeUpdate(table, q.payload, rows, q.filters);
        const hit = rows.filter(test); const patch = q.payload;
        const fault = hit.length ? db.faults.update(table, patch, hit[0]) : null;
        if (fault) return { data: null, error: { message: fault } };
        for (const row of hit) Object.assign(row, patch);
        db.writes++;
        return { data: q.returning ? hit.map((r) => ({ id: r.id })) : null, error: null };
      }
      let out = rows.filter(test).slice(0, q.limit).map((r) => ({ ...r }));
      if (q.one === 'maybe') return { data: out[0] ?? null, error: null };
      return { data: out, error: null };
    };
    const api = {
      select() { if (q.op !== 'select') q.returning = true; return api; },
      insert(payload) { q.op = 'insert'; q.payload = payload; return api; },
      update(payload) { q.op = 'update'; q.payload = payload; return api; },
      eq(col, val) { q.filters.push((r) => r[col] === val || (r[col] != null && val != null && String(r[col]) === String(val))); return api; },
      lt(col, val) { q.filters.push((r) => r[col] != null && r[col] < val); return api; },
      like(col, pattern) { q.filters.push((r) => like(r[col], pattern)); return api; },
      contains(col, arr) { q.filters.push((r) => Array.isArray(r[col]) && arr.every((x) => r[col].includes(x))); return api; },
      limit(n) { q.limit = n; return api; },
      single() { q.one = 'single'; return api; },
      maybeSingle() { q.one = 'maybe'; return api; },
      then(resolve, reject) { tick().then(() => resolve(run()), reject); },
    };
    return api;
  }
  db.client = (uid = 'admin-1') => ({ auth: { getUser: async () => ({ data: { user: { id: uid } } }) }, rpc: async () => ({data: !db.faults.quota, error: null}), from: builder });
  return db;
}
const sub = (n, extra = {}) => ({ email: `u${String(n).padStart(3, '0')}@example.invalid`, active: true, unsubscribed_at: null, email_purposes: ['general'], source: 'old', ...extra });
const subs = (n) => Array.from({ length: n }, (_, i) => sub(i + 1));

// ---- function under test + stub mail provider ------------------------------------------------
async function boot(db, { behave = () => 'ok', uid = 'admin-1', each = () => {} } = {}) {
  const sent = [];
  const resend = async (url, options) => {
    if(url === 'https://api.resend.com/usage') return Response.json({emails:{daily:{},monthly:{}}});
    assert.equal(url, 'https://api.resend.com/emails');
    const body = JSON.parse(options.body);
    sent.push(body);
    const how = behave(body.to, sent.length);
    each(body, sent.length);
    if (how === 'throw') throw new Error('network reset');
    if (how === 'ok') return Response.json({ id: `msg-${sent.length}` });
    return new Response(JSON.stringify({ message: 'x' }), { status: how });
  };
  const RealDate = Date;
  const FakeDate = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(db.clock.now); } static now() { return db.clock.now; } };
  let captured;
  vm.runInNewContext(await source(), {
    Deno: { env: { get: (k) => ({ SUPABASE_URL: 'https://mail.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline-test-only', RESEND_API_KEY: 'offline-provider', NEWSLETTER_OWNER_ID:'admin-1', FB_ADMIN_KEY:'test-scheduler' }[k]) }, serve: (fn) => { captured = fn; } },
    fetch: resend, offlineClient: () => db.client(uid), Response, Request, URL, crypto: webcrypto, TextEncoder, btoa, atob, console, setTimeout, clearTimeout, AbortSignal, Date: FakeDate,
  });
  const call = async (body, headers={}) => {
    const res = await captured(new Request('https://mail.invalid/functions/v1/send-newsletter', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer t', ...headers }, body: JSON.stringify(body) }));
    return { status: res.status, body: await res.json() };
  };
  // Mirrors the owner's real flow: ask the audience size (dry run, no writes), then confirm it as expected_count on the pulse.
  const pulse = async (extra = {}) => {
    const base = { subject: SUBJECT, html: HTML, campaign_key: KEY, ...extra };
    if (!('expected_count' in base)) {
      const dry = await call({ dry_run: true, purpose: base.purpose, source: base.source });
      base.expected_count = dry.body.count;
    } else if (base.expected_count === undefined) delete base.expected_count;
    return call(base);
  };
  return { sent, call, pulse, to: () => sent.map((m) => m.to) };
}
const unique = (list) => new Set(list).size === list.length;
const rowsOf = (db, status) => db.t.newsletter_sends.filter((r) => !status || r.status === status);

// ---------------------------------------------------------------------------------------------
test('real send without a stable campaign key is refused before any write or provider call', async () => {
  const db = makeDb({ subscribers: subs(3) }); const h = await boot(db);
  for (const bad of [undefined, '', 'short', 'has_underscore_1', 'with space 123', 'x'.repeat(70), '%_%_%_%_']) {
    const r = await h.pulse({ campaign_key: bad });
    assert.equal(r.status, 400); assert.match(r.body.error, /campaign_key_required|invalid_campaign_key/);
  }
  assert.equal(h.sent.length, 0); assert.equal(db.writes, 0);
});

test('leftover test/sample markers block a real send (subject or html), never a test send', async () => {
  const db = makeDb({ subscribers: subs(2) }); const h = await boot(db);
  for (const extra of [{ subject: '[בדיקה] העת הזאת' }, { html: '<p>דוגמית אישית בלבד</p>' }]) {
    const r = await h.pulse(extra); assert.equal(r.status, 422); assert.equal(r.body.error, 'content_audit_failed');
    assert.ok(r.body.findings.some((f) => f.code === 'test_marker'));
  }
  assert.equal(h.sent.length, 0); assert.equal(db.writes, 0);
  const t = await h.call({ subject: SUBJECT, html: '<p>דוגמית אישית בלבד</p>', test_email: 'owner@example.invalid' });
  assert.equal(t.status, 200); assert.equal(t.body.ok, true); assert.equal(h.sent.length, 1); assert.equal(db.writes, 0);
  assert.equal(t.body.audit.ok, false, 'a sample is reported, never blocked');
});

test('non-admin cannot send; unauthenticated cannot send', async () => {
  const db = makeDb({ subscribers: subs(2), role: 'user' }); const h = await boot(db);
  assert.equal((await h.pulse()).status, 403);
  const db2 = makeDb({ subscribers: subs(2) }); const h2 = await boot(db2, { uid: null });
  assert.equal((await h2.pulse()).status, 401);
  assert.equal(h.sent.length + h2.sent.length, 0); assert.equal(db.writes + db2.writes, 0);
});

test('dry run with a key reports campaign progress and writes nothing; without a key it is unchanged', async () => {
  const db = makeDb({ subscribers: subs(100) }); const h = await boot(db);
  const plain = await h.call({ dry_run: true });
  assert.deepEqual(plain.body, { count: 100, max_per_run: 45, audience: { purpose: 'general', source: null } });
  const first = await h.call({ dry_run: true, campaign_key: KEY, subject: SUBJECT, html: HTML });
  assert.equal(first.body.campaign.pending, 100); assert.equal(first.body.campaign.next_batch, 45); assert.equal(first.body.campaign.content, 'new');
  await h.pulse();
  const writesBefore = db.writes;
  const after = await h.call({ dry_run: true, campaign_key: KEY, subject: SUBJECT, html: HTML });
  assert.equal(after.body.campaign.done, 45); assert.equal(after.body.campaign.pending, 55); assert.equal(after.body.campaign.content, 'match');
  const changed = await h.call({ dry_run: true, campaign_key: KEY, subject: SUBJECT, html: HTML + '<p>edit</p>' });
  assert.equal(changed.body.campaign.content, 'changed');
  assert.equal(db.writes, writesBefore); assert.equal(h.sent.length, 45);
});

test('one campaign across pulses: 100 eligible → 45 + 45 + 10, nobody twice, then nothing left', async () => {
  const db = makeDb({ subscribers: subs(100) }); const h = await boot(db);
  const p1 = await h.pulse(); assert.equal(p1.status, 200);
  assert.equal(p1.body.sent, 45); assert.equal(p1.body.remaining, 55); assert.equal(p1.body.complete, false); assert.equal(p1.body.campaign_key, KEY);
  const p2 = await h.pulse(); assert.equal(p2.body.sent, 45); assert.equal(p2.body.remaining, 10);
  const p3 = await h.pulse(); assert.equal(p3.body.sent, 10); assert.equal(p3.body.remaining, 0); assert.equal(p3.body.complete, true);
  const p4 = await h.pulse(); assert.equal(p4.body.sent, 0); assert.equal(p4.body.complete, true);
  assert.equal(h.sent.length, 100); assert.ok(unique(h.to()));
  assert.equal(rowsOf(db, 'sent').length, 100);
  assert.ok(db.t.newsletter_sends.every((r) => r.campaign === KEY), 'every row carries the one stable campaign key');
  assert.equal(db.t.newsletter_campaigns.length, 1, 'one campaign record for the whole campaign, updated cumulatively');
  const camp = db.t.newsletter_campaigns[0];
  assert.deepEqual([camp.recipients, camp.sent, camp.failed, camp.status], [100, 100, 0, 'sent']);
  assert.ok(camp.segment_source.includes(`|k:${KEY}|h:`));
  assert.equal(db.batchInserts, 1, 'the recipient snapshot is written once, in one statement');
});

test('a repeated pulse after a completed campaign cannot resend (the original bug)', async () => {
  const db = makeDb({ subscribers: subs(10) }); const h = await boot(db);
  await h.pulse(); const again = await h.pulse(); const third = await h.pulse();
  assert.equal(h.sent.length, 10); assert.equal(again.body.sent, 0); assert.equal(third.body.sent, 0);
});

test('same key with different subject or body is refused: no half-and-half campaign', async () => {
  const db = makeDb({ subscribers: subs(60) }); const h = await boot(db);
  await h.pulse(); const before = h.sent.length;
  for (const extra of [{ subject: SUBJECT + ' ' }, { html: HTML + ' ' }, { purpose: 'site-updates' }, { source: 'old' }]) {
    const r = await h.pulse(extra); assert.equal(r.status, 409); assert.equal(r.body.error, 'campaign_content_changed');
  }
  assert.equal(h.sent.length, before);
});

test('parallel pulses on one campaign: one holds the lock, the other is refused; nobody is sent twice, the limit holds', async () => {
  const db = makeDb({ subscribers: subs(80) }); const a = await boot(db); const b = await boot(db);
  const [ra, rb] = await Promise.all([a.pulse(), b.pulse()]);
  const statuses = [ra.status, rb.status].sort();
  assert.deepEqual(statuses, [200, 409]);
  const loser = ra.status === 409 ? ra : rb;
  assert.match(loser.body.error, /pulse_in_progress/);
  const both = [...a.to(), ...b.to()];
  assert.equal(both.length, 45, 'the 45-per-pulse limit cannot be exceeded by running two at once');
  assert.ok(unique(both));
  for (let i = 0; i < 3; i++) await a.pulse();
  assert.equal(rowsOf(db, 'sent').length, 80); assert.ok(unique([...a.to(), ...b.to()]));
});

test('parallel FIRST pulses with different content: exactly one version is ever sent', async () => {
  const db = makeDb({ subscribers: subs(60) }); const a = await boot(db); const b = await boot(db);
  const [ra, rb] = await Promise.all([a.pulse({ html: HTML }), b.pulse({ html: HTML + '<p>גרסה אחרת</p>' })]);
  assert.deepEqual([ra.status, rb.status].sort(), [200, 409]);
  const loser = ra.status === 409 ? ra : rb;
  assert.match(loser.body.error, /campaign_content_changed|pulse_in_progress/);
  const htmls = new Set([...a.sent, ...b.sent].map((m) => m.html.includes('גרסה אחרת')));
  assert.equal(htmls.size, 1, 'one content version only');
  const later = await (ra.status === 200 ? b : a).pulse({ html: ra.status === 200 ? HTML + '<p>גרסה אחרת</p>' : HTML });
  assert.equal(later.status, 409); assert.equal(later.body.error, 'campaign_content_changed');
});

test('the lock is released after every pulse (also an early stop), and an unreleased fresh lease blocks; an expired one is taken over', async () => {
  const db = makeDb({ subscribers: subs(6) }); let limited = true; const h = await boot(db, { behave: (to) => (to === 'u003@example.invalid' && limited ? 429 : 'ok') });
  const r1 = await h.pulse(); assert.equal(r1.body.stopped_early, 'provider_429'); assert.equal(r1.body.lock_released, true);
  const lock = () => db.t.newsletter_sends.find((x) => x.email === '~campaign-lock');
  assert.equal(lock().status, 'released');
  limited = false;
  Object.assign(lock(), { status: 'locked', queued_at: new Date(db.clock.now).toISOString() }); // a pulse that is running right now
  const blocked = await h.pulse(); assert.equal(blocked.status, 409); assert.equal(blocked.body.error, 'pulse_in_progress');
  const before = h.sent.length;
  Object.assign(lock(), { queued_at: OLD }); // its lease expired: it died
  const taken = await h.pulse(); assert.equal(taken.status, 200); assert.ok(h.sent.length > before); assert.equal(lock().status, 'released');
});

test('a campaign is created only against the audience size the owner confirmed (expected_count)', async () => {
  const db = makeDb({ subscribers: subs(10) }); const h = await boot(db);
  const none = await h.pulse({ expected_count: undefined }); assert.equal(none.status, 400); assert.equal(none.body.error, 'expected_count_required');
  const wrong = await h.pulse({ expected_count: 106 }); assert.equal(wrong.status, 409); assert.equal(wrong.body.error, 'audience_count_mismatch'); assert.equal(wrong.body.count, 10);
  assert.equal(h.sent.length, 0); assert.equal(db.writes, 0);
  const ok = await h.pulse({ expected_count: 10 }); assert.equal(ok.status, 200); assert.equal(ok.body.sent, 10);
  const next = await h.pulse({ expected_count: undefined }); assert.equal(next.status, 200, 'later pulses of an existing campaign need no new confirmation');
});

test('a campaign whose control row disappeared is not restarted as if it were new', async () => {
  const db = makeDb({ subscribers: subs(60) }); const h = await boot(db); await h.pulse();
  db.t.newsletter_sends = db.t.newsletter_sends.filter((x) => x.email !== '~campaign-lock');
  const r = await h.pulse({ html: HTML + '<p>other</p>' }); assert.equal(r.status, 409); assert.equal(r.body.error, 'campaign_record_missing');
});

test('claim happens before the provider call: a row another worker takes at the last moment is skipped, not sent', async () => {
  const db = makeDb({ subscribers: subs(3) }); const h = await boot(db);
  let raced = false;
  db.hooks.beforeUpdate = (table, patch, rows) => {
    if (table === 'newsletter_sends' && patch.status === 'queued' && !raced) {
      const row = rows.find((x) => x.email === 'u002@example.invalid');
      if (row && row.status === 'planned') { raced = true; row.status = 'sending'; } // the other worker's claim lands first
    }
  };
  const r = await h.pulse();
  assert.equal(r.status, 200); assert.equal(r.body.claimed_elsewhere, 1); assert.equal(r.body.sent, 2);
  assert.deepEqual(h.to().sort(), ['u001@example.invalid', 'u003@example.invalid']);
  assert.equal(db.t.newsletter_sends.filter((x) => x.email === 'u002@example.invalid').length, 1, 'one row, the other worker\'s');
});

test('recipient snapshot: addresses that join after the campaign started are not added; one that opted out is skipped', async () => {
  const db = makeDb({ subscribers: subs(60) }); const h = await boot(db);
  const first = await h.pulse(); assert.equal(first.body.snapshot_total, 60);
  assert.equal(rowsOf(db, 'planned').length, 15);
  db.t.subscribers.push(sub(61), sub(62)); // joined after the start
  Object.assign(db.t.subscribers[50], { active: false, unsubscribed_at: '2026-12-10T10:00:00Z' }); // u051 opted out after the start
  const next = await h.pulse(); assert.equal(next.body.sent, 14); assert.equal(next.body.skipped, 1); assert.equal(next.body.complete, true);
  assert.ok(!h.to().includes('u061@example.invalid') && !h.to().includes('u062@example.invalid'));
  assert.ok(!h.to().includes('u051@example.invalid'));
  const dry = await h.call({ dry_run: true, campaign_key: KEY, subject: SUBJECT, html: HTML });
  assert.equal(dry.body.campaign.snapshot, true); assert.equal(dry.body.campaign.pending, 0); assert.equal(dry.body.count, 61, 'the live audience is shown, the campaign keeps its own');
});

test('snapshot is all-or-nothing: a failed snapshot writes no recipients and the next pulse retries it', async () => {
  const db = makeDb({ subscribers: subs(5) }); const h = await boot(db);
  db.faults.insertMany = true;
  const bad = await h.pulse(); assert.equal(bad.status, 503); assert.equal(bad.body.error, 'snapshot_failed'); assert.equal(h.sent.length, 0);
  assert.equal(rowsOf(db).filter((x) => x.email !== '~campaign-lock').length, 0);
  assert.equal(db.t.newsletter_sends.find((x) => x.email === '~campaign-lock').status, 'released', 'the lock is released after the failure');
  db.faults.insertMany = false;
  const ok = await h.pulse(); assert.equal(ok.status, 200); assert.equal(ok.body.sent, 5); assert.equal(db.t.newsletter_campaigns.length, 1, 'the campaign record is reused, not duplicated');
  Object.assign(db.t.subscribers[0], { active: false });
});

test('a campaign cannot be started when the audience changed between the count the owner confirmed and the snapshot retry', async () => {
  const db = makeDb({ subscribers: subs(5) }); const h = await boot(db);
  db.faults.insertMany = true; await h.pulse(); db.faults.insertMany = false;
  db.t.subscribers.push(sub(6));
  const r = await h.pulse(); assert.equal(r.status, 409); assert.equal(r.body.error, 'audience_count_mismatch'); assert.equal(h.sent.length, 0);
});

test('unsubscribe is honoured immediately before each send, and between pulses', async () => {
  const db = makeDb({ subscribers: subs(10) });
  // u005 opts out while the pulse is already running (after u001 is sent)
  const h = await boot(db, { each: (body, n) => { if (n === 1) Object.assign(db.t.subscribers[4], { active: false, unsubscribed_at: '2026-12-10T10:00:00Z' }); } });
  const r = await h.pulse();
  assert.equal(r.body.sent, 9); assert.equal(r.body.skipped, 1); assert.ok(!h.to().includes('u005@example.invalid'));
  assert.equal(db.t.newsletter_sends.find((x) => x.email === 'u005@example.invalid').status, 'skipped');
  const db2 = makeDb({ subscribers: subs(100) }); const h2 = await boot(db2);
  await h2.pulse(); Object.assign(db2.t.subscribers[70], { active: false, unsubscribed_at: '2026-12-10T10:00:00Z' });
  await h2.pulse(); await h2.pulse();
  assert.ok(!h2.to().includes('u071@example.invalid')); assert.equal(h2.sent.length, 99);
});

test('eligibility is the existing rule: purpose, consent and opt-out; stored email case is preserved for the re-check', async () => {
  const rows = [sub(1, { email: 'Mixed.Case@Example.invalid' }), sub(2, { email_purposes: ['site-openings'] }), sub(3, { active: false }), sub(4, { unsubscribed_at: '2026-01-01' }), sub(5)];
  const db = makeDb({ subscribers: rows }); const h = await boot(db);
  const r = await h.pulse(); assert.equal(r.body.sent, 2);
  assert.deepEqual(h.to().sort(), ['mixed.case@example.invalid', 'u005@example.invalid']);
});

test('uncertain provider result (timeout, network, 5xx, 408, 409): marked uncertain, never auto-resent, visible in totals', async () => {
  for (const how of ['throw', 500, 502, 408, 409]) {
    const db = makeDb({ subscribers: subs(5) });
    const h = await boot(db, { behave: (to) => (to === 'u003@example.invalid' ? how : 'ok') });
    const r = await h.pulse();
    assert.equal(r.body.sent, 4, String(how)); assert.equal(r.body.uncertain, 1); assert.equal(r.body.uncertain_total, 1); assert.equal(r.body.complete, false);
    assert.equal(db.t.newsletter_sends.find((x) => x.email === 'u003@example.invalid').status, 'uncertain');
    assert.equal(db.t.newsletter_campaigns.at(-1).status, 'needs_review');
    for (let i = 0; i < 3; i++) await h.pulse();
    assert.equal(h.to().filter((x) => x === 'u003@example.invalid').length, 1, `${how}: attempted exactly once`);
    const dry = await h.call({ dry_run: true, campaign_key: KEY, subject: SUBJECT, html: HTML });
    assert.equal(dry.body.campaign.uncertain, 1); assert.equal(dry.body.campaign.pending, 0);
  }
});

test('an uncertain row resolves itself if the recipient later opens the mail (tracking marks it opened)', async () => {
  const db = makeDb({ subscribers: subs(3) }); const h = await boot(db, { behave: (to) => (to === 'u002@example.invalid' ? 'throw' : 'ok') });
  await h.pulse(); const row = db.t.newsletter_sends.find((x) => x.email === 'u002@example.invalid');
  Object.assign(row, { status: 'opened', opened_at: '2026-12-10T12:00:00Z' }); // what nl-track does
  const dry = await h.call({ dry_run: true, campaign_key: KEY, subject: SUBJECT, html: HTML });
  assert.equal(dry.body.campaign.done, 3); assert.equal(dry.body.campaign.uncertain, 0);
});

test('three consecutive failures stop the pulse instead of hammering the provider', async () => {
  const db = makeDb({ subscribers: subs(20) }); const h = await boot(db, { behave: () => 500 });
  const r = await h.pulse();
  assert.equal(r.body.stopped_early, 'consecutive_failures'); assert.equal(h.sent.length, 3); assert.equal(r.body.uncertain, 3);
});

test('rate limit or auth refusal (429/401/403) = certainly not sent: stop, keep retryable, retry next pulse exactly once', async () => {
  for (const status of [429, 401, 403]) {
    const db = makeDb({ subscribers: subs(6) }); let limited = true;
    const h = await boot(db, { behave: (to) => (to === 'u003@example.invalid' && limited ? status : 'ok') });
    const r1 = await h.pulse();
    assert.equal(r1.body.stopped_early, `provider_${status}`); assert.equal(r1.body.sent, 2); assert.equal(r1.body.failed, 1);
    const row = db.t.newsletter_sends.find((x) => x.email === 'u003@example.invalid');
    assert.equal(row.status, 'failed'); assert.match(row.error, /^not_sent:attempt:1:resend_/);
    limited = false;
    const r2 = await h.pulse();
    assert.equal(r2.body.sent, 4); assert.equal(r2.body.complete, true);
    assert.ok(unique(h.to().filter((x) => x !== 'u003@example.invalid')));
    assert.equal(h.to().filter((x) => x === 'u003@example.invalid').length, 2, 'refused once (not sent), delivered once');
    assert.equal(rowsOf(db, 'sent').length, 6);
  }
});

test('a message the provider rejects (400/422) is final: recorded, not retried, does not block the rest', async () => {
  const db = makeDb({ subscribers: subs(5) }); const h = await boot(db, { behave: (to) => (to === 'u002@example.invalid' ? 422 : 'ok') });
  const r = await h.pulse(); assert.equal(r.body.sent, 4); assert.equal(r.body.failed, 1);
  await h.pulse(); await h.pulse();
  assert.equal(h.to().filter((x) => x === 'u002@example.invalid').length, 1);
  assert.equal(db.t.newsletter_sends.find((x) => x.email === 'u002@example.invalid').status, 'failed');
});

test('crash recovery: with the lease held, a leftover "sending" → uncertain (never resent); a leftover "queued" → resumed once', async () => {
  const db = makeDb({ subscribers: subs(4) }); const h = await boot(db);
  await h.pulse(); // all 4 sent; control row exists, lease released
  const [a, b] = db.t.newsletter_sends.filter((x) => x.email !== '~campaign-lock');
  Object.assign(a, { status: 'sending', sent_at: null, queued_at: OLD });
  Object.assign(b, { status: 'queued', sent_at: null, queued_at: OLD });
  h.sent.length = 0;
  const r = await h.pulse();
  assert.equal(r.status, 200); assert.deepEqual(h.to(), [b.email]);
  assert.equal(db.t.newsletter_sends.find((x) => x.id === a.id).status, 'uncertain'); assert.equal(r.body.uncertain_total, 1);
  const again = await h.pulse(); assert.equal(again.body.sent, 0); assert.equal(h.sent.length, 1);
});

test('if recording "sent" fails after the provider accepted, the row is never resent: the next pulse marks it uncertain at once', async () => {
  const db = makeDb({ subscribers: subs(3) });
  db.faults.update = (table, patch) => (table === 'newsletter_sends' && patch.status === 'sent' ? 'write failed' : null);
  const h = await boot(db);
  const r = await h.pulse(); assert.equal(r.body.sent, 3); assert.equal(r.body.bookkeeping_failed, 3);
  assert.equal(rowsOf(db, 'sending').length, 3);
  db.faults.update = () => null;
  const after = await h.pulse(); assert.equal(after.status, 200); assert.equal(after.body.sent, 0); assert.equal(after.body.uncertain_total, 3);
  assert.equal(h.sent.length, 3); assert.equal(rowsOf(db, 'uncertain').length, 3);
});

test('retry cap is enforced: a persistently refused address is tried exactly twice, then reported as retry_exhausted and never again', async () => {
  const db = makeDb({ subscribers: subs(6) }); const h = await boot(db, { behave: (to) => (to === 'u003@example.invalid' ? 429 : 'ok') });
  const p1 = await h.pulse(); assert.equal(p1.body.stopped_early, 'provider_429'); assert.equal(p1.body.retry_exhausted, 0);
  const p2 = await h.pulse(); assert.equal(p2.body.stopped_early, 'provider_429'); assert.equal(p2.body.retry_exhausted, 1); assert.equal(p2.body.complete, false);
  assert.match(db.t.newsletter_sends.find((x) => x.email === 'u003@example.invalid').error, /^not_sent:attempt:2:/);
  const p3 = await h.pulse(); assert.equal(p3.body.sent, 3, 'the others still go out'); assert.equal(p3.body.retry_exhausted, 1);
  assert.equal(p3.body.remaining, 0); assert.equal(p3.body.complete, false, 'not complete while an address needs an owner decision');
  const p4 = await h.pulse(); assert.equal(p4.body.sent, 0); assert.equal(p4.body.retry_exhausted, 1);
  assert.equal(h.to().filter((x) => x === 'u003@example.invalid').length, 2, 'exactly two attempts, ever');
  const dry = await h.call({ dry_run: true, campaign_key: KEY, subject: SUBJECT, html: HTML });
  assert.equal(dry.body.campaign.retry_exhausted, 1); assert.equal(dry.body.campaign.pending, 0);
});

test('retry cap also covers a leftover "queued" row and the eligibility re-check failure', async () => {
  const db = makeDb({ subscribers: subs(4) }); const h = await boot(db, { behave: (to) => (to === 'u002@example.invalid' ? 429 : 'ok') });
  await h.pulse();
  const row = db.t.newsletter_sends.find((x) => x.email === 'u002@example.invalid');
  Object.assign(row, { status: 'queued', error: 'attempt:2', queued_at: OLD, failed_at: null }); h.sent.length = 0;
  const r = await h.pulse(); assert.equal(r.body.retry_exhausted, 1); assert.ok(!h.to().includes('u002@example.invalid'));
  Object.assign(row, { status: 'queued', error: 'attempt:1', queued_at: OLD });
  const r2 = await h.pulse(); assert.ok(h.to().includes('u002@example.invalid')); assert.match(db.t.newsletter_sends.find((x) => x.email === 'u002@example.invalid').error, /^not_sent:attempt:2:/);
  assert.equal(r2.body.retry_exhausted, 1);
});

test('eligibility re-check that cannot be read sends nothing for that address and is retryable', async () => {
  const db = makeDb({ subscribers: subs(3) }); let calls = 0;
  const original = db.client; db.client = (uid) => { const c = original(uid); const from = c.from; c.from = (table) => { const b = from(table); if (table === 'subscribers') { calls++; if (calls === 3) { const then = b.then; b.then = (res, rej) => res({ data: null, error: { message: 'unavailable' } }); void then; } } return b; }; return c; };
  const h = await boot(db);
  const r = await h.pulse();
  assert.equal(r.body.failed, 1); assert.equal(h.sent.length, 2);
  const row = db.t.newsletter_sends.find((x) => x.status === 'failed'); assert.equal(row.error, 'not_sent:attempt:1:eligibility_recheck_failed');
  const r2 = await h.pulse(); assert.equal(r2.body.sent, 1); assert.ok(unique(h.to())); assert.equal(h.sent.length, 3);
});

test('read failures fail closed: no provider call when campaign state cannot be read or is truncated', async () => {
  const db = makeDb({ subscribers: subs(3) }); db.faults.readSends = true; const h = await boot(db);
  const r = await h.pulse(); assert.equal(r.status, 503); assert.equal(h.sent.length, 0);
  const db2 = makeDb({ subscribers: subs(3) }); const h2 = await boot(db2); await h2.pulse(); h2.sent.length = 0;
  for (let i = 0; i < 1000; i++) db2.t.newsletter_sends.push({ id: String(i), campaign: KEY, email: `x${i}@example.invalid`, token: `t${i}`, status: 'sent', queued_at: OLD, sent_at: OLD, error: null });
  const r2 = await h2.pulse(); assert.equal(r2.status, 503); assert.equal(r2.body.error, 'sends_read_truncated'); assert.equal(h2.sent.length, 0);
});

test('a time budget stops claiming new recipients; the rest waits for the next pulse', async () => {
  let slow = true; const db = makeDb({ subscribers: subs(45) }); const h = await boot(db, { each: () => { if (slow) db.clock.now += 5000; } });
  const r = await h.pulse(); assert.equal(r.body.stopped_early, 'time_budget'); assert.ok(r.body.sent < 45 && r.body.sent >= 18);
  slow = false;
  const r2 = await h.pulse(); assert.equal(r2.body.sent, 45 - r.body.sent); assert.ok(unique(h.to()));
});

test('mail content is unchanged: per-send token, tracked links with the stable key, signed unsubscribe, List-Unsubscribe headers', async () => {
  const db = makeDb({ subscribers: subs(2) }); const h = await boot(db);
  await h.pulse(); const [m] = h.sent; const row = db.t.newsletter_sends.find((x) => x.email === m.to);
  assert.match(m.html, new RegExp(`nl-track\\?m=click&t=${row.token}&c=${KEY}&u=`)); assert.match(m.html, new RegExp(`nl-track\\?e=open&t=${row.token}&c=${KEY}`));
  const click = m.html.match(/nl-track\?m=click[^"']*/)[0]; assert.match(decodeURIComponent(new URL('https://x/?' + click.split('?')[1]).searchParams.get('u')), /src=nl&nlid=/); assert.match(m.html, /sod1820\.co\.il\/unsubscribe\?e=/);
  assert.match(m.headers['List-Unsubscribe'], /newsletter-unsubscribe\?e=/); assert.equal(m.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.match(m.html, /להסרה מרשימת התפוצה/);
  const r = db.t.newsletter_sends[0]; assert.ok(r.token && r.token.length >= 32);
});

test('site-updates campaigns use the same safe path, with no personal tracking', async () => {
  const rows = [sub(1, { email_purposes: ['site-updates'], site_updates_consented_at: '2026-11-03T00:00:00Z' }), sub(2)];
  const db = makeDb({ subscribers: rows }); const h = await boot(db);
  const r = await h.pulse({ purpose: 'site-updates', campaign_key: 'site-updates-20261210' });
  assert.equal(r.body.sent, 1); assert.doesNotMatch(h.sent[0].html, /nl-track|nlid=|src=nl/);
  const again = await h.pulse({ purpose: 'site-updates', campaign_key: 'site-updates-20261210' }); assert.equal(again.body.sent, 0); assert.equal(h.sent.length, 1);
});

test('the only storage touched is the existing tables and columns', async () => {
  const db = makeDb({ subscribers: subs(5) }); const h = await boot(db); await h.pulse();
  assert.deepEqual(Object.keys(db.t).sort(), ['newsletter_campaigns', 'newsletter_sends', 'subscribers', 'users']);
  const allowedSends = new Set(['id', 'campaign', 'email', 'source', 'token', 'status', 'queued_at', 'sent_at', 'failed_at', 'opened_at', 'clicked_at', 'error']);
  for (const row of db.t.newsletter_sends) for (const k of Object.keys(row)) assert.ok(allowedSends.has(k), `unexpected column ${k}`);
  const allowedCampaigns = new Set(['id', 'subject', 'segment_source', 'recipients', 'sent', 'failed', 'status', 'sent_by', 'created_at']);
  for (const row of db.t.newsletter_campaigns) for (const k of Object.keys(row)) assert.ok(allowedCampaigns.has(k), `unexpected column ${k}`);
  assert.ok(db.t.subscribers.every((s, i) => JSON.stringify(s) === JSON.stringify(subs(5)[i])), 'subscribers are never written');
});

// ---- content audit: fixtures reproduce the structures found in the owner's real sample (no copy of the private draft) ------------
const SAMPLE_DOCUMENT = '<!doctype html><html><head><meta charset="utf-8"></head><body style="background:#111"><div>'
  + '<img src="https://storage.example.invalid/public/brand/lockup.png" width="150" height="150" alt="סוד 1820 · כי לה׳ המלוכה">'
  + '<p>גוף</p><a href="https://sod1820.co.il/2029/posts/5107">לגילוי המלא</a>'
  + '<a href="https://sod1820.co.il/2029/posts/5107">אפשר גם לשתף את הקישור לגילוי המלא ←</a>'
  + '<a href="https://sod1820.co.il/updates">הצטרפו לרשימת התפוצה ←</a><p>דוגמית אישית בלבד</p></div></body></html>';
const CLEAN = '<p>גוף</p><a href="https://sod1820.co.il/2029/posts/5107">לגילוי המלא</a>'
  + '<p><a data-nl-share href="https://sod1820.co.il/2029/posts/5107">אפשר גם לשתף את הקישור לגילוי המלא ←</a></p>'
  + '<p><a data-nl-share href="https://sod1820.co.il/updates">הצטרפו לרשימת התפוצה ←</a></p>';
const codes = (r) => r.body.audit.findings.map((f) => f.code);

test('audit: a full HTML document with its own logo, a sample marker and share links is flagged on every point, and blocks a real send', async () => {
  const db = makeDb({ subscribers: subs(3) }); const h = await boot(db);
  const dry = await h.call({ dry_run: true, subject: SUBJECT, html: SAMPLE_DOCUMENT });
  assert.equal(dry.body.audit.ok, false);
  for (const code of ['test_marker', 'full_document', 'duplicate_logo', 'share_link_tracked']) assert.ok(codes(dry).includes(code), code);
  assert.equal(dry.body.audit.assembled.brand_images, 2, 'the envelope logo plus the sample\'s own: the double logo the owner must not get');
  const real = await h.pulse({ html: SAMPLE_DOCUMENT });
  assert.equal(real.status, 422); assert.equal(real.body.error, 'content_audit_failed');
  assert.equal(h.sent.length, 0); assert.equal(db.writes, 0, 'nothing is claimed or locked for refused content');
  const test1 = await h.call({ subject: SUBJECT, html: SAMPLE_DOCUMENT, test_email: 'owner@example.invalid' });
  assert.equal(test1.body.ok, true); assert.equal(test1.body.audit.ok, false); assert.equal(h.sent.length, 1);
});

test('audit: the cleaned fragment (no document shell, no own logo, no marker, share links marked) passes and is sent as one logo', async () => {
  const db = makeDb({ subscribers: subs(3) }); const h = await boot(db);
  const dry = await h.call({ dry_run: true, subject: SUBJECT, html: CLEAN });
  assert.equal(dry.body.audit.ok, true, JSON.stringify(dry.body.audit.findings));
  assert.equal(dry.body.audit.assembled.brand_images, 1); assert.ok(dry.body.audit.assembled.unsubscribe_links >= 1);
  const r = await h.pulse({ html: CLEAN }); assert.equal(r.status, 200); assert.equal(r.body.sent, 3);
  const m = h.sent[0];
  assert.equal((m.html.match(/<img\b[^>]*logo/gi) || []).length, 1);
  assert.equal((m.html.match(/<html\b/gi) || []).length, 1);
  assert.equal((m.html.match(/<!doctype/gi) || []).length, 1);
  assert.doesNotMatch(m.html, /data-nl-share|hrefkeep/);
  const links = [...m.html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([^<]*)</g)].map((x) => ({ href: x[1], text: x[2] }));
  const share = links.filter((l) => /לשתף|הצטרפו/.test(l.text));
  assert.equal(share.length, 2);
  for (const l of share) assert.doesNotMatch(l.href, /nl-track|nlid|src=nl/, 'a forwarded share link carries no personal token');
  assert.ok(links.some((l) => /nl-track\?m=click/.test(l.href) && /לגילוי/.test(l.text)), 'ordinary links are still tracked');
});

test('audit: a personal token pasted into the source, or a missing envelope, is caught', async () => {
  const db = makeDb({ subscribers: subs(2) }); const h = await boot(db);
  const leaked = await h.call({ dry_run: true, subject: SUBJECT, html: '<p>x</p><a href="https://sod1820.co.il/p?nlid=abc">k</a>' });
  assert.ok(codes(leaked).includes('personal_token_in_source'));
  const unsub = await h.call({ dry_run: true, subject: SUBJECT, html: '<p><a href="https://x.invalid/unsubscribe?e=1">out</a></p>' });
  assert.ok(codes(unsub).includes('personal_token_in_source'));
});

test('audit: site-updates mail is never given a tracking wrapper, so the share-link rule does not apply there', async () => {
  const db = makeDb({ subscribers: [sub(1, { email_purposes: ['site-updates'], site_updates_consented_at: '2026-11-03T00:00:00Z' })] }); const h = await boot(db);
  const dry = await h.call({ dry_run: true, purpose: 'site-updates', subject: SUBJECT, html: '<p><a href="https://sod1820.co.il/updates">הצטרפו</a></p>' });
  assert.equal(dry.body.audit.ok, true, JSON.stringify(dry.body.audit.findings));
});

test('a real pulse and its audit use the same content fingerprint: editing the fragment mid-campaign is refused', async () => {
  const db = makeDb({ subscribers: subs(60) }); const h = await boot(db);
  await h.pulse({ html: CLEAN });
  const edited = await h.pulse({ html: CLEAN + '<p>עוד</p>' }); assert.equal(edited.status, 409); assert.equal(edited.body.error, 'campaign_content_changed');
});

test('parallel pulses on an EXISTING campaign (lock released): the compare-and-set lets exactly one in', async () => {
  const db = makeDb({ subscribers: subs(120) }); const a = await boot(db); const b = await boot(db);
  await a.pulse(); a.sent.length = 0;
  const [ra, rb] = await Promise.all([a.pulse(), b.pulse()]);
  assert.deepEqual([ra.status, rb.status].sort(), [200, 409]);
  assert.equal(a.sent.length + b.sent.length, 45, 'one pulse worth, never two');
  assert.ok(unique([...a.to(), ...b.to()]));
});

test('one explicit owner approval persists the frozen campaign without sending and the service pulse resumes it', async () => {
  const db=makeDb({subscribers:subs(3)}); const h=await boot(db);
  const approve=await h.pulse({auto_continue:true,approved_pending:3});
  assert.equal(approve.body.scheduled,true); assert.equal(h.sent.length,0);
  const tick={action:'resume_approved',campaign_key:KEY,subject:'ignored',test_email:'never@example.invalid'};
  assert.equal((await h.call(tick)).status,403);
  db.t.subscribers[0].active=false;
  const result=await h.call(tick,{'x-fb-admin-key':'test-scheduler'});
  assert.equal(result.body.sent,2); assert.equal(result.body.skipped,1);
  assert.ok(h.sent.every(m=>m.subject===SUBJECT));
  assert.equal((await h.call(tick,{'x-fb-admin-key':'test-scheduler'})).body.scheduled,false);
  assert.equal(h.sent.length,2);
});
test('quota denial defers a recipient without consuming a retry', async () => {
  const db=makeDb({subscribers:subs(2)}); const h=await boot(db);
  db.faults.quota=true;
  assert.equal((await h.pulse()).body.stopped_early,'shared_quota');
  assert.equal(h.sent.length,0);
  assert.ok(rowsOf(db,'planned').every(row=>row.error==='attempt:0'));
  db.faults.quota=false;
  assert.equal((await h.pulse()).body.sent,2);
});
