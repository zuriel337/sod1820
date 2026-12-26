// Preview adapter over the existing engine. It never defines a letter value, a method or a formula:
// values come from the canonical snapshot (fn_method_profile) or from src/lib/gematria.js, and are labelled accordingly.
import {
  METHODS, DEPTH_METHODS, GADOL_BASE, hasSofiot, methodLetters, miluiLettersV, MILUI_VAR_DEFAULT,
  normalizeForCalc, onlyHeb, hebrewNumeral, GEM,
} from "../../../../../src/lib/gematria.js";
import { COMPOSITE_METHODS, computeComposite } from "../../../../../src/lib/research/compositeMethods.js";
import { classifyCalculatorInput } from "../../../../../src/lib/research/calculator2029Input.js";
import { hebrewLetterKey } from "../../../../../src/lib/research/equalsPreview.js";
import snapshot from "./snapshot.json";

export { onlyHeb, hebrewNumeral, normalizeForCalc, classifyCalculatorInput, hasSofiot, GEM, hebrewLetterKey };
export const SNAPSHOT = snapshot;
export const REGISTRY = snapshot.registry.filter((m) => m.key !== "אות רבתי");
const META = new Map(REGISTRY.map((m) => [m.key, m]));
const LOCAL = new Map([...METHODS, ...DEPTH_METHODS].map((m) => [m.key, m]));
const COMPOSITE = new Set(COMPOSITE_METHODS.map((m) => m.key));
// Measured 23.12.2026 on 55 expressions: the browser mirror of אטב״ח disagrees with fn_atbach, so it is never used here.
const MIRROR_REFUSED = new Set(["אטבח"]);
// Short, plain names for a first-time reader; the registry label stays the only method name.
export const HOW = {
  "רגיל": "כל אות בערכה. מחברים את כולן.",
  "מילוי": "כל אות נכתבת בשמה המלא.",
  "מסתתר": "ההפרש בין כל שתי אותיות סמוכות.",
  "קדמי": "כל אות אוספת את כל האותיות מאל״ף אליה.",
  "ריבוע": "כל מילה נבנית אות אחר אות, וכל שלב נספר.",
  "גדול": "כמו רגיל, והסופיות שוות 500 עד 900.",
  "סידורי": "מקום האות באלף־בית, מ־1 עד 22.",
  "אתבש": "אל״ף מתחלפת בתי״ו, בי״ת בשי״ן, וכן הלאה.",
  "אלבם": "אל״ף מתחלפת בלמ״ד, בי״ת במ״ם, וכן הלאה.",
  "אטבח": "האותיות מתחלפות בזוגות משלימים.",
  "אותיות אחרי": "כל אות מתחלפת באות שאחריה.",
  "אותיות לפני": "כל אות מתחלפת באות שלפניה.",
  "מילוי בלבד": "שם האות המלא בלי האות עצמה.",
  "הכפלה": "כל אות כפול עצמה.",
  "משולש גדול": "כמו משולש, והסופיות ממשיכות עד 900.",
  "מסתתר גדול": "ההפרשים, עם ערכי הסופיות הגדולים.",
  "מילוי דמילוי": "ממלאים את האות, ואז ממלאים את המילוי.",
  "מילוי דמילוי גדול": "מילוי של המילוי, עם סופיות גדולות.",
  "הכפלה גדולה": "כל אות כפול עצמה, עם סופיות גדולות.",
  "ריבוע גדול": "שלבי הבנייה, עם סופיות גדולות.",
  "משולש מילה": "בונים את כל הביטוי ברצף, אות אחר אות.",
  "משולש הפוך": "מסירים בכל שלב את האות הראשונה.",
  "משולש מדרגות": "כל אות כפול מקומה במילה.",
  "מילוי גדול": "שמות האותיות, עם סופיות גדולות.",
  "רגיל+מילוי": "סכום רגיל ומילוי.",
  "רגיל+מסתתר": "סכום רגיל ומסתתר.",
  "רגיל+משולש": "סכום רגיל ומשולש.",
  "משולש מילה+משולש הפוך": "הבנייה והפירוק יחד.",
  "איק בכר": "האות מתחלפת לפי אחדות, עשרות ומאות.",
  "מיקום האות": "מקום האות מ־1 עד 27, כולל הסופיות.",
  "מילוי בלבד גדול": "המילוי בלי האות, עם סופיות גדולות.",
};
export const labelOf = (key) => META.get(key)?.label || key;
export const metaOf = (key) => META.get(key) || null;
export const isDerived = (key) => Array.isArray(META.get(key)?.derivedFrom) && META.get(key).derivedFrom.length > 0;
export const fmt = (n) => (Number.isFinite(Number(n)) ? Number(n).toLocaleString("en-US") : "—");
export const cleanExpression = (text) => normalizeForCalc(text);

const cache = new Map();
/** Every active method for one expression. status: verified = canonical snapshot · instant = engine mirror · waiting = needs the server engine. */
export function profileOf(text) {
  const expression = cleanExpression(text);
  if (!onlyHeb(expression).length) return [];
  if (cache.has(expression)) return cache.get(expression);
  const canonical = snapshot.profiles[expression] || null;
  const rows = REGISTRY.map((m) => {
    let value = null, status = "waiting";
    if (canonical && canonical[m.key] != null) { value = canonical[m.key]; status = "verified"; }
    else if (!MIRROR_REFUSED.has(m.key) && LOCAL.has(m.key)) { value = LOCAL.get(m.key).fn(expression); status = "instant"; }
    else if (COMPOSITE.has(m.key)) { value = computeComposite(m.key, expression)?.sum ?? null; status = value == null ? "waiting" : "instant"; }
    return { key: m.key, label: m.label, category: m.category, order: m.order, derived: isDerived(m.key), value, status };
  });
  if (cache.size > 600) cache.delete(cache.keys().next().value);
  cache.set(expression, rows);
  return rows;
}
export const valueOf = (text, key = "רגיל") => profileOf(text).find((r) => r.key === key)?.value ?? null;

/** Methods that must agree for THIS expression (canonical_methods_registry_law v6): never decided by an equal number alone. */
export function equivalentBase(key, text) {
  const expression = cleanExpression(text);
  const finals = hasSofiot(expression);
  const oneWord = !/\s/.test(expression);
  if (!finals && GADOL_BASE[key]) { const base = GADOL_BASE[key]; return equivalentBase(base, expression) || base; }
  if (!finals && key === "מיקום האות") return "סידורי";
  if (oneWord && key === "משולש מילה") return "ריבוע";
  if (oneWord && key === "משולש מדרגות") return "משולש הפוך";
  return null;
}
/** One entry per really different calculation; the equivalent names travel with it. */
export function foldedProfile(text) {
  const rows = profileOf(text);
  const folded = new Map();
  for (const row of rows) {
    const base = equivalentBase(row.key, text);
    const host = base && folded.get(base);
    if (host && host.value === row.value) host.also.push(row);
    else folded.set(row.key, { ...row, also: [] });
  }
  return [...folded.values()];
}

const WORD_RESET = new Set(["מסתתר", "מסתתר גדול", "ריבוע", "ריבוע גדול", "משולש מדרגות"]);
export function lettersOf(text) {
  const out = [];
  cleanExpression(text).split(/\s+/).forEach((word, w) => onlyHeb(word).forEach((ch, i) => out.push({ ch, word: w, inWord: i, at: out.length })));
  return out;
}
// The run of letters that stands behind one step of a building method; shown only for short words.
function builtText(letters, i, key) {
  if (letters.length > 6 || key === "משולש מדרגות") return null;
  const run = key === "משולש הפוך" ? letters.slice(i) : letters.slice(0, i + 1).filter((l) => key === "משולש מילה" || l.word === letters[i].word);
  return run.map((l) => l.ch).join("");
}
/** Per-letter reading of one method. Returned only when the parts add up to the shown value; otherwise null. */
export function traceOf(text, key) {
  const expression = cleanExpression(text);
  const row = profileOf(expression).find((r) => r.key === key);
  if (!row || row.value == null) return null;
  const letters = lettersOf(expression);
  const guard = (t) => (t && t.parts.reduce((s, p) => s + p.value, 0) === row.value ? { ...t, key, value: row.value, status: row.status } : null);
  const canonical = snapshot.traces[expression]?.[key];
  if (canonical && canonical.length === letters.length) {
    return guard({ shape: canonical.some((s) => s[1]) ? "swap" : "letter", parts: canonical.map(([, to, value], i) => ({ ...letters[i], to, value })) });
  }
  if (isDerived(key)) {
    const from = META.get(key).derivedFrom;
    if (key === "מילוי בלבד") {
      const seg = methodLetters(key, expression)?.segs || [];
      return guard({ shape: "letter", parts: letters.map((l, i) => ({ ...l, value: seg[i]?.val })) });
    }
    return { shape: "sum", key, value: row.value, status: row.status, parts: [], atoms: from.map((k) => ({ key: k, label: labelOf(k), value: valueOf(expression, k) })) };
  }
  if (key === "מסתתר" || key === "מסתתר גדול") {
    const parts = [];
    let offset = 0;
    for (const word of expression.split(/\s+/)) {
      const n = onlyHeb(word).length;
      (methodLetters(key, word)?.segs || []).forEach((s, i) => parts.push({ from: offset + i, to: offset + i + 1, value: s.val }));
      offset += n;
    }
    return guard({ shape: "between", parts });
  }
  if (key === "מילוי") {
    const seg = miluiLettersV(expression, MILUI_VAR_DEFAULT)?.segs || [];
    return guard({ shape: "fill", parts: letters.map((l, i) => ({ ...l, name: seg[i].name, value: seg[i].val })) });
  }
  if (WORD_RESET.has(key) || key === "משולש מילה" || key === "משולש הפוך") {
    const groups = key === "ריבוע" || key === "ריבוע גדול" ? expression.split(/\s+/) : [expression];
    const segs = groups.flatMap((g) => methodLetters(key, g)?.segs || []);
    return guard({ shape: key === "משולש מדרגות" ? "times" : "build", parts: letters.map((l, i) => ({ ...l, value: segs[i]?.val, built: builtText(letters, i, key) })) });
  }
  const segs = methodLetters(key, expression)?.segs;
  if (!segs || segs.length !== letters.length) return null;
  const swap = segs[0]?.to != null;
  return guard({ shape: swap ? "swap" : "letter", parts: letters.map((l, i) => ({ ...l, to: swap ? segs[i].to : null, value: segs[i].val })) });
}

/** A cut is a run of letters. Its value is an independent regular calculation of the letters inside it. */
export function cutOf(text, from, to) {
  const letters = lettersOf(text).slice(from, to + 1);
  if (!letters.length) return null;
  let phrase = "", word = letters[0].word;
  for (const l of letters) { if (l.word !== word) { phrase += " "; word = l.word; } phrase += l.ch; }
  return { from, to, phrase, value: valueOf(phrase), letters };
}

/** Meetings between two expressions: the same number reached on both sides, one per independent calculation. */
export function meetings(a, b) {
  const A = foldedProfile(a).filter((r) => !r.derived && r.value > 0);
  const B = foldedProfile(b).filter((r) => !r.derived && r.value > 0);
  const byValue = new Map();
  for (const r of A) for (const s of B) if (r.value === s.value) {
    if (!byValue.has(r.value)) byValue.set(r.value, { value: r.value, a: [], b: [], same: false });
    const m = byValue.get(r.value);
    if (!m.a.includes(r)) m.a.push(r);
    if (!m.b.includes(s)) m.b.push(s);
    if (r.key === s.key) m.same = true;
  }
  return { A, B, list: [...byValue.values()].sort((x, y) => Number(y.same) - Number(x.same) || x.a[0].order - y.a[0].order) };
}
export const isAnagram = (a, b) => hebrewLetterKey(a) === hebrewLetterKey(b);

/** How common is this many meetings? The same expression against ordinary phrases. Presentation of chance, not of truth. */
export function coincidence(a, count) {
  const pool = snapshot.control.filter((p) => !isAnagram(p, a));
  const counts = pool.map((p) => meetings(a, p).list.length);
  const atLeast = counts.filter((c) => c >= count).length;
  return { size: pool.length, atLeast, histogram: counts.reduce((h, c) => { h[c] = (h[c] || 0) + 1; return h; }, []) };
}
/** Known expressions of the snapshot that meet the given one, strongest first. */
export function meetingPartners(a, limit = 6) {
  const self = cleanExpression(a);
  return snapshot.expressions.filter((e) => e !== self && !isAnagram(e, self))
    .map((e) => { const m = meetings(self, e); return { expression: e, list: m.list, same: m.list.some((x) => x.same && x.a.some((r) => r.key === "רגיל")) }; })
    .filter((x) => x.list.length)
    .sort((x, y) => Number(y.same) - Number(x.same) || y.list.length - x.list.length)
    .slice(0, limit);
}
export const relationsOf = (n) => snapshot.relations[n] || null;

// Arithmetic facts of a number. Arithmetic only: no method, no meaning.
export function numberFacts(n) {
  if (!Number.isSafeInteger(n) || n < 2 || n > 2_000_000) return [];
  const facts = [];
  const root = Math.round(Math.sqrt(n));
  if (root * root === n) facts.push(`ריבוע של ${fmt(root)}`);
  const t = Math.round((Math.sqrt(8 * n + 1) - 1) / 2);
  if ((t * (t + 1)) / 2 === n && t > 1) facts.push(`סכום המספרים מ־1 עד ${fmt(t)}`);
  const primes = []; let m = n;
  for (let p = 2; p * p <= m; p += 1) while (m % p === 0) { primes.push(p); m /= p; }
  if (m > 1) primes.push(m);
  if (primes.length === 1) facts.push("מספר ראשוני");
  else facts.push(primes.map(fmt).join(" × "));
  return facts;
}
// Sefer Yetzirah divides the alphabet itself: three mothers, seven doubles, twelve simples.
const MOTHERS = "אמש", DOUBLES = "בגדכפרת";
const base = (c) => ({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" }[c] || c);
export const letterClass = (c) => (MOTHERS.includes(base(c)) ? "אם" : DOUBLES.includes(base(c)) ? "כפולה" : "פשוטה");
