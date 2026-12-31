// Package 8 (owner decision c54e8c15): what a guest keeps stays on the device, and reaches an account only by that account's own "yes".
// The one research runtime with a fake browser store and a compare-and-set server; nothing leaves the machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createResearchSyncRuntime } from '../src/lib/research/researchSyncRuntime.js';
import { applyResearchOps, emptyResearchState, principalStateKey } from '../src/lib/research/researchSyncState.js';
import { guestKeepNotice } from '../src/lib/research/personalSaveIndicator.js';

class Store { d = new Map(); full = false;
  getItem(k) { return this.d.get(k) ?? null; }
  setItem(k, v) { if (this.full) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); this.d.set(k, String(v)); }
  removeItem(k) { this.d.delete(k); } get length() { return this.d.size; } key(i) { return [...this.d.keys()][i]; } }
class Server { data = new Map(); writes = 0; down = false;
  st(u) { if (!this.data.has(u)) this.data.set(u, { ...emptyResearchState(), revision: 0 }); return this.data.get(u); }
  read = async u => { if (this.down) throw new Error('offline'); return JSON.parse(JSON.stringify(this.st(u))); };
  write = async (u, ops, { batchId, expectedRevision }) => { if (this.down) throw new Error('offline'); const s = this.st(u); if (expectedRevision !== s.revision) throw new Error('RESEARCH_SYNC_CONFLICT');
    this.writes += 1; const next = { ...applyResearchOps(s, ops), revision: s.revision + 1 }; this.data.set(u, next);
    return { ok: true, batch_id: batchId, applied_revision: next.revision, snapshot: JSON.parse(JSON.stringify(next)) }; }; }
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 8)); };
const post = n => ({ id: `post:${n}`, ref: String(n), type: 'post', title: `פוסט ${n}` });
const GUEST_RECORD = `${principalStateKey('guest')}:localonly`;
function world() {
  const storage = new Store(), server = new Server();
  const enter = async (uid, cloudEnabled = false) => {   // a reading page: the cloud is not read until the person acts
    const runtime = createResearchSyncRuntime({ userId: uid, storage, session: new Store(), delay: 1, resumePendingOnStart: false, cloudEnabled, readCloud: server.read, writeCloud: server.write });
    runtime.start(); await settle(); return runtime; };
  return { storage, server, enter, record: () => JSON.parse(storage.getItem(GUEST_RECORD) || 'null') };
}
// What the question's "כן, לצרף" does (GuestKeepOffer2029.jsx): adopt, read the account, send what it does not hold, and settle on the receipt.
async function attach(runtime, rows, moved = null) {
  const ids = moved || await runtime.localOnly('adopt', { confirm: true, ids: rows.map(r => r.id) });
  runtime.setCloudAccess(true);
  if (!(await runtime.retry())) return { ids, ok: false };
  await runtime.localOnly('confirm', { confirm: true, ids }); await settle();
  const s = runtime.getSnapshot(), ok = s.syncStatus === 'synced' && s.syncPending === 0;
  if (ok) await runtime.localOnly('settle', { ids });
  return { ids, ok };
}

test('a guest click is kept on the device, twice is one row, and nothing is sent', async () => {
  const w = world(), g = await w.enter(null);
  assert.deepEqual(await g.localOnly('keep', { entity: post(1) }), { ok: true, first: true, count: 1 });
  assert.deepEqual(await g.localOnly('keep', { entity: post(1) }), { ok: true, first: true, count: 1 }, 'the same item again is not a second item');
  assert.deepEqual(await g.localOnly('keep', { entity: post(2) }), { ok: true, first: false, count: 2 });
  assert.deepEqual((await g.localOnly('kept')).map(r => r.entity.ref), ['1', '2']);
  assert.equal(w.server.writes, 0); assert.equal(w.server.data.size, 0);
});

test('sign-in alone moves nothing; "yes" adds once, a second sign-in and a second device agree', async () => {
  const w = world(); let r = await w.enter(null);
  await r.localOnly('keep', { entity: post(1) }); await r.localOnly('keep', { entity: post(2) }); r.stop();
  r = await w.enter('A');
  const rows = await r.localOnly('offer');
  assert.equal(rows.length, 2); await settle();
  assert.equal(w.server.writes, 0, 'showing the question sends nothing');
  const done = await attach(r, rows);
  assert.equal(done.ok, true); assert.deepEqual(w.server.st('A').saved.map(x => x.ref).sort(), ['1', '2']);
  assert.equal(w.record(), null, 'the guest record is gone');
  assert.deepEqual(await r.localOnly('list'), [], 'and the account has no leftover device-only row');
  const writes = w.server.writes; r.stop();
  r = await w.enter('A', true);   // the same person signs in again
  assert.deepEqual(await r.localOnly('offer'), []); assert.equal(w.server.writes, writes); assert.equal(w.server.st('A').saved.length, 2); r.stop();
  const other = createResearchSyncRuntime({ userId: 'A', storage: new Store(), session: new Store(), delay: 1, resumePendingOnStart: false, cloudEnabled: true, readCloud: w.server.read, writeCloud: w.server.write });
  other.start(); await settle();
  assert.deepEqual(other.getSnapshot().saved.map(x => x.ref).sort(), ['1', '2'], 'a second device shows the items'); other.stop();
});

test('an item the account already holds is not added again', async () => {
  const w = world(); w.server.data.set('A', { ...emptyResearchState(), saved: [{ ...post(1), title: 'הכותרת שבחשבון' }], revision: 4 });
  let r = await w.enter(null); await r.localOnly('keep', { entity: post(1) }); r.stop();
  r = await w.enter('A');
  const done = await attach(r, await r.localOnly('offer'));
  assert.equal(done.ok, true); assert.equal(w.server.writes, 0);
  assert.deepEqual(w.server.st('A').saved.map(x => x.title), ['הכותרת שבחשבון']); r.stop();
});

// Journal 1db7b115, case 2, for a guest too: one expression in two methods is two findings, on the device and on the way into an account.
const found = (method, value, findingId) => ({ id: 'phrase:משיח', type: 'phrase', ref: 'משיח', title: 'משיח', link: '/gematria', metadata: { value, method, methodVersion: 1, methodLabel: method, findingId } });
test('two methods of one expression are two kept rows, and neither hides or replaces the one the account already holds', async () => {
  const w = world(), A = found('רגיל', 358, 'uf1:a'), B = found('מסתתר', 1358, 'uf1:b'), C = found('סידורי', 52, 'uf1:c');
  let r = await w.enter(null);
  assert.equal((await r.localOnly('keep', { entity: A })).count, 1); assert.equal((await r.localOnly('keep', { entity: B })).count, 2); assert.equal((await r.localOnly('keep', { entity: B })).count, 2);
  assert.deepEqual((await r.localOnly('kept')).map(x => [x.entity.type, x.entity.metadata.value]), [['phrase', 358], ['finding', 1358]]); r.stop();
  // the account began with a third method, so its row carries the bare expression
  w.server.data.set('u', { ...emptyResearchState(), saved: [C], revision: 1 });
  r = await w.enter('u', true); const rows = await r.localOnly('offer');
  assert.deepEqual(rows.map(x => x.inAccount), [false, false], 'a different method is never called "already in the account"');
  const done = await attach(r, rows); assert.equal(done.ok, true); r.stop();
  assert.deepEqual(w.server.st('u').saved.map(x => x.metadata.value).sort((a, b) => a - b), [52, 358, 1358]);
  assert.deepEqual(w.server.st('u').saved.find(x => x.metadata.value === 52), C, 'the row that was there did not change');
  assert.equal(w.record(), null, 'everything arrived, so nothing waits on the device');
});

test('another account on the same device sees nothing: after a yes, after a no, and after an unanswered question', async () => {
  for (const answer of ['yes', 'no', 'none']) {
    const w = world(); let r = await w.enter(null); await r.localOnly('keep', { entity: post(7) }); r.stop();
    r = await w.enter('A'); const rows = await r.localOnly('offer'); assert.equal(rows.length, 1);
    if (answer === 'yes') assert.equal((await attach(r, rows)).ok, true);
    if (answer === 'no') assert.equal(await r.localOnly('decline'), 1);
    r.stop();
    r = await w.enter('B');
    assert.deepEqual(await r.localOnly('offer'), [], answer); assert.deepEqual(await r.localOnly('offer', { declined: true }), [], answer);
    assert.deepEqual(await r.localOnly('list'), [], answer);
    assert.deepEqual(await r.localOnly('adopt', { confirm: true, ids: rows.map(x => x.id) }), [], `${answer}: even with the row's id`);
    r.stop();
    r = await w.enter(null); assert.deepEqual(await r.localOnly('kept'), [], `${answer}: nor the next guest`); r.stop();
  }
});

test('"not now" is asked once, keeps the item for that account, and is never swept into a later yes', async () => {
  const w = world(); let r = await w.enter(null); await r.localOnly('keep', { entity: post(1) }); r.stop();
  r = await w.enter('A'); await r.localOnly('offer'); await r.localOnly('decline');
  assert.deepEqual(await r.localOnly('offer'), []); assert.equal((await r.localOnly('offer', { declined: true })).length, 1); r.stop();
  r = await w.enter(null); await r.localOnly('keep', { entity: post(2) }); r.stop();
  r = await w.enter('A'); const rows = await r.localOnly('offer');
  assert.deepEqual(rows.map(x => x.entity.ref), ['2']);
  assert.equal((await attach(r, rows)).ok, true);
  assert.deepEqual(w.server.st('A').saved.map(x => x.ref), ['2']);
  assert.deepEqual((await r.localOnly('offer', { declined: true })).map(x => x.entity.ref), ['1']); r.stop();
});

// One finding in two spellings: with its points and without them. The note stands for every word that belongs to the first row only.
const word = (ref, more = {}) => ({ id: `phrase:${ref}`, type: 'phrase', ref, title: ref, link: `/number/358?focus=${encodeURIComponent(ref)}`, metadata: { findingId: 'finding:358', method: 'רגיל', value: 358, ...more } });

test('a row one account was asked about is its own: a guest who keeps the same finding again starts a row with the guest\'s own words only', async () => {
  for (const [spelling, again] of [['the same spelling', word('מָשִׁיחַ')], ['another spelling', word('משיח')]]) {
    const w = world(), first = word('מָשִׁיחַ', { note: 'של הראשון' }); let r = await w.enter(null);
    await r.localOnly('keep', { entity: first }); r.stop();
    r = await w.enter('A'); assert.equal((await r.localOnly('offer')).length, 1); assert.equal(await r.localOnly('decline'), 1); r.stop();
    r = await w.enter(null); assert.deepEqual(await r.localOnly('kept'), [], spelling);
    assert.deepEqual(await r.localOnly('keep', { entity: again }), { ok: true, first: true, count: 1 }, `${spelling}: the guest's own first item`);
    assert.deepEqual((await r.localOnly('kept')).map(x => x.entity), [again], `${spelling}: the guest sees the words it kept itself`); r.stop();
    r = await w.enter('B'); const asked = await r.localOnly('offer');
    assert.deepEqual(asked.map(x => x.entity), [again], `${spelling}: the next account is asked about what the guest kept now, in the guest's words`);
    assert.equal(JSON.stringify(w.record().items.filter(x => x.asked === 'B')).includes('של הראשון'), false, `${spelling}: nothing of the first row is in the second account's row`);
    assert.equal(await r.localOnly('decline'), 1); r.stop();
    r = await w.enter('A');
    assert.deepEqual((await r.localOnly('offer', { declined: true })).map(x => x.entity), [first], `${spelling}: what the first account declined is still there, whole`);
    assert.deepEqual(await r.localOnly('offer'), [], `${spelling}: and it is not asked about another account's row`); r.stop();
  }
});

test('the same finding kept again for the same account is one row, asked about again, and added once', async () => {
  for (const again of [word('מָשִׁיחַ'), word('משיח')]) {
    const w = world(); let r = await w.enter(null); await r.localOnly('keep', { entity: word('מָשִׁיחַ') }); r.stop();
    r = await w.enter('A'); await r.localOnly('offer'); await r.localOnly('decline'); r.stop();
    r = await w.enter(null); await r.localOnly('keep', { entity: again }); r.stop();
    r = await w.enter('A'); const rows = await r.localOnly('offer');
    assert.deepEqual(rows.map(x => x.entity.ref), [again.ref], 'kept again is a new wish, so it is asked about');
    assert.equal((await r.localOnly('offer', { declined: true })).length, 1, 'one finding is one row for its account');
    assert.equal((await attach(r, rows)).ok, true);
    assert.deepEqual(w.server.st('A').saved.map(x => x.metadata.findingId), ['finding:358']); assert.equal(w.record(), null, 'nothing of it waits on the device'); r.stop();
  }
});

// Journal de30039c, case 1: a yes belongs to the rows on the screen, as they were on the screen, and to nothing that merely has the same address.
const regular = found('רגיל', 358, 'uf1:regular'), chananel = found('אטב״ח רבנו חנאל', 352, 'uf1:chananel'), values = list => list.map(x => x.metadata.value).sort((a, b) => a - b);
async function declinedThenAnother(bucket = 'library') {   // the guest kept 358, A said "not now", and a guest kept the same expression in another method
  const w = world(); let r = await w.enter(null); await r.localOnly('keep', { bucket, entity: regular }); r.stop();
  r = await w.enter('A'); assert.equal((await r.localOnly('offer')).length, 1); await r.localOnly('decline'); r.stop();
  r = await w.enter(null); await r.localOnly('keep', { bucket, entity: chananel }); r.stop();
  return w;
}

test('"yes" adds only the finding that was shown: one declined before, in another method of the same expression, stays for an explicit return', async () => {
  for (const [bucket, field] of [['library', 'saved'], ['cart', 'cart'], ['pinned', 'pinned']]) {
    const w = await declinedThenAnother(bucket); let r = await w.enter('A'); const rows = await r.localOnly('offer');
    assert.deepEqual(values(rows.map(x => x.entity)), [352], `${bucket}: only the new wish is asked about`);
    assert.equal((await attach(r, rows)).ok, true);
    assert.deepEqual(values(w.server.st('A')[field]), [352], `${bucket}: only what was shown is in the account`);
    assert.deepEqual(await r.localOnly('offer'), [], `${bucket}: the declined one is not asked about on its own`); r.stop();
    r = await w.enter('B');
    for (const declined of [false, true]) assert.deepEqual(await r.localOnly('offer', { declined }), [], `${bucket}: another account sees neither`);
    assert.deepEqual(await r.localOnly('list'), []); r.stop();
    r = await w.enter('A', true); const waiting = await r.localOnly('offer', { declined: true });
    assert.deepEqual(waiting.map(x => [x.entity.metadata.value, x.inAccount]), [[358, false]], `${bucket}: it is still there, whole`);
    assert.equal((await attach(r, waiting)).ok, true);
    assert.deepEqual(values(w.server.st('A')[field]), [352, 358], `${bucket}: an explicit return adds it beside the other method`); assert.equal(w.record(), null); r.stop();
  }
});

test('both methods shown and both agreed to: each arrives once, also when the server did not answer the first time', async () => {
  const w = await declinedThenAnother(); const r = await w.enter('A'); const rows = await r.localOnly('offer', { declined: true });
  assert.deepEqual(values(rows.map(x => x.entity)), [352, 358]); assert.equal(new Set(rows.map(x => x.id)).size, 2, 'two rows on the screen are two answers');
  w.server.down = true; const first = await attach(r, rows); assert.equal(first.ok, false); assert.deepEqual(w.server.st('A').saved, []);
  w.server.down = false; assert.equal((await attach(r, [], first.ids)).ok, true);
  assert.deepEqual(values(w.server.st('A').saved), [352, 358]); assert.deepEqual(await r.localOnly('list'), []); assert.equal(w.record(), null); r.stop();
});

test('an offer that is no longer what the device holds adds nothing, and the question is asked again about what is there now', async () => {
  // The same finding was kept again in other words, or a new version of its method was kept, after the question was drawn.
  for (const [now, count] of [[{ ...chananel, title: 'במילים אחרות' }, 1], [{ ...chananel, metadata: { ...chananel.metadata, methodVersion: 2, findingId: 'uf1:chananel:v2', value: 353 } }, 2]]) {
    const w = world(); let g = await w.enter(null); await g.localOnly('keep', { entity: chananel }); await g.localOnly('keep', { entity: post(9) }); g.stop();
    const a = await w.enter('A'), old = await a.localOnly('offer'); assert.equal(old.length, 2);
    g = await w.enter(null); await g.localOnly('keep', { entity: now }); g.stop();
    const other = await w.enter('A'); await other.localOnly('offer', { declined: true }); other.stop();   // another tab of the same account drew the question again
    const before = w.storage.getItem(GUEST_RECORD), answer = await a.localOnly('adopt', { confirm: true, ids: old.map(x => x.id) });
    if (count === 1) {
      assert.deepEqual(answer, [], 'a row that changed is not the row that was shown, so nothing of the old question is taken');
      assert.equal(w.storage.getItem(GUEST_RECORD), before); assert.equal(w.server.writes, 0);
      const fresh = await a.localOnly('offer'); assert.deepEqual(fresh.map(x => x.entity.title).sort(), ['במילים אחרות', 'פוסט 9'].sort());
      assert.equal((await attach(a, fresh)).ok, true); assert.deepEqual(w.server.st('A').saved.map(x => x.title).sort(), ['במילים אחרות', 'פוסט 9'].sort());
    } else {
      assert.equal(answer.length, 2, 'the rows that were shown are still exactly there'); assert.equal((await attach(a, [], answer)).ok, true);
      assert.deepEqual(w.server.st('A').saved.filter(x => x.metadata).map(x => x.metadata.value), [352], 'the version that was not shown is not taken with them');
      assert.deepEqual((await a.localOnly('offer')).map(x => x.entity.metadata.value), [353]);
    }
    a.stop();
  }
});

test('"not now" too belongs to the rows that were shown', async () => {
  const w = world(); let g = await w.enter(null); await g.localOnly('keep', { entity: regular }); g.stop();
  const a = await w.enter('A'), shown = await a.localOnly('offer');
  g = await w.enter(null); await g.localOnly('keep', { entity: chananel }); g.stop();
  assert.equal(await a.localOnly('decline', { ids: shown.map(x => x.id) }), 1);
  assert.deepEqual(values((await a.localOnly('offer')).map(x => x.entity)), [352], 'what was kept meanwhile is still asked about');
  assert.deepEqual(values((await a.localOnly('offer', { declined: true })).map(x => x.entity)), [352, 358]); a.stop();
});

// Journal 59fbb37a, case 2: two windows of one account show the same question, one of them says "not now", and the old question of the other is answered yes.
test('"not now" in one window makes the question of the other window an old one: its yes adds nothing', async () => {
  for (const extra of [[], [post(9)]]) {   // alone, and beside an item that was not declined
    const w = world(); let g = await w.enter(null); for (const entity of [regular, ...extra]) await g.localOnly('keep', { entity }); g.stop();
    const a = await w.enter('A'), b = await w.enter('A'), old = await a.localOnly('offer'), seen = await b.localOnly('offer');
    assert.deepEqual(old, seen, 'both windows show the same question');
    assert.equal(await b.localOnly('decline', { ids: seen.filter(x => x.entity.metadata).map(x => x.id) }), 1);
    const before = w.storage.getItem(GUEST_RECORD);
    assert.deepEqual(await a.localOnly('adopt', { confirm: true, ids: old.map(x => x.id) }), [], 'an answer to a question that was already answered moves nothing');
    assert.equal(w.storage.getItem(GUEST_RECORD), before); assert.equal(w.server.writes, 0); assert.deepEqual(await a.localOnly('list'), []);
    // The question is read again: only what was not answered is asked about, and a yes adds only that.
    const now = await a.localOnly('offer'); assert.deepEqual(now.map(x => x.entity.ref), extra.map(x => x.ref));
    if (now.length) { assert.equal((await attach(a, now)).ok, true); assert.deepEqual(w.server.st('A').saved.map(x => x.ref), ['9']); }
    // The explicit return from the personal area still works, once.
    const waiting = await a.localOnly('offer', { declined: true }); assert.deepEqual(values(waiting.map(x => x.entity)), [358]);
    assert.equal((await attach(a, waiting)).ok, true); assert.deepEqual(values(w.server.st('A').saved.filter(x => x.metadata)), [358]);
    assert.deepEqual(await b.localOnly('adopt', { confirm: true, ids: waiting.map(x => x.id) }), [], 'and a second window cannot add it again'); assert.equal(w.record(), null); a.stop(); b.stop();
  }
});

test('"not now" also ends an unanswered question that stands in the personal area; read again there, it may be returned', async () => {
  const w = world(); const g = await w.enter(null); await g.localOnly('keep', { entity: regular }); g.stop();
  const a = await w.enter('A'), b = await w.enter('A'), area = await a.localOnly('offer', { declined: true });
  assert.equal(await b.localOnly('decline', { ids: (await b.localOnly('offer')).map(x => x.id) }), 1);
  assert.deepEqual(await a.localOnly('adopt', { confirm: true, ids: area.map(x => x.id) }), []); assert.equal(w.server.writes, 0);
  assert.equal(await a.localOnly('decline', { ids: area.map(x => x.id) }), 0, 'an old "not now" changes nothing either');
  assert.equal((await attach(a, await a.localOnly('offer', { declined: true }))).ok, true); assert.deepEqual(values(w.server.st('A').saved), [358]); a.stop(); b.stop();
});

test('an offline "yes" loses nothing, and the same rows go through on a retry', async () => {
  const w = world(); let r = await w.enter(null); await r.localOnly('keep', { entity: post(1) }); r.stop();
  r = await w.enter('A'); w.server.down = true;
  const first = await attach(r, await r.localOnly('offer'));
  assert.equal(first.ok, false); assert.equal((await r.localOnly('list')).length, 1, 'waiting in the account\'s own recovery record');
  w.server.down = false;
  assert.equal((await attach(r, [], first.ids)).ok, true); assert.deepEqual(w.server.st('A').saved.map(x => x.ref), ['1']); assert.deepEqual(await r.localOnly('list'), []); r.stop();
});

test('without the explicit yes nothing is adopted; a full or damaged store says so and changes nothing', async () => {
  const w = world(); let r = await w.enter(null); await r.localOnly('keep', { entity: post(1) }); const before = w.storage.getItem(GUEST_RECORD);
  w.storage.full = true; assert.deepEqual(await r.localOnly('keep', { entity: post(2) }), { ok: false, issue: 'quota' }); w.storage.full = false;
  assert.equal(w.storage.getItem(GUEST_RECORD), before); r.stop();
  r = await w.enter('A'); const rows = await r.localOnly('offer');
  assert.deepEqual(await r.localOnly('adopt', { ids: rows.map(x => x.id) }), []); assert.deepEqual(await r.localOnly('keep', { entity: post(3) }), { ok: false, issue: 'invalid' }); r.stop();
  w.storage.setItem(GUEST_RECORD, '{broken'); r = await w.enter(null);
  assert.deepEqual(await r.localOnly('keep', { entity: post(4) }), { ok: false, issue: 'corrupt_state' }); assert.equal(w.storage.getItem(GUEST_RECORD), '{broken'); r.stop();
});

test('every message is plain Hebrew, and a device-only item is never called saved in the account', () => {
  for (const r of [{ ok: true }, { issue: 'limit' }, { issue: 'quota' }, { issue: 'blocked' }, { issue: 'corrupt_state' }, undefined]) {
    const text = guestKeepNotice(r); assert.match(text, /[א-ת]/); assert.doesNotMatch(text, /[a-z_]{3,}/i);
  }
  assert.match(guestKeepNotice({ ok: true }), /במכשיר הזה בלבד/);
});

test('the frame stays as light: the question lives behind the existing signed-in slot and runs only when a guest record exists', () => {
  const slot = readFileSync(new URL('../src/components/experience2029/AccountLinkOffer2029.jsx', import.meta.url), 'utf8');
  assert.match(slot, /user\?\.id && guestRecord \? <GuestKeepOffer2029/);
  const frame = readFileSync(new URL('../src/components/experience2029/SystemFrame2029.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(frame, /GuestKeepOffer2029/); assert.match(frame, /const AccountLinkOffer2029 = React\.lazy\(/);
});
