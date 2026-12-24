// The destinations of "הפתיעו אותי", unchanged from the original list. Each one has a number page with material (read 23.12.2026).
export const SURPRISE_DESTINATIONS_2029 = Object.freeze([
  "1820", "1237", "376", "358", "86", "26", "613", "541", "65", "72", "137", "314", "749", "631", "776",
  "משיח", "גאולה", "ישראל", "אהבה", "אמת", "תורה", "חכמה", "בינה", "דעת", "אור",
]);

// Any destination except the ones just seen. `random` is a function so a check can name the result.
export function nextSurprise2029(list, seen = [], random = Math.random) {
  const skip = new Set(seen.filter(Boolean).map(String));
  const rest = list.filter(item => !skip.has(item));
  const from = rest.length ? rest : list;
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))];
}
