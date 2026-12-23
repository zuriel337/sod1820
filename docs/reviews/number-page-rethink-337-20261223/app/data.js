// Shared data layer of the six alternatives. Values come from the site's own functions (data.json) and the
// canonical client engine (src/lib/gematria.js). Nothing here computes a gematria of its own.
import data from './data.json';
import { onlyHeb, GADOL_BASE } from '../../../../src/lib/gematria.js';
import { letters, sumOf, words } from './letters.js';

export { data, onlyHeb, letters, sumOf, words };
export const NUMBERS = [358, 878];
export const CENTER = { 358: 'משיח', 878: 'גופו של מלך המשיח' };
export const fmt = v => (v == null ? '' : Number(v).toLocaleString('en-US'));
export const name = k => (k === 'קדמי' ? 'משולש' : k);
export const fam = k => k.startsWith('גדול') ? 'great' : k.includes('משולש') || k === 'קדמי' ? 'tri' : k.includes('מסתתר') ? 'hidden' : k.includes('ריבוע') ? 'square' : k.includes('מילוי') ? 'fill' : 'base';

// phrase -> Set(methods in which it equals n)
const hitsCache = new Map();
export function hits(n) {
  if (!hitsCache.has(n)) {
    const m = new Map();
    for (const r of data.numbers[n].rows) {
      if (!m.has(r.phrase)) m.set(r.phrase, new Set());
      m.get(r.phrase).add(r.method);
    }
    for (const w of data.numbers[n].words) { if (!m.has(w.phrase)) m.set(w.phrase, new Set()); m.get(w.phrase).add('רגיל'); }
    hitsCache.set(n, m);
  }
  return hitsCache.get(n);
}

// a "גדול" variant that only repeats its base value is not another gate
export const distinct = set => [...set].filter(k => !(GADOL_BASE[k] && set.has(GADOL_BASE[k])));

// method -> phrases equal to n in that method, the page's lead order first
const byMethodCache = new Map();
export function byMethod(n) {
  if (!byMethodCache.has(n)) {
    const lead = new Map(data.numbers[n].words.map((w, i) => [w.phrase, i]));
    const map = new Map();
    for (const [phrase, set] of hits(n)) for (const k of set) { if (!map.has(k)) map.set(k, []); map.get(k).push(phrase); }
    for (const list of map.values()) list.sort((a, b) => (lead.get(a) ?? 1e6) - (lead.get(b) ?? 1e6) || a.length - b.length || a.localeCompare(b, 'he'));
    byMethodCache.set(n, [...map.entries()].sort((a, b) => (a[0] === 'רגיל' ? -1 : b[0] === 'רגיל' ? 1 : b[1].length - a[1].length)));
  }
  return byMethodCache.get(n);
}
export const listFor = (n, method) => byMethod(n).find(([k]) => k === method)?.[1] || [];
export const profile = phrase => data.profiles[phrase] || null;
export const valueOf = (phrase, method) => profile(phrase)?.[method] ?? null;

// methods in which two phrases meet on the same value; a "גדול" variant that repeats its base is counted once
export function meetings(a, b) {
  const x = profile(a), y = profile(b);
  if (!x || !y || a === b) return [];
  return Object.keys(x).filter(k => x[k] != null && x[k] === y[k]).filter(k => {
    const base = GADOL_BASE[k];
    return !(base && x[base] === x[k] && y[base] === y[k]);
  }).map(k => ({ method: k, value: x[k] }));
}

// the breakdown only when it adds up to the database value
export function opened(method, phrase) {
  const model = letters(method, phrase), v = valueOf(phrase, method);
  return model?.segs?.length && (v == null || sumOf(model) === v) ? model : null;
}
