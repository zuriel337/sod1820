// 337_NEWSLETTER_BATCH_CONTINUATION_20261208 — send-newsletter: stable campaign, claim-before-send, resume, uncertain outcomes.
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
  const db = { t, writes: 0, faults: { update: () => null, readSends: false }, hooks: { beforeInsert: () => {} }, clock: { now: Date.now() }, nextId: 1000 };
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
      eq(col, val) { q.filters.push((r) => r[col] === val); return api; },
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
  db.client = (uid = 'admin-1') => ({ auth: { getUser: async () => ({ data: { user: { id: uid } } }) }, from: builder });
  return db;
}
const sub = (n, extra = {}) => ({ email: `u${String(n).padStart(3, '0')}@example.invalid`, active: true, unsubscribed_at: null, email_purposes: ['general'], source: 'old', ...extra });
const subs = (n) => Array.from({ length: n }, (_, i) => sub(i + 1));

// ---- function under test + stub mail provider ------------------------------------------------
async function boot(db, { behave = () => 'ok', uid = 'admin-1', each = () => {} } = {}) {
  const sent = [];
  const resend = async (url, options) => {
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
    Deno: { env: { get: (k) => ({ SUPABASE_URL: 'https://mail.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline-test-only', RESEND_API_KEY: 'offline-provider' }[k]) }, serve: (fn) => { captured = fn; } },
    fetch: resend, offlineClient: () => db.client(uid), Response, Request, URL, crypto: webcrypto, TextEncoder, btoa, atob, console, setTimeout, clearTimeout, AbortSignal, Date: FakeDate,
  });
  const call = async (body) => {
    const res = await captured(new Request('https://mail.invalid/functions/v1/send-newsletter', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer t' }, body: JSON.stringify(body) }));
    return { status: res.status, body: await res.json() };
  };
  const pulse = (extra = {}) => call({ subject: SUBJECT, html: HTML, campaign_key: KEY, ...extra });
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
    const r = await h.pulse(extra); assert.equal(r.status, 400); assert.equal(r.body.error, 'test_marker_present');
  }
  assert.equal(h.sent.length, 0); assert.equal(db.writes, 0);
  const t = await h.call({ subject: SUBJECT, html: '<p>דוגמית אישית בלבד</p>', test_email: 'owner@example.invalid' });
  assert.equal(t.status, 200); assert.equal(t.body.ok, true); assert.equal(h.sent.length, 1); assert.equal(db.writes, 0);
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
  assert.deepEqual(plain.body, { count: 100, max_per_run: 45 });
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
  assert.equal(db.t.newsletter_campaigns.length, 3, 'one summary row per pulse that sent, none for the empty one');
  assert.ok(db.t.newsletter_campaigns.every((c) => c.segment_source.includes(`|k:${KEY}|h:`)));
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

test('parallel pulses on one campaign never send the same address twice (unique claim), and the rest follows', async () => {
  const db = makeDb({ subscribers: subs(80) }); const a = await boot(db); const b = await boot(db);
  const [ra, rb] = await Promise.all([a.pulse(), b.pulse()]);
  const both = [...a.to(), ...b.to()];
  assert.ok(unique(both), 'no recipient reached twice');
  assert.equal(ra.body.sent + rb.body.sent, both.length);
  assert.ok(ra.body.claimed_elsewhere + rb.body.claimed_elsewhere > 0, 'the loser of each race skipped instead of sending');
  for (let i = 0; i < 4; i++) await a.pulse();
  assert.equal(rowsOf(db, 'sent').length, 80); assert.ok(unique([...a.to(), ...b.to()]));
});

test('claim happens before the provider call: an address another worker claims at the last moment is skipped, not sent', async () => {
  const db = makeDb({ subscribers: subs(3) }); const h = await boot(db);
  let raced = false;
  db.hooks.beforeInsert = (table, row) => {
    if (table === 'newsletter_sends' && row.email === 'u002@example.invalid' && !raced) {
      raced = true; // the other worker's claim lands first, exactly between our state read and our insert
      db.t.newsletter_sends.push({ id: 'other', campaign: KEY, email: row.email, token: 'other-token', status: 'sending', queued_at: new Date(db.clock.now).toISOString(), sent_at: null, error: null });
    }
  };
  const r = await h.pulse();
  assert.equal(r.status, 200); assert.equal(r.body.claimed_elsewhere, 1); assert.equal(r.body.sent, 2);
  assert.deepEqual(h.to().sort(), ['u001@example.invalid', 'u003@example.invalid']);
  assert.equal(db.t.newsletter_sends.filter((x) => x.email === 'u002@example.invalid').length, 1, 'one row, the other worker\'s');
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
    assert.equal(row.status, 'failed'); assert.match(row.error, /^not_sent:resend_/);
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

test('crash recovery: stale "sending" → uncertain (never resent); stale "queued" → resumed once; fresh rows block the pulse', async () => {
  const fresh = () => new Date(Date.now()).toISOString();
  const db = makeDb({ subscribers: subs(4) }); const h = await boot(db);
  await h.pulse(); // creates the campaign record with the matching content hash, sends all 4
  // rewind two rows to simulate a function that died mid-pulse
  const [a, b] = db.t.newsletter_sends;
  Object.assign(a, { status: 'sending', sent_at: null, queued_at: OLD });
  Object.assign(b, { status: 'queued', sent_at: null, queued_at: OLD });
  h.sent.length = 0;
  const r = await h.pulse();
  assert.equal(r.status, 200); assert.deepEqual(h.to(), [b.email]);
  assert.equal(db.t.newsletter_sends.find((x) => x.id === a.id).status, 'uncertain'); assert.equal(r.body.uncertain_total, 1);
  // a live in-flight row (< 15 minutes) stops everything
  const c = db.t.newsletter_sends.find((x) => x.email === 'u003@example.invalid');
  Object.assign(c, { status: 'sending', sent_at: null, queued_at: fresh() }); h.sent.length = 0;
  const blocked = await h.pulse(); assert.equal(blocked.status, 409); assert.equal(blocked.body.error, 'pulse_in_progress'); assert.equal(h.sent.length, 0);
});

test('if recording "sent" fails after the provider accepted, the row stays "sending" and is never resent', async () => {
  const db = makeDb({ subscribers: subs(3) });
  db.faults.update = (table, patch) => (table === 'newsletter_sends' && patch.status === 'sent' ? 'write failed' : null);
  const h = await boot(db);
  const r = await h.pulse(); assert.equal(r.body.sent, 3); assert.equal(r.body.bookkeeping_failed, 3);
  assert.equal(rowsOf(db, 'sending').length, 3);
  db.faults.update = () => null;
  const blocked = await h.pulse(); assert.equal(blocked.status, 409);
  for (const row of db.t.newsletter_sends) row.queued_at = OLD;
  const after = await h.pulse(); assert.equal(after.body.sent, 0); assert.equal(after.body.uncertain_total, 3);
  assert.equal(h.sent.length, 3);
});

test('eligibility re-check that cannot be read sends nothing for that address and is retryable', async () => {
  const db = makeDb({ subscribers: subs(3) }); let calls = 0;
  const original = db.client; db.client = (uid) => { const c = original(uid); const from = c.from; c.from = (table) => { const b = from(table); if (table === 'subscribers') { calls++; if (calls > 1 && calls <= 2) { const then = b.then; b.then = (res, rej) => res({ data: null, error: { message: 'unavailable' } }); void then; } } return b; }; return c; };
  const h = await boot(db);
  const r = await h.pulse();
  assert.equal(r.body.failed, 1); assert.equal(h.sent.length, 2);
  const row = db.t.newsletter_sends.find((x) => x.status === 'failed'); assert.equal(row.error, 'not_sent:eligibility_recheck_failed');
  const r2 = await h.pulse(); assert.equal(r2.body.sent, 1); assert.ok(unique(h.to())); assert.equal(h.sent.length, 3);
});

test('read failures fail closed: no provider call when campaign state cannot be read or is truncated', async () => {
  const db = makeDb({ subscribers: subs(3) }); db.faults.readSends = true; const h = await boot(db);
  const r = await h.pulse(); assert.equal(r.status, 503); assert.equal(h.sent.length, 0);
  const db2 = makeDb({ subscribers: subs(3) }); const h2 = await boot(db2);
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
