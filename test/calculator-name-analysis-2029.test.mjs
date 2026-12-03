import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildNameAnalysisFactPack, splitNameWords, NAME_ANALYSIS_LIMITS } from "../src/lib/research/nameAnalysisFactPack2029.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const comp = read("src/components/gematria2029/CalculatorNameAnalysis2029.jsx");
const pack = read("src/lib/research/nameAnalysisFactPack2029.js");
const page = read("src/pages/CalculatorPro2029Page.jsx");
const edge = read("supabase/functions/ai-analyze/index.ts");
const api = read("src/lib/aiAnalysis.js");

const methods = [
  { methodKey: "רגיל", label: "רגיל", computedValue: 130 },
  { methodKey: "מילוי", label: "מילוי", computedValue: 400 },
  { methodKey: "ריק", label: "ריק", computedValue: null },
  { methodKey: "תצוגה", label: "תצוגה", computedValue: 5, previewOnly: true },
];
const words = [
  { word: "דני", methods: [{ methodKey: "רגיל", label: "רגיל", computedValue: 64 }, { methodKey: "אחר", label: "אחר", computedValue: 9 }] },
  { word: "ממן", methods: [{ methodKey: "רגיל", label: "רגיל", computedValue: 90 }] },
];

test("splitNameWords: Hebrew tokens only, deduped, bounded", () => {
  assert.deepEqual(splitNameWords("דני ממן"), ["דני", "ממן"]);
  assert.deepEqual(splitNameWords("בן־ציון Cohen"), ["בן", "ציון"]);
  assert.deepEqual(splitNameWords("דני דני"), ["דני"]);
  assert.equal(splitNameWords("א ב ג ד ה ו").length, NAME_ANALYSIS_LIMITS.words);
});

test("fact pack passes engine values verbatim: whole name + per-word, only methods shown for the whole name", () => {
  const p = buildNameAnalysisFactPack({ expression: "דני ממן", methods, words });
  assert.match(p.facts, /רגיל=130/);
  assert.match(p.facts, /מילוי=400/);
  assert.doesNotMatch(p.facts, /ריק=|תצוגה=/, "empty and preview-only rows never reach the AI");
  assert.match(p.facts, /דני — רגיל=64/);
  assert.match(p.facts, /ממן — רגיל=90/);
  assert.doesNotMatch(p.facts, /אחר=9/, "a per-word method that the whole-name row does not show is dropped");
  assert.equal(buildNameAnalysisFactPack({ expression: "", methods }), null);
  assert.equal(buildNameAnalysisFactPack({ expression: "דני", methods: [] }), null);
});

test("fact pack is bounded under the server cap and never cuts a value in half", () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ methodKey: `m${i}`, label: `שיטה ארוכה מאוד מספר ${i}`, computedValue: 100000 + i }));
  const bigWords = Array.from({ length: 4 }, (_, i) => ({ word: `מילה${"א".repeat(i)}`, methods: many }));
  const p = buildNameAnalysisFactPack({ expression: "אאא בבב גגג דדד", methods: many, words: bigWords });
  assert.ok(p.facts.length <= NAME_ANALYSIS_LIMITS.chars);
  assert.ok(p.facts.length <= 2000, "ai-analyze slices facts at 2000 chars");
  assert.ok((p.facts.match(/רגיל|שיטה ארוכה/g) || []).length > 0);
});

test("no arithmetic in the fact builder (values pass through; per-word values are engine rows)", () => {
  assert.doesNotMatch(pack.replace(/\/\/.*$/gm, ""), /reduce\(|Math\.|[^=!<>]=\s*\w+\s*[+*]\s*\w+;/);
});

test("no provider call on render: analyze only inside the click handler; no prompt/router/store here", () => {
  assert.equal([...comp.matchAll(/analyze\(/g)].length, 1);
  assert.match(comp, /const run = async/);
  for (const m of comp.matchAll(/useEffect\(\(\) => \{[^\n]*\n?[^\n]*\}, \[[^\]]*\]\);/g)) assert.doesNotMatch(m[0], /analyze\(|run\(/);
  assert.doesNotMatch((comp + pack).replace(/\/\/.*$/gm, ""), /functions\.invoke|KIND_HINT|SYSTEM\s*=|api\.anthropic|generativelanguage|localStorage|sessionStorage/);
});

test("two lenses over the single entry point: word=name_lab (existing), destiny=name_destiny; person name is not logged", () => {
  assert.match(comp, /kind: "name_lab"/);
  assert.match(comp, /kind: "name_destiny"/);
  assert.match(comp, /persistAnalysis: false/);
  assert.match(comp, /from "\.\.\/\.\.\/lib\/aiAnalysis\.js"/);
  assert.match(api, /again, persistAnalysis \}\)/, "undefined falls to getAiAnalysis default (true): other callers are unchanged");
  
});

test("mounted once in the Pro calculator, lazy (Speed Law), behind the same action lock as the AI analysis", () => {
  assert.equal([...page.matchAll(/<CalculatorNameAnalysis2029 /g)].length, 1);
  assert.match(page, /const CalculatorNameAnalysis2029 = React\.lazy\(\(\) => import\("\.\.\/components\/gematria2029\/CalculatorNameAnalysis2029\.jsx"\)\);/);
  assert.doesNotMatch(page, /^import CalculatorNameAnalysis2029/m);
  assert.match(page, /canonicalSelection && !actionsLocked && info\.hebrewApplicable && !isNumeric/);
});

test("ai-analyze: name_destiny is its own kind with its own system prompt; name_lab and the shared SYSTEM are unchanged", () => {
  assert.match(edge, /const SYSTEM_NAME_DESTINY =/);
  assert.match(edge, /name_destiny: "/);
  assert.match(edge, /const baseSystem = kind === "name_destiny" \? SYSTEM_NAME_DESTINY : SYSTEM;/);
  assert.match(edge, /sys = baseSystem \+ metatronRulesBlock\(mtx\);/);
  const destiny = edge.slice(edge.indexOf("const SYSTEM_NAME_DESTINY ="), edge.indexOf("const SYSTEM_GUIDE ="));
  assert.match(destiny, /אל תחשב גימטריה בעצמך/);
  assert.match(destiny, /לא קביעה על אדם ולא ניבוי/);
  assert.match(destiny, /תאריכים או אירועים עתידיים/);
  assert.match(destiny, /בריאות, מוות, נישואין, ילדים או כסף/);
  assert.match(edge, /name_lab: "מעבדת-שם:[^"]*לא כאל אדם/, "the existing name_lab word-only guard stays");
  assert.match(edge, /ואל תסיק מהן על אדם/, "the name_lab facts prefix stays");
});
