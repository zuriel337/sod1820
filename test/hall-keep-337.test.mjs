// One rule for what can be kept in the Hall (ZURIEL 25.12.2026: "save buttons only where they have value", and the same for the research button).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const { outputFiles } = await build({ stdin: { contents: `export * from "./src/components/heichal/methods/kept.js"; export { readTopic } from "./src/lib/research/textMethods2029/topic.js"; export { saidOf } from "./src/components/heichal/methods/spaces.js"; export { entityIdentity } from "./src/lib/research/researchSyncState.js"; export { offeredFinding } from "./src/lib/research/softOffer2029.js"; export { workspaceResearchHref } from "./src/lib/research/razielWorkspaceProjection2029.js";`, resolveDir: process.cwd(), loader: "js" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const kept = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
const subject = (q, tanakh) => { const topic = kept.readTopic(q); return kept.subjectThing({ said: kept.saidOf({ step: tanakh ? "done" : "text", tanakh }, topic), link: "/heichal?x=1" }); };

test("a word is kept with its value, a number as the number, and a passage as the passage and never as the opening words that nobody asked for", () => {
  assert.deepEqual(subject("אור"), { value: { expression: "אור", method: "רגיל", resultValue: 207 } });
  assert.equal(subject("337").value.resultValue, 337); assert.equal(subject("337").value.expression, "");
  const psalm = subject("תהלים קיט").thing; assert.equal(psalm.type, "source"); assert.equal(psalm.title, "תהלים קיט"); assert.equal(psalm.link, "/heichal?x=1");
  const calc = { expression: "אור", method: "מילוי", resultValue: 300 }; assert.deepEqual(kept.subjectThing({ said: null, calc }), { value: calc }, "a calculation that was made is kept as it is");
  assert.equal(kept.subjectThing({ said: null }), null);
});
test("a door, a list and a view without a subject hold nothing to keep; a searched word and a run that was asked for do", () => {
  for (const [view, here] of [["palace", {}], ["palace", { on: "odd,steps" }], ["findings", {}], ["topic", {}], ["cards", {}], ["walk", {}]]) assert.deepEqual(kept.viewThing({ view, here, ran: { title: "הנפה", say: "x" } }), {}, view);
  const word = kept.viewThing({ view: "palace", here: { lab: "methods", v: "palace", on: "word", w: "חרב" } }); assert.equal(word.value.resultValue, 210); assert.match(word.link, /v=palace/); assert.equal(word.own, true, "the palace itself is shared, not a page of a number");
  assert.deepEqual(kept.viewThing({ view: "palace", here: { w: "חרב", at: "ישעיהו נג" } }), {}, "an open chapter answers for itself");
  assert.deepEqual(kept.viewThing({ view: "cards", here: { m: "sieve", t: "own" }, ran: null }), {});
  const run = kept.viewThing({ view: "cards", here: { lab: "methods", m: "sieve", w: "מים" }, ran: { title: "הנפה", say: "״מים״ כתובה 10 פעמים", result: 10 } }).thing;
  assert.equal(run.type, "finding"); assert.match(run.title, /^הנפה: /); assert.equal(run.metadata.result, 10); assert.equal(kept.workspaceResearchHref(run), run.link, "the way back opens the same run");
});
test("one result is one line in the personal area, whatever the order of its address, and it never claims to be approved or asks to be saved", () => {
  const of = address => kept.resultThing({ title: "הנפה", say: "a", address }), one = of({ m: "sieve", w: "מים", t: "torah" });
  assert.equal(kept.entityIdentity(one), kept.entityIdentity(of({ t: "torah", w: "מים", m: "sieve", lab: "methods" }))); assert.notEqual(kept.entityIdentity(one), kept.entityIdentity(of({ m: "sieve", w: "אש", t: "torah" })));
  assert.equal(one.metadata.status, null); assert.equal(kept.offeredFinding(one), null);
  const verse = kept.verseThing({ place: "בראשית ב, ד", words: ["יהוה", "אלהים"], total: 112, link: "/heichal" }); assert.equal(verse.type, "verse"); assert.doesNotMatch(verse.metadata.text, /יהוה/);
});
test("a verse of the laboratory of the Tanakh is taken as a place alone, and is the same verse the palace keeps", () => {
  const one = kept.placeThing({ book: "שמואל א׳", chapter: 2, verse: 3, to: 3, title: "x", link: "https://example.invalid" }); assert.equal(one.title, "שמואל א ב, ג"); assert.match(one.link, /^\/heichal\?lab=methods&v=palace&at=[^&]+&p=3$/);
  assert.equal(kept.entityIdentity(one), kept.entityIdentity(kept.verseThing({ place: "שמואל א ב, ג", words: ["x"], total: 1, link: "/heichal" })));
  assert.equal(kept.placeThing({ book: "בראשית", chapter: 1, verse: 1, to: 5 }).title, "בראשית א, א–ה");
  for (const bad of [null, {}, { book: "ספר יצירה", chapter: 1, verse: 1, to: 1 }, { book: "בראשית", chapter: 51, verse: 1, to: 1 }, { book: "בראשית", chapter: 1, verse: 3, to: 2 }, { book: "בראשית", chapter: "1", verse: 1, to: 1 }]) assert.equal(kept.placeThing(bad), null);
});
test("one row in every place: the Hall and the museum use the site's own actions, and a pasted text is never handed on", () => {
  const row = read("src/components/heichal/HallKeep2029.jsx"), actions = read("src/components/experience2029/ResearchActions2029.jsx"), lab = read("src/components/heichal/methods/MethodsLab2029.jsx");
  assert.match(row, /<ResearchActions2029 /); assert.match(row, /if \(!thing && !value\) return share/); assert.doesNotMatch(row, /PersonalSaveButton2029|addToResearch|localStorage/);
  for (const file of ["src/components/heichal/methods/Keep.jsx", "src/components/heichal/methods/Chamber.jsx", "src/components/heichal/methods/MethodsLab2029.jsx", "src/pages/AhavatRoyalBook2029Page.jsx"]) assert.match(read(file), /<HallKeep2029 /, file);
  assert.match(lab, /\[q\.t, q\.t2\]\.includes\("own"\)/); assert.match(actions, /const finding=given \|\| \{/); assert.match(actions, /if\(!valid && !given\)return/);
  // the doors of the books are shared and hold nothing to keep
  for (const file of ["src/pages/RoyalLibrary2029Page.jsx", "src/pages/AhavatEntrance2029Page.jsx", "src/pages/AhavatPart2029Page.jsx"]) assert.doesNotMatch(read(file), /HallKeep2029|PersonalSaveButton2029/, file);
  assert.equal((read("src/components/heichal/methods/Pass.jsx").match(/<PersonalSaveButton2029 /g) || []).length, 1); assert.equal((read("src/components/books2029/royal/RoyalFindings2029.jsx").match(/<PersonalSaveButton2029 /g) || []).length, 1);
});
