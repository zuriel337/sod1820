// The second study: what it found, what it did not, and the preview built on it. The findings are held to the text itself and to the second
// implementation (repro.json), so that a sentence on the page cannot drift from the scans.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
// The page's modules import their data as JSON, as the bundler does.
registerHooks({ load(url, context, next) { return url.endsWith(".json") && url.startsWith("file:") ? { format: "module", shortCircuit: true, source: `export default ${readFileSync(new URL(url), "utf8")}` } : next(url, context); } });
const at = name => import(new URL(`../scripts/royal-books/methods/${name}`, import.meta.url)), json = name => JSON.parse(readFileSync(new URL(`../scripts/royal-books/methods/${name}`, import.meta.url), "utf8")), read = name => readFileSync(new URL(`../public/book-data/${name}`, import.meta.url), "utf8");
const M = await at("model.js"), P = await at("palace.js"), { FINDINGS, LEVELS } = await at("findings.js"), { METHODS } = await at("study.js"), { CARDS, SOURCE, candidateOf } = await at("cards.js"), S = await at("station.js"), { candidateFinding } = await at("handoff.js"), { NAKH, encode, nakhText } = await at("build-texts.mjs"), { extraLetters } = await at("cipher-audit.mjs");
const { openTorah } = await import("../src/components/books2029/royal/torahRoom2029.js"), { VALID_STAGES } = await import("../src/lib/research/universalFinding.js");
const REPRO = json("repro.json"), DEEP = json("deep.json"), LOCAL = json("deep-local.json"), JOIN = json("deep-join.json");
const torah = M.torahText(openTorah(read("ahavat-torah.torah-words.txt"), JSON.parse(read("ahavat-torah.census.json")))), packed = new Map([["torah", torah]]);
const open = async title => { if (!packed.has(title)) { const b = nakhText(title); packed.set(title, M.packText({ title, chapters: b.chapters, text: b.verses.map(v => v.map(encode).join(" ")).join("\n") })); } return packed.get(title); };
const texts = [torah]; for (const t of NAKH) texts.push(await open(t)); const TANAKH = P.chaptersOf(texts);
const plain = where => where.replace(/ (\d+):(\d+)$/, (_, c, v) => ` ${M.numeral(+c)}, ${M.numeral(+v)}`), after = (text, opener) => { const size = opener.split(" ").length, out = []; text.verses.forEach((v, i) => { for (let j = 0; j + size <= v.length; j++) if (v.slice(j, j + size).join(" ") === opener) out.push([v[j + size] || "", text.at(i), v.slice(j + size)]); }); return out; };

test("the second implementation gives the same results as the first", () => {
  for (const s of ["A", "B", "C"]) { assert.deepEqual([DEEP.G1[s].of, DEEP.G1[s].seen], REPRO.absence[s].slice(0, 2)); assert.equal(DEEP.G6[s].ratio, REPRO.seven[s]); assert.equal(DEEP.G8[s].seen, REPRO.ownValue[s]); assert.equal(JOIN.C1[s].seen, REPRO.steps[s][0]); }
  assert.deepEqual(Object.fromEntries(LOCAL["D7-torah"].map(r => [r.letter, r.letters])), REPRO.longest);
  assert.deepEqual(LOCAL["D7-torah"].filter(r => r.corrected <= .05).map(r => r.letter).sort(), [...REPRO.longestHolm].sort());
  assert.deepEqual(DEEP.G9.A.rows.map(r => [r.a, r.b, r.seen, +r.usual.toFixed(2)]), REPRO.avoid.pairs);
  for (const [book, [, [before, left, came]]] of Object.entries(REPRO.border)) { const mine = JOIN.C4.find(r => r.book === book && r.before === M.numeral(before)); assert.deepEqual([mine.left, mine.came], [left, came]); }
  // Known difference: the first run counts two more closings, both in round numbers; the second did not read them as sums. The larger claim is not made anywhere.
  assert.deepEqual([DEEP.G5.A.seen, REPRO.closures.A.length], [8, 6]);
});
test("every exact finding is counted again from the text", async () => {
  const said = (id, n) => assert.equal(FINDINGS.find(f => f.id === id).number, n), ez = after(await open("יחזקאל"), "כה אמר"), am = after(await open("עמוס"), "כה אמר");
  const lemor = after(torah, "וידבר יהוה אל משה"), silent = lemor.filter(([, , rest]) => !rest.includes("לאמר")).map(x => x[1]); assert.deepEqual([lemor.length, silent], [REPRO.odd.torah, REPRO.odd.silent.map(plain)]); said("lemor", 91);
  const all = after(torah, "וידבר יהוה אל"); assert.deepEqual([all.length, all.filter(x => x[0] === "אהרן").map(x => x[1])], [93, ["ויקרא י, ח", "במדבר יח, ח"]]); said("aaron", 93);
  assert.deepEqual([ez.length, ez.filter(([, , r]) => !(r[0] === "אדני" && r[1] === "יהוה")).map(x => x[1])], [126, ["יחזקאל יא, ה", "יחזקאל כא, ח", "יחזקאל כא, יד", "יחזקאל ל, ו"]]); said("sword", 126);
  const moses = after(torah, "כאשר צוה").filter(x => x[1].startsWith("שמות ")), priests = after(torah, "כאשר צוה").filter(x => x[1].startsWith("ויקרא ")); assert.deepEqual([moses.length, moses.filter(x => x[0] !== "יהוה").map(x => x[1]), priests.filter(x => x[0] !== "יהוה").map(x => x[1])], [23, ["שמות טז, כד"], ["ויקרא ט, כא"]]); said("moses", 23);
  assert.deepEqual([am.length, am.filter(x => x[0] === "עמוס").map(x => x[1])], [15, ["עמוס ז, יא"]]); said("amos", 15);
  const kings = [...after(await open("מלכים א"), "החטיא את"), ...after(await open("מלכים ב"), "החטיא את")]; assert.deepEqual([kings.length, kings.filter(x => x[0] !== "ישראל").map(x => [x[0], x[1]])], [18, [["יהודה", "מלכים ב כא, טז"]]]); said("manasseh", 18);
  const goat = after(torah, "שעיר עזים אחד").filter(x => x[1].startsWith("במדבר ")); assert.deepEqual([goat.length, goat.filter(x => x[0] !== "לחטאת").map(x => [x[0], x[1]])], [REPRO.odd.goat, [["לכפר", "במדבר כח, ל"], ["חטאת", "במדבר כט, יא"]]]); said("shavuot", 14);
  // The longest stretch without פ opens inside the first verse of its chapter, and the page says so.
  const v = torah.verses[torah.refs.findIndex(r => r.join(".") === "0.5.1")]; assert.ok(v.includes("ספר") && FINDINGS.find(f => f.id === "ten").say.includes("מן המילה ״ספר״"));
});
test("a finding says how it stands, and what fell stays on the page", () => {
  assert.ok(FINDINGS.every(f => LEVELS[f.level] && f.say && f.check)); assert.equal(new Set(FINDINGS.map(f => f.id)).size, FINDINGS.length);
  for (const level of Object.keys(LEVELS)) assert.ok(FINDINGS.some(f => f.level === level), level);
  for (const f of FINDINGS) { for (const p of f.places) assert.ok(P.placeOf(p) >= 0, p); if (f.go) assert.ok(METHODS.some(m => m.id === new URLSearchParams(f.go).get("m")), f.go); }
  assert.ok(!FINDINGS.some(f => /יהוה/.test(`${f.title}${f.say}${f.check}${f.again || ""}${f.known || ""}`)));
  assert.equal(JOIN.C1b.A.seen, 44); assert.ok(LOCAL.C8.p <= .001 && JOIN.C7.p === 1);
});
test("the palace has a window for every chapter and one plan for the drawing and the space", () => {
  assert.equal(P.BOOKS.reduce((n, b) => n + b.chapters, 0), P.SIZE); assert.ok(TANAKH.list.every(c => c.length)); assert.equal(TANAKH.words, 310018);
  for (let i = 0; i < P.SIZE; i++) assert.equal(P.placeOf(P.chapterOf(i).name), i);
  for (const wide of [true, false]) { const p = P.plan(wide); assert.equal(new Set(p.spots.map(s => s.map(x => x.toFixed(2)).join())).size, P.SIZE); assert.ok(p.spots.every(([x, y]) => x > 0 && x < p.W && y > 0 && y < p.H)); }
  for (const [id] of P.LIGHTS) for (const [, x] of P.lightsOf(id)) { assert.ok(x.says.length && METHODS.some(m => m.id === new URLSearchParams(x.go).get("m"))); }
});
test("every light and every finding opens the run it speaks of", async () => {
  const chapter = (text, v) => text.at(v).split(",")[0], seen = async (go, place) => { const q = Object.fromEntries(new URLSearchParams(go)), text = await open(q.t || "torah"), scope = M.scopeFrom(text, q.s || "torah"); assert.ok(!String(q.s).startsWith("v:") || M.passage(text, q.s.slice(2)), `${go}: no such passage`); if (q.s2) assert.ok(M.passage(await open(q.t2), q.s2.slice(2)), q.s2);
    if (q.m === "formula") { const f = M.formula(text, scope, q.o || "", q.i ? .85 : .6, M.REACH[q.i]); assert.ok(f.items.length >= 3 && f.words.length, `${place}: ${q.o}`); if (q.i && place) assert.ok(f.words.some(w => w.not.some(i => chapter(text, f.items[i].from) === place)), `${place}: ${q.o}`); }
    if (q.m === "absence" && !place) return; if (q.m === "absence" && !FINDINGS.some(x => x.go === go)) assert.ok(M.absence(text, scope).missing.length, place); if (q.m === "steps") assert.ok(M.steps(text, q.w, q.r || "prefixed", scope).places >= 3, `${place}: ${q.w}`); };
  for (const [id] of P.LIGHTS) for (const [i, x] of P.lightsOf(id)) await seen(x.go, P.chapterOf(i).name);
  for (const f of FINDINGS) if (f.go) await seen(f.go, f.with[0] === "breaks" ? f.places[0] : "");
  for (const f of P.research(TANAKH, "יהוה").found) if (f.go) await seen(f.go, f.id === "formula" ? P.chapterOf(f.places[0]).name : "");
});
test("a meeting of methods is held against every meeting that could have been chosen", () => {
  assert.deepEqual([P.waysOf(2), P.waysOf(3), P.waysOf(1, 1), P.waysOf(1, 4)], [15, 20, 6, 24]);
  const ids = P.LIGHTS.map(l => l[0]); let least = 1; const p = (light, a, b) => P.meeting([light(a), light(b)]).p * P.waysOf(2), lit = id => [...P.lightsOf(id).keys()];
  // A pair stands only when it stands in both readings: with the paragraph marks of the canonical text, and without them.
  for (const a of ids) for (const b of ids) if (a < b) least = Math.min(least, Math.max(p(lit, a, b), p(P.cleanLights, a, b)));
  assert.ok(least > .05, `no pair of methods stands in both readings after the correction, and the page says so (${least})`);
  assert.equal(P.meeting([[1, 2, 3], [1, 2, 3]]).where.length, 3); assert.ok(P.meeting([[5], [900]]).p > .9);
});
test("one word is asked of every method, and a refusal is an answer", () => {
  const name = P.research(TANAKH, "יהוה"), torahOnly = TANAKH.list.slice(0, 187).flat(2).filter(w => /^[משהוכלב]*יהוה$/.test(w)).length;
  assert.equal(torahOnly, 1820); assert.equal(name.total, TANAKH.list.flat(2).filter(w => /^[משהוכלב]*יהוה$/.test(w)).length);
  assert.ok(name.found.find(f => f.id === "absence").say.includes("אסתר")); assert.ok(!JSON.stringify(name.found.map(f => [f.say, f.check])).includes("יהוה"));
  const water = P.research(TANAKH, "מים"), only = P.research(TANAKH, "מים", "prefixed", ["השמים", "שמים", "בשמים"]); assert.equal(water.total - only.total, ["השמים", "שמים", "בשמים"].reduce((n, w) => n + water.caught.find(c => c[0] === w)[1], 0));
  // the palace is lit by every chapter that holds the word, and the counts are the same ones the sieve reports
  assert.equal([...water.counts.values()].reduce((n, k) => n + k, 0), water.total); assert.deepEqual([...water.heat.keys()], [...water.counts.keys()]); assert.ok([...water.light.keys()].every(i => water.counts.has(i)));
  assert.ok(P.likeOf("אור")("והאור") && !P.likeOf("אור")("מאורות") && !P.likeOf("אור", "exact")("האור"));
  assert.equal(P.research(TANAKH, "גגגג").total, 0); assert.equal(P.research(TANAKH, "a"), null);
  for (const f of water.found) assert.ok(["exact", "beyond", "usual", "none"].includes(f.strength) && (f.strength !== "beyond" || f.p <= .05));
});
test("every method has a full card, and a card is a candidate only", () => {
  assert.equal(CARDS.length, METHODS.length); assert.equal(CARDS.length, 16);
  for (const c of CARDS) { assert.ok(c.define && c.input && c.steps.length >= 2 && c.output && c.control && c.limit && c.version && c.source.pages, c.key); const r = candidateOf(c); if (r) { assert.equal(r.status, "candidate"); assert.equal(r.kind, "observation"); assert.equal(r.engine_verified, false); assert.equal(r.privacy_scope, "private"); assert.ok(r.source_ref.startsWith(SOURCE)); } }
  assert.ok(CARDS.some(c => !candidateOf(c)), "arithmetic on a count is not a research method and gets no record");
  const f = candidateFinding({ title: "בדיקה", say: "בדיקה", go: "m=absence", place: "במדבר לג", method: METHODS.find(m => m.id === "absence") }); assert.equal(f.stage, "candidate"); assert.ok(VALID_STAGES.includes(f.stage)); assert.notEqual(f.verification.verification_state, "verified");
});
test("a method can be a station of a journey, runs again, and waits for its registration", async () => {
  for (const [id, q, value] of [["sieve", { t: "torah", w: "יהוה", r: "prefixed" }, 1820], ["silence", { t: "torah", w: "יהוה", r: "prefixed" }, 17120], ["absence", { t: "torah", s: "v:במדבר לג, א–מט" }, 1], ["census", { t: "torah", s: "v:במדבר א, כ–מג" }, 603550]]) {
    const method = METHODS.find(m => m.id === id), s = await S.methodStation({ method, q, open }), key = `ahavat-torah:${id}`; assert.equal(s.selection.resultValue, value, id); assert.equal(s.entity_type, "method"); assert.match(s.selection.method, /^[a-z][a-z0-9_-]*:[a-z0-9_:-]+$/i);
    assert.deepEqual(S.parsed(s.selection.expression), q); assert.equal(await S.createStudyReader(open)(key, s.selection.expression), null, "not registered: the gate stays pending");
    const again = await S.createStudyReader(open, [key])(key, s.selection.expression); assert.deepEqual([again.value, again.deterministic, again.version], [value, true, s.selection.methodVersion]);
  }
  for (const id of S.STATIONED) { const method = METHODS.find(m => m.id === id), q = Object.fromEntries(Object.entries(method.fresh[0][1]).filter(([k]) => k !== "go")); if (Object.keys(q).length) assert.ok(Number.isFinite((await S.methodStation({ method, q, open }))?.selection.resultValue), id); }
  assert.equal(await S.methodStation({ method: METHODS.find(m => m.id === "centre"), q: {}, open }), null); assert.equal(S.stationMethod(METHODS.find(m => m.id === "centre"), {}).selection.resultValue, undefined);
});
test("the cipher text audit: the Torah is clean, the Prophets and Writings carry marks that are not text", () => {
  const { rows } = extraLetters(), report = readFileSync(new URL("../docs/research-library/ahavat-torah/CIPHER_TEXT_AUDIT_20261224.md", import.meta.url), "utf8"), extra = rows.map(r => r.marks + r.twice); assert.deepEqual([extra.slice(0, 5), extra.reduce((a, b) => a + b, 0)], [[0, 0, 0, 0, 0], 7788]); assert.ok(report.includes("7,788"));
});
