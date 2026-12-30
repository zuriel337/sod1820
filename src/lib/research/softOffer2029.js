// ONE small offer at a time (packages 8, 10, 12, 20): "save this finding?" after a finding was chosen, "your own place" after a guest's second kept item,
// and (337, 25.12.2026) "take part" for a member who has just saved a finding on a number whose page is public.
// Presentation rules only. What is saved, and where, stays with usePersonalSave2029 and ResearchProvider; the sign-in stays with AccountEntry2029.
// The only thing remembered here is the visitor's own answer (not now / no more offers), in this browser.
import { entityIdentity } from "./researchSyncState.js";

const KEY = "sod2029:soft-offer", SHOWN = "sod2029:soft-offer-shown";
const DAY = 86400000;
export const OFFER_DWELL_MS = 12000;         // the finding stayed chosen this long, on a visible page
export const ACCOUNT_OFFER_AFTER = 2;        // ZURIEL 204f0209: after the second item, never after the first
const REST = Object.freeze({ save: 3 * DAY, account: 14 * DAY, participate: 7 * DAY });
// One of these per visit, whichever comes first: a finding to keep, or an invitation to take part. The account card has its own rest and is not counted.
const ONE_PER_VISIT = ["save", "participate"];

const local = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const session = () => { try { return globalThis.sessionStorage || null; } catch { return null; } };
const read = store => { try { const v = JSON.parse(store?.getItem(KEY) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } };

export function softOfferAllowed(kind, { now = Date.now(), store = local(), tab = session() } = {}) {
  if (!Object.hasOwn(REST, kind)) return false;
  const memory = read(store);
  if (memory.off === true || Number(memory[kind] || 0) > now) return false;
  if (!ONE_PER_VISIT.includes(kind)) return true;
  try { return tab?.getItem(SHOWN) !== "1"; } catch { return false; }        // at most one "save this?" per visit; no memory, no offer
}
export function softOfferShown(kind, { tab = session() } = {}) { if (ONE_PER_VISIT.includes(kind)) { try { tab?.setItem(SHOWN, "1"); } catch { /* optional hint */ } } }
export function softOfferDismissed(kind, { forever = false, now = Date.now(), store = local() } = {}) {
  if (!Object.hasOwn(REST, kind)) return;
  try { store?.setItem(KEY, JSON.stringify({ ...read(store), [kind]: now + REST[kind], ...(forever ? { off: true } : {}) })); } catch { /* optional hint */ }
}

// A finding is an expression that a registered engine already calculated in a named method. A bare number, a post, a place or a typed draft is not.
export function offeredFinding(entity) {
  const value = Number(entity?.metadata?.value), method = String(entity?.metadata?.method ?? "").trim();
  if (!["phrase", "finding"].includes(entity?.type) || !entityIdentity(entity) || !method || !Number.isSafeInteger(value) || value <= 0) return null;
  const expression = String(entity.metadata?.expression || entity.title || entity.ref || "").trim();
  return expression && !/^\d+$/.test(expression) ? { expression, method: String(entity.metadata?.methodLabel || method), value } : null;
}

// Never over a dialog, a draft being typed or a text being selected.
export function pageIsBusy(doc = globalThis.document) {
  return !doc || doc.hidden || doc.activeElement?.matches?.("input,textarea,select,[contenteditable=true]")
    || Boolean(String(doc.getSelection?.() || "").trim()) || Boolean(doc.querySelector("[role=dialog],[aria-modal=true],[data-guest-keep-offer]"));
}

// The existing events pipeline and its existing "entry_2029" family: fixed tokens only, never an expression, a number, an address or an identity.
export const SOFT_OFFER_EVENTS = Object.freeze(["soft_offer_shown", "soft_offer_accepted", "soft_offer_later", "soft_offer_off",
  "signin_started", "signin_failed", "signin_completed", "kept_items_attached"]);
export function measureSoftOffer(event, { kind = null, action = null } = {}) {
  if (!SOFT_OFFER_EVENTS.includes(event)) return;
  Promise.all([import("../events.js"), import("../measurementNav2029.js")])
    .then(([{ emit }, { surfaceToken }]) => emit("entry_2029", event, { props: { entry_surface: surfaceToken(), action_id: action, mode: kind } }))
    .catch(() => {});
}

// A sign-in may leave the page (Google) and come back, so its start is remembered in this tab until the account is really there. Two fixed words, no address and no identity.
const SIGNIN = "sod2029:signin-started", METHODS = ["email", "password", "google", "facebook"];
export function signInStarted(action, { tab = session(), measure = measureSoftOffer } = {}) {
  if (!METHODS.includes(action)) return;
  try { tab?.setItem(SIGNIN, action); } catch { /* measured only when the tab can remember */ }
  measure("signin_started", { action });
}
export function signInCompleted({ tab = session(), measure = measureSoftOffer } = {}) {
  let action = null;
  try { action = tab?.getItem(SIGNIN); tab?.removeItem(SIGNIN); } catch { return false; }
  if (!METHODS.includes(action)) return false;
  measure("signin_completed", { action });
  return true;
}

// What the shared decision (offerDecision2029.js) reads: this file's own memory of the visitor's answers, nothing else.
export { KEY as SOFT_OFFER_KEY, SHOWN as SOFT_OFFER_SHOWN, REST as SOFT_OFFER_REST, DAY as SOFT_OFFER_DAY, local as softOfferLocal, session as softOfferSession, read as readSoftOffer };
