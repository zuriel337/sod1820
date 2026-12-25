// The third study: the tools a researcher may run, the four researches that were done with them, the rows that wait for the owner,
// and the trial of a clean text for the cipher. Every sentence on the page is held to the run it came from.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
registerHooks({ load(url, context, next) { return url.endsWith(".json") && url.startsWith("file:") ? { format: "module", shortCircuit: true, source: `export default ${readFileSync(new URL(url), "utf8")}` } : next(url, context); } });
const at = name => import(new URL(`../scripts/royal-books/methods/${name}`, import.meta.url)), json = name => JSON.parse(readFileSync(new URL(`../scripts/royal-books/methods/${name}`, import.meta.url), "utf8"));
const T = await at("tools.js"), { open, LIMIT } = await at("run-tool.mjs"), { readNumbers } = await at("numbers.js"), { METHODS } = await at("study.js"), { SOURCE } = await at("cards.js"), P3 = await at("phase3.mjs"), C = await at("clean-stream.mjs");
const { secondReading } = await import("../src/lib/research/textMethods2029/tanakh.js");
const SESSIONS = json("sessions.json"), RECORDS = json("records.json"), PHASE3 = json("phase3.json"), CLEAN = json("clean-stream.json");

test("the tools carry every one of the sixteen methods, and say what each is not for", () => {
  assert.equal(METHODS.length, 16); assert.deepEqual([...new Set(T.TOOLS.map(t => t.method).filter(Boolean))].sort(), METHODS.map(m => m.id).sort());
  for (const t of T.definitions()) { assert.ok(t.title && t.description.length > 30, t.name); assert.deepEqual(Object.keys(t).sort(), ["description", "input_schema", "name", "title"]); }
  for (const t of T.TOOLS.filter(t => t.method)) assert.match(t.description, /לא מתאים: /, t.name);
});
// The four researches were done on the reading without paragraph marks. On the canonical text their answers may differ, and the page shows where.
test("a run answers the same as it was recorded, except where the research found the tool at fault", async () => {
  const second = async id => { const t = await open(id); return t && secondReading(t); }, other = [], marks = []; assert.equal(SESSIONS.sessions.length, 4);
  for (const s of SESSIONS.sessions) { assert.ok(s.runs.length <= LIMIT); for (const r of s.runs) { const now = await T.runTool(r.tool, r.args, second); if (!r.answer) { assert.ok(!now.answer, `${s.id} ${r.n}`); continue; } if (JSON.stringify(now.answer) !== JSON.stringify(r.answer)) other.push(`${s.id} ${r.n}`); else if (JSON.stringify((await T.runTool(r.tool, r.args, open)).answer) !== JSON.stringify(r.answer)) marks.push(`${s.id} ${r.n}`); } for (const a of s.after) assert.deepEqual((await T.runTool(a.tool, a.args, second)).answer, a.answer); }
  assert.deepEqual(other, ["light 2", "light 3"]); assert.deepEqual(marks, ["jonah 1", "jonah 3", "jonah 9", "wall 1", "wall 2", "wall 4", "wall 5", "wall 7"]);
});
test("no sentence of the researches carries a number that no run gave", () => {
  for (const s of SESSIONS.sessions) {
    const said = [...s.facts, ...s.negative, s.finding, { say: s.interpretation }].map(x => x.say); assert.deepEqual(said.flatMap(x => T.unsupported(x, s.runs)), [], s.id); assert.deepEqual(said.filter(x => T.unquoted(x, s.runs).length).sort(), s.rejected.map(x => x.say).sort(), s.id);
    for (const f of [...s.facts, ...s.negative, s.finding]) { assert.ok(f.runs.length && f.runs.every(n => s.runs[n - 1]), f.say); } assert.ok(s.runs[s.show - 1].answer && s.finding.runs.includes(s.show)); assert.equal(s.plan.length, s.runs.length);
  }
});
test("the choice test is told as it came out, with its misses", () => {
  const right = (group, r) => { const rows = SESSIONS.questions.filter(q => q.group === group); return [rows.filter(q => q.right.includes(q.first[r])).length, rows.length]; };
  for (const r of [0, 1]) assert.deepEqual([right("כלי אחד", r), right("כמה כלים", r), right("לא לכאן", r)], [[23, 24], [3, 4], [8, 8]]);
});
test("the rows for approval are private candidates, nothing says they were written, and the hash is of the exact statement", () => {
  assert.equal(RECORDS.written, false); assert.deepEqual([RECORDS.methods.length, RECORDS.results.length], [16, 18]); const refs = [...RECORDS.methods, ...RECORDS.results].map(r => r.source_ref); assert.equal(new Set(refs).size, 34);
  for (const r of [...RECORDS.methods, ...RECORDS.results]) { assert.deepEqual([r.kind, r.status, r.privacy_scope, r.engine_verified, r.meta.canonical, r.meta.published], ["observation", "candidate", "private", false, false, false]); assert.ok(r.source_ref.startsWith(`${SOURCE}#`)); }
  assert.deepEqual(RECORDS.methods.filter(r => r.meta.ext.numeric_op).map(r => r.source_ref.split(":").pop()), ["layers", "building"]); assert.ok(RECORDS.results.filter(r => r.meta.ext.method_run.result_class === "NEGATIVE_RESULT").length >= 8);
  const doc = readFileSync(new URL("../docs/research-library/ahavat-torah/METHOD_RECORDS_FOR_APPROVAL_20261224.md", import.meta.url), "utf8"), script = new URL("../scripts/royal-books/methods/records.mjs", import.meta.url).pathname;
  for (const x of ["A", "B"]) { const sql = execFileSync(process.execPath, [script, "--sql", x], { encoding: "utf8" }); assert.equal(createHash("sha256").update(sql).digest("hex"), RECORDS.sha256[x]); assert.ok(doc.includes(RECORDS.sha256[x])); assert.match(sql, /^insert into public\.research_objects/); assert.doesNotMatch(sql, /\b(update|delete|drop|alter|grant)\s+(public|table|from|on)\b/i); }
});
test("the number reader reads the lists it was held to", async () => {
  const of = words => readNumbers(words.split(" ")).map(n => n.value);
  assert.deepEqual(of("ששה וארבעים אלף וחמש מאות"), [46500]); assert.deepEqual(of("מאת אלף ושמנים אלף וששת אלפים וארבע מאות"), [186400]); assert.deepEqual(of("שנים ועשרים אלף"), [22000]);
  assert.deepEqual(PHASE3["H6-A"].where.map(w => w.total), [186400, 151450, 108100, 157600, 8580, 25000, 10000]); assert.deepEqual([PHASE3["L7-AB"].of, PHASE3["L7-AB"].closes.length, PHASE3["L7-AB"].gaps.length], [105, 20, 12]);
});
test("the alphabet order finds the thirteen known chapters and no other", () => {
  const known = ["איכה א", "איכה ב", "איכה ג", "איכה ד", "משלי לא", "תהלים ט", "תהלים כה", "תהלים לד", "תהלים לז", "תהלים קיא", "תהלים קיב", "תהלים קיט", "תהלים קמה"]; for (const found of [P3.L6("AB").found, PHASE3["L6-AB"].found]) assert.deepEqual(found.map(f => f.where).sort(), known); assert.equal(PHASE3["L6-C"].found.length, 0);
});
test("the clean text is another text beside the present one: the Torah is the same, and every letter has a place in both", () => {
  const now = readFileSync(new URL("../tools/els/data/tk-letters.txt", import.meta.url), "utf8").trim(), { letters, ranges, removed, toClean, toOld } = C.cleanStream(), hash = x => createHash("sha256").update(x).digest("hex").slice(0, 16);
  assert.deepEqual([now.length, letters.length, removed, ranges.length], [CLEAN.letters.now, CLEAN.letters.clean, CLEAN.letters.removed, CLEAN.letters.places]); assert.deepEqual([hash(now), hash(letters)], [CLEAN.basedOn, CLEAN.version]);
  const torah = CLEAN.books.find(b => b[0] === "יהושע")[1] - 1; assert.equal(torah, 304805); assert.equal(now.slice(0, torah), letters.slice(0, torah));
  for (let i = 1; i <= letters.length; i += 97) { assert.equal(now[toOld(i) - 1], letters[i - 1]); assert.equal(toClean(toOld(i)), i); }
  for (const [, before, after] of CLEAN.books) assert.equal(toClean(before), after); assert.equal(CLEAN.saved.torah + CLEAN.saved.sameSkip + CLEAN.saved.otherSkip + CLEAN.saved.noneNear, CLEAN.saved.ciphers);
});
test("the page says what is recorded, what is computed here and what is not on the site", () => {
  const page = readFileSync(new URL("../scripts/royal-books/methods/Raziel.jsx", import.meta.url), "utf8"); for (const say of ["באתר רזיאל עדיין לא מפעיל כלים בעצמו", "שום שורה לא נכתבה", "ניסוי בלבד", "קריאה אפשרית, לא תוצאה"]) assert.ok(page.includes(say), say);
  assert.doesNotMatch(page, /supabase|fetch\(|localStorage/i);
});
