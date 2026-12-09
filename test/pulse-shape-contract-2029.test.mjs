// Prevention for the incident of 8.12.2026 (number pages crashed after a measurement SQL changed the kind of `computed`): the SQL that produces the
// public pulse and the screens that read it are held to one written contract (test/fixtures/pulse-live-shape-*.json).
//   1. every pulse SQL under supabase/ either matches the contract or is listed as historical, with a reason;
//   2. a SQL that changes the kind of a key is detected (the check scripts/check-pulse-shape-before-sql-2029.mjs runs before applying);
//   3. every reader that is a pure function of the pulse answer survives EVERY key arriving as the wrong kind (list, object, text, number, null, missing).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { compareSqlWithContract, loadContract, mentionsPulse, sqlKindOfExpression, kindOf, HISTORICAL_PULSE_SQL } from "../scripts/lib/pulse-shape-check.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const contract = loadContract();
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".sql") ? [p] : []; });

test("the contract describes the sample, and the sample is whole", () => {
  for (const [key, kind] of Object.entries(contract.kinds)) assert.equal(kindOf(contract.sample[key]), kind, `sample.${key} is a ${kind}`);
  for (const [key, shape] of Object.entries(contract.objects)) for (const [inner, kind] of Object.entries(shape)) {
    if (kind === "object" || !(inner in contract.sample[key])) continue;
    assert.equal(kindOf(contract.sample[key][inner]), kind, `sample.${key}.${inner} is a ${kind}`);
  }
});

test("how an expression's kind is read", () => {
  assert.equal(sqlKindOfExpression("coalesce((select jsonb_agg(x) from t),'[]'::jsonb)"), "array");
  assert.equal(sqlKindOfExpression("jsonb_build_object('mask','*****','events',1)"), "object");
  assert.equal(sqlKindOfExpression("coalesce((select jsonb_build_object('a',1)),'{}'::jsonb)"), "object");
  assert.equal(sqlKindOfExpression("'[]'::jsonb,"), "array");
  assert.equal(sqlKindOfExpression("p_hours, 'x', jsonb_agg(y)"), null);
  assert.equal(sqlKindOfExpression("now()"), null);
});

test("a SQL that turns `computed` back into a list, or a list key into an object, is caught before it is applied", () => {
  const back = compareSqlWithContract("select jsonb_build_object('computed', coalesce((select jsonb_agg(jsonb_build_object('n',1)) from t),'[]'::jsonb))", contract);
  assert.deepEqual(back.mismatches.map(m => [m.key, m.kind, m.want]), [["computed", "array", "object"]]);
  const flip = compareSqlWithContract("select jsonb_build_object('numbers', jsonb_build_object('n', 1), 'hours', p_hours)", contract);
  assert.deepEqual(flip.mismatches.map(m => [m.key, m.kind, m.want]), [["numbers", "object", "array"]]);
  const ok = compareSqlWithContract("select jsonb_build_object('computed', jsonb_build_object('mask','*****','events',3), 'numbers', coalesce((select jsonb_agg(x) from t),'[]'::jsonb), 'hours', p_hours)", contract);
  assert.deepEqual(ok.mismatches, []);
});

test("every pulse SQL in supabase/ matches the contract, or is a listed historical file with a reason", () => {
  const files = walk(join(root, "supabase")).filter(f => mentionsPulse(readFileSync(f, "utf8")));
  assert.ok(files.length >= 5, "the scan finds the pulse SQL files");
  const failures = [];
  for (const f of files) {
    const rel = relative(root, f).replaceAll("\\", "/");
    const { mismatches } = compareSqlWithContract(readFileSync(f, "utf8"), contract);
    if (mismatches.length && !HISTORICAL_PULSE_SQL[rel]) failures.push(`${rel}: ${mismatches.map(m => `${m.key} is ${m.kind}, expected ${m.want} (line ${m.line})`).join("; ")}`);
  }
  assert.deepEqual(failures, [], "a pulse SQL builds a key in a kind its readers do not expect");
  for (const [rel, reason] of Object.entries(HISTORICAL_PULSE_SQL)) { assert.ok(reason.length > 20, `${rel} has a reason`); statSync(join(root, rel)); }
});

// ---- the readers ----
const cache = fileURLToPath(new URL("../node_modules/.cache/", import.meta.url));
mkdirSync(cache, { recursive: true });
const dir = mkdtempSync(join(cache, "pulse-contract-"));
// Not test.after: the first tests start while the bundle below is still being built, and a finished root would remove the folder before it is imported.
process.on("exit", () => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* best effort */ } });
const src = p => join(root, "src", p);
writeFileSync(join(dir, "entry.mjs"), [
  `export { sectionPulseItems2029 } from ${JSON.stringify(src("components/experience2029/SectionPulse2029.jsx"))};`,
  `export { pulseLineModel } from ${JSON.stringify(src("components/experience2029/NowPulseLine2029.jsx"))};`,
  `export * as weekly from ${JSON.stringify(src("lib/weeklyTrend2029.js"))};`,
  `export * as pulse from ${JSON.stringify(src("lib/researchPulse2029.js"))};`,
  `export * as open from ${JSON.stringify(src("lib/researchOpenActivity2029.js"))};`,
].join("\n"));
await build({ entryPoints: [join(dir, "entry.mjs")], bundle: true, format: "esm", platform: "node", outfile: join(dir, "out.mjs"),
  external: ["react", "react/jsx-runtime", "react-router-dom", "react-dom", "react-dom/client"], loader: { ".css": "empty" }, jsx: "automatic", logLevel: "silent" });
const R = await import(pathToFileURL(join(dir, "out.mjs")).href);

// Wrong kinds a key could arrive as (the same key, a different kind), plus a missing key.
const WRONG = { list: [], listWithRows: [{ n: 631, events: 4, last_at: "2026-12-08T10:00:00Z" }], object: { mask: "*****", events: 7 }, text: "x", number: 7, nothing: null };
const variants = () => {
  const out = [];
  for (const key of Object.keys(contract.kinds)) {
    out.push([`${key} missing`, (() => { const d = structuredClone(contract.sample); delete d[key]; return d; })()]);
    for (const [name, value] of Object.entries(WRONG)) {
      if (kindOf(value) === contract.kinds[key]) continue;
      const d = structuredClone(contract.sample); d[key] = structuredClone(value); out.push([`${key} as ${name}`, d]);
    }
  }
  return out;
};

const readers = {
  "SectionPulse2029 strips (number, calculator, els, library, stats)": d => { for (const s of ["number", "calculator", "els", "library", "stats", "community", "post", "home"]) R.sectionPulseItems2029(s, d, 631); },
  "pulseLineModel (NowPulseLine2029)": d => R.pulseLineModel(d),
  "pulseUsable / pulseRich / recentNumbers": d => { R.pulse.pulseUsable(d); R.pulse.pulseRich(d); R.pulse.recentNumbers2029(d.numbers); },
  "behaviourTrends / halfWeekTrends / addedTrends": d => { R.weekly.behaviourTrends(d, d); R.weekly.halfWeekTrends(d); R.weekly.addedTrends(d, d); },
};

test("the live sample itself is read by every reader", () => {
  for (const [name, read] of Object.entries(readers)) assert.doesNotThrow(() => read(structuredClone(contract.sample)), name);
});

for (const [name, read] of Object.entries(readers)) {
  test(`${name} never throws when a key arrives as another kind`, () => {
    const failed = [];
    for (const [label, d] of variants()) { try { read(d); } catch (e) { failed.push(`${label}: ${String(e?.message || e).slice(0, 80)}`); } }
    assert.deepEqual(failed, [], `${failed.length} variant(s) crash ${name}`);
  });
}

// A reader that calls a list method straight on a pulse key trusts the server's kind. The readers of the public pulse go through a guard
// (Array.isArray, listOf, list, recentNumbers2029); a new unguarded call fails here, with its file and line.
const PULSE_READERS = [
  "components/experience2029/NowPulseLine2029.jsx", "components/experience2029/HomeLiving2029.jsx", "components/experience2029/SectionPulse2029.jsx",
  "components/experience2029/SectionPulseSlot2029.jsx", "components/experience2029/ActivityPulse2029.jsx", "components/gematria2029/CalculatorPulseLine2029.jsx",
  "components/pulse2029/RoyalPulse2029.jsx", "lib/research/royalPulseModel2029.js", "lib/weeklyTrend2029.js", "lib/researchOpenActivity2029.js", "lib/researchPulse2029.js", "pages/Stats2029Page.jsx",
];
test("no pulse reader calls a list method straight on a pulse key", () => {
  const bad = [];
  const re = /\b(?:d|d168|d720|d336|data|pulse)\??\.(computed|numbers|phrases|content|activity|trend|sections)\??\.(map|find|filter|slice|reduce|some|every|forEach|sort)\(/;
  for (const rel of PULSE_READERS) readFileSync(src(rel), "utf8").split("\n").forEach((line, i) => {
    if (!re.test(line)) return;
    const guarded = /Array\.isArray\(\s*(?:d|data)\??\.(?:computed|numbers|phrases|content|activity|trend|sections)\s*\)\s*[?&]/.test(line);
    if (!guarded) bad.push(`${rel}:${i + 1}`);
  });
  assert.deepEqual(bad, []);
});

// ---- a check that cannot tell says so ----
import { verdictForSql, compareContractWithLive, REVIEWED_UNVERIFIABLE } from "../scripts/lib/pulse-shape-check.mjs";
import { spawnSync } from "node:child_process";

test("an unreadable list/object key, or a file that builds none of the keys, is UNVERIFIED, never PASS", () => {
  assert.equal(verdictForSql("select jsonb_build_object('numbers', some_column, 'hours', p_hours)", contract).verdict, "UNVERIFIED");
  assert.equal(verdictForSql("create or replace function f() as $$ select 1 -- fn_ti_activity_pulse2029 $$", contract).verdict, "UNVERIFIED");
  assert.equal(verdictForSql("select jsonb_build_object('numbers', jsonb_build_array(), 'hours', p_hours)", contract).verdict, "PASS");
  assert.equal(verdictForSql("select jsonb_build_object('numbers', jsonb_build_object('a',1))", contract).verdict, "FAIL");
});

test("every pulse SQL is PASS, or historical, or listed as read by a person with its reason", () => {
  const open = [];
  for (const f of walk(join(root, "supabase"))) {
    const sql = readFileSync(f, "utf8"); if (!mentionsPulse(sql)) continue;
    const rel = relative(root, f).replaceAll("\\", "/");
    if (HISTORICAL_PULSE_SQL[rel]) continue;
    const reviewed = REVIEWED_UNVERIFIABLE[rel] || null;
    if (reviewed) assert.ok(reviewed.reason.length > 20, `${rel} has a reason`);
    const v = verdictForSql(sql, contract, { reviewed });
    if (v.verdict !== "PASS") open.push(`${rel}: ${v.verdict}`);
  }
  assert.deepEqual(open, []);
});

test("the contract against a live answer: same kinds PASS, a changed kind FAILs, a key nobody has read is UNVERIFIED", () => {
  assert.equal(compareContractWithLive(structuredClone(contract.sample), contract).verdict, "PASS");
  const changed = structuredClone(contract.sample); changed.computed = [{ n: 1, events: 2 }];
  assert.equal(compareContractWithLive(changed, contract).verdict, "FAIL");
  const extra = structuredClone(contract.sample); extra.brand_new = { a: 1 };
  assert.equal(compareContractWithLive(extra, contract).verdict, "UNVERIFIED");
  const gone = structuredClone(contract.sample); delete gone.numbers;
  assert.equal(compareContractWithLive(gone, contract).verdict, "FAIL");
  const inner = structuredClone(contract.sample); inner.computed.events = "x";
  assert.equal(compareContractWithLive(inner, contract).verdict, "FAIL");
});

test("the command line: no live answer = exit 2; PASS only with a live answer that matches and a SQL that reads", () => {
  const tmp = join(dir, "x"); mkdirSync(tmp, { recursive: true });
  const live = join(tmp, "live.json"), okSql = join(tmp, "ok.sql"), badSql = join(tmp, "bad.sql"), blindSql = join(tmp, "blind.sql");
  writeFileSync(live, JSON.stringify(contract.sample));
  writeFileSync(okSql, "-- fn_ti_activity_pulse2029\nselect jsonb_build_object('computed', jsonb_build_object('mask','*','events',1), 'numbers', coalesce((select jsonb_agg(x) from t),'[]'::jsonb));");
  writeFileSync(badSql, "-- fn_ti_activity_pulse2029\nselect jsonb_build_object('computed', coalesce((select jsonb_agg(x) from t),'[]'::jsonb));");
  writeFileSync(blindSql, "-- fn_ti_activity_pulse2029\nselect jsonb_build_object('numbers', some_column);");
  const run = (...a) => spawnSync(process.execPath, [join(root, "scripts/check-pulse-shape-before-sql-2029.mjs"), ...a], { encoding: "utf8" });
  assert.equal(run(okSql).status, 2, "no --live: cannot report success");
  assert.equal(run("--live", live, okSql).status, 0);
  assert.equal(run("--live", live, badSql).status, 1);
  assert.equal(run("--live", live, blindSql).status, 2);
  const stale = join(tmp, "stale.json"); writeFileSync(stale, JSON.stringify({ ...contract.sample, computed: [] }));
  assert.equal(run("--live", stale, okSql).status, 1, "the live function no longer matches the contract");
  assert.equal(run().status, 0, "the static scan of the repository passes and says STATIC_ONLY");
  assert.match(run().stdout, /STATIC_ONLY/);
});
