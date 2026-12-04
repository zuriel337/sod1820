import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { buildNameAnalysisFactPack, splitNameWords, NAME_ANALYSIS_LIMITS, NAME_READING_DOMAINS } from "../src/lib/research/nameAnalysisFactPack2029.js";
import { loadNameAnalysisEvidence, loadEquals } from "../src/lib/research/nameAnalysisEvidence2029.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const comp = read("src/components/gematria2029/CalculatorNameAnalysis2029.jsx");
const pack = read("src/lib/research/nameAnalysisFactPack2029.js");
const evidence = read("src/lib/research/nameAnalysisEvidence2029.js");
const page = read("src/pages/CalculatorPro2029Page.jsx");
const edge = read("supabase/functions/ai-analyze/index.ts");
const api = read("src/lib/aiAnalysis.js");
const community = read("src/pages/CommunityCalculator2029Page.jsx");

const methods = [
  { methodKey: "רגיל", label: "רגיל", computedValue: 130 },
  { methodKey: "מילוי", label: "מילוי", computedValue: 400 },
  { methodKey: "ריק", label: "ריק", computedValue: null },
  { methodKey: "תצוגה", label: "תצוגה", computedValue: 5, previewOnly: true },
];
const words = [
  { word: "דני", methods: [{ methodKey: "רגיל", label: "רגיל", computedValue: 64 }, { methodKey: "אחר", label: "אחר", computedValue: 9 }], equals: { methodLabel: "רגיל", value: 64, total: 13, phrases: ["אדם חוה", "דודי לי"] } },
  { word: "ממן", methods: [{ methodKey: "רגיל", label: "רגיל", computedValue: 90 }], equals: { methodLabel: "רגיל", value: 90, total: 0, phrases: [] } },
];
const equals = { methodLabel: "רגיל", value: 130, total: 5, phrases: ["יחס הזהב זמן", "בחגוי הסלע", "פקיד"] };

test("splitNameWords: Hebrew tokens only, deduped, bounded", () => {
  assert.deepEqual(splitNameWords("דני ממן"), ["דני", "ממן"]);
  assert.deepEqual(splitNameWords("בן־ציון Cohen"), ["בן", "ציון"]);
  assert.deepEqual(splitNameWords("דני דני"), ["דני"]);
  assert.equal(splitNameWords("א ב ג ד ה ו").length, NAME_ANALYSIS_LIMITS.words);
});

test("fact pack passes engine values and verified phrases verbatim: whole name + per-word", () => {
  const p = buildNameAnalysisFactPack({ expression: "דני ממן", methods, words, equals });
  assert.match(p.facts, /רגיל=130/);
  assert.match(p.facts, /מילוי=400/);
  assert.doesNotMatch(p.facts, /ריק=|תצוגה=/, "empty and preview-only rows never reach the AI");
  assert.match(p.facts, /דני — רגיל=64/);
  assert.match(p.facts, /ממן — רגיל=90/);
  assert.doesNotMatch(p.facts, /אחר=9/, "a per-word method that the whole-name row does not show is dropped");
  assert.match(p.facts, /ביטויים בעלי אותו ערך כמו "דני ממן" \(רגיל=130; 5 במאגר\): יחס הזהב זמן, בחגוי הסלע, פקיד\./);
  assert.match(p.facts, /ביטויים בעלי אותו ערך כמו "דני" \(רגיל=64; 13 במאגר\): אדם חוה, דודי לי\./);
  assert.match(p.facts, /ביטויים בעלי אותו ערך כמו "ממן" \(רגיל=90\): לא נמצאו במאגר\./, "a loaded-but-empty list is stated, not hidden");
  assert.equal(buildNameAnalysisFactPack({ expression: "", methods }), null);
  assert.equal(buildNameAnalysisFactPack({ expression: "דני", methods: [] }), null);
});

test("no phrases loaded (null) adds no phrase line; the analysis is built on the values alone", () => {
  const p = buildNameAnalysisFactPack({ expression: "מרים", methods });
  assert.doesNotMatch(p.facts, /ביטויים בעלי אותו ערך/);
  assert.match(p.facts, /רגיל=130/);
});

test("fact pack is bounded under the server cap, sheds detail before dropping a component, never cuts a value in half", () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ methodKey: `m${i}`, label: `שיטה ארוכה מאוד מספר ${i}`, computedValue: 100000 + i }));
  const long = Array.from({ length: 12 }, (_, i) => `ביטוי ארוך מאוד מספר ${i} עם כמה מילים`);
  const bigWords = Array.from({ length: 4 }, (_, i) => ({ word: `מילה${"א".repeat(i)}`, methods: many, equals: { methodLabel: "שיטה", value: 777, total: 99, phrases: long } }));
  const p = buildNameAnalysisFactPack({ expression: "אאא בבב גגג דדד", methods: many, words: bigWords, equals: { methodLabel: "שיטה", value: 888, total: 99, phrases: long } });
  assert.ok(p.facts.length <= NAME_ANALYSIS_LIMITS.chars);
  assert.ok(p.facts.length <= 2000, "ai-analyze slices facts at 2000 chars");
  assert.ok(!/ביטוי ארוך מאוד מספר \d+ עם כמה מ?$/.test(p.facts), "a phrase is never cut in half");
  assert.match(p.facts, /ביטויים בעלי אותו ערך כמו "אאא בבב גגג דדד"/, "the whole-name phrases survive the shrinking");
});

test("no arithmetic in the fact builder or the evidence loader", () => {
  const code = (src) => src.replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code(pack), /reduce\(|Math\.|[^=!<>]=\s*\w+\s*[+*]\s*\w+;/);
  assert.doesNotMatch(code(evidence), /reduce\(|Math\.|[^=!<>]=\s*\w+\s*[+*]\s*\w+;/);
});

test("evidence loader reuses the calculator's own reads: one lookup per value, same-method verified, anagrams and the typed name excluded", async () => {
  const lookupCalls = [];
  const row = (phrase, method = "רגיל", extra = {}) => ({ phrase, method, value: 0, is_verified: true, method_governed: true, method_active: true, ...extra });
  const lookup = async (value) => {
    lookupCalls.push(value);
    return {
      194: [row("דני ממן"), row("ממן דני"), row("פקיד"), row("צדק"), row("מילוי בלבד", "מילוי"), row("לא מאומת", "רגיל", { is_verified: false })],
      64: [row("דין"), row("אדם חוה"), row("נבואה")],
      130: [row("סיני")],
    }[value] || [];
  };
  const profiles = { דני: [{ methodKey: "רגיל", displayLabel: "רגיל", computedValue: 64 }], ממן: [{ methodKey: "רגיל", displayLabel: "רגיל", computedValue: 130 }] };
  const fetchProfile = async (word) => profiles[word];
  const out = await loadNameAnalysisEvidence({ expression: "דני ממן", selection: { methodKey: "רגיל", methodLabel: "רגיל", resultValue: 194 } }, { fetchProfile, lookup });
  assert.deepEqual(out.equals.phrases.sort(), ["פקיד", "צדק"], "typed name, its anagram, other methods and unverified rows are excluded");
  assert.equal(out.equals.value, 194);
  assert.deepEqual(out.words.map((w) => [w.word, w.equals.phrases]), [["דני", ["אדם חוה", "נבואה"]], ["ממן", ["סיני"]]], "'דין' is an anagram of 'דני'");
  assert.deepEqual([...lookupCalls].sort((a, b) => a - b), [64, 130, 194]);
  assert.equal(await loadEquals({ expression: "x", methodKey: "", value: 5 }), null);
  assert.equal(await loadEquals({ expression: "x", methodKey: "רגיל", value: 5 }, { lookup: async () => { throw new Error("down"); } }), null, "a failed read only drops the phrases");
});

test("no provider call on render: analyze only inside the click handler; reads happen only on the click; no prompt/router/store here", () => {
  assert.equal([...comp.matchAll(/analyze\(/g)].length, 1);
  assert.equal([...comp.matchAll(/loadNameAnalysisEvidence\(/g)].length, 1);
  assert.match(comp, /const run = async/);
  for (const m of comp.matchAll(/useEffect\(\(\) => \{[^\n]*\n?[^\n]*\}, \[[^\]]*\]\);/g)) assert.doesNotMatch(m[0], /analyze\(|run\(|loadNameAnalysisEvidence\(/);
  assert.doesNotMatch((comp + pack + evidence).replace(/\/\/.*$/gm, ""), /functions\.invoke|KIND_HINT|SYSTEM\s*=|api\.anthropic|generativelanguage|localStorage|sessionStorage/);
});

test("two lenses over the single entry point: word=name_lab (existing), destiny=name_destiny; person name is not logged", () => {
  assert.match(comp, /kind: "name_lab"/);
  assert.match(comp, /kind: "name_destiny"/);
  assert.equal([...comp.matchAll(/kind: "name_domain"/g)].length, 2, "love + work share one server kind");
  assert.match(comp, /persistAnalysis: false/);
  assert.match(comp, /from "\.\.\/\.\.\/lib\/aiAnalysis\.js"/);
  assert.match(api, /again, persistAnalysis \}\)/, "undefined falls to getAiAnalysis default (true): other callers are unchanged");
});

test("mounted once in the Pro calculator, lazy (Speed Law), behind the same action lock as the AI analysis", () => {
  assert.equal([...page.matchAll(/<CalculatorNameAnalysis2029 /g)].length, 1);
  assert.match(page, /const CalculatorNameAnalysis2029 = React\.lazy\(\(\) => import\("\.\.\/components\/gematria2029\/CalculatorNameAnalysis2029\.jsx"\)\);/);
  assert.doesNotMatch(page, /^import CalculatorNameAnalysis2029/m);
  assert.match(page, /canonicalSelection && !actionsLocked && info\.hebrewApplicable && !isNumeric/);
  assert.match(page, /selection=\{canonicalSelection\}/);
});

test("ai-analyze: name_destiny is its own kind and prompt; name_lab keeps its word-only guard; the shared SYSTEM is unchanged", () => {
  assert.match(edge, /const SYSTEM_NAME_DESTINY =/);
  assert.match(edge, /name_destiny: "/);
  assert.match(edge, /const baseSystem = kind === "name_destiny" \? SYSTEM_NAME_DESTINY : nameDomain \? systemNameDomain\(nameDomain\) : SYSTEM;/);
  assert.match(edge, /sys = baseSystem \+ metatronRulesBlock\(mtx\);/);
  const destiny = edge.slice(edge.indexOf("const SYSTEM_NAME_DESTINY ="), edge.indexOf("const SYSTEM_GUIDE ="));
  assert.match(destiny, /אל תחבר, תחסיר או תשווה מספרים/, "no arithmetic, remainders or differences");
  assert.match(destiny, /אל תסיק תכונה מסוג השיטה או מגודל המספר/, "traits come from the phrases, not from the method type");
  assert.match(destiny, /אל תמציא ביטויים/);
  assert.match(destiny, /לא קביעה על אדם ולא ניבוי/);
  assert.match(destiny, /תאריכים או אירועים עתידיים/);
  assert.match(destiny, /בריאות, מוות, נישואין, ילדים או כסף/);
  assert.match(destiny, /אל תתייחס למבנה הקלט/, "no meta commentary about the input");
  assert.match(destiny, /״החוט המשותף —״, ״אופי —״, ״ייעוד —״, ״מסר —״/);
  assert.match(edge, /name_lab: "מעבדת-שם:[^"]*לא כאל אדם/, "the existing name_lab word-only guard stays");
  assert.match(edge, /name_lab: "[^"]*בלי לחשב מספרים \(גם לא שארית או הפרש\)/, "name_lab: additive same-value-phrases sentence");
  assert.match(edge, /ואל תסיק מהן על אדם/, "the name_lab facts prefix stays");
});

test("domain lens: the closed domain list reaches the pack; anything else is dropped", () => {
  assert.deepEqual([...NAME_READING_DOMAINS], ["זוגיות", "דרך ופרנסה"]);
  const love = buildNameAnalysisFactPack({ expression: "דני ממן", methods, words, equals, domain: "זוגיות" });
  assert.match(love.facts, /^הנושא: "דני ממן"\. ערכי המנוע[^\n]*\. תחום הקריאה: זוגיות\n/m);
  assert.doesNotMatch(buildNameAnalysisFactPack({ expression: "דני ממן", methods, words, equals, domain: "בריאות" }).facts, /תחום הקריאה/);
  assert.doesNotMatch(buildNameAnalysisFactPack({ expression: "דני ממן", methods, words, equals }).facts, /תחום הקריאה/);
  assert.ok(buildNameAnalysisFactPack({ expression: "דני ממן", methods, words, equals, domain: "דרך ופרנסה" }).facts.length <= NAME_ANALYSIS_LIMITS.chars);
});

test("phrases that the community calculator keeps off personal cards never reach a reading of a person's name", async () => {
  const row = (phrase) => ({ phrase, method: "רגיל", value: 0, is_verified: true, method_governed: true, method_active: true });
  const out = await loadEquals({ expression: "מרים", methodKey: "רגיל", value: 290 }, { lookup: async () => [row("גיהנום"), row("מלאך המות"), row("בלעם הרשע"), row("עמוד ענן"), row("כרמל")] });
  assert.deepEqual(out.phrases.sort(), ["כרמל", "עמוד ענן"]);
});

test("community calculator: lazy, single-name mode only, behind the same action lock as its AI, three lenses, no word lens", () => {
  assert.equal([...community.matchAll(/<CalculatorNameAnalysis2029 /g)].length, 1);
  assert.match(community, /const CalculatorNameAnalysis2029 = lazy\(\(\) => import\("\.\.\/components\/gematria2029\/CalculatorNameAnalysis2029\.jsx"\)\);/);
  assert.doesNotMatch(community, /^import CalculatorNameAnalysis2029/m);
  assert.match(community, /mode === "name" && !r2 && selected && !model\.actionsLocked/);
  assert.match(community, /NAME_READING_LENSES = \["destiny", "love", "work"\]/);
  assert.match(community, /variant="community"/);
});

const nameGuard = (() => {
  const a = edge.indexOf("const NAME_READING_BLOCKED");
  const b = edge.indexOf("function nameContentRetryInstruction");
  const src = edge.slice(a, b).replace("const NAME_READING_BLOCKED: Array<[string, RegExp]> =", "const NAME_READING_BLOCKED =").replace("function nameReadingViolations(text: string): string[] {", "function nameReadingViolations(text) {");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(`${src}; this.check = nameReadingViolations;`, ctx);
  return (text) => [...ctx.check(text)];
})();

test("server content boundary: blocked topics are caught in the model's own words, phrases in quotes are exempt, clean readings pass", () => {
  assert.deepEqual(nameGuard("החוט המשותף — הצלה וצדק.\nזוגיות — אהבה שמבקשת קרבה.\nמסר — לחזק ולהציל."), []);
  assert.ok(nameGuard("בריאות — יש רמז למחלה בגוף").includes("health"));
  assert.ok(nameGuard("מסר — האדם הזה ימות צעיר").includes("death"));
  assert.ok(nameGuard("זוגיות — תיוולד להם משפחה עם הרבה ילדים").includes("children"));
  assert.ok(nameGuard("דרך ופרנסה — ירוויח הרבה ויתעשר").includes("money"));
  assert.ok(nameGuard("עתיד — בגיל ארבעים יקרה משהו").includes("dates"));
  assert.ok(nameGuard("זוגיות — תתחתן עם אדם טוב").includes("prediction"));
  assert.deepEqual(nameGuard("החוט המשותף — הביטויים ״חלל האויר״ ו״מחלה קשה״ מתחברים לשקט."), [], "a quoted supplied phrase is not the reading's own claim");
  assert.ok(nameGuard("מסר — אין כאן מחלה, וגם בריאות תקינה").includes("health"), "negating a closed topic is still a mention");
});

test("ai-analyze: name_domain is its own kind; the domain comes from a closed server list; both name kinds are guarded after the model with one retry then fail-closed", () => {
  assert.match(edge, /name_domain: "/);
  assert.match(edge, /const NAME_DOMAINS: Record<string, \{ label: string; scope: string \}> =/);
  assert.match(edge, /\|\| NAME_DOMAINS\["דרך ופרנסה"\]/, "an unknown domain falls back to a server-defined one");
  const domainPrompt = edge.slice(edge.indexOf("function systemNameDomain"), edge.indexOf("// Hard content boundary for personal name readings"));
  assert.match(domainPrompt, /אל תחבר, תחסיר או תשווה מספרים/);
  assert.match(domainPrompt, /אל תמצא|אל תמציא ביטויים/);
  assert.match(domainPrompt, /אין עדיין בסיס בביטויים/);
  assert.match(domainPrompt, /בלי בריאות, מחלות או גוף/);
  assert.match(domainPrompt, /בלי ניבוי נישואין, גירושין/);
  assert.match(edge, /const callSelectedModel = kind === "name_destiny" \|\| kind === "name_domain" \? callNameGuarded : callModelRaw;/);
  assert.match(edge, /error: "content_guard"/);
  assert.match(edge, /const lengthRule = kind === "name_destiny"/);
});
