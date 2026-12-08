import { fetchGematriaMethodTrace } from "./gematriaTrace.js";

// The calculation stage's reader of the canonical trace (task 337). It remembers what the canonical adapter returned, for the session and bounded, so opening the same
// calculation again is instant; a null/failed read is never kept and a read in flight is shared. It computes nothing. Lazy-only: it is imported by the stage, never by an
// always-loaded module (Speed Law). The Pro calculator's own letter ledger (useCalculatorRow, always loaded) reads the same finding separately: see the duplicate census.
const done = new Map(), flying = new Map();
const keyOf = (methodKey, expression) => `${String(expression ?? "").trim()}::${String(methodKey ?? "").trim()}`;

export const peekCalculationTraceFinding = (methodKey, expression) => done.get(keyOf(methodKey, expression));

export function fetchCalculationTraceFinding(methodKey, expression) {
  const key = keyOf(methodKey, expression);
  if (done.has(key)) return Promise.resolve(done.get(key));
  if (!flying.has(key)) {
    const pending = fetchGematriaMethodTrace(methodKey, expression).then((finding) => {
      if (finding) { if (done.size > 40) done.delete(done.keys().next().value); done.set(key, finding); }
      return finding;
    }).finally(() => flying.delete(key));
    flying.set(key, pending);
  }
  return flying.get(key);
}
