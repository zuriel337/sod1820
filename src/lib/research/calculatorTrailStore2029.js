// One tiny client-side holder of the calculator's research path, so the canonical "כאן" panel (a lazy chunk of the frame) can read what the calculator page wrote
// and ask the page to go back to a step. It is NOT a research store and persists nothing: it lives as long as the page session, the path itself is the pure model in
// calculatorResearchTrail2029.js, and every restore is performed by the calculator page through its own canonical handlers.
import { emptyTrail } from "./calculatorResearchTrail2029.js";

let current = emptyTrail();
let request = null;
let counter = 0;
const listeners = new Set();
const emit = () => { for (const listener of [...listeners]) listener(); };

export const getTrailSnapshot = () => current;
export const getTrailRequest = () => request;

export function setTrailSnapshot(next) {
  const value = typeof next === "function" ? next(current) : next;
  if (!value || value === current) return current;
  current = value;
  emit();
  return current;
}

/** The panel asks the page to go back to a step of the path ("restore"), to return to the previous calculation ("return"), or to hand the path to Raziel ("raziel"). */
export function requestTrailAction(action, stepId = null) {
  counter += 1;
  request = Object.freeze({ action, stepId, nonce: counter });
  emit();
  return request;
}
export const clearTrailRequest = (nonce) => { if (request && request.nonce === nonce) { request = null; emit(); } };

export function subscribeTrail(listener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Test helper and page-leave helper: forget the path. */
export function resetTrailStore() {
  current = emptyTrail();
  request = null;
  emit();
}
