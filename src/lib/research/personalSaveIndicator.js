import { useState } from 'react';
import { SYNC_FAILURE_STATUSES, isCloudConfirmed, saveFailureNotice } from './personalSaveDecision.js';
import { entityIdentity, entityRef } from './researchSyncState.js';
import { entityForList, sameItem } from './itemIdentity2029.js';

// The ONE visible save indicator (idle -> saving -> confirmed | failed with a retry). Kept out of personalSaveDecision.js on purpose: that file is imported by the
// research runtime that every page loads, and this one is only needed where a save control is on screen (the shell budget, Speed Law).
//
// Success is only ever 'confirmed', and that is only the server's receipt (a synced runtime with an empty queue); a local commit, a queued batch or a request in
// flight is 'saving' at best. `attempt` is this control's own click: 'idle' | 'saving' | 'failed'.
export function saveIndicatorPhase({ saved, syncStatus, syncPending = 0, syncAwaitingAction = false, attempt = 'idle' }) {
  if (saved && isCloudConfirmed({ syncStatus, syncPending })) return 'confirmed';
  if (SYNC_FAILURE_STATUSES.includes(syncStatus) && (saved || attempt !== 'idle')) return 'failed';
  if (attempt === 'failed') return 'failed';
  if (attempt === 'saving') return 'saving';
  if (saved && (['syncing', 'loading', 'resolving'].includes(syncStatus) || (syncStatus === 'pending' && !syncAwaitingAction))) return 'saving';
  return 'idle';
}

// A conflict (the server holds a newer revision) may be re-applied on top of it with one explicit click only when the waiting queue merely ADDS (upserts keyed by
// identity): it cannot delete or overwrite what the account gained meanwhile. The disputed batch is preserved by the existing resolveConflict before anything is re-sent.
export const ADDITIVE_OP_KINDS = Object.freeze(['item_upsert', 'history_add', 'context_set', 'collection_add', 'journey_add']);
export function conflictReapplySafe(pending) {
  const batches = [...(pending?.queue || []), ...(pending?.inflight ? [pending.inflight] : [])];
  return batches.length > 0 && batches.every(b => Array.isArray(b?.ops) && b.ops.every(op => ADDITIVE_OP_KINDS.includes(op?.kind)));
}

// The truthful reason a save is not confirmed. A conflict and a plain server failure get their own text (and the one action that fixes a conflict);
// everything else is the existing saveFailureNotice (full store with its reclaim, blocked, corrupt, ...).
export function indicatorFailureNotice({ syncStatus, storageIssue = null, reclaimablePassiveJournals = 0, syncPending = 0, conflictReapplyOffered = false } = {}) {
  const base = { syncStatus, storageIssue, reclaimablePassiveJournals, syncPending };
  if (storageIssue) return saveFailureNotice(base);
  const code = ` (קוד: ${syncStatus})`;
  if (syncStatus === 'conflict') {
    return conflictReapplyOffered
      ? { action: 'resolve', text: `השרת מחזיק גרסה חדשה יותר של המחקר מזו שבמכשיר (עדכון ממכשיר או מלשונית אחרת), ולכן השמירה עוד לא אושרה. הפריט נשמר במכשיר ולא נמחק דבר. אפשר לצרף אותו לגרסה העדכנית (עותק של הגרסה השנויה במחלוקת נשמר).${code}` }
      : { action: null, text: `השרת מחזיק גרסה חדשה יותר של המחקר מזו שבמכשיר, ובתור ממתינה גם פעולת מחיקה, ולכן היא לא תוחל אוטומטית. הפריט נשמר במכשיר ולא נמחק דבר.${code}` };
  }
  if (syncStatus === 'error') return { action: null, text: `השרת לא אישר את השמירה (אין חיבור, או שהשרת לא ענה). הפריט נשמר במכשיר ולא נמחק; אפשר ללחוץ שוב כדי לנסות.${code}` };
  return saveFailureNotice(base);
}

// A guest's click keeps the item on this device only. The text never says "saved": that word belongs to the server's receipt.
export function guestKeepNotice({ ok, issue } = {}) {
  if (ok) return 'נשמר במכשיר הזה בלבד. אחרי הכניסה לחשבון נשאל אם לצרף אותו.';
  if (issue === 'limit') return 'אפשר להחזיק במכשיר עד 100 פריטים. היכנסו לחשבון כדי לצרף אותם ולהמשיך לשמור.';
  if (issue === 'quota') return 'האחסון של הדפדפן מלא, ולכן הפריט לא נשמר. היכנסו לחשבון ולחצו שוב על שמירה.';
  if (issue === 'blocked') return 'הדפדפן חוסם שמירה במכשיר, ולכן הפריט לא נשמר. היכנסו לחשבון ולחצו שוב על שמירה.';
  return 'הפריט לא נשמר במכשיר. היכנסו לחשבון ולחצו שוב על שמירה.';
}

// "Added to the research" is the server's word, exactly like "saved" (usePersonalSave2029.js; the save finding of the plan, foundation 14).
// The provider's boolean says only that this device accepted the action. So one place turns a click into one of three sentences: waiting for the server,
// in the research, or the real reason it is not there. It adds no request, no store and no retry of its own: the runtime and its queue stay the only owner.
export function researchAddNotice({ phase, syncStatus, storageIssue = null, syncPending = 0 }) {
  if (phase === "confirmed") return "נוסף למחקר בחשבון ✓";
  if (phase === "failed") return indicatorFailureNotice({ syncStatus, storageIssue, syncPending }).text;
  if (phase === "saving") return syncStatus === "local_only" ? "נוסף במכשיר הזה בלבד." : "ממתין לאישור מהשרת…";
  return "";
}

// The words beside a save button of a list (the writer's page). Empty before a click and once the server confirmed: the button itself then says "saved".
export function listSaveNotice({ phase, syncStatus, storageIssue = null, syncPending = 0 }) {
  if (phase === "failed") return indicatorFailureNotice({ syncStatus, storageIssue, syncPending }).text;
  if (phase === "saving") return syncStatus === "local_only" ? "נשמר במכשיר הזה בלבד." : "ממתין לאישור מהשרת…";
  return "";
}

// The row id of an item is "<type>:<ref>" (entity.js). A screen that holds only the row id still means the same item, so both spellings are one key.
export function itemKey(item) {
  const type = String(item?.type || "").trim(), ref = entityRef(item);
  return type && ref ? JSON.stringify([type, ref.startsWith(`${type}:`) ? ref.slice(type.length + 1) : ref]) : "";
}

// A window opened from a row of the personal area is addressed by the row's own id. That row already says what the item is: its reference, its words and its own page.
// Saving it again keeps all of them. A row this very window once wrote from a row id carries the type twice, and the area itself as its page: both are put right here.
export function knownItem(target, research) {
  const type = String(target?.type || "").trim(), id = entityRef(target);
  const row = ["saved", "cart", "pinned", "history"].flatMap(list => research?.[list] || []).find(one => one?.type === type && one.id === id);
  if (!row) return null;
  const own = String(row.ref ?? row.id), frame = row.metadata?.source === "system-frame-2029";
  const ref = own.startsWith(`${type}:`) && (row.ref == null || frame) ? own.slice(type.length + 1) : own;
  return { id: `${type}:${ref}`, type, title: row.title, ref, link: frame && /^\/2029\/me(\/|$)/.test(row.link || "") ? null : row.link ?? null, metadata: row.metadata || {} };
}

const LISTS = { library: "saved", cart: "cart" };
// What the account knows about ONE item in ONE list ('library' | 'cart'). The runtime counts its whole queue; a press is about one item, and two presses can wait at once.
//   held      - in the list as this device shows it
//   waiting   - its own add is still in the queue the server has not confirmed
//   confirmed - the account was read (or answered) and nothing of this item waits
//   shown     - may carry the mark: confirmed, or remembered from an earlier visit while no other journal of this account waits
// `status` / `pending` are the runtime's words as they apply to this item. It reads the existing queue only: no request and no store.
export function itemReceipt(research, bucket, same) {
  const { syncStatus, syncPending = 0, recoveryJournals } = research || {};
  const row = (research?.[LISTS[bucket]] || []).find(same) || null, held = Boolean(row);
  let queue = null;
  if (held && syncPending > 0) try { queue = research.exportPendingResearch?.() || null; } catch { /* the whole count decides */ }
  const named = Boolean(queue?.queue?.some(batch => batch.ops?.some(op => op?.kind === "item_upsert" && op.bucket === bucket && same(op.entity))));
  const waiting = held && syncPending > 0 && (queue ? named : true);
  const confirmed = held && !waiting && (isCloudConfirmed({ syncStatus, syncPending }) || queue?.cloudReady === true);
  return { row, held, waiting, named, confirmed, shown: confirmed || (held && !waiting && !recoveryJournals?.length),
    ...(confirmed ? { status: "synced", pending: 0 } : { status: syncStatus, pending: syncPending }) };
}

// One press after a failure sends what already waits in the ONE queue. A conflict goes the runtime's own way, and only when the queue merely adds.
export function sendWaiting(research) {
  const run = () => research?.syncStatus !== "conflict" ? research?.retryResearchSync?.()
    : conflictReapplySafe(research.exportPendingResearch?.()) ? research.resolveResearchSyncConflict?.({ confirm: true, action: "reapply" }) : false;
  try { void Promise.resolve(run()).catch(() => {}); } catch { /* the runtime's status says why */ }
}

const UNSENT = "עוד לא אושר בחשבון. לחצו שוב כדי לשלוח.";
/** One press of one item into one list, `cart` (the research) or `library` (saved). `same` lets a caller recognise its item by more than the identity
    (a finding kept under an older address); `send` lets the caller's own admission start the action. */
export function useResearchAdd2029({ research, entity, owner = null, same = null, bucket = "cart", send = null }) {
  const [tried, setTried] = useState(null);
  const identity = entity ? entityIdentity(entity) : "";
  const receipt = itemReceipt(identity ? research : null, bucket, same || (row => sameItem(row, entity)));
  // An attempt belongs to one item and one account. Another item, or another account, starts without a sentence.
  const attempt = tried && tried.identity === identity && tried.owner === owner ? tried.state : "idle";
  const { syncAwaitingAction = false, storageIssue = null } = research || {}, { status: syncStatus, pending: syncPending } = receipt;
  // An item that waits says so also after its window was closed and opened, or the page was loaded again: the queue remembers, not the press.
  const speaks = attempt !== "idle" || receipt.named;
  const now = speaks ? saveIndicatorPhase({ saved: receipt.held, syncStatus, syncPending, syncAwaitingAction, attempt }) : "idle";
  const unsent = receipt.named && !SYNC_FAILURE_STATUSES.includes(syncStatus) && (syncAwaitingAction || syncStatus === "local_only");
  const phase = unsent ? "unsent" : now, failed = phase === "failed" || unsent;
  const add = () => {
    let started = true;
    if (receipt.waiting) { if (failed || attempt === "idle") sendWaiting(research); }   // it is in the queue already: sent again, never added twice
    else if (!receipt.confirmed) {
      // A row this device remembers keeps its own words and metadata, and another method of the same expression stands beside it.
      const { row } = receipt, item = row || entityForList(research?.[bucket === "library" ? "saved" : bucket], entity);
      started = (send && !row ? send(item) : bucket === "library" ? research?.saveItem?.(item) : research?.addToResearch?.(item)) === true;
      // The runtime stops its queue after a failure. This press is the person's word to go on, so the new item does not need a second one.
      if (started && ["error", "conflict"].includes(research?.syncStatus)) sendWaiting(research);
    }
    setTried({ identity, owner, state: started ? "saving" : "failed" });
    return started;
  };
  const words = { phase, syncStatus, storageIssue, syncPending };
  const notice = unsent ? UNSENT
    : failed && syncStatus === "conflict" ? indicatorFailureNotice({ ...words, conflictReapplyOffered: conflictReapplySafe(research?.exportPendingResearch?.()) }).text
    : (bucket === "library" ? listSaveNotice : researchAddNotice)(words);
  return { inResearch: receipt.shown, confirmed: receipt.confirmed, phase, failed, add, notice };
}
