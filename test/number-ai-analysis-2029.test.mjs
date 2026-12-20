import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { buildNumberAiFactPack, NUMBER_AI_LIMITS } from "../src/lib/research/numberAiFactPack2029.js";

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
  // two call sites, one entry point: the closed number-ai-v1 request (Claude) and the existing admin path (Gemini compare / unfit projection).
  const calls = [...comp.matchAll(/analyze\(/g)].length;
  assert.equal(calls, 2);
  assert.match(comp, /const run = async/);
  for (const m of comp.matchAll(/useEffect\(\(\) => \{[^\n]*\n?[^\n]*\}, \[[^\]]*\]\);/g)) assert.doesNotMatch(m[0], /analyze\(|run\(/);
});

test("quick path = Claude fast=true; Gemini compare uses the same fact pack; again reuses contract", () => {
  assert.match(comp, /kind: "number", engine, fast: true, again, facts: pack\.facts/);
  assert.match(comp, /numberReading: \{ subject: pack\.subject, request: pack\.request \}/);
  assert.match(comp, /const closed = engine === "claude" && pack\.request;/);
  assert.match(comp, /run\("claude"\)/);
  assert.match(comp, /run\("gemini"\)/);
  assert.match(comp, /run\("claude", true\)/);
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
  assert.match(core, /\{showAiAnalysis \? <React\.Suspense fallback=\{<p role="status">[^<]+<\/p>\}>\s*<NumberAiAnalysis2029 projection=\{projection\} \/>\s*<\/React\.Suspense> : null\}/);
  const footer = core.slice(core.indexOf('className="sod29-number-v10-stage-actions"'));
  assert.ok(footer.indexOf("◈ ניתוח AI") > 0 && footer.indexOf("◈ ניתוח AI") < footer.indexOf("</footer>"));
  assert.ok(core.indexOf("<NumberAiAnalysis2029 ") > core.indexOf("onClose={() => setShowCalculation(false)}"), "not inside MethodInspector");
  assert.match(comp, /פרשנות חד־פעמית/);
  assert.match(comp, /לא פרסונת רזיאל|שאל את רזיאל/);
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

test("long mode (owner 19.12.2026): only a registered account on the Claude path asks for the existing long reading; the guest path is unchanged", () => {
  assert.match(comp, /const \{ user \} = useAuth\(\);/);
  assert.match(comp, /const longMode = Boolean\(user\?\.id\);/);
  assert.match(comp, /const long = longMode && engine === "claude";/);
  assert.match(comp, /\.\.\.\(long \? \{ long: true \} : \{\}\)/);
  assert.equal([...comp.matchAll(/long: true/g)].length, 2, "the closed number-ai-v1 call and the existing admin call, both gated by `long`");
  assert.match(comp, /memoKey = `\$\{engine\}\|\$\{long \? "long" : "short"\}\|\$\{packKey\}`/, "a short answer is never served as a long one");
  const lib = readFileSync(new URL("../src/lib/aiAnalysis.js", import.meta.url), "utf8");
  assert.match(lib, /surface, long \} = \{\}\)/);
  assert.match(lib, /\.\.\.\(long \? \{ long: true \} : \{\}\) \}\);/, "inert unless requested");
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
  assert.match(comp, /ניתן לקבל קריאה אחת ביום\. שובו מחר לקריאה נוספת\./);
  assert.match(comp, /NUMBER_GUEST_INVITATION/);
  assert.match(comp, /\/login\?returnTo=/);
  assert.match(comp, /הירשם בחינם/);
  assert.doesNotMatch(comp, /^import .*\.css/m);
});
