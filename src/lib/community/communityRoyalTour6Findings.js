// The findings of a number as ONE line of a conversation (tour 6). Reads the findings snapshot of tour 2/3 (frozen, open to the public); decides nothing.
// The state words stay those of package 20A: a finding is counted as approved only where its own evidence says so.
import { FINDINGS_NUMBERS, findingsFor } from "./communityFindingsList2029.js";

const NUMBERS = new Set(FINDINGS_NUMBERS);
const CACHE = new Map();
export function findingLine(number) {
  const n = Number(number);
  if (!NUMBERS.has(n)) return null;
  if (!CACHE.has(n)) {
    const v = findingsFor(n, { count: 10000 });
    const approved = v.cards.filter(c => c.state === "approved" || c.state === "partial").length;
    CACHE.set(n, v.total ? Object.freeze({ number: n, total: v.total, approved }) : null);
  }
  return CACHE.get(n);
}
// Standalone numbers that appear in the text of a message (2–5 digits, not part of a longer token), in order, once each.
export function numbersInText(text, limit = 6) {
  const out = [];
  for (const m of String(text || "").matchAll(/(?<![\d\p{L}.,/])(\d{2,5})(?![\d\p{L}])/gu)) {
    const n = Number(m[1]);
    if (!out.includes(n)) out.push(n);
    if (out.length >= limit) break;
  }
  return out;
}
export const numbersOfUnit = unit => {
  const found = [];
  for (const { msg } of unit.msgs) {
    for (const n of [...(msg.numbers || []), ...numbersInText(msg.subject + " " + (msg.entry ? (msg.entry.text || msg.entry.title) : msg.body))]) {
      if (!found.includes(Number(n))) found.push(Number(n));
    }
  }
  return found.filter(n => NUMBERS.has(n));
};
