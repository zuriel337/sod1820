// Recovery of device-local research items that the server never confirmed.
// Loaded on demand only (dynamic import): never part of the always-loaded graph.
//
// Rules (ZURIEL 23.11.2026): never delete, overwrite or auto-sync an unverified item.
//  - hydrate() calls preserve() BEFORE the cloud snapshot replaces local state; if preserving fails, hydrate fails closed.
//  - the record is principal-scoped (key carries the principal) and is only ever read back for that principal.
//  - an item leaves the record only when it is present in the confirmed state (cloud + queued ops), i.e. nothing is lost.
//  - syncing is an explicit, caller-confirmed commit of ordinary item_upsert ops through the one journal.
import { applyResearchOps, entityIdentity, entityRef, makeResearchOp, principalStateKey } from './researchSyncState.js';
import { entityForList, sameItem } from './itemIdentity2029.js';

const BUCKETS = [['library', 'saved'], ['cart', 'cart'], ['pinned', 'pinned']], FIELD = Object.fromEntries(BUCKETS);
const recordKey = key => `${key}:localonly`;
const rowsOf = s => BUCKETS.flatMap(([bucket, field]) => (s?.[field] || []).filter(e => entityIdentity(e)).map(entity => ({ bucket, entity })));
export const rowId = r => `${r.bucket}|${entityIdentity(r.entity)}`;
// One rule with the account's lists (sameItem): a finding is held only by itself, and another method of the same expression takes a row of its own.
function heldBy(rows) {
  const all = [], byId = new Map(), names = new Set(), nameOf = r => r.entity.metadata?.findingId && `${r.bucket}|${r.entity.metadata.findingId}`;
  const add = r => { all.push(r); byId.set(rowId(r), r); if (nameOf(r)) names.add(nameOf(r)); return r; };
  rows.forEach(add);
  return { rows: all, has: r => names.has(nameOf(r)) || (byId.has(rowId(r)) && sameItem(byId.get(rowId(r)).entity, r.entity)),
    put: r => add(byId.has(rowId(r)) || names.has(nameOf(r)) ? { ...r, entity: entityForList(all.filter(x => x.bucket === r.bucket).map(x => x.entity), r.entity) } : r) };
}

// Collections, journeys and history have no item_upsert recovery path. They are only PRESERVED (never deleted, never auto-synced),
// by id, so a hydrate that replaces them with the account state cannot lose them. Restoring them is a separate, explicit step.
const EXTRA = ['collections', 'journeys', 'history'];
const idOf = x => String(x?.id ?? x?.root ?? '');

function readFull(storage, key, principal) {
  const raw = storage?.getItem(recordKey(key));
  if (raw == null) return { items: [], extras: {} };
  const record = JSON.parse(raw);
  if (record?.principal !== principal || !Array.isArray(record.items)) throw new Error('RESEARCH_LOCALONLY_INVALID');
  return { items: record.items, extras: record.extras && typeof record.extras === 'object' ? record.extras : {} };
}
const readRecord = (storage, key, principal) => readFull(storage, key, principal).items;

// local: state before hydration. after: state that will replace it (cloud + queued ops).
export function preserve({ storage, key, principal, local, after }) {
  if (!storage) throw new Error('RESEARCH_STORAGE_UNAVAILABLE');
  const confirmed = heldBy(rowsOf(after)), waiting = heldBy([]), merged = waiting.rows;
  for (const row of [...readRecord(storage, key, principal), ...rowsOf(local)]) if (!confirmed.has(row) && !waiting.has(row)) waiting.put(row);
  const extras = {};
  const prior = readFull(storage, key, principal).extras;
  for (const f of EXTRA) {
    const have = new Set((after?.[f] || []).map(idOf));
    const m = new Map();
    for (const x of [...(prior[f] || []), ...(local?.[f] || [])]) {
      const id = idOf(x);
      if (id && !have.has(id) && !m.has(id)) m.set(id, x);
    }
    if (m.size) extras[f] = [...m.values()];
  }
  const extraCount = Object.values(extras).reduce((n, a) => n + a.length, 0);
  if (!merged.length && !extraCount && storage.getItem(recordKey(key)) == null) return 0;
  storage.setItem(recordKey(key), JSON.stringify({ principal, items: merged, extras, at: Date.now() }));
  return merged.length;
}

// An item that was added before the account was read was given its row against this device only. Before such a batch is applied to the account's lists
// and sent, each added item takes the row the ONE rule gives it THERE: the same finding joins the row the account holds, and another method of an
// expression the account holds stands beside it and never writes over it. What the queue says later about that item (taking it back, its collection)
// follows it to its row. A batch that was already sent is known to the server by its exact words, so it stays as it is. Nothing is changed in place.
export function place(cloud, queue, sent = null) {
  let lists = applyResearchOps(cloud, []);
  const moved = new Map(), at = (bucket, type, ref) => `${bucket}|${JSON.stringify([type, ref])}`;
  return queue.map(batch => {
    if (batch.batch_id === sent) { lists = applyResearchOps(lists, batch.ops); return batch; }
    let changed = false;
    const ops = batch.ops.map(op => {
      let next = op;
      if (op?.kind === 'item_upsert') {
        const entity = entityForList(lists[FIELD[op.bucket]], op.entity);
        if (entity === op.entity) moved.delete(rowId(op)); else { moved.set(rowId(op), entity); next = { ...op, entity }; }
      } else if (op?.kind === 'item_delete' || op?.kind === 'collection_assign') {
        const to = moved.get(at(op.bucket || 'library', op.entity_type, op.entity_ref));
        if (to) next = { ...op, entity_type: to.type, entity_ref: entityRef(to) };
      }
      lists = applyResearchOps(lists, [next]);
      if (next !== op) changed = true;
      return next;
    });
    return changed ? { ...batch, ops } : batch;
  });
}
// The account has just been read: what waited is placed in its lists, what this device holds beyond them is set aside, and the placed queue goes back to the runtime.
export function arrive({ cloud, queue, sent, current, ...device }) {
  const placed = place(cloud, queue, sent);
  if ([...BUCKETS.map(([, field]) => field), ...EXTRA].some(field => current?.[field]?.length)) preserve({ ...device, local: current, after: applyResearchOps(cloud, placed.flatMap(batch => batch.ops)) });
  return placed;
}

// Items the device holds that the account does not (compared with what is confirmed/queued right now).
export function list({ storage, key, principal, current }) {
  const present = heldBy(rowsOf(current));
  return readRecord(storage, key, principal).filter(row => !present.has(row))
    .map(row => ({ id: rowId(row), bucket: row.bucket, entity: row.entity, inAccount: false }));
}

export function opsFor({ storage, key, principal, current, ids }) {
  const wanted = Array.isArray(ids) ? new Set(ids) : null, there = heldBy(rowsOf(current));
  return list({ storage, key, principal, current }).filter(row => !wanted || wanted.has(row.id))
    .map(row => { const { bucket, entity } = there.put(plain(row)); return makeResearchOp('item_upsert', { bucket, entity }); });
}

// Explicit, caller-confirmed sync: ordinary item_upsert ops through the one journal (commit), in batches of at most 100.
// Nothing is sent unless the runtime is live and the caller passed confirm:true.
function confirm({ ids, commit, live, confirm: confirmed, ...ctx }) {
  if (!live || confirmed !== true) return 0;
  const ops = opsFor({ ...ctx, ids });
  for (let i = 0; i < ops.length; i += 100) if (!commit(ops.slice(i, i + 100))) return i;
  return ops.length;
}
// Read-only view of preserved collections/journeys/history that the account state does not hold.
export function extras({ storage, key, principal, current }) {
  const out = {};
  const kept = readFull(storage, key, principal).extras;
  for (const f of EXTRA) {
    const have = new Set((current?.[f] || []).map(idOf));
    const rows = (kept[f] || []).filter(x => !have.has(idOf(x)));
    if (rows.length) out[f] = rows;
  }
  return out;
}
// The only operations the runtime hands out.
// Journals of ONE principal that no live tab owns and that hold ONLY passive operations (history_add / context_set).
// Their recent history is archived before removal (bounded to the last 100 entries); older passive
// history may be discarded only on an explicit reclaim. Never mistake these for confirmed cloud writes.
// (saves, cart, pins, collections, journeys, history_clear, an in-flight batch, a conflict copy, another principal) is never touched.
const PASSIVE_KINDS = new Set(['history_add', 'context_set']);
const STALE_MS = 10 * 60 * 1000;
function passiveJournals({ storage, key, principal, now = Date.now() }) {
  const out = [];
  for (let i = 0; i < storage.length; i += 1) {
    const name = storage.key(i);
    if (!name?.startsWith(`${key}:pending:`) || name.includes(':conflict:')) continue;
    let record;
    try { record = JSON.parse(storage.getItem(name)); } catch { continue; }
    if (record?.principal !== principal || !Array.isArray(record.queue) || record.inflight) continue;
    const owner = record.owner;
    // A journal with NO owner was written by the oldest runtime, which created one on every page load and never removed it. No current runtime writes an
    // ownerless journal, so it is abandoned; it is still removed only on an explicit, confirmed reclaim, only when it holds nothing but navigation history/Context.
    const ownerless = !owner || typeof owner !== 'object';
    if (!ownerless && owner.released !== true && !(Number.isFinite(owner.at) && now - owner.at > STALE_MS)) continue;
    if (!record.queue.every(batch => Array.isArray(batch?.ops) && batch.ops.every(op => PASSIVE_KINDS.has(op?.kind)))) continue;
    const raw = storage.getItem(name);
    if (raw == null || JSON.stringify(record) !== raw) continue;
    out.push({ name, raw, bytes: name.length + raw.length, at: !ownerless && Number.isFinite(owner.at) ? owner.at : 0, record });
  }
  return out;
}
// Read-only unless confirm === true. Returns { count, bytes } of what is (or was) removable.
// Before anything is removed, the history entries the journals hold (newest 100, by id) are archived in the recovery record
// (extras.history, readable through the 'extras' op), because the state key does not hold earlier launches' history. If the archive write
// fails on a full device, the OLDEST journal is dropped to make room (its entries are the oldest, beyond the history window) and the write is retried.
export function reclaim({ storage, key, principal, confirm: confirmed, now }) {
  if (!storage) return { count: 0, bytes: 0, archived: 0 };
  const rows = passiveJournals({ storage, key, principal, now });
  const bytes = rows.reduce((n, r) => n + r.bytes, 0);
  if (confirmed !== true || !rows.length) return { count: rows.length, bytes, archived: 0 };
  rows.sort((x, y) => x.at - y.at);
  const seen = new Map();
  for (const r of rows) for (const batch of r.record.queue) for (const op of batch.ops) {
    const id = op.kind === 'history_add' ? idOf(op.entity) : '';
    if (id) { seen.delete(id); seen.set(id, op.entity); }
  }
  const prior = readFull(storage, key, principal);
  const merged = new Map();
  for (const x of [...(prior.extras.history || []), ...seen.values()]) { const id = idOf(x); if (id) { merged.delete(id); merged.set(id, x); } }
  const history = [...merged.values()].slice(-100);
  const extras = { ...prior.extras, history };
  const write = () => storage.setItem(recordKey(key), JSON.stringify({ principal, items: prior.items, extras, at: Date.now() }));
  let removed = 0, freedBytes = 0;
  const queue = [...rows];
  // A full origin cannot allocate even a recovery record. The user explicitly requested
  // removal of passive history, not account saves: trim oldest eligible passive journals
  // first, and preserve the most recent 100 history entries once storage permits writing.
  for (;;) {
    try { write(); break; } catch (error) {
      const oldest = queue.shift();
      if (!oldest) return { count: removed, bytes: freedBytes, archived: 0, error: String(error?.name || 'write_failed') };
      // A different tab may have revived or rewritten a lease after the dry run.
      // Never delete its new version, even if it occupies the same key.
      if (storage.getItem(oldest.name) !== oldest.raw) continue;
      storage.removeItem(oldest.name);
      removed += 1; freedBytes += oldest.bytes;
    }
  }
  for (const r of queue) {
    if (storage.getItem(r.name) !== r.raw) continue;
    storage.removeItem(r.name);
    removed += 1; freedBytes += r.bytes;
  }
  return { count: removed, bytes: freedBytes, archived: history.length };
}
// What a guest chose to keep, and how it reaches an account (package 8). The same recovery record, under the browser's own 'guest' principal: no second store.
//  - keep: an explicit click of a guest. Nothing is sent anywhere.
//  - offer: the rows ONE account may be asked about. Showing the question binds them to that account, so another account on this device never sees them.
//  - adopt: that account said yes to exactly these rows, as they were shown. If one of them is no longer there word for word, or was answered since, nothing moves and the question is asked again.
//    They move into its OWN recovery record (written first, removed from the guest record after), and confirm() sends them as usual.
//  - decline: they stay on the device, bound to the account that was asked, and are never asked about again on their own.
const GUEST = 'guest', GUEST_LIMIT = 100;
const guestKey = principalStateKey(GUEST);
const readGuest = storage => readFull(storage, guestKey, GUEST);
const writeRecord = (storage, key, principal, items, extras) => storage.setItem(recordKey(key), JSON.stringify({ principal, items, extras, at: Date.now() }));
const plain = row => ({ bucket: row.bucket, entity: row.entity });
// What a person answers about: the row itself, word for word. Its address alone is not enough, because an expression that was declined in one method and
// kept again in another is two rows with one address. What the account already answered about the row is a part of it too: a "not now" said in another
// window makes a question that was drawn before it an old question. Only a question that showed the row as declined may return it.
const wishId = row => `${rowId(row)}|${row.declined ? 'declined' : 'open'}|${JSON.stringify(row.entity)}`;

export function keep({ storage, principal, bucket = 'library', entity }) {
  if (principal !== GUEST || !entityIdentity(entity) || !BUCKETS.some(([b]) => b === bucket)) return { ok: false, issue: 'invalid' };
  if (!storage) return { ok: false, issue: 'blocked' };
  let record;
  try { record = readGuest(storage); } catch { return { ok: false, issue: 'corrupt_state' }; }
  // A row an account was asked about belongs to that account: the guest's item is compared with the guest's own rows only, and replaces only one of them.
  const own = record.items.filter(r => !r.asked), row = heldBy(own).put({ bucket, entity }), id = rowId(row);
  const mine = own.filter(r => rowId(r) !== id);
  if (mine.length >= GUEST_LIMIT) return { ok: false, issue: 'limit' };
  try { writeRecord(storage, guestKey, GUEST, [...record.items.filter(r => r.asked || rowId(r) !== id), row], record.extras); }
  catch (error) { return { ok: false, issue: /quota/i.test(String(error?.name || error?.message)) ? 'quota' : 'blocked' }; }
  return { ok: true, first: !mine.length, count: mine.length + 1 };
}
export const kept = ({ storage, principal }) => principal === GUEST ? readGuest(storage).items.filter(r => !r.asked).map(row => ({ id: rowId(row), ...plain(row) })) : [];

const isMine = principal => r => !r.asked || r.asked === principal;
export function offer({ storage, principal, current, declined = false }) {
  if (!principal || principal === GUEST) return [];
  const record = readGuest(storage), fresh = record.items.filter(r => !r.asked);
  // Showing the question binds what the guest kept to this account. A finding this account was asked about before and that was kept again is one row: the new wish.
  const again = r => r.asked === principal && fresh.some(f => f.bucket === r.bucket && sameItem(f.entity, r.entity));
  const items = fresh.length ? record.items.filter(r => !again(r)).map(r => r.asked ? r : { ...r, asked: principal }) : record.items;
  if (fresh.length) writeRecord(storage, guestKey, GUEST, items, record.extras);
  const rows = items.filter(r => r.asked === principal && (declined || !r.declined)), present = heldBy(rowsOf(current));
  return rows.map(row => ({ id: wishId(row), ...plain(row), inAccount: present.has(row) }));
}
export function decline({ storage, principal, ids }) {
  if (!principal || principal === GUEST) return 0;
  const record = readGuest(storage), shown = Array.isArray(ids) ? new Set(ids) : null, rows = record.items.filter(r => shown ? r.asked === principal && shown.has(wishId(r)) : isMine(principal)(r));
  if (rows.length) writeRecord(storage, guestKey, GUEST, record.items.map(r => rows.includes(r) ? { ...r, asked: principal, declined: true } : r), record.extras);
  return rows.length;
}
export function adopt({ storage, key, principal, ids, confirm: confirmed }) {
  if (!principal || principal === GUEST || confirmed !== true || !Array.isArray(ids)) return [];
  const record = readGuest(storage), wanted = new Set(ids), rows = record.items.filter(r => r.asked === principal && wanted.has(wishId(r)));
  if (!rows.length || rows.length !== wanted.size) return [];
  const own = readFull(storage, key, principal), mine = heldBy(own.items);
  const moved = rows.map(row => rowId(mine.has(row) ? mine.rows.find(r => r.bucket === row.bucket && sameItem(r.entity, row.entity)) : mine.put(plain(row))));
  writeRecord(storage, key, principal, mine.rows, own.extras);
  const rest = record.items.filter(r => !rows.includes(r));
  if (rest.length || Object.keys(record.extras).length) writeRecord(storage, guestKey, GUEST, rest, record.extras);
  else storage.removeItem(recordKey(guestKey));
  return moved;
}
// After the server's receipt only: a row the account now holds leaves the recovery record, so deleting it later in the account does not bring it back.
export function settle({ storage, key, principal, current, ids, live }) {
  if (!live || !Array.isArray(ids)) return 0;
  const present = heldBy(rowsOf(current)), wanted = new Set(ids), own = readFull(storage, key, principal);
  const items = own.items.filter(r => !(wanted.has(rowId(r)) && present.has(r)));
  if (items.length !== own.items.length) writeRecord(storage, key, principal, items, own.extras);
  return own.items.length - items.length;
}
// The only operations the runtime hands out.
export const api = { list, confirm, extras, reclaim, keep, kept, offer, decline, adopt, settle };
