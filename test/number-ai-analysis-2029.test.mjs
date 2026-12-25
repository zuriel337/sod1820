import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { buildNumberAiFactPack, NUMBER_AI_LIMITS, NUMBER_AI_SOON } from "../src/lib/research/numberAiFactPack2029.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const comp = read("src/components/number2029/NumberAiAnalysis2029.jsx");
const pack = read("src/lib/research/numberAiFactPack2029.js");
const core = read("src/components/number2029/NumberCore2029.jsx");

const projection = {
  root: 26, expression: "הויה",
  methods: [{ methodKey: "standard", computedValue: 26 }, { methodKey: "ordinal", computedValue: 17 }, { methodKey: "empty", computedValue: null }],
  connections: [{ kind: "expression", label: "אברהם" }, { kind: "expression", label: "אברהם" }, { kind: "relation", label: "x" }],
  crossings: [{ partner: "יה", methods: ["standard"] }],
};

test("fact pack passes projected values verbatim, bounded, deduped, no local arithmetic", () => {
  const p = buildNumberAiFactPack(projection);
  assert.match(p.facts, /standard=26/);
  assert.match(p.facts, /ordinal=17/);
  assert.doesNotMatch(p.facts, /empty=/);
  assert.equal((p.facts.match(/אברהם/g) || []).length, 1);
  assert.match(p.facts, /התכנסויות שהוצגו: יה \(standard\)/);
  assert.equal(buildNumberAiFactPack(null), null);
  assert.ok(NUMBER_AI_LIMITS.phrases <= 12);
  assert.doesNotMatch(pack.replace(/\/\/.*$/gm, ""), /reduce\(|Math\.|[^=!<>]=\s*\w+\s*[+*]\s*\w+;/, "no arithmetic in the fact builder");
});

test("no provider call on render: analyze only inside click handler", () => {
  assert.equal([...comp.matchAll(/analyze\(/g)].length, 1, "one call site, one entry point: the closed number-ai-v1 request");
  assert.match(comp, /const run = async/);
  for (const m of comp.matchAll(/useEffect\(\(\) => \{[^\n]*\n?[^\n]*\}, \[[^\]]*\]\);/g)) assert.doesNotMatch(m[0], /analyze\(|run\(/);
});

test("three modes (owner 23.12.2026): regular and Gemini for everyone, deep for an account only; again reuses the contract", () => {
  assert.match(comp, /numberReading: \{ subject: pack\.subject, request: pack\.request, mode \}/);
  assert.match(comp, /<button \{\.\.\.ask\("regular"\)\}>\{busy === "regular" \? "מנתח…" : "ניתוח"\}<\/button>\s*<button \{\.\.\.ask\("gemini"\)\}>\{busy === "gemini" \? "מנתח…" : "ניתוח Gemini"\}<\/button>/, "both are offered to everyone");
  assert.match(comp, /\{user\?\.id \? <button \{\.\.\.ask\("deep"\)\}>\{busy === "deep" \? "מעמיק…" : "ניתוח עמוק"\}<\/button> : null\}/, "deep is for an account only");
  assert.equal([...comp.matchAll(/ask\("(?:regular|gemini|deep)"\)/g)].length, 3, "three modes and no fourth");
  assert.match(comp, /run\(mode, true\)/);
  assert.doesNotMatch(comp, /isAdmin/, "Gemini is not an admin tool any more");
});

test("no duplicated prompt / no new provider router or store; single entry point reused", () => {
  assert.match(comp, /from "\.\.\/\.\.\/lib\/aiAnalysis\.js"/);
  assert.doesNotMatch((comp + pack).replace(/\/\/.*$/gm, ""), /functions\.invoke|KIND_HINT|SYSTEM\s*=|api\.anthropic|generativelanguage/);
  assert.doesNotMatch(comp, /localStorage|sessionStorage/);
});

test("one instance, directly discoverable from the Number stage footer, not in MethodInspector", () => {
  assert.equal([...core.matchAll(/<NumberAiAnalysis2029 /g)].length, 1);
  // World/Tzvi release (337, 1.12.2026): the same single instance, now loaded on demand behind a live status (Speed Law).
  assert.match(core, /const NumberAiAnalysis2029 = React\.lazy\(\(\) => import\("\.\/NumberAiAnalysis2029\.jsx"\)\);/);
  assert.match(core, /const renderAnalysis = \(visible, onUsable\) => visible \? <React\.Suspense fallback=\{<p role="status">[^<]+<\/p>\}>\s*<NumberAiAnalysis2029 projection=\{projection\} onUsable=\{onUsable\} \/>\s*<\/React\.Suspense> : null;/);
  const footer = core.slice(core.indexOf('className="sod29-number-v10-stage-actions"'));
  assert.ok(footer.indexOf("◈ ניתוח בינה מלאכותית") > 0 && footer.indexOf("◈ ניתוח בינה מלאכותית") < footer.indexOf("</footer>"));
  assert.ok(core.indexOf("<NumberAiAnalysis2029 ") > core.indexOf("onClose={() => setShowCalculation(false)}"), "not inside MethodInspector");
  assert.match(comp, /פרשנות חד־פעמית/);
  assert.match(core, /renderAnalysis=\{renderAnalysis\}/);
  assert.ok(core.includes("{renderAnalysis(showAiAnalysis)}"));
  const stage = read("src/components/number2029/FusionNumberStage2029.jsx");
  assert.ok(stage.includes("{props.renderAnalysis(aiOpen,reportUsable)}"));
  assert.ok(stage.includes("ניתוח בינה מלאכותית"));
  assert.doesNotMatch(stage, /<NumberAiAnalysis2029 |function runAnalysis/);
  assert.ok(comp.indexOf("if (readOnly || busy !== null || !pack.request) return;") > 0);
  assert.ok(comp.indexOf("if (readOnly || busy !== null || !pack.request) return;") < comp.indexOf("await analyze("));
  assert.doesNotMatch(comp, /שאל את רזיאל/);
  assert.match(read("docs/RAZIEL_NUMBER_AI_COST_POLICY_V1.md"), /L2_FAST/);
});

test("Hebrew route boundary migration: token match, new migration only, routing stays disabled", () => {
  const files = readdirSync(new URL("../supabase/migrations", import.meta.url)).filter((f) => f.includes("raziel_route_token_boundary"));
  assert.equal(files.length, 1);
  const sql = read(`supabase/migrations/${files[0]}`);
  assert.match(sql, /fn_raziel_norm/);
  assert.match(sql, /position\(' '\|\|fn_raziel_norm\(kw\)\|\|' ' in p\.q\)/);
  assert.doesNotMatch(sql, /like '%'/);
  assert.doesNotMatch(sql, /routing_enabled/.source ? /update\s+raziel_config|set\s+.*routing_enabled/i : /x/);
  assert.match(read("tests/sql/raziel_route_token_boundary_v1.sql"), /מספר must not match ספר/);
});

test("every answer is a full one: summary first, the rest of the same answer on demand; no short or long variant", () => {
  assert.doesNotMatch(comp, /\blong\b|longMode/);
  assert.match(comp, /const memoKey = `\$\{mode\}\|\$\{packKey\}`;/);
  assert.match(comp, /<details><summary>הניתוח המלא<\/summary>/);
  assert.match(comp, /ניתוח בינה מלאכותית · רזיאל/);
  const lib = read("src/lib/aiAnalysis.js");
  assert.match(lib, /if \(numberReading\) return getAiAnalysis\(\{ kind: "number", again, surface, numberReading \}\);/);
  assert.match(lib, /\.\.\.\(long \? \{ long: true \} : \{\}\) \}\);/, "the other AI surfaces keep the existing optional mode");
});

test("a request shows its stage and real seconds, and an answer that arrives after the visitor moved on is not shown on the wrong number", () => {
  assert.match(comp, /<p role="status">קורא את הנתונים המאומתים וכותב את הניתוח · \{seconds\} שניות<\/p>/);
  assert.match(comp, /if \(shownPack\.current !== packKey\) return;/);
  assert.ok(comp.indexOf("sessionMemo.set(memoKey, out)") < comp.indexOf("if (shownPack.current !== packKey) return;"));
});

test("closed number-ai-v1 request: bounded, Hebrew-only free text, registry method keys, no facts text", () => {
  const p = buildNumberAiFactPack({
    ...projection,
    methods: [{ methodKey: "רגיל+מילוי", computedValue: 26 }, { methodKey: "en_ordinal", computedValue: 5 }, { methodKey: "bad key!", computedValue: 3 }, { methodKey: "standard", computedValue: 26 }],
    connections: [{ kind: "expression", label: "אברהם" }, { kind: "expression", label: "Abraham" }, { kind: "expression", label: "שם 2" }],
    crossings: [{ partner: "יה", methods: ["standard"] }, { partner: "x!", methods: [] }],
  });
  assert.deepEqual(p.request.methods.map((m) => m.key), ["רגיל+מילוי", "en_ordinal"]);
  assert.deepEqual(p.request.parallels, ["אברהם"]);
  assert.deepEqual(p.request.crossings, ["יה"]);
  assert.equal(p.request.root, 26);
  assert.equal(p.request.expression, "הויה");
  assert.equal(Object.hasOwn(p.request, "facts"), false);
  // an unfit projection falls back (request null), it is never repaired
  assert.equal(buildNumberAiFactPack({ root: "abc", methods: [{ methodKey: "standard", computedValue: 1 }] }).request, null);
  assert.equal(buildNumberAiFactPack({ root: 26, methods: [{ methodKey: "!!", computedValue: 1 }] }).request, null);
  assert.equal(buildNumberAiFactPack({ root: 26, expression: "abc", methods: [{ methodKey: "רגיל", computedValue: 1 }] }).request.expression, undefined);
});

test("guest quota: the note and the registration invitation reuse the existing wording and login link, no new component", () => {
  assert.match(comp, /\{spent\.regular && !user\?\.id \?/, "the invitation follows the third reading");
  assert.match(read("src/lib/supabaseApi2029.js"), /NUMBER_GUEST_INVITATION = 'רוצה להמשיך\? הרשמה בחינם פותחת 20 ניתוחים ביום, ועוד 3 ניתוחים עמוקים\.'/);
  assert.match(comp, /ניצלת את הניתוחים העמוקים להיום/);
  assert.match(comp, /NUMBER_GUEST_INVITATION/);
  assert.match(comp, /\/login\?returnTo=/);
  assert.match(comp, /הירשם בחינם/);
  assert.doesNotMatch(comp, /^import .*\.css/m);
});

test("closed analysis (owner 25.12.2026): the page says it is coming back only while the live lock is closed, never beside an open one", () => {
  const stage = readFileSync(new URL("../src/components/number2029/FusionNumberStage2029.jsx", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../src/components/number2029/NumberAiAnalysis2029.jsx", import.meta.url), "utf8");
  assert.equal(NUMBER_AI_SOON, "בימים הקרובים נדליק מחדש את הבינה המלאכותית");
  assert.match(stage, /analysisClosed=useLiveLocks\(flags=>flags\?\.lock_number_reading\?\.enabled===true\)/, "an unknown lock is not a closed one");
  assert.match(stage, /analysisReady\?<><em>פתוח לשימוש<\/em>[^\n]*:analysisClosed\?NUMBER_AI_SOON:analysisLabel\}/, "open first, then closed, then the plain subject");
  assert.match(panel, /availability: NUMBER_AI_SOON,/, "a request refused for the lock gets the same sentence");
});
