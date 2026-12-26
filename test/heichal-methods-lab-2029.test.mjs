// The laboratory of discovery in the Hall: one subject in every calculation space, one engine, the canonical text letter for letter, a free subject through
// the product's own composer, and one set of colours with the Hall around it.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
registerHooks({ load(url, context, next) { return url.endsWith(".json") && url.startsWith("file:") ? { format: "module", shortCircuit: true, source: `export default ${readFileSync(new URL(url), "utf8")}` } : next(url, context); } });
const lib = name => import(new URL(`../src/lib/research/textMethods2029/${name}`, import.meta.url)), work = name => new URL(`../scripts/royal-books/methods/${name}`, import.meta.url), json = name => JSON.parse(readFileSync(work(name), "utf8")), src = name => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
const { open } = await import(work("run-tool.mjs")), { composeResearchW2 } = await import("../src/lib/research/researchComposerW2.js"), { CAPABILITY, createTextMethodsExecutor } = await lib("executor.js"), { readTopic, offers, met } = await lib("topic.js"), { secondReading } = await lib("tanakh.js"), { FINDINGS } = await lib("findings.js"), { CANONICAL_SAYS } = await lib("canonical.js"), { STATES } = await lib("verify.js");
const ask = async (topic, more = {}) => { const bundle = await composeResearchW2({ question: topic, rawInput: topic, requestedCapabilities: [CAPABILITY], executors: { [CAPABILITY]: createTextMethodsExecutor({ open, ask: { topic, ...more } }) } }); return { bundle, out: bundle.capability_trace.find(c => c.key === CAPABILITY) }; };

test("the laboratory reads the canonical text letter for letter, and the second reading only takes away what it names", async () => {
  const stream = readFileSync(new URL("../tools/els/data/tk-letters.txt", import.meta.url), "utf8").trim(), final = s => s.replace(/[ךםןףץ]/g, c => "כמנפצ"["ךםןףץ".indexOf(c)]), tanakh = await open("tanakh"), letters = final(tanakh.verses.flat().join(""));
  assert.equal(letters.length, 1204583); assert.equal(createHash("sha256").update(letters).digest("hex"), createHash("sha256").update(final(stream)).digest("hex"));
  const clean = final(secondReading(tanakh).verses.flat().join("")); assert.ok(clean.length < letters.length); assert.equal(clean.slice(0, 304805), letters.slice(0, 304805), "the Torah has nothing to take away");
});
test("the room is open to every visitor by the one switch of the Hall, and is read only when it is entered", async () => {
  const { HALL_ROOMS } = await import("../src/data/hallRegistrations2029.js"), { flagged } = await import("../src/lib/productLifecycle2029.js"); assert.equal(flagged(HALL_ROOMS.methods.availability, {}).state, "open");
  const page = src("pages/Heichal2029Page.jsx"); assert.match(page, /const MethodsLab = React\.lazy\(/); assert.doesNotMatch(page, /from "[^"]*heichal\/methods\//); assert.doesNotMatch(page + src("components/heichal/royal20/Hall.jsx") + src("components/heichal/royal20/map.js"), /VITE_ROYAL_METHODS_LAB/);
});
test("the texts the laboratory opens are the ones their maker writes, byte for byte", () => {
  const made = mkdtempSync(join(tmpdir(), "texts-")), kept = fileURLToPath(new URL("../public/book-data/methods/", import.meta.url));
  try { execFileSync(process.execPath, [fileURLToPath(work("build-texts.mjs")), made]); const files = readdirSync(made).sort(); assert.deepEqual(readdirSync(kept).sort(), files); for (const f of files) assert.ok(readFileSync(join(made, f)).equals(readFileSync(join(kept, f))), f); } finally { rmSync(made, { recursive: true, force: true }); }
});
test("one subject stands in every calculation space, by the site's own calculator, and a space that has nothing to count says so", async () => {
  const { SPACES, LAST_STOP, PLACES, saidOf, sidesOf, triangle, figureOf, spaceAt, stopOf } = await import("../src/components/heichal/methods/spaces.js"), { calcGem } = await import("../src/lib/gematriaCore.js");
  assert.deepEqual(SPACES.map(s => s.id), ["letters", "space", "math", "cross", "chapters", "cipher", "methods"]); assert.equal(PLACES.length, LAST_STOP + 1);
  for (const s of SPACES.filter(s => s.stop)) { assert.equal(spaceAt(s.stop), s.id); assert.equal(stopOf(s.id), s.stop); assert.ok(s.enter, s.id); }
  const said = q => saidOf({ step: "idle" }, readTopic(q)), torah = said("אהבת תורה");
  assert.equal(torah.value.total, calcGem("אהבת תורה")); assert.equal(torah.value.total, 1019); assert.deepEqual(torah.shape.rows.map(r => r.sum), [1, 7, 806, 205]); assert.equal(torah.shape.empty, 2); assert.equal(torah.number.prime.index, 171);
  for (const n of [1, 13, 337, 1820, 6000]) assert.equal(sidesOf(n).sides.reduce((a, b) => a * b, 1), n, String(n));
  const letters = [..."בראשיתברא"].map(c => [c, calcGem(c)]); assert.equal(triangle(letters).rows.reduce((a, r) => a + r.sum, 0), calcGem("בראשיתברא"));
  assert.ok(figureOf("letters", said("1820")).lacks && figureOf("cross", said("תהלים קיט")).lacks); assert.equal(said("1820").number.total, 1820);
});
test("the document of the laboratories takes the colours of the room, and they are the same in the Hall, the room and the document", async () => {
  const { ROOM } = await import("../src/components/heichal/roomColours.js"), room = src("components/heichal/methods/methods.css"), hall = src("components/heichal/royal20/gates.css"), paper = readFileSync(new URL("../public/royal337/heichal-v20.html", import.meta.url), "utf8");
  for (const [light, { ink, soft, line }] of Object.entries(ROOM)) { const rule = room.match(light === "dark" ? /^\.hm\{([^}]*)\}/m : new RegExp(`^\\.hm\\[data-light=${light}\\]\\{([^}]*)\\}`, "m"))[1]; for (const [k, v] of Object.entries({ ink, soft, line })) assert.ok(rule.includes(`--g-${k}:${v};`), `${light} ${k}`); assert.ok(hall.includes(`--mut:${soft};--fg:${ink};`), light); }
  const skin = paper.slice(paper.indexOf("/*room*/"), paper.indexOf("/*end room*/")); assert.ok(skin.length > 1000); assert.doesNotMatch(skin, /#[0-9a-f]{3,8}\b(?=[;,)}! ])/i, "no colour of its own"); for (const f of ["components/heichal/methods/LabFrame.jsx", "pages/Heichal2029Page.jsx"]) assert.match(src(f), /room: ?roomColours\(frame\.current, ?light\)/, f);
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
  const door = src("components/heichal/methods/Entrance.jsx"); assert.match(src("components/heichal/methods/spaces.js"), /import \{[^}]*\bcalcGem\b[^}]*\} from "\.\.\/\.\.\/\.\.\/lib\/gematriaCore\.js"/); assert.match(door, /import\("\.\/labBodies\.js"\)/); assert.doesNotMatch(door, /from "[^"]*(three|walkScene|labBodies)/);
});
test("a chapter and a number open the rooms of the letters too, with words of the canonical text that are named as such", async () => {
  const { openingOf, saidOf, figureOf } = await import("../src/components/heichal/methods/spaces.js"), { calcGem } = await import("../src/lib/gematriaCore.js"), tanakh = await open("tanakh");
  assert.deepEqual(openingOf(readTopic("תהלים קיט"), tanakh), { text: "אשרי תמימי דרך", from: "passage", place: "תהלים קיט" });
  const number = openingOf(readTopic("337"), tanakh); assert.equal(calcGem(number.text), 337); assert.equal(openingOf(readTopic("אור"), null), null);
  tanakh.verses.forEach((v, i) => { if (i && tanakh.parashaOf[i] === tanakh.parashaOf[i - 1]) return; assert.ok(v.length, String(i)); });
  const said = saidOf({ step: "done", tanakh, out: { trace: { runs: [] } } }, readTopic("תהלים קיט")); for (const id of ["letters", "space", "math", "cross", "cipher"]) assert.ok(!figureOf(id, said).lacks, id);
  assert.ok(figureOf("letters", saidOf({ step: "open" }, readTopic("תהלים קיט"))).waits); assert.ok(!openingOf({ passages: ["תהלים א"], words: [] }, tanakh).text.includes("יהוה"));
});
test("every calculation space has its picture, in one order for the laboratory, the Hall and the maker of the sheets", async () => {
  const { SPACES } = await import("../src/components/heichal/methods/spaces.js"), order = readFileSync(new URL("../scripts/royal-books/rooms/rooms.js", import.meta.url), "utf8").match(/ROOMS = (\[[^\]]+\])/)[1], hall = src("components/heichal/royal20/Palace.jsx").match(/ALCOVES=(\[[^\]]+\])/)[1];
  const rooms = JSON.parse(order), alcoves = JSON.parse(hall.replaceAll("'", '"')); assert.equal(rooms.length, alcoves.length); assert.deepEqual(rooms.slice(-2), ["calculator", "discovery"]); assert.deepEqual(alcoves.slice(-2), ["calculator", "methods"]);
  for (const s of SPACES) { assert.equal(rooms[s.at], s.id, s.id); assert.equal(alcoves[s.at], s.id === "methods" ? "trials" : s.room, s.id); }
  for (const css of ["components/heichal/royal20/gates.css", "components/heichal/methods/methods.css"]) assert.match(src(css), new RegExp(`calc\\(var\\(--at\\)/${rooms.length - 1}\\*100%\\) 0/${rooms.length}00% 100%`), css);
  for (const light of ["dark", "light", "parchment"]) { const file = readFileSync(new URL(`../src/components/heichal/methods/art/rooms-${light}.webp`, import.meta.url)); assert.ok(file.length > 20000 && file.length < 200000, `${light} ${file.length}`); }
});
test("the cipher stands in the Hall as the cipher laboratories, marked as being built, still open and still found by its old name", async () => {
  const { HALL_ROOMS } = await import("../src/data/hallRegistrations2029.js"), { findRooms, roomOpen } = await import("../src/components/heichal/royal20/destinations.js"), { SPACES } = await import("../src/components/heichal/methods/spaces.js");
  const { title, badge } = HALL_ROOMS.cipher, space = SPACES.find(s => s.id === "cipher");
  assert.deepEqual([title, badge], ["מעבדות הצופן", "בבנייה"]); assert.deepEqual([space.title, space.badge], [title, badge]);
  assert.equal(roomOpen("cipher", {}), true); for (const q of ["הצופן התנ״כי", "הצופן", "מעבדות הצופן"]) assert.ok(findRooms(q, {}).some(r => r.id === "cipher"), q);
});

test("under the walk every line says what it opens, and the line of the stations follows the header that folds away", async () => {
  const { readFileSync } = await import("node:fs"), read = name => readFileSync(new URL(`../src/components/heichal/${name}`, import.meta.url), "utf8");
  const keep = read("HallKeep2029.jsx"), lab = read("methods/MethodsLab2029.jsx"), css = read("methods/methods.css"), walk = read("methods/Entrance.jsx");
  assert.match(keep, /לדף המלא של \{n\}/); assert.match(keep, /מה קשור ל־\{n\}/); assert.doesNotMatch(keep, />חלונית|בעץ האחד/);
  assert.match(lab, /\["walk", "one"\]\.includes\(view\) \? <More /, "doors in words under the research, tabs only over a view of their own");
  assert.match(walk, /s\.badge \|\| f\.lacks \|\| f\.unit/, "a figure is told with its unit");
  assert.match(css, /\[data-fold=away\] \.en\[data-live\]>\.hall-steps\{top:env\(safe-area-inset-top\)\}/);
});
