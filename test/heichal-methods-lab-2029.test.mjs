// The private room of the sixteen methods in the Hall: one engine, the canonical text letter for letter, a free subject through the product's own composer,
// and no trace of it for a visitor.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
registerHooks({ load(url, context, next) { return url.endsWith(".json") && url.startsWith("file:") ? { format: "module", shortCircuit: true, source: `export default ${readFileSync(new URL(url), "utf8")}` } : next(url, context); } });
const lib = name => import(new URL(`../src/lib/research/textMethods2029/${name}`, import.meta.url)), work = name => new URL(`../scripts/royal-books/methods/${name}`, import.meta.url), json = name => JSON.parse(readFileSync(work(name), "utf8")), src = name => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
const { open } = await import(work("run-tool.mjs")), { composeResearchW2 } = await import("../src/lib/research/researchComposerW2.js"), { CAPABILITY, createTextMethodsExecutor } = await lib("executor.js"), { readTopic, offers, met } = await lib("topic.js"), { secondReading } = await lib("tanakh.js"), { FINDINGS } = await lib("findings.js"), { CANONICAL_SAYS } = await lib("canonical.js"), { STATES } = await lib("verify.js");
const ask = async (topic, more = {}) => { const bundle = await composeResearchW2({ question: topic, rawInput: topic, requestedCapabilities: [CAPABILITY], executors: { [CAPABILITY]: createTextMethodsExecutor({ open, ask: { topic, ...more } }) } }); return { bundle, out: bundle.capability_trace.find(c => c.key === CAPABILITY) }; };

test("the laboratory reads the canonical text letter for letter, and the second reading only takes away what it names", async () => {
  const stream = readFileSync(new URL("../tools/els/data/tk-letters.txt", import.meta.url), "utf8").trim(), final = s => s.replace(/[ךםןףץ]/g, c => "כמנפצ"["ךםןףץ".indexOf(c)]), tanakh = await open("tanakh"), letters = final(tanakh.verses.flat().join(""));
  assert.equal(letters.length, 1204583); assert.equal(createHash("sha256").update(letters).digest("hex"), createHash("sha256").update(final(stream)).digest("hex"));
  const clean = final(secondReading(tanakh).verses.flat().join("")); assert.ok(clean.length < letters.length); assert.equal(clean.slice(0, 304805), letters.slice(0, 304805), "the Torah has nothing to take away");
});
test("a visitor has no such room: the switch asks for the private review, and nothing of it is imported by a page", () => {
  assert.match(src("lib/research/textMethods2029/gate.js"), /VITE_ROYAL_METHODS_LAB\s*===\s*"owner-only"[\s\S]*VITE_BOOK_PUBLICATION_REVIEW_PREVIEW\s*===\s*"true"/);
  assert.match(src("pages/Heichal2029Page.jsx"), /= import\.meta\.env\.VITE_ROYAL_METHODS_LAB === "owner-only" && import\.meta\.env\.VITE_BOOK_PUBLICATION_REVIEW_PREVIEW === "true" \? React\.lazy[^;]*import\("\.\.\/components\/heichal\/methods\/MethodsLab2029\.jsx"\)/); assert.doesNotMatch(src("pages/Heichal2029Page.jsx"), /from "[^"]*heichal\/methods\//);
  for (const f of ["components/heichal/royal20/map.js", "data/hallRegistrations2029.js"]) assert.match(src(f), /\.\.\.\(METHODS_LAB ?\?/); assert.match(src("components/heichal/royal20/Hall.jsx"), /const Discovery=import\.meta\.env\.VITE_ROYAL_METHODS_LAB === "owner-only" && import\.meta\.env\.VITE_BOOK_PUBLICATION_REVIEW_PREVIEW === "true" \? React\.lazy/); assert.doesNotMatch(src("components/heichal/royal20/live.js").match(/openLabs=new Set\([^)]*\)/)[0], /methods/);
});
test("there is one engine: the workshop's modules only pass it on", () => {
  for (const f of ["model.js", "tools.js", "palace.js", "study.js", "cards.js", "findings.js", "handoff.js", "station.js", "numbers.js"]) assert.match(readFileSync(work(f), "utf8"), new RegExp(`export \\* from "[./]*src/lib/research/textMethods2029/${f.replace(".", "\\.")}"`), f);
  assert.ok(!readdirSync(new URL("../src/lib/research/textMethods2029/", import.meta.url)).some(f => /engine|registry/i.test(f)));
});
test("a free subject is read as what it is, and a method that has nothing to ask says what it lacks", () => {
  for (const [said, kind] of [["אור", "word"], ["ענן, אש", "words"], ["כה אמר", "phrase"], ["תהלים קיט", "passage"], ["תהלים יד, תהלים נג", "passages"], ["337", "number"], ["במדבר לג, א–מט", "passage"], ["", "none"]]) assert.equal(readTopic(said).kind, kind, said);
  const list = offers(readTopic("אור")); assert.equal(list.length, 16); for (const o of list) assert.ok(o.fits || o.lacks, o.id);
});
test("every answer passes the same seven stages, waits for a person, and travels as a candidate through the product's composer", async () => {
  const { bundle, out } = await ask("אור"); assert.equal(out.executed, true); assert.ok(out.trace.runs.length >= 3);
  for (const { run, stages } of out.trace.runs) { assert.equal(stages.length, 7, run.tool); assert.ok(stages.every(s => STATES[s.state] && s.say), run.tool); assert.equal(stages.at(-1).state, "waits"); }
  assert.ok(bundle.findings.every(f => f.stage === "candidate"));
});
test("a subject that gave nothing beyond chance is a negative result with all its runs, and never a finding", async () => {
  const { bundle, out } = await ask("337"); assert.equal(out.status, "negative_result"); assert.equal(out.trace.runs.length, 3); assert.equal(bundle.findings.length, 0);
  assert.equal((await ask("blockchain")).out.status, "context_required");
});
test("two passages are both asked, and a meeting of words is held against chance", async () => {
  const { out } = await ask("תהלים יד, תהלים נג"); assert.deepEqual([...new Set(out.trace.runs.map(r => r.run.args.passage))].sort(), ["תהלים יד", "תהלים נג"]);
  const m = met({ topic: readTopic("ענן, אש"), tanakh: await open("tanakh") }); assert.ok(m.where.length > m.usual && m.p <= .05 && m.where.every(i => m.sets.every(s => s.chapters.includes(i))));
});
test("where the canonical text gives another number, the finding says so, with the number of the scan", () => {
  for (const id of Object.keys(CANONICAL_SAYS)) assert.ok(FINDINGS.some(f => f.id === id), id);
  const fits = d => json(`${d}phase3.json`).L9.cities.filter(c => c.state === "fits").length; assert.deepEqual([fits(""), fits("canonical/")], [11, 10]); assert.match(CANONICAL_SAYS.negev, /10 מתוך 15/);
});
test("the entrance counts with the site's own calculator, and the walk is read only when somebody walks in", () => {
  const door = src("components/heichal/methods/Entrance.jsx"); assert.match(door, /import \{ calcGem \} from "\.\.\/\.\.\/\.\.\/lib\/gematriaCore\.js"/); assert.match(door, /import\("\.\/labBodies\.js"\)/); assert.doesNotMatch(door, /from "[^"]*(three|walkScene|labBodies)/);
});
