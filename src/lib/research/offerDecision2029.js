// ONE decision for every proactive offer of the palace (337, 25.12.2026): to keep a finding, to open a place of one's own, to take part in the community
// (and, later, a guide's offer). Each candidate keeps its own card and its own rules of eligibility; this is the single place that says "not now".
// It extends softOffer2029.js and reads the same memory of the visitor's own answers in this browser: no server, no new store, no model, no token.
// Loaded only when an offer is about to be shown, so it adds nothing to the entry.
import {
  SOFT_OFFER_DAY as DAY, SOFT_OFFER_KEY as KEY, SOFT_OFFER_REST as REST, SOFT_OFFER_SHOWN as SHOWN,
  pageIsBusy, readSoftOffer as read, softOfferDismissed, softOfferLocal as local, softOfferSession as session,
} from "./softOffer2029.js";

export const OFFER_GAP_MS = DAY;              // two different offers are never closer than this
export const OFFER_QUIET_MS = 4500;           // no pointer, key, wheel, touch or scroll for this long before a card opens
export const OFFER_WAIT_MS = 20000;           // a visitor who stays busy this long is not asked at all this time
export const WEARY_AFTER = 3;                 // this many "not now" answers within a week silence every offer for a week
const WEEK = 7 * DAY, TAKEN_KEPT = 20, BACKOFF_MAX = 4;

// Why an offer may not open now ("ok" when it may). Pure over the visitor's own memory; the order is the order of precedence.
export function decideOffer(kind, { place = null } = {}, { now = Date.now(), store = local(), tab = session() } = {}) {
  if (!Object.hasOwn(REST, kind)) return "unknown";
  const memory = read(store);
  if (memory.off === true) return "off";                                        // "no more offers": final, for every kind
  if (Number(memory[kind] || 0) > now) return "rest";                            // this kind rests after its own answer
  try { if (tab?.getItem(SHOWN) === "1") return "visit"; } catch { return "visit"; }   // one offer per visit, whatever its kind; no memory, no offer
  const later = (Array.isArray(memory.later) ? memory.later : []).map(Number).filter(at => at > now - WEEK && at <= now);
  const lastLater = Math.max(0, ...later);
  if (later.length >= WEARY_AFTER && now < lastLater + WEEK) return "weary";     // asked and declined again and again: quiet for a week
  if (now < lastLater + DAY) return "rested";                                    // any "not now" quiets every kind for a day
  const last = Array.isArray(memory.last) ? memory.last : [];
  if (last[0] && last[0] !== kind && now - Number(last[1] || 0) < OFFER_GAP_MS) return "gap";   // a different offer was shown within the gap   // a different offer was shown within the gap
  if (kind === "participate" && place !== null && Array.isArray(memory.took) && memory.took.includes(String(place))) return "taken";   // already invited here and accepted
  return "ok";
}

// Pause and quiet: the research comes first. Input seen from the moment this part is loaded counts; a chosen finding or an open draft is covered by pageIsBusy.
let lastInput = 0;
if (typeof document !== "undefined") {
  const mark = () => { lastInput = Date.now(); };
  for (const type of ["pointerdown", "keydown", "wheel", "touchstart", "scroll"]) document.addEventListener(type, mark, { capture: true, passive: true });
}
const quiet = (ms, wait) => new Promise(resolve => {
  const since = Date.now(), tick = () => {
    if (Date.now() - lastInput >= ms) resolve(true);
    else if (Date.now() - since >= wait) resolve(false);
    else setTimeout(tick, 250);
  };
  tick();
});

function remember(patch, store = local()) { try { store?.setItem(KEY, JSON.stringify({ ...read(store), ...patch })); } catch { /* optional hint */ } }

// The one question every candidate asks right before its card opens. True means this offer's turn has come: the visit's slot and the gap are taken.
// "immediate": the card answers the visitor's own click (the account card after a second kept item), so it needs no pause.
export async function claimOffer(kind, { place = null, immediate = false, env = {} } = {}) {
  if (decideOffer(kind, { place }, env) !== "ok") return false;
  if (!immediate && !(await quiet(env.quietMs ?? OFFER_QUIET_MS, env.waitMs ?? OFFER_WAIT_MS))) return false;
  if ((!immediate && pageIsBusy()) || decideOffer(kind, { place }, env) !== "ok") return false;
  try { (env.tab ?? session())?.setItem(SHOWN, "1"); } catch { return false; }
  remember({ last: [kind, env.now ?? Date.now()] }, env.store ?? local());
  return true;
}

// "Not now" / "no more offers": the kind's own rest doubles with each consecutive answer of the same kind (at most four times), and the answer is counted for every kind.
export function offerDismissed(kind, { forever = false, now = Date.now(), store = local() } = {}) {
  if (!Object.hasOwn(REST, kind)) return;
  softOfferDismissed(kind, { forever, now, store });
  const memory = read(store), n = Math.min(Number(memory.n?.[kind] || 0) + 1, BACKOFF_MAX);
  remember({
    n: { ...memory.n, [kind]: n }, [kind]: now + REST[kind] * 2 ** (n - 1),
    later: [...(Array.isArray(memory.later) ? memory.later : []).map(Number).filter(at => at > now - WEEK), now].slice(-8),
  }, store);
}

// Accepted: the count of answers starts over; taking part rests for a month and is not offered again on the same place.
export function offerAccepted(kind, { place = null, now = Date.now(), store = local() } = {}) {
  if (!Object.hasOwn(REST, kind)) return;
  const memory = read(store), patch = { n: { ...memory.n, [kind]: 0 } };
  if (kind === "participate") {
    patch.participate = now + 30 * DAY;
    if (place !== null) patch.took = [...(Array.isArray(memory.took) ? memory.took : []).map(String).filter(p => p !== String(place)), String(place)].slice(-TAKEN_KEPT);
  }
  remember(patch, store);
}
