// The study of the author's methods: each must still give his numbers on the Torah, run on texts he did not use, and keep its negative results.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { openTorah } from "../src/components/books2029/royal/torahRoom2029.js";
import { VALID_STAGES } from "../src/lib/research/universalFinding.js";
import * as M from "../scripts/royal-books/methods/model.js";
import { ELSEWHERE, GROUPS, METHODS, SIDES, STATES } from "../scripts/royal-books/methods/study.js";
import { NAKH, encode, nakhText } from "../scripts/royal-books/methods/build-texts.mjs";
import { experiments } from "../scripts/royal-books/methods/experiments.mjs";
import { secondReading } from "../src/lib/research/textMethods2029/tanakh.js";
import { findingOf, stationsOf } from "../scripts/royal-books/methods/handoff.js";

const read = name => readFileSync(new URL(`../public/book-data/${name}`, import.meta.url), "utf8");
const torah = M.torahText(openTorah(read("ahavat-torah.torah-words.txt"), JSON.parse(read("ahavat-torah.census.json")))), all = M.scopeOf(torah);
const open = title => { const b = nakhText(title); return M.packText({ title, chapters: b.chapters, text: b.verses.map(v => v.map(encode).join(" ")).join("\n") }); };

test("the sieve keeps the author's number and says what was removed", () => {
  assert.equal(M.sieve(torah, "יהוה", "prefixed", all).total, 1820);
  assert.equal(M.sieve(torah, "משה", "prefixed", all).total, 649);
  // The two words written משה and read otherwise (Exodus 12:4, Deuteronomy 15:2).
  const out = torah.refs.flatMap((r, v) => (["1.12.4", "4.15.2"].includes(r.join(".")) ? M.sieve(torah, "משה", "prefixed", all).hits.filter(h => h.verse === v).map(h => `${h.verse}.${h.index}`) : []));
  assert.equal(out.length, 2);
  assert.equal(M.sieve(torah, "משה", "prefixed", all, out).total, 647);
});
test("the author's other numbers come back from the same text", () => {
  const silence = M.silence(torah, "יהוה", "prefixed", all), ruled = M.centre(torah, "doubles", all), bare = M.centre(torah, "doubles", all, false), P = s => M.passage(torah, s);
  assert.equal(silence.letters, 17120);
  assert.deepEqual([ruled.total, ruled.middles.map(m => [m.order, m.text])], [89, [[45, "דרש דרש"]]]);
  assert.equal(bare.total, 91);
  assert.notEqual(bare.middles[0].text, "דרש דרש");
  assert.deepEqual(M.layers(torah, "יהוה", "prefixed", all, 26), { total: 1820, size: 26, full: 70, rest: 0 });
  assert.equal(M.building(torah, ["b0", "b1", "b2", "b3", "b4"], "names").sum, 1820);
  assert.equal(torah.at(M.nth(torah, "names", 1383).verse), "דברים ו, יב");
  assert.equal(torah.at(M.nth(torah, "verses", 440).verse), "בראשית יח, טו");
  assert.equal(M.span(torah, P("בראשית כב, א–יט")).words, 307);
  assert.equal(M.steps(torah, "יהוה", "prefixed", all).places, 5);
  assert.deepEqual(M.absence(torah, P("במדבר לג, א–מט")).missing.map(r => r.letter), ["ז"]);
  assert.equal(M.census(torah, P("במדבר א, כ–מג"), 603550).gap, 0);
});
test("the Prophets and Writings are the canonical text letter for letter, and its paragraph marks leave only in the second reading", async () => {
  const { open: packed } = await import("../scripts/royal-books/methods/run-tool.mjs");
  const words = NAKH.reduce((n, t) => n + nakhText(t).verses.reduce((k, v) => k + v.length, 0), 0);
  assert.equal(words, 230040);
  assert.equal(nakhText("תהלים").verses.length, 2527);
  for (const t of ["ישעיהו", "איוב"]) { const text = await packed(t); const marks = text => text.verses.flat().filter(w => w === "פ" || w === "ס").length; assert.ok(marks(text) > 0, t); assert.equal(marks(secondReading(text)), 0, t); }
});
test("the methods run on a text the author did not use, and on one the reader pastes", () => {
  const amos = open("עמוס"), s = M.passage(amos, "א ג – ב טז"), f = M.formula(amos, s, "כה אמר יהוה"), fire = f.words.find(w => w.word === "אש");
  assert.deepEqual([f.items.length, fire.in, amos.at(f.items[fire.not[0]].from)], [8, 7, "עמוס ב, ו"]);
  assert.ok(f.words.length > M.formulaControl(amos, f.items, s).top);
  const mine = M.ownText("אור גדול אור\nוחושך לא ראו אור");
  assert.equal(M.sieve(mine, "אור", "exact", M.scopeOf(mine)).total, 3);
  assert.equal(M.ownText("hello 123"), null);
});
test("every experiment on the page is what the code gives now, and the negative ones stay", () => {
  const now = experiments();
  assert.deepEqual(JSON.parse(readFileSync(new URL("../src/lib/research/textMethods2029/experiments.json", import.meta.url), "utf8")), JSON.parse(JSON.stringify(now)), "run node scripts/royal-books/methods/experiments.mjs");
  for (const id of ["nth", "span", "building"]) assert.ok(now.rows.some(r => r.method === id && r.verdict === "chance"), id);
  for (const m of METHODS) assert.ok(now.rows.some(r => r.method === m.id), `${m.id} was never tried on a new example`);
});
test("each method says what it is, where it comes from and where it would be written; none is called a rule or a gematria method", () => {
  assert.equal(METHODS.length, 16);
  assert.deepEqual(GROUPS.flatMap(g => g[1]).sort(), METHODS.map(m => m.id).sort());
  // one laboratory, two sides: what searches the Torah itself, and what calculates on the numbers that came out of it
  assert.deepEqual(SIDES.map(s => [s.id, s.groups.flatMap(g => g[1]).length]), [["text", 12], ["number", 4]]); assert.deepEqual(SIDES[1].groups.flatMap(g => g[1]), ["census", "span", "layers", "building"]);
  for (const m of METHODS) {
    for (const k of ["title", "ask", "page", "kind", "did", "needs", "does", "gives", "limit", "parallel", "home"]) assert.ok(m[k], `${m.id}.${k}`);
    assert.ok(STATES[m.state] && m.sheet >= 1 && m.sheet <= 100 && m.book.length && m.fresh.length, m.id);
    assert.ok(new RegExp(`\\n  ${m.id}\\(`).test(readFileSync(new URL("../src/components/heichal/methods/runs.jsx", import.meta.url), "utf8")), `${m.id} has no run`);
    assert.ok(!/gematria_methods|type=rule/.test(m.home), m.id);
  }
  assert.ok(ELSEWHERE.length >= 5);
});
test("a result travels only in the shapes the product has: known stations, and a candidate that nobody approved", () => {
  const method = METHODS.find(m => m.id === "absence"), text = open("מלכים ב"), scope = M.scopeOf(text, "p0"), run = { big: "צ׳", say: "אין צ׳", check: "נדיר", places: [scope.from, scope.to], number: null, note: "" };
  const steps = stationsOf({ method, run, text });
  assert.deepEqual(steps.map(s => s.entity_type), ["source", "verse", "verse"]);
  assert.equal(stationsOf({ method, run: { ...run, number: 77 }, text }).at(-1).entity_ref, "77");
  const f = findingOf({ method, run, text, scope, line: "" });
  assert.equal(f.stage, "candidate");
  assert.ok(VALID_STAGES.includes ? VALID_STAGES.includes(f.stage) : VALID_STAGES.has(f.stage));
  assert.equal(f.verification.verification_state, "not_tested");
});
test("the laboratory saves nothing, and a pasted text never reaches the address or the network", () => {
  const files = [...["MethodsLab2029.jsx", "Topic.jsx", "Entrance.jsx", "useResearch.js", "runs.jsx", "uses.jsx"].map(f => `components/heichal/methods/${f}`), ...["handoff.js", "model.js", "study.js", "topic.js", "executor.js"].map(f => `lib/research/textMethods2029/${f}`)].map(f => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8")).join("\n");
  assert.ok(!/localStorage|sessionStorage|supabase|\.insert\(|\.upsert\(|method:\s*"POST"/i.test(files));
  assert.ok(!/put\(\{[^}]*\bown\b/.test(files) && !/fetch\([^)]*own/.test(files));
});
