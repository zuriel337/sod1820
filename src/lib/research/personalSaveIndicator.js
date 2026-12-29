import { useState } from 'react';
import { SYNC_FAILURE_STATUSES, isCloudConfirmed, saveFailureNotice } from './personalSaveDecision.js';
import { entityIdentity } from './researchSyncState.js';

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

/** `same` lets a caller recognise its item in the research by more than the identity (a finding kept under an older address). */
export function useResearchAdd2029({ research, entity, owner = null, same = null }) {
  const [tried, setTried] = useState(null);
  const identity = entity ? entityIdentity(entity) : "";
  const inResearch = Boolean(identity) && (research?.cart || []).some(same || (row => entityIdentity(row) === identity));
  // An attempt belongs to one item and one account. Another item, or another account, starts without a sentence.
  const attempt = tried && tried.identity === identity && tried.owner === owner ? tried.state : "idle";
  const { syncStatus, syncPending = 0, syncAwaitingAction = false, storageIssue = null } = research || {};
  const phase = attempt === "idle" ? "idle" : saveIndicatorPhase({ saved: inResearch, syncStatus, syncPending, syncAwaitingAction, attempt });
  const failed = phase === "failed";
  const add = () => {
    // Already on this device and not confirmed: the queue it waits in is sent again. Nothing is added twice.
    const started = failed && inResearch ? (Promise.resolve(research.retryResearchSync?.()).catch(() => false), true) : research?.addToResearch?.(entity) === true;
    setTried({ identity, owner, state: started ? "saving" : "failed" });
    return started;
  };
  return { inResearch, phase, failed, add, notice: researchAddNotice({ phase, syncStatus, storageIssue, syncPending }) };
}
