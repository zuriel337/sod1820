import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CROSS_LOOKUP_METHODS, DECODING_FACTS_LIMIT, DECODING_SCOPES, atlasFindingsFor, buildDecodingFacts, createDecodingMemo, crossPairsFromRows, decodableRows,
  decodingEngineLabel, decodingFailureNote, decodingMemoKey, decodingRequest, stepLinesOf,
} from "../src/lib/research/directDecoding2029.js";

// ZURIEL 8.12.2026, task 337 extension: direct decoding restored from the historical capability (Git ref 2500ec56) inside the 2029 infrastructure.
const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const panel = read("src/components/gematria2029/DirectDecoding2029.jsx");
const evidence = read("src/lib/research/directDecodingEvidence2029.js");
const model = read("src/lib/research/directDecoding2029.js");
const host = read("src/components/gematria2029/CalculationStageHost2029.jsx");
const page = read("src/pages/CalculatorPro2029Page.jsx");
const api = read("src/lib/supabaseApi2029.js");
const entry = read("src/lib/aiAnalysis.js");

const rows = [
  { methodKey: "רגיל", publicLabel: "רגיל", computedValue: 13 },
  { methodKey: "גדול", publicLabel: "גדול", computedValue: 13 },
  { methodKey: "מילוי", publicLabel: "מילוי", computedValue: 553 },
  { methodKey: "קטן", publicLabel: "קטן", computedValue: 4 },
  { methodKey: "מסתתר", publicLabel: "מסתתר", computedValue: 0 },
  { methodKey: "en_ordinal", label: "English", computedValue: 13 },
  { methodKey: "אתבש", publicLabel: "אתבש", computedValue: 880, previewOnly: true },
];
const semantics = { method: "רגיל", relation_type: "revealed", emoji: "🔆", label_he: "גלוי", semantic_description: "הזהות והפנים הגלויות", calculation_description: "חיבור ערכי האותיות", core_note: "הערת ליבה פנימית", core_note_visibility: "deep_ai_only" };
const input = {
  expression: "אהבה", methodKey: "רגיל", methodLabel: "רגיל", resultValue: 13, rows,
  definition: { what: "חיבור ערכי האותיות" }, stepLines: ["א: 1 · סכום עד כאן: 1", "ה: 5 · סכום עד כאן: 6", "ב: 2 · סכום עד כאן: 8", "ה: 5 · סכום עד כאן: 13"],
  semantics, semanticsByMethod: { רגיל: semantics, מילוי: { relation_type: "inner", emoji: "🕯", label_he: "פנימיות" } },
  atlas: [{ a_phrase: "אהבה", b_phrase: "אחד", method: "רגיל", value: 13 }],
  strongest: [{ partner: "אחד", n_methods: 2, methods_detail: "רגיל / גדול" }],
  crossings: [{ method: "מילוי", value: 553, matches: [{ phrase: "דוגמה", via: "רגיל" }] }],
  resonance: { n_connections: 17, n_strong_nodes: 4 },
};
const literals = (text) => [...new Set(String(text).replaceAll("סוד 1820", "").match(/(?<![\p{L}\p{N}_])\d+(?![\p{L}\p{N}_])/gu) || [])];
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("the facts hold only numbers the engine reads supplied: nothing is computed or invented", () => {
  for (const scope of ["method", "all"]) for (const depth of ["fast", "deep"]) {
    const facts = buildDecodingFacts({ ...input, scope, depth });
    const permitted = new Set(literals(JSON.stringify(input)));
    const strangers = literals(facts).filter((n) => !permitted.has(n));
    assert.deepEqual(strangers, [], `scope ${scope}/${depth}: a number that no engine read supplied`);
  }
});

test("the facts never exceed the server's bound, whatever the input volume", () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ methodKey: `שיטה${i}`, publicLabel: `שיטה ארוכה מספר ${i}`, computedValue: 100 + i }));
  const facts = buildDecodingFacts({ ...input, scope: "all", rows: many, stepLines: Array.from({ length: 40 }, (_, i) => `אות ${i}: ${i} · סכום עד כאן: ${i * 3}`), atlas: Array.from({ length: 20 }, (_, i) => ({ a_phrase: `א${i}`, b_phrase: `ב${i}`, method: "רגיל", value: i })) });
  assert.ok(facts.length <= DECODING_FACTS_LIMIT + 100, "bounded (the closing guard is always kept)");
  assert.ok(DECODING_FACTS_LIMIT < 2000);
  assert.match(facts, /אל תחשב גימטריה/, "the guard instruction survives truncation");
});

test("focused decoding is about the one method; the all-methods scope adds the other methods and the crossings", () => {
  const focused = buildDecodingFacts({ ...input, scope: "method" });
  const all = buildDecodingFacts({ ...input, scope: "all" });
  assert.match(focused, /פענוח ממוקד בשיטת «רגיל»/);
  assert.doesNotMatch(focused, /ערכי כל השיטות המורשות/);
  assert.match(all, /פענוח של כל השיטות המורשות/);
  assert.match(all, /ערכי כל השיטות המורשות לביטוי \(מהמנוע\): רגיל=13 · גדול=13 · מילוי=553/);
  assert.doesNotMatch(all, /אתבש=880|מסתתר=0|English=13/, "a preview, a zero and an English row are never listed as results");
  assert.match(all, /סוגי היחס של השיטות/);
  assert.match(all, /הצלבות בין־שיטתיות/);
  assert.match(all, /זוגות שנפגשים בכמה שיטות/);
});

test("approved atlas findings come before the raw crossings; the internal note is used only in a deep reading and never otherwise", () => {
  const all = buildDecodingFacts({ ...input, scope: "all" });
  assert.ok(all.indexOf("ממצאים שנבדקו ואושרו") < all.indexOf("הצלבות בין־שיטתיות"));
  assert.doesNotMatch(buildDecodingFacts({ ...input, depth: "fast" }), /הערת ליבה פנימית/);
  assert.match(buildDecodingFacts({ ...input, depth: "deep" }), /ידע פנימי להבנה בלבד.*הערת ליבה פנימית/);
  const closed = { ...input, semantics: { ...semantics, core_note_visibility: "internal_only" } };
  assert.doesNotMatch(buildDecodingFacts({ ...closed, depth: "deep" }), /הערת ליבה פנימית/, "internal_only / admin_only never reach the model");
  assert.doesNotMatch(panel, /core_note/, "the interface never shows the internal note");
});

test("the research metrics go in as background, with the warning that they are density, not evidence", () => {
  assert.match(buildDecodingFacts({ ...input, scope: "all" }), /רקע פנימי, אל תצטט מספרים אלה: חיבורים 17, צמתים חזקים 4\. הם מדד צפיפות, לא ראיה/);
  assert.match(panel, /מדד צפיפות של קשרים במאגר, לא ראיה ולא ציון/);
  assert.doesNotMatch(model + panel + evidence, /resonanceScore|ציון תהודה|תהודה \$\{/, "the composite 0-100 score of the old surface is not restored as a number");
});

test("Gemini is always the fast lane; a deep Claude reading uses the long lane; nothing is logged for style learning", () => {
  const base = { expression: "אהבה", methodLabel: "רגיל", resultValue: 13, facts: "f" };
  const deepGemini = decodingRequest({ ...base, engine: "gemini", depth: "deep" });
  assert.equal(deepGemini.engine, "gemini"); assert.equal(deepGemini.fast, true); assert.equal(deepGemini.long, false);
  const deepClaude = decodingRequest({ ...base, engine: "claude", depth: "deep" });
  assert.equal(deepClaude.fast, false); assert.equal(deepClaude.long, true);
  const quick = decodingRequest({ ...base, engine: "claude" });
  assert.equal(quick.fast, true); assert.equal(quick.long, false);
  for (const request of [deepGemini, deepClaude, quick]) {
    assert.equal(request.kind, "number"); assert.equal(request.persistAnalysis, false); assert.equal(request.envelope, true);
    assert.equal(request.surface, "web:calculator-direct-decoding");
    assert.equal(Object.keys(request).some((key) => /persona|raziel|metatron|user_ref|nameReading/i.test(key)), false, "no Raziel persona, no personal reference");
  }
  assert.equal(decodingRequest({ ...base, engine: "unknown" }).engine, "claude", "an unknown engine falls back to the default, never to a stranger");
  assert.equal(decodingRequest({ ...base, again: true }).again, true);
  assert.equal(decodingEngineLabel("claude"), "הפרשן"); assert.equal(decodingEngineLabel("gemini"), "האנליטי");
});

test("the reader is told why there is no answer, and a guest is told the right thing about the quota", () => {
  assert.match(decodingFailureNote("quota", { guest: true }), /לאורחים.*הרשמה בחינם/);
  assert.match(decodingFailureNote("quota", { guest: false }), /להיום נוצלה/);
  assert.doesNotMatch(decodingFailureNote("quota", { guest: false }), /הרשמה/);
  assert.match(decodingFailureNote("not_configured", { engine: "gemini" }), /הספק הזה אינו זמין.*לא נספרה מכסה/);
  assert.match(decodingFailureNote("gemini_503", { engine: "gemini" }), /הספק הזה אינו זמין/);
  assert.equal(decodingFailureNote("stale"), "");
  for (const code of ["quota", "empty", "unavailable", "not_configured"]) assert.match(decodingFailureNote(code, { engine: "gemini" }), /החישוב עצמו תקין/);
});

test("a finished reading is kept per reader only: a different reader wipes it and cannot see it", () => {
  let clock = 1000;
  const memo = createDecodingMemo({ now: () => clock });
  const guest = memo.forReader("guest");
  const key = decodingMemoKey({ expression: "אהבה", methodKey: "רגיל", scope: "method", engine: "claude", depth: "fast" });
  guest.remember(key, { text: "פרשנות" });
  assert.equal(guest.get(key).text, "פרשנות");
  const member = memo.forReader("user-1");
  assert.equal(member.get(key), null, "another reader sees nothing");
  assert.equal(guest.current(), false, "the previous reader's handle is invalidated");
  guest.remember(key, { text: "late answer of the previous reader" });
  assert.equal(member.get(key), null, "a late write of the previous reader is dropped");
  assert.equal(memo.forReader("guest").get(key), null, "going back does not resurrect it either");
});

test("a failure or an empty answer is never kept; the memory is bounded and expires", () => {
  let clock = 1000;
  const memo = createDecodingMemo({ limit: 2, ttlMs: 100, now: () => clock });
  const reader = memo.forReader("guest");
  reader.remember("a", { text: "" }); reader.remember("b", null); reader.remember("c", { ok: false });
  assert.equal(reader.get("a"), null); assert.equal(reader.get("b"), null); assert.equal(reader.get("c"), null);
  reader.remember("x", { text: "1" }); reader.remember("y", { text: "2" }); reader.remember("z", { text: "3" });
  assert.equal(reader.get("x"), null, "oldest dropped at the limit");
  assert.equal(reader.get("z").text, "3");
  clock += 200;
  assert.equal(reader.get("z"), null, "expired");
  assert.equal(memo.forReader(null).get("z"), null, "no identity, no memory");
});

test("only canonical reportable Hebrew rows are decoded or sent to the cross reader, in the engine's own vocabulary", () => {
  assert.deepEqual(decodableRows(rows).map((r) => r.methodKey), ["רגיל", "גדול", "מילוי", "קטן"]);
  assert.deepEqual(crossPairsFromRows(rows), [{ method: "רגיל", value: 13 }, { method: "גדול", value: 13 }, { method: "מילוי", value: 553 }]);
  assert.ok(CROSS_LOOKUP_METHODS.includes("רגיל"));
  assert.deepEqual(decodableRows(null), []);
});

test("atlas findings are picked for this expression or this value only, bounded, in list order", () => {
  const list = [{ a_phrase: "אהבה", b_phrase: "x", value: 1 }, { a_phrase: "p", b_phrase: "q", value: 13 }, { a_phrase: "p", b_phrase: "q", value: 99 }, null];
  assert.equal(atlasFindingsFor(list, { expression: "אהבה", resultValue: 13 }).length, 2);
  assert.equal(atlasFindingsFor(list, { expression: "אהבה", resultValue: 13 }, 1).length, 1);
  assert.deepEqual(atlasFindingsFor(undefined, { expression: "x", resultValue: 1 }), []);
});

test("step lines come from a verified projection only", () => {
  assert.deepEqual(stepLinesOf({ state: "unverified", lines: ["x"] }), []);
  assert.deepEqual(stepLinesOf({ state: "ready", lines: ["א: 1", " "] }), ["א: 1"]);
  assert.deepEqual(stepLinesOf({ state: "ready", lines: [], groups: [{ rows: [{ text: "ה: 5" }] }] }), ["ה: 5"]);
  assert.deepEqual(stepLinesOf(null), []);
});

test("direct decoding is not Raziel: one canonical entry, no persona, no personal memory, no storage of any kind", () => {
  assert.match(panel, /import \{ analyze \} from "\.\.\/\.\.\/lib\/aiAnalysis\.js"/);
  assert.doesNotMatch(code(panel + model + evidence), /askRaziel|persona|metatron|localStorage|sessionStorage|indexedDB|sod_ai_num/);
  assert.match(panel, /onRaziel/, "Raziel is its own button");
  assert.match(panel, /אינו רזיאל: בלי שיחה, בלי זיכרון אישי ובלי היסטוריה/);
});

test("every model call is a click: nothing runs on render, selection change, account change or a timer", () => {
  const effects = panel.slice(panel.indexOf("useEffect("), panel.indexOf("const labels = useMemo"));
  assert.doesNotMatch(effects, /analyze\(|run\(|loadDecodingEvidence|setTimeout|setInterval/);
  assert.doesNotMatch(panel, /setTimeout|setInterval/);
  assert.equal((panel.match(/analyze\(/g) || []).length, 1, "one call site");
  assert.match(panel, /import\("\.\.\/\.\.\/lib\/research\/directDecodingEvidence2029\.js"\)/, "the evidence is read at the click, lazily");
  assert.doesNotMatch(host + page, /directDecodingEvidence2029|loadDecodingEvidence/, "no always-loaded module reads the evidence");
});

test("the reader is part of every key: a new subject or reader drops what is on screen and what is in flight", () => {
  assert.match(panel, /useAuth\(\)/);
  assert.match(panel, /const reader = user\?\.id \|\| "guest"/);
  assert.match(panel, /decodingMemo\.forReader\(reader\)/);
  assert.match(panel, /\}, \[subject, reader\]\);/);
  assert.match(panel, /id !== requestRef\.current \|\| !memo\.current\(\)/);
  assert.match(panel, /a result already on file is not a new request: no quota/);
});

test("the quota is the server's: no number, counter or bypass on the client", () => {
  assert.doesNotMatch(code(panel + model + evidence), /ai_quota|ai_usage|visitor_id|x-forwarded|fn_capability_execution_gate/);
  assert.match(api, /if \(data\?\.error === 'quota'\)[\s\S]{0,400}sod:ai-quota/, "the global quota event (registration invitation) still fires");
});

test("the evidence reuses the existing readers and never the Legacy per-entity table read that skips the privacy floor", () => {
  assert.match(evidence, /api\.getAtlasFindings\(null, 200\)/);
  assert.match(evidence, /api\.getNumberCrossResonance/);
  assert.match(evidence, /api\.getStrongestCrossings/);
  assert.match(evidence, /api\.getNumberResonanceStats/);
  assert.match(evidence, /fetchCalculationTraceFinding/);
  assert.match(evidence, /\.eq\("status", "approved"\)/, "only approved method meanings");
  assert.doesNotMatch(evidence, /relation_evidence/);
  assert.match(evidence, /missing\.push/, "a source that did not answer is named, not hidden");
});

test("the shared transport only grew: envelope, long and surface are additive and inert without their flag", () => {
  assert.match(api, /persistAnalysis = true, nameReading = null, envelope = false \}\)/);
  assert.match(api, /envelope \? \{ ok: false, error: 'unavailable' \} : null/);
  assert.match(api, /if \(envelope\) return analysisText \?/);
  assert.match(entry, /\.\.\.\(long \? \{ long: true \} : null\), \.\.\.\(surface \? \{ surface \} : null\), \.\.\.\(envelope \? \{ envelope: true \} : null\)/);
  assert.match(entry, /if \(nameReading\) return getAiAnalysis\(\{ kind, again, surface, nameReading \}\)/, "the name-reading lane is untouched");
});

test("direct decoding lives inside the stage's research tab; the page keeps ONE card and hides it while the stage is open", () => {
  assert.match(host, /lazy\(\(\) => import\("\.\/DirectDecoding2029\.jsx"\)\)/);
  assert.match(host, /<DirectDecoding2029 \{\.\.\.subject\} embedded onRaziel=\{decoding\.onRaziel\}/);
  assert.match(page, /React\.lazy\(\(\) => import\("\.\.\/components\/gematria2029\/DirectDecoding2029\.jsx"\)\)/);
  assert.doesNotMatch(page, /^import DirectDecoding2029/m);
  assert.equal((page.match(/<DirectDecoding2029/g) || []).length, 1, "a single card element in the page");
  assert.match(page, /canonicalSelection && !actionsLocked && !stageMethod/);
  assert.match(page, /decoding=\{\{ enabled: !actionsLocked, onRaziel: canonicalSelection\?\.methodKey === stageMethod\.methodKey \? openRaziel : null \}\}/);
  assert.equal(/CalculatorAiAnalysis2029/.test(page), false, "the earlier Raziel-backed card is gone");
});

test("the public launch lock still decides: while actions are locked there is no decoding, in the stage or under the inspector", () => {
  assert.match(page, /const actionsLocked = publicLaunchActionsLocked\(useAuth\(\)\.isAdmin\)/);
  assert.match(host, /const inlineDirect = decoding\?\.enabled === true/);
});

test("the scopes are the two the owner named, and the telemetry stays on the one registered event with bounded tokens", () => {
  assert.deepEqual(DECODING_SCOPES.map((s) => s.label), ["השיטה הזאת בלבד", "כל השיטות וההצלבות"]);
  assert.match(panel, /emit\("calculator_2029", "ai_analysis_requested", \{ props: \{ surface: "professional", method: methodKey, kind: `\$\{engine\}_\$\{depth\}`, channel: scope, reason:/);
  assert.doesNotMatch(panel, /props:\s*\{[^}]*expression/, "the typed expression never enters telemetry");
});

test("the operation is visible while it runs and the panel adds no animation", () => {
  assert.match(panel, /<ElsOperationMeter2029 phase=\{busy \?/);
  assert.match(host, /<ElsOperationMeter2029 phase=\{loading/, "the stage's loading meter uses the component's real prop");
  assert.doesNotMatch(read("src/components/gematria2029/directDecoding2029.css"), /@keyframes|animation\s*:/);
});

test("every gematria value shown in the evidence is the shared number control", () => {
  assert.match(panel, /GemValue2029/);
  assert.doesNotMatch(panel, /\{[\w.?]*(?:value|result)[\w.?]*\}\s*=\s*\{/i);
});
