// The calculation spaces of the Hall as one structure. The walk and the plain way read the same list, the same subject and the same numbers, so passing from
// one to the other keeps the place. Every figure comes from an engine the site already has: the calculator, the number profile and the methods' executor.
import { calcGem } from "../../../lib/gematriaCore.js";
import { factorIntegerBounded, primeContextForNumber } from "../../../lib/research/numberMathProfile.js";
import { fmt } from "../../../lib/research/textMethods2029/model.js";
import { placeOf } from "../../../lib/research/textMethods2029/palace.js";
import { met } from "../../../lib/research/textMethods2029/topic.js";
import { roomOpen } from "../royal20/destinations.js";

/** `room` decides whether the space is open (hallRegistrations2029.js), `frame` is the room of the laboratories' own document, `stop` its place in the walk and `enter` the door from there. */
export const SPACES = [
  { id: "letters", room: "gematria", title: "אותיות וחתכים", say: "כל אות נפתחת למילוי שלה, ואתם בוחרים מה נכנס לחשבון.", frame: "letters", stop: 3, enter: "לפתוח את האותיות" },
  { id: "space", room: "gatam", title: "גת״ם", say: "אותן אותיות עומדות במשולש, בריבוע או במגן דוד, ולכל צלע יש סכום.", frame: "space", stop: 4, enter: "לפתוח בגת״ם" },
  { id: "math", room: "math", title: "מתמטיקה", say: "גורמים, משפחות, פאי, פיבונאצ׳י ויחסים של המספר.", frame: "math", stop: 5, enter: "לחקור את המספר" },
  { id: "cross", room: "cross", title: "הצלבות", say: "ביטויים ששווים לנושא ביותר משיטה אחת, מתוך 1,265 ביטויים.", frame: "cross" },
  { id: "chapters", room: "tanakh", title: "התנ״ך", say: "הפרקים שבהם זה כתוב, והפסוקים עצמם.", frame: "tanakh", stop: 6, enter: "לפרקים ולפסוקים" },
  { id: "methods", room: "methods", title: "16 שיטות", say: "שואלים על הנושא, משלבים שיטות, ורואים מה עמד בבדיקה ומה לא.", stop: 7, enter: "לשיטות ולתוצאות" },
  { id: "cipher", room: "cipher", title: "הצופן", say: "מחפשים את הנושא בדילוגי אותיות בתנ״ך." },
];
export const PLACES = ["ההיכל", "השער", "חדר המחקר", "הערך", "הצורה", "המספר", "הפרקים", "האימות"], LAST_STOP = PLACES.length - 1;
export const openSpaces = locks => SPACES.filter(s => roomOpen(s.room, locks));
export const spaceAt = stop => SPACES.find(s => s.stop === Number(stop))?.id || "";
export const stopOf = id => SPACES.find(s => s.id === id)?.stop || 2;

const lettersIn = s => String(s || "").normalize("NFC").replace(/[\u0591-\u05c7]/g, "").replace(/[״׳"']/g, "").replace(/[^א-ת]+/g, " ").trim();
/** What the calculators are given: the whole expression as it was written. Beside a passage, only the words that were asked about it. */
export const expressionOf = topic => (topic.passages.length ? topic.words.join(" ") : lettersIn(topic.raw));
/** Rows of one, two, three… in the order of the source, as the laboratory of גת״ם sets its triangle. What is missing in the last row stays empty. */
export function triangle(letters) {
  const rows = []; let at = 0; for (let n = 1; at < letters.length; n++) { rows.push(letters.slice(at, at + n)); at += n; }
  return { rows: rows.map(row => ({ row, sum: row.reduce((n, [, v]) => n + v, 0) })), empty: at - letters.length };
}
/** The primes of a number, and the three sides on which its stones can stand. */
export function sidesOf(total) {
  const { factors, complete } = factorIntegerBounded(total), sides = [1, 1, 1];
  if (complete) for (const p of factors.flatMap(f => Array(f.exponent).fill(f.prime)).sort((a, b) => b - a)) { sides.sort((a, b) => a - b); sides[0] *= p; } else sides[0] = total;
  return { factors, complete, prime: primeContextForNumber(total), sides: sides.sort((a, b) => b - a) };
}
export const primesLine = m => m.factors.map(f => (f.exponent > 1 ? `${fmt(f.prime)}^${f.exponent}` : fmt(f.prime)));

/** What stands in the room for a subject. The numbers are there at once; the chapters and the results join when the research is done. */
export function saidOf(state, topic, rule = "prefixed") {
  if (!topic || topic.kind === "none") return null; const done = state.step === "done", expression = expressionOf(topic), letters = [...expression.replace(/ /g, "")].map(c => [c, calcGem(c)]), total = letters.length ? letters.reduce((n, [, v]) => n + v, 0) : topic.number;
  const { out, tanakh } = state, runs = (done && out?.trace?.runs) || [], map = done && tanakh && topic.words.length ? met({ topic, tanakh, rule }) : null, spots = done ? [...topic.passages, ...runs.flatMap(({ run }) => (topic.words.length ? [] : [run.answer?.place, run.answer?.from]))].map(p => placeOf(String(p || "").split(",")[0])).filter(i => i >= 0) : [];
  return { topic, done, expression, runs, value: total ? { letters: letters.length ? letters : [["", total]], total } : null, shape: letters.length ? triangle(letters) : null, number: total ? { total, ...sidesOf(total) } : null,
    lit: map ? map.lit : new Set(spots), both: map ? map.both : new Set(), met: map, results: runs.filter(r => r.stages.length).slice(0, 8).map(r => r.stages.map(s => s.state)), answers: runs.filter(r => r.run.answer) };
}
/** The figure of a space for a subject: what is already known about it, or what it still needs. */
export function figureOf(id, said) {
  if (["letters", "space", "cross", "cipher"].includes(id) && !said.expression) return { lacks: "צריך מילה או ביטוי" };
  if (id === "letters") return { big: fmt(said.value.total), unit: "בגימטריה רגילה" };
  if (id === "space") return { big: fmt(said.shape.rows.length), unit: said.shape.rows.length === 1 ? "שורה במשולש" : "שורות במשולש" };
  if (id === "math") return !said.number ? { lacks: "צריך מילה או מספר" } : said.number.prime ? { big: fmt(said.number.total), unit: "מספר ראשוני" } : said.number.total === 1 ? { big: "1", unit: "היחידה" } : { big: fmt(said.number.factors.reduce((n, f) => n + f.exponent, 0)), unit: "גורמים ראשוניים" };
  if (id === "cross") return { big: "12", unit: "שיטות להשוואה" };
  if (id === "chapters") return said.done ? { big: fmt(said.lit.size), unit: said.lit.size === 1 ? "פרק אחד" : "פרקים" } : { waits: true, unit: "פרקים" };
  if (id === "methods") return said.done ? { big: fmt(said.answers.length), unit: said.answers.length === 1 ? "תוצאה אחת" : "תוצאות" } : { waits: true, unit: "תוצאות" };
  return { big: "", unit: "בדילוגי אותיות" };
}
export const cipherHref = said => `/code?q=${encodeURIComponent(said.expression)}`;
