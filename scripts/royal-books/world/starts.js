// Every place in the book that was checked, as a place to set out from: the findings of the museum, the author's constructions of 1,820,
// his claims about the text and the novellae. One shape for all of them, read from the data that the museum already shows. No list is kept here.
import { runClaim } from "../../../src/components/books2029/royal/scribeModel2029.js";
import { AHAVAT_BUILDS, AHAVAT_TEXT_CLAIMS } from "../../../src/data/ahavatTorahBuilds2029.js";
import { AHAVAT_FINDINGS_2029, FINDING_STATES } from "../../../src/data/ahavatTorahMuseum2029.js";
import { AHAVAT_NOVELLAE_2029 } from "../../../src/data/ahavatTorahNovellae2029.js";

export const START_STATES = Object.freeze({ ...FINDING_STATES, exact: "נספר ויצא מדויק", sum: "החשבון נכון", near: "קרוב, לא מדויק", differs: "לא יצא כמו שנדפס" });
// The number a finding is about. A count of checks (27 misprints, 14 of 14, 37 of 54) measures the work, so it is not one.
const ABOUT = { print: [287], yissachar: [18], asah: [248], moshe: [647], silence: [17120], eight: [1820], sotah: [1820], seventy: [1820, 26, 70], molad: [74377] };
const COUNTED = ["print", "yissachar", "asah", "moshe", "silence"], CLAIMED = { forget: 1383, reeh: 1932, firstborn: 273, vehaya: 157, amen: 1820 };
const LEAST = 10, unique = list => [...new Set(list)], made = new WeakMap();
// Only a number that came out as the author printed it opens a way, and a count below ten is too common to open one.
const numbersIn = claim => claim.steps.filter(s => s.agrees && s.found.value >= LEAST).map(s => ({ n: s.found.value, by: s.check.gem || s.check.sum ? "calc" : "count" }));
const of = (numbers, parts = []) => ({ numbers: unique(numbers.map(x => x.n)), kinds: Object.fromEntries([...numbers].reverse().map(x => [x.n, x.by])), parts });

export function startsFrom(room) {
  if (made.has(room)) return made.get(room);
  const ran = new Map(AHAVAT_NOVELLAE_2029.map(claim => [claim.id, runClaim(room, claim)])), shown = new Set(AHAVAT_FINDINGS_2029.flatMap(f => [f.go.detail, f.id]).filter(Boolean));
  const list = [
    ...AHAVAT_FINDINGS_2029.map(f => ({ ...f, kind: "finding", ...(f.go.lens === "scribe" ? of(numbersIn(ran.get(f.go.detail))) : of((ABOUT[f.id] || []).map(n => ({ n, by: COUNTED.includes(f.id) ? "count" : "calc" })))) })),
    ...AHAVAT_BUILDS.filter(b => !shown.has(b.id)).map(b => ({ id: b.id, kind: "build", state: b.check === "text" ? "exact" : "sum", value: "1,820", title: b.title, page: b.page, text: b.text, control: b.control || b.proof, go: { lens: "builds", subject: "השם", detail: b.id, ref: b.at }, ...of([{ n: 1820, by: b.check === "text" ? "count" : "calc" }], unique(b.parts.map(p => p.value)).filter(n => n >= LEAST && n !== 1820)) })),
    ...AHAVAT_TEXT_CLAIMS.map(c => ({ id: c.id, kind: "text", state: "exact", value: CLAIMED[c.id].toLocaleString("he-IL"), title: c.title, page: c.page, text: c.text, control: "", go: { lens: "builds", subject: "השם", ref: c.at }, ...of([{ n: CLAIMED[c.id], by: c.id === "amen" ? "calc" : "count" }]) })),
    ...[...ran.values()].filter(c => !shown.has(c.id)).map(c => ({ id: c.id, kind: "novella", state: c.verdict, value: c.steps[c.first ?? 0].found.value.toLocaleString("he-IL"), title: c.title, page: c.page, text: c.says, control: c.note || "", go: { lens: "scribe", subject: "השם", detail: c.id, ref: c.at }, ...of(numbersIn(c)) })),
  ];
  // Many findings stand on one number, most of them on 1,820. Each takes the next tie of that number, so that together they walk all of them.
  const taken = new Map(); for (const start of list) { const n = start.numbers[0]; start.turn = taken.get(n) || 0; taken.set(n, start.turn + 1); Object.freeze(start); }
  made.set(room, list);
  return list;
}
