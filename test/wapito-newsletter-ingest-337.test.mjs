import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AVNEI_RONEN_ALIASES, WAPITO_MAX_INSERTS_PER_RUN, classifyWapitoFailure, describeWapitoShape, fetchWapitoMessages, ingestWapitoSource,
  WAPITO_PUBLIC_CHANNELS, wapitoRowStatus, normalizeWapitoMessages, probeWapitoSource, providerOf, runWapitoSources, wapitoByline, wapitoCooldownLastRunIso, wapitoCooldownSec,
  wapitoCredit, wapitoExtMsgId, wapitoMessagesUrl, wapitoNewsletterNumericId, wapitoTimestampSec,
} from '../supabase/functions/_shared/wapitoNewsletter.js';

const CHAT = '120363404452607314@newsletter';
const NOW = 1796600000; // 2026-12-06
const TOKEN = 'tok-SECRET-123456';
const msg = (id, text, extra = {}) => ({ id, text, timestamp: NOW - 3600, ...extra });
const source = (extra = {}) => ({ id: 'src-1', channel: 'reality-code', chat_id: CHAT, provider: 'wapito', enabled: true, poll_every_min: 180, priority: 50,
  display_name: 'קוד המציאות', last_run_at: null, ...extra });

// A small in-memory Supabase: channel_updates (unique ext_msg_id) and channel_ingest_sources.
function fakeSb({ sources = [source()], updates = [], failExistingRead = false, failManualRead = false, failInsertFor = null } = {}) {
  const db = { sources: sources.map((s) => ({ ...s })), updates: updates.map((u) => ({ ...u })), writes: [] };
  const sb = {
    db,
    from(table) {
      const ctx = { table, filters: [], op: 'select', payload: null };
      const api = {
        select(cols) { ctx.cols = cols; return api; },
        is(col, val) { ctx.filters.push((r) => (r[col] ?? null) === val); return api; },
        limit() { return api; },
        eq(col, val) { ctx.filters.push((r) => r[col] === val); return api; },
        in(col, vals) { ctx.filters.push((r) => vals.includes(r[col])); ctx.isIn = true; return api; },
        maybeSingle() { const rows = db[table === 'channel_ingest_sources' ? 'sources' : 'updates'].filter((r) => ctx.filters.every((f) => f(r))); return Promise.resolve({ data: rows[0] || null, error: null }); },
        update(payload) { ctx.op = 'update'; ctx.payload = payload; return api; },
        insert(row) {
          if (table !== 'channel_updates') throw new Error('unexpected insert ' + table);
          db.writes.push({ table, op: 'insert', row });
          if (failInsertFor && row.ext_msg_id === failInsertFor) return Promise.resolve({ error: { code: '99999', message: 'boom' } });
          if (db.updates.some((u) => u.ext_msg_id === row.ext_msg_id)) return Promise.resolve({ error: { code: '23505', message: 'duplicate key' } });
          db.updates.push({ ...row }); return Promise.resolve({ error: null });
        },
        then(resolve) {
          const list = db[table === 'channel_ingest_sources' ? 'sources' : 'updates'];
          if (ctx.op === 'update') {
            db.writes.push({ table, op: 'update', payload: ctx.payload });
            for (const r of list.filter((x) => ctx.filters.every((f) => f(x)))) Object.assign(r, ctx.payload);
            return resolve({ error: null });
          }
          if (failExistingRead && table === 'channel_updates' && ctx.cols !== 'text') return resolve({ data: null, error: { message: 'db down' } });
          if (failManualRead && table === 'channel_updates' && ctx.cols === 'text') return resolve({ data: null, error: { message: 'db down' } });
          return resolve({ data: list.filter((r) => ctx.filters.every((f) => f(r))), error: null });
        },
      };
      return api;
    },
  };
  return sb;
}
const okFetch = (payload, status = 200) => async () => ({ ok: status < 400, status, text: async () => JSON.stringify(payload) });
const env = { token: TOKEN };

test('url and ids: only a real newsletter id, namespaced external id, https only', () => {
  assert.equal(wapitoNewsletterNumericId(CHAT), '120363404452607314');
  assert.equal(wapitoNewsletterNumericId('120363404452607314@g.us'), '');
  assert.equal(wapitoNewsletterNumericId('../../etc'), '');
  assert.equal(wapitoMessagesUrl('', CHAT), 'https://api.wapito.com/v1/newsletters/120363404452607314%40newsletter/messages?limit=200');
  assert.equal(wapitoMessagesUrl('http://evil.example', CHAT), '');
  assert.equal(wapitoMessagesUrl('', 'nope'), '');
  assert.equal(wapitoExtMsgId(CHAT, 'ABC123'), 'wapito:120363404452607314:ABC123');
  assert.equal(wapitoExtMsgId(CHAT, ''), '');
  assert.equal(wapitoExtMsgId('x', 'ABC'), '');
  assert.equal(providerOf({}), 'green');
  assert.equal(providerOf({ provider: 'WAPITO' }), 'wapito');
  assert.equal(providerOf({ provider: 'anything-else' }), 'green');
});

test('normalizer: original text byte for byte, source date kept, duplicates and unreadable rows counted not guessed', () => {
  const text = '  קוד המציאות\n\nמאת סלי מור\n\n*חידוש*  עם   רווחים  ';
  const out = normalizeWapitoMessages({ messages: [
    msg('A1', text), msg('A1', 'again'), msg('A2', ''), msg('A3', '   '), { text: 'no id', timestamp: NOW - 5 },
    { id: 'A4', text: 'no time' }, { id: 'A5', type: 'image', timestamp: NOW - 10 }, { id: 'A6', text: 'future', timestamp: NOW + 10 * 86400 },
    'garbage', null, msg('A7', 'ok', { timestamp: (NOW - 7200) * 1000 }),
  ] }, { chatId: CHAT, nowSec: NOW });
  assert.equal(out.ok, true);
  assert.deepEqual(out.rows.map((r) => r.rawId), ['A7', 'A1']);          // oldest first
  assert.equal(out.rows.find((r) => r.rawId === 'A1').text, text);       // no trim, no normalization
  assert.equal(out.rows.find((r) => r.rawId === 'A1').createdAt, new Date((NOW - 3600) * 1000).toISOString());
  assert.equal(out.rows.find((r) => r.rawId === 'A7').tsSec, NOW - 7200); // milliseconds accepted
  assert.deepEqual(out.skipped, { no_id: 1, no_text: 2, media_only: 1, no_time: 2, duplicate_in_batch: 1, invalid: 2, over_cap: 0 });
  assert.equal(JSON.stringify(out.skipped).includes('no id'), false);    // counts only, never content
});

test('normalizer accepts the common envelopes and field spellings, and fails closed on an unreadable envelope', () => {
  const shapes = [
    [{ id: 'x1', body: 'one', timestamp: NOW - 1 }],
    { data: [{ messageId: 'x1', caption: 'one', date: new Date((NOW - 1) * 1000).toISOString() }] },
    { result: { messages: [{ key: { id: 'x1' }, message: { conversation: 'one' }, t: String(NOW - 1) }] } },
  ];
  for (const s of shapes) { const o = normalizeWapitoMessages(s, { chatId: CHAT, nowSec: NOW }); assert.equal(o.rows.length, 1); assert.equal(o.rows[0].extMsgId, 'wapito:120363404452607314:x1'); }
  assert.equal(normalizeWapitoMessages({ error: 'x' }, { chatId: CHAT, nowSec: NOW }).ok, false);
  assert.equal(normalizeWapitoMessages('html', { chatId: CHAT, nowSec: NOW }).ok, false);
  assert.equal(normalizeWapitoMessages([], { chatId: CHAT, nowSec: NOW }).ok, true);
  assert.equal(wapitoTimestampSec({ timestamp: 5 }, NOW), 0);
  const many = normalizeWapitoMessages(Array.from({ length: 230 }, (_, i) => msg('m' + i, 't' + i, { timestamp: NOW - 100000 + i })), { chatId: CHAT, nowSec: NOW });
  assert.equal(many.rows.length, 200); assert.equal(many.skipped.over_cap, 30); assert.equal(many.rows.at(-1).rawId, 'm229');
});

test('credit comes only from evidence in the text: a byline, else the channel; Avnei Ronen only when the text names him', () => {
  assert.equal(wapitoByline('קוד המציאות\n\nמאת סלי מור\n\nחידוש'), 'סלי מור');
  assert.equal(wapitoByline('✍️ מאת: אבני רונן *'), 'אבני רונן');
  assert.equal(wapitoByline('ע״י רונן אבני'), 'רונן אבני');
  assert.equal(wapitoByline('הטקסט מזכיר מאת אבני רונן באמצע משפט ארוך'), '');
  assert.equal(wapitoByline('בלי חתימה'), '');
  const withName = normalizeWapitoMessages([msg('b1', 'ד"ת\nמאת אבני רונן')], { chatId: CHAT, nowSec: NOW }).rows[0];
  const noName = normalizeWapitoMessages([msg('b2', 'ד"ת בלי חתימה')], { chatId: CHAT, nowSec: NOW }).rows[0];
  const other = normalizeWapitoMessages([msg('b3', 'מאת סלי מור')], { chatId: CHAT, nowSec: NOW }).rows[0];
  assert.deepEqual([withName.avneiRonen, noName.avneiRonen, other.avneiRonen], [true, false, false]);
  assert.deepEqual(wapitoCredit(withName, 'קוד המציאות'), { credit: 'אבני רונן', basis: 'byline' });
  assert.deepEqual(wapitoCredit(noName, 'קוד המציאות'), { credit: 'קוד המציאות', basis: 'channel' });
  assert.ok(AVNEI_RONEN_ALIASES.includes('אבני רונן') && AVNEI_RONEN_ALIASES.includes('רונן אבני'));
});

test('failure taxonomy and cooldown: quota, rate and auth wait the full interval; transient waits 15 minutes', () => {
  assert.equal(classifyWapitoFailure({ status: 429, bodyText: 'Sandbox quota exceeded' }).kind, 'quota');
  assert.equal(classifyWapitoFailure({ status: 429, bodyText: 'slow down' }).kind, 'rate_limit');
  assert.equal(classifyWapitoFailure({ status: 402 }).kind, 'quota');
  assert.equal(classifyWapitoFailure({ status: 403, bodyText: 'monthly limit reached' }).kind, 'quota');
  assert.equal(classifyWapitoFailure({ status: 401 }).kind, 'auth');
  assert.equal(classifyWapitoFailure({ status: 404 }).kind, 'not_found');
  assert.equal(classifyWapitoFailure({ status: 503 }).kind, 'server');
  assert.equal(classifyWapitoFailure({ error: 'The operation was aborted' }).kind, 'timeout');
  assert.equal(wapitoCooldownSec('quota', 180), 10800);
  assert.equal(wapitoCooldownSec('auth', 180), 10800);
  assert.equal(wapitoCooldownSec('server', 180), 900);
  assert.equal(wapitoCooldownSec('timeout', 5), 300);
  // The existing due-gate (now - last >= every*60 - 10s) opens exactly after the cooldown.
  const last = Date.parse(wapitoCooldownLastRunIso(NOW, 180, 900)) / 1000;
  assert.ok(NOW - last < 10800 - 10);
  assert.ok(NOW + 900 - last >= 10800 - 10);
});

test('the token is only sent as a header, never in the URL, the result or an error', async () => {
  let seen;
  const f = async (url, init) => { seen = { url, init }; return { ok: false, status: 500, text: async () => `oops ${TOKEN} leaked?` }; };
  const r = await fetchWapitoMessages({ fetchImpl: f, token: TOKEN, chatId: CHAT });
  assert.equal(seen.init.headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(seen.url.includes(TOKEN), false);
  assert.equal(JSON.stringify(r).includes(TOKEN), false);
  const g = await fetchWapitoMessages({ fetchImpl: async () => { throw new Error(`net ${TOKEN}`); }, token: TOKEN, chatId: CHAT });
  assert.equal(JSON.stringify(g).includes(TOKEN), false);
  await fetchWapitoMessages({ fetchImpl: f, token: TOKEN, chatId: CHAT, authScheme: 'x-api-key' });
  assert.equal(seen.init.headers['X-API-Key'], TOKEN);
  assert.equal((await fetchWapitoMessages({ fetchImpl: f, token: '', chatId: CHAT })).failure.kind, 'token_missing');
  assert.equal((await fetchWapitoMessages({ fetchImpl: f, token: TOKEN, chatId: 'bad' })).failure.kind, 'bad_config');
});

test('first run on the public channel writes live community rows with no media, contributor, research marker or proof; source date and text kept', async () => {
  const sb = fakeSb(); const trace = [];
  const payload = { messages: [msg('M1', 'ראשון\nמאת סלי מור', { timestamp: NOW - 7200 }), msg('M2', 'שני', { timestamp: NOW - 3600 }), { id: 'M3', type: 'image', timestamp: NOW - 60 }] };
  const sum = await runWapitoSources({ sb, nowSec: NOW, trace, env, fetchImpl: okFetch(payload) });
  assert.deepEqual([sum.sources, sum.ingested, sum.duplicates, sum.errors, sum.failures.length], [1, 2, 0, 0, 0]);
  assert.equal(sum.skipped.media_only, 1);
  assert.equal(sb.db.updates.length, 2);
  for (const row of sb.db.updates) {
    assert.equal(row.status, 'live'); assert.equal(row.channel, 'reality-code'); assert.equal(row.image_url, null);
    assert.equal(row.group_source_intake_public, false); assert.equal(row.contributor_id, null); assert.equal(row.source, 'auto');
    assert.match(row.ext_msg_id, /^wapito:120363404452607314:M[12]$/);
  }
  const m1 = sb.db.updates.find((r) => r.ext_msg_id.endsWith(':M1'));
  assert.equal(m1.text, 'ראשון\nמאת סלי מור'); assert.equal(m1.credit, 'סלי מור'); assert.equal(m1.created_at, new Date((NOW - 7200) * 1000).toISOString());
  assert.equal(sb.db.updates.find((r) => r.ext_msg_id.endsWith(':M2')).credit, 'קוד המציאות');
  assert.equal(sb.db.sources[0].last_run_at, new Date(NOW * 1000).toISOString());
  assert.equal(sb.db.writes.some((w) => w.table !== 'channel_updates' && w.table !== 'channel_ingest_sources'), false);
  assert.equal(sb.db.updates.some((r) => r.group_source_intake_public !== false), false);
  assert.equal(JSON.stringify(trace).includes('ראשון'), false);          // no message content in the trace
});

test('repeat run and overlapping runs never duplicate: existing ids are skipped and a race is decided by the unique index', async () => {
  const sb = fakeSb(); const payload = [msg('M1', 'a'), msg('M2', 'b')];
  await runWapitoSources({ sb, nowSec: NOW, force: true, env, fetchImpl: okFetch(payload) });
  const again = await runWapitoSources({ sb, nowSec: NOW + 10800, env, fetchImpl: okFetch([...payload, msg('M3', 'c')]) });
  assert.deepEqual([again.ingested, again.duplicates], [1, 2]);
  assert.equal(sb.db.updates.length, 3);
  // A concurrent run inserts M4 between our read and our write: the unique violation counts as a duplicate, not an error.
  const racy = fakeSb({ updates: [] });
  const orig = racy.from.bind(racy); let raced = false;
  racy.from = (t) => { const a = orig(t); if (t === 'channel_updates' && !raced) { raced = true; racy.db.updates.push({ ext_msg_id: 'wapito:120363404452607314:M4' }); const real = a.then; a.then = (res) => real.call(a, (v) => res({ ...v, data: [] })); } return a; };
  const r = await runWapitoSources({ sb: racy, nowSec: NOW, force: true, env, fetchImpl: okFetch([msg('M4', 'd')]) });
  assert.deepEqual([r.ingested, r.duplicates, r.errors], [0, 1, 0]);
});

test('a Green row with the same text is not a Wapito duplicate, and Wapito rows never collide with Green ids', async () => {
  const sb = fakeSb({ updates: [{ ext_msg_id: '3EB0ABC', text: 'same' }] });
  const sum = await runWapitoSources({ sb, nowSec: NOW, env, fetchImpl: okFetch([msg('3EB0ABC', 'same')]) });
  assert.equal(sum.ingested, 1);
  assert.equal(sb.db.updates.at(-1).ext_msg_id, 'wapito:120363404452607314:3EB0ABC');
});

test('quota / auth / server failures: no write, last_run_at set so the next try waits the right time, Green rows untouched', async () => {
  for (const [status, body, waits] of [[429, { error: 'quota exceeded' }, 10800], [401, {}, 10800], [503, {}, 900]]) {
    const green = { id: 'g1', channel: 'torat-haremez', chat_id: '1@g.us', enabled: true, last_run_at: 'KEEP' };
    const sb = fakeSb({ sources: [source(), green] }); const trace = [];
    const sum = await runWapitoSources({ sb, nowSec: NOW, env, trace, fetchImpl: okFetch(body, status) });
    assert.equal(sum.ingested, 0); assert.equal(sum.failures.length, 1);
    assert.equal(sb.db.updates.length, 0);
    assert.equal(sb.db.sources.find((s) => s.id === 'g1').last_run_at, 'KEEP');
    const last = Date.parse(sb.db.sources[0].last_run_at) / 1000;
    assert.equal(NOW - last, 10800 - waits);
    // And the very next 5-minute cron tick does not call the provider again.
    let calls = 0;
    await runWapitoSources({ sb, nowSec: NOW + 300, env, fetchImpl: async () => { calls++; return okFetch({}, 200)(); } });
    assert.equal(calls, 0);
  }
});

test('continuity: after a failure the next due run ingests everything the failed run missed', async () => {
  const sb = fakeSb(); const payload = [msg('M1', 'a'), msg('M2', 'b'), msg('M3', 'c')];
  await runWapitoSources({ sb, nowSec: NOW, env, fetchImpl: okFetch({}, 503) });
  assert.equal(sb.db.updates.length, 0);
  const later = await runWapitoSources({ sb, nowSec: NOW + 901, env, fetchImpl: okFetch(payload) });
  assert.equal(later.ingested, 3);
});

test('unreadable answer, token missing, missing provider column and DB read failure all fail closed', async () => {
  const bad = fakeSb(); const s1 = await runWapitoSources({ sb: bad, nowSec: NOW, env, fetchImpl: okFetch({ unexpected: true }) });
  assert.deepEqual(s1.failures, ['reality-code:bad_shape']); assert.equal(bad.db.updates.length, 0);
  const notoken = fakeSb(); const s2 = await runWapitoSources({ sb: notoken, nowSec: NOW, env: {}, fetchImpl: okFetch([msg('M1', 'a')]) });
  assert.deepEqual(s2.failures, ['reality-code:token_missing']); assert.equal(notoken.db.updates.length, 0); assert.equal(notoken.db.sources[0].last_run_at, null);
  const nocol = fakeSb({ sources: [{ ...source(), provider: undefined }] }); const s3 = await runWapitoSources({ sb: nocol, nowSec: NOW, env, fetchImpl: okFetch([msg('M1', 'a')]) });
  assert.equal(s3.sources, 0); assert.equal(nocol.db.updates.length, 0);
  const down = fakeSb({ failExistingRead: true }); const s4 = await runWapitoSources({ sb: down, nowSec: NOW, env, fetchImpl: okFetch([msg('M1', 'a')]) });
  assert.deepEqual(s4.failures, ['reality-code:db_read']); assert.equal(down.db.updates.length, 0);
});

test('a failing insert is counted and retried next cycle; the rest of the batch is still written', async () => {
  const sb = fakeSb({ failInsertFor: 'wapito:120363404452607314:M2' });
  const sum = await runWapitoSources({ sb, nowSec: NOW, env, fetchImpl: okFetch([msg('M1', 'a'), msg('M2', 'b'), msg('M3', 'c')]) });
  assert.deepEqual([sum.ingested, sum.errors], [2, 1]);
  assert.equal(Date.parse(sb.db.sources[0].last_run_at) / 1000, NOW - (10800 - 900));
});

test('a batch above the per-run insert cap is continued on the next run, not dropped', async () => {
  const total = WAPITO_MAX_INSERTS_PER_RUN + 20;
  const payload = Array.from({ length: total }, (_, i) => msg('m' + i, 't' + i, { timestamp: NOW - 100000 + i }));
  const sb = fakeSb();
  const first = await runWapitoSources({ sb, nowSec: NOW, env, fetchImpl: okFetch(payload) });
  assert.deepEqual([first.ingested, first.deferred], [WAPITO_MAX_INSERTS_PER_RUN, 20]);
  const second = await runWapitoSources({ sb, nowSec: NOW + 901, env, fetchImpl: okFetch(payload) });
  assert.equal(second.ingested, 20); assert.equal(sb.db.updates.length, total);
});

test('probe: shape only (names and counts), no content, no ids, no writes, last_run_at untouched', async () => {
  const sb = fakeSb(); const SECRET_TEXT = 'טקסט-סודי-לבדיקה';
  const payload = { status: 'ok', messages: [msg('M1', SECRET_TEXT, { type: 'text' }), { id: 'M2', type: 'image', timestamp: NOW - 5, caption: SECRET_TEXT }] };
  const out = await probeWapitoSource({ sb, channel: 'reality-code', nowSec: NOW, env, fetchImpl: okFetch(payload) });
  assert.equal(out.status, 200); assert.equal(out.body.shape.listKey, 'messages'); assert.deepEqual(out.body.shape.envelopeKeys, ['status', 'messages']);
  assert.equal(out.body.shape.fieldCounts.id, 2); assert.equal(out.body.normalized.usable, 2);
  const flat = JSON.stringify(out.body);
  assert.equal(flat.includes(SECRET_TEXT), false); assert.equal(flat.includes('M1'), false); assert.equal(flat.includes(TOKEN), false);
  assert.equal(sb.db.writes.length, 0); assert.equal(sb.db.sources[0].last_run_at, null);
  assert.equal((await probeWapitoSource({ sb, channel: 'torat-haremez', nowSec: NOW, env, fetchImpl: okFetch(payload) })).status, 404);
  assert.equal(describeWapitoShape('x').ok, false);
});

test('ingestWapitoSource honors the poll interval (3 hours) and force', async () => {
  const sb = fakeSb({ sources: [source({ last_run_at: new Date((NOW - 3 * 3600 + 60) * 1000).toISOString() })] });
  let calls = 0; const f = async () => { calls++; return okFetch([msg('M1', 'a')])(); };
  assert.equal(await ingestWapitoSource({ sb, src: sb.db.sources[0], nowSec: NOW, env, fetchImpl: f }), null); assert.equal(calls, 0);
  assert.equal((await ingestWapitoSource({ sb, src: sb.db.sources[0], nowSec: NOW + 120, env, fetchImpl: f })).ingested, 1); assert.equal(calls, 1);
  assert.equal((await ingestWapitoSource({ sb, src: sb.db.sources[0], nowSec: NOW + 130, force: true, env, fetchImpl: f })).duplicates, 1);
});

test('a channel that is not designated public waits for processing (fail-closed default); public display is the only status difference', async () => {
  const sb = fakeSb({ sources: [source({ channel: 'some-other-channel' })] });
  const sum = await runWapitoSources({ sb, nowSec: NOW, env, fetchImpl: okFetch([msg('P1', 'a')]) });
  assert.equal(sum.ingested, 1); assert.equal(sb.db.updates[0].status, 'intake');
  assert.equal(wapitoRowStatus('reality-code'), 'live'); assert.equal(wapitoRowStatus('anything'), 'intake'); assert.equal(wapitoRowStatus(''), 'intake'); assert.equal(wapitoRowStatus(undefined), 'intake');
  assert.deepEqual([...WAPITO_PUBLIC_CHANNELS], ['reality-code']);
});

test('a message already posted by hand in the public channel is not posted a second time; rows with an id from another source never match', async () => {
  const sb = fakeSb({ updates: [{ ext_msg_id: null, channel: 'reality-code', text: '  ידני\n\n  כפול ', status: 'live' }, { ext_msg_id: 'wapito:1:X', channel: 'reality-code', text: 'עם מזהה', status: 'live' }, { ext_msg_id: null, channel: 'other', text: 'אחר', status: 'live' }] });
  const sum = await runWapitoSources({ sb, nowSec: NOW, env, fetchImpl: okFetch([msg('Q1', 'ידני כפול'), msg('Q2', 'עם מזהה'), msg('Q3', 'אחר')]) });
  assert.deepEqual([sum.ingested, sum.duplicates], [2, 1]);
  assert.deepEqual(sb.db.updates.filter((r) => r.ext_msg_id?.startsWith('wapito:1203')).map((r) => r.text).sort(), ['אחר', 'עם מזהה']);
  const bad = fakeSb({ failManualRead: true }); const s2 = await runWapitoSources({ sb: bad, nowSec: NOW, env, fetchImpl: okFetch([msg('Q1', 'a')]) });
  assert.deepEqual(s2.failures, ['reality-code:db_read']); assert.equal(bad.db.updates.length, 0);
});

test('wa-channel-ingest wiring: Green path unchanged, Wapito separate, no new function, no secret in source', () => {
  const src = readFileSync('supabase/functions/wa-channel-ingest/index.ts', 'utf8');
  assert.match(src, /runWapitoSources\(\{ sb, nowSec, force, trace, env: wapitoEnv\(\) \}\)/);
  assert.match(src, /providerOf\(s\) !== WAPITO_PROVIDER/);                      // Green loop excludes Wapito rows
  assert.match(src, /Deno\.env\.get\("WAPITO_API_TOKEN"\)/);                      // key from the Edge environment only
  assert.equal(/WAPITO_API_TOKEN["']?\s*[:=]\s*["'][^"']+["']/.test(src), false);
  assert.equal(/wapito/i.test(readFileSync('supabase/functions/_shared/waGreen.ts', 'utf8')), false); // Green adapter untouched
  const green = src.slice(src.indexOf('async function ingestSource('), src.indexOf('// ── Wapito newsletter sources'));
  assert.equal(/wapito/i.test(green), false);                                      // ingestSource (Green) knows nothing about Wapito
  assert.match(src, /waAdmin\("getStateInstance", \{\}, "GET"\)/);                 // Green health gate still present
  assert.match(src, /wapito_probe/);
  const mod = readFileSync('supabase/functions/_shared/wapitoNewsletter.js', 'utf8');
  assert.match(mod, /status: wapitoRowStatus\(src\.channel\)/); assert.equal(/status:\s*["']live["']/.test(mod), false);   // status only through the designated-channel gate
  assert.match(mod, /group_source_intake_public: false/); assert.equal(/group_source_intake_public:\s*true/.test(mod), false);  // research-tree marker never opened
  assert.equal(/\.rpc\(|research_objects|storage\.from|gallery_images/.test(mod), false);  // no promotion to the research tree, no media, no new store
});
