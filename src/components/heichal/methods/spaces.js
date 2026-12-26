// The calculation spaces of the Hall as one structure. The walk and the plain way read the same list, the same subject and the same numbers, so passing from
// one to the other keeps the place. Every figure comes from an engine the site already has: the calculator, the number profile and the methods' executor.
import { calcGem } from "../../../lib/gematriaCore.js";
import { factorIntegerBounded, primeContextForNumber } from "../../../lib/research/numberMathProfile.js";
import { fmt } from "../../../lib/research/textMethods2029/model.js";
import { HALL_ROOMS } from "../../../data/hallRegistrations2029.js";
import { chapterOf, placeOf } from "../../../lib/research/textMethods2029/palace.js";
import { met } from "../../../lib/research/textMethods2029/topic.js";
import { roomOpen } from "../royal20/destinations.js";

/** The order is the order of the Hall: the methods of Ahavat Torah are experimental, so they stand last (ZURIEL 25.12.2026).
 * `at` is the picture of the space on the sheet of the rooms, `room` decides whether it is open (hallRegistrations2029.js), `frame` is the room of the laboratories' own document, `stop` its place in the walk and `enter` the door from there. */
export const SPACES = [
  { id: "letters", at: 0, room: "gematria", title: "אותיות וחתכים", hint: "מילוי, פנים וקצוות", say: "כל אות נפתחת למילוי שלה, ואתם בוחרים מה נכנס לחשבון.", frame: "letters", stop: 3, enter: "לפתוח את האותיות" },
  { id: "space", at: 1, room: "gatam", title: "גת״ם", hint: "משולש, ריבוע ומגן דוד", say: "אותן אותיות עומדות במשולש, בריבוע או במגן דוד, ולכל צלע יש סכום.", frame: "space", stop: 4, enter: "לפתוח בגת״ם" },
  { id: "math", at: 2, room: "math", title: "מתמטיקה", hint: "גורמים, משפחות ויחסים", say: "גורמים, משפחות, פאי, פיבונאצ׳י ויחסים של המספר.", frame: "math", stop: 5, enter: "לחקור את המספר" },
  { id: "cross", at: 3, room: "cross", title: "הצלבות", hint: "ביטויים עם אותו ערך", say: "ביטויים ששווים לנושא ביותר משיטה אחת, מתוך 1,265 ביטויים.", frame: "cross" },
  { id: "chapters", at: 4, room: "tanakh", title: "התנ״ך", hint: "929 פרקים וחלונות", say: "הפרקים שבהם זה כתוב, והפסוקים עצמם.", frame: "tanakh", stop: 6, enter: "לפרקים ולפסוקים" },
  { id: "cipher", at: 6, room: "cipher", title: HALL_ROOMS.cipher.title, badge: HALL_ROOMS.cipher.badge, hint: "דילוגי אותיות", say: "מחפשים את הנושא בדילוגי אותיות בתנ״ך." },
  { id: "methods", at: 5, room: "methods", title: "16 שיטות", badge: HALL_ROOMS.trials.badge, hint: "מספר אהבת תורה", say: "שואלים על הנושא, משלבים שיטות, ורואים מה עמד בבדיקה ומה לא.", stop: 7, enter: "לשיטות ולתוצאות" },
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

const NAME = /יהוה/, first = new Map();
/** Letters for a subject that was given without a word, from the canonical text itself: the opening words of the chapter, up to three and never past the
 *  Name, or the first word of the Tanakh whose letters come to the number. It is always shown as what it is. */
export function openingOf(topic, tanakh) {
  if (!tanakh?.verses) return null;
  const at = topic.passages.length ? placeOf(String(topic.passages[0]).split(",")[0]) : -1;
  if (at >= 0) { const verse = tanakh.verses[tanakh.parashaOf.indexOf(at)] || [], stop = verse.findIndex(w => NAME.test(w)), words = verse.slice(0, stop < 0 ? 3 : Math.min(3, stop)); return words.length ? { text: words.join(" "), from: "passage", place: chapterOf(at).name } : null; }
  if (topic.passages.length || !topic.number) return null;
  if (!first.size) tanakh.verses.forEach((words, v) => { for (const w of words) { if (w.length < 2 || NAME.test(w)) continue; let n = 0; for (const c of w) n += calcGem(c); if (!first.has(n)) first.set(n, [w, v]); } });
  const hit = first.get(topic.number); return hit ? { text: hit[0], from: "number", place: chapterOf(tanakh.parashaOf[hit[1]]).name } : null;
}
/** What stands in the room for a subject. The numbers are there at once; the chapters and the results join when the research is done. */
export function saidOf(state, topic, rule = "prefixed") {
  if (!topic || topic.kind === "none") return null; const done = state.step === "done", written = expressionOf(topic), opening = !written && done ? openingOf(topic, state.tanakh) : null, expression = written || opening?.text || "", letters = [...expression.replace(/ /g, "")].map(c => [c, calcGem(c)]), total = letters.length ? letters.reduce((n, [, v]) => n + v, 0) : topic.number;
  const { out, tanakh } = state, runs = (done && out?.trace?.runs) || [], map = done && tanakh && topic.words.length ? met({ topic, tanakh, rule }) : null, spots = done ? [...topic.passages, ...runs.flatMap(({ run }) => (topic.words.length ? [] : [run.answer?.place, run.answer?.from]))].map(p => placeOf(String(p || "").split(",")[0])).filter(i => i >= 0) : [];
  return { topic, done, expression, opening, pending: !done && state.step !== "failed" && state.step !== "idle", runs, value: total ? { letters: letters.length ? letters : [["", total]], total } : null, shape: letters.length ? triangle(letters) : null, number: total ? { total, ...sidesOf(total) } : null,
    lit: map ? map.lit : new Set(spots), both: map ? map.both : new Set(), met: map, results: runs.filter(r => r.stages.length).slice(0, 8).map(r => r.stages.map(s => s.state)), answers: runs.filter(r => r.run.answer) };
}
/** The figure of a space for a subject: what is already known about it, or what it still needs. */
export function figureOf(id, said) {
  if (["letters", "space", "cross", "cipher"].includes(id) && !said.expression) return said.pending ? { waits: true, unit: "" } : { lacks: "צריך מילה או ביטוי" };
  if (id === "letters") return { big: fmt(said.value.total), unit: "בגימטריה רגילה" };
  if (id === "space") return { big: fmt(said.shape.rows.length), unit: said.shape.rows.length === 1 ? "שורה במשולש" : "שורות במשולש" };
  if (id === "math") return !said.number ? (said.pending ? { waits: true, unit: "" } : { lacks: "צריך מילה או מספר" }) : said.number.prime ? { big: fmt(said.number.total), unit: "מספר ראשוני" } : said.number.total === 1 ? { big: "1", unit: "היחידה" } : { big: fmt(said.number.factors.reduce((n, f) => n + f.exponent, 0)), unit: "גורמים ראשוניים" };
  if (id === "cross") return { big: "12", unit: "שיטות להשוואה" };
  if (id === "chapters") return said.done ? { big: fmt(said.lit.size), unit: said.lit.size === 1 ? "פרק אחד" : "פרקים" } : { waits: true, unit: "פרקים" };
  if (id === "methods") return said.done ? { big: fmt(said.answers.length), unit: said.answers.length === 1 ? "תוצאה אחת" : "תוצאות" } : { waits: true, unit: "תוצאות" };
  return { big: "", unit: "בדילוגי אותיות" };
}
export const cipherHref = said => `/code?q=${encodeURIComponent(said.expression)}`;
