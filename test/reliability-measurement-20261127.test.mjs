import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

// S1 package guard (27.11.2026): the proposal files stay complete, pinned and consistent with the contract text. Nothing here touches a database.
const dir = new URL("../supabase/proposed/measurement-reliability-20261127/", import.meta.url);
const read = f => readFileSync(new URL(f, dir), "utf8");

test("every SQL proposal has an exact rollback, a live md5 pin and refuses to run twice or on drift", () => {
  const pins = { "01-ingest-event-engagement-v2": "3d2fa7cf1aa7513b981d338cab5aebc2", "02-classifier-activity-proof": "cf9bb5f396949bffb1c4dcfda3fbab71", "03-floors-by-visitor": "53302344ddf480fc8f122530e4e81704" };
  for (const [name, md5] of Object.entries(pins)) {
    assert.ok(existsSync(new URL(name + ".rollback.sql", dir)), name + " has a rollback");
    const sql = read(name + ".sql");
    assert.ok(sql.includes(md5), name + " pins the live md5");
    assert.match(sql, /PROPOSAL ONLY - NOT APPLIED/);
    assert.match(sql, /already applied|return;/);
  }
});

test("the classifier proposal is prospective, version-aware, and never turns intensity into a bot", () => {
  const sql = read("02-classifier-activity-proof.sql");
  assert.match(sql, /PROSPECTIVE ONLY/);
  assert.match(sql, /cutover/);
  assert.match(sql, /INTENSITY IS NOT EVIDENCE OF AUTOMATION/);
  const code = sql.split("\n").filter(l => !l.trim().startsWith("--")).join("\n");
  assert.doesNotMatch(code, /'bot'/, "the proposal adds no path to the bot class");
  assert.match(code, /engagement_version/);
});

test("the floors move to distinct visitors without changing the thresholds", () => {
  const sql = read("03-floors-by-visitor.sql");
  assert.match(sql, /count\(distinct coalesce\(sod_id,session_id\)\)/);
  assert.match(sql, /'events',10,'sessions',5/);
  assert.match(sql, /VISITOR \(sod_id/);
});

test("the contract amendment text in the markdown is the text embedded in the SQL, and carries every required rule", () => {
  const md = read("CONTRACT_V14.md");
  const text = md.match(/```\n([\s\S]*?)\n```/)[1];
  assert.ok(read("04-contract-v14.sql").includes(text), "04-contract-v14.sql embeds the exact amendment");
  for (const rule of ["MEASUREMENT IDENTITY LAYERS", "INTENSITY IS NOT EVIDENCE OF AUTOMATION", "ENGAGEMENT VERSION 2", "FLOOR UNIT", "OPEN ACTIVITY TIER", "PUBLIC BY DEFAULT, PERSONAL SEARCH MASKED", "SUPPORT TEXT IS NOT ANALYTICS", "MEASURED ACTION TRIAD", "REACTIONS POLICY UNCHANGED", "PRESERVED FUTURE CAPABILITIES", "VIEW COUNT AND ENGAGEMENT METHODS"]) assert.ok(text.includes(rule), rule);
  // ZURIEL 27.11.2026: public by default; a personal search is shown only in aggregate with a fixed mask; the system knows the action and its success, never the text
  for (const phrase of ["open to the public by default", "the same number of asterisks for every item", "WHICH action was performed and WHETHER it succeeded", "never what was typed", "received as the result of a personal calculation", "Opening a PUBLIC number page is a different thing", "kept in full",
    "recoverable by comparing windows or snapshots", "Personal search text is\nnot stored in analytics", "adds no mechanism"]) assert.ok(text.includes(phrase), phrase);
  // ZURIEL 29.11.2026: page views and engagement are aligned with VIEW TAXONOMY; the methods are named and never mixed, history is kept as written
  for (const phrase of ["one Post opening is one page", "never labelled, published or compared as pages", "their thresholds stay as written", "the same proof as ENGAGEMENT VERSION 2",
    "Engagement is not classification", "\"v13_legacy\"", "\"page_views_v6_20261129\"", "shared\nwith the ENGAGEMENT VERSION 2 dwell proof", "never\nrecomputed with the new definition", "never 0",
    "names both definitions", "GA4 \"engaged sessions\""]) assert.ok(text.includes(phrase), phrase);
  assert.ok(read("04-contract-v14.sql").includes("e7ad8ffbe9e4a612f53fa1d8c3799693"), "pins the active v13 description");
});

test("the client emits engagement version 2 and sends issue reports to the support store", () => {
  const eng = readFileSync(new URL("../src/lib/engagement.js", import.meta.url), "utf8");
  assert.match(eng, /ENGAGEMENT_VERSION = 2/);
  assert.match(eng, /lastActivityAt = null/);
  // ZURIEL 1.12.2026: the client is released apart from the SQL window and switches by itself at the documented cutover.
  assert.match(eng, /ENGAGEMENT_CUTOVER_MS = Date\.UTC\(2026, 11, 3\)/);
  const handover = readFileSync(new URL("../docs/reviews/measurement-closure-20261127/HANDOVER.md", import.meta.url), "utf8");
  assert.ok(handover.includes("**3.12.2026 ב־00:00 UTC, 02:00 בישראל**"), "the handover cutover is the client switch");
  assert.ok(handover.includes("`ENGAGEMENT_CUTOVER_MS` (3.12.2026 ב־00:00 UTC"), "the release order names the client switch");
});

test("a number a person typed or computed is never listed, and is collected only for the public trends: fixed mask and a cumulative count (ZURIEL 27.11.2026; traffic_intelligence_law v16, 25.12.2026)", async () => {
  const root = new URL("../", import.meta.url);
  const rd = p => readFileSync(new URL(p, root), "utf8");
  const emitter = rd("src/lib/siteActivity2029.js");
  const code = emitter.replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(code, /\bvalue\b/, "the emitter has no value");
  assert.deepEqual(code.match(/^.*props\.number.*$/gm)?.map(line => line.trim()), ["if (action === 'select' && Number.isSafeInteger(number) && number > 0 && number < 100000) props.number = number;"], "one guarded place sets a number, for a settled public search only");
  // The client list stays identical to the live ingest_event allow-list (test/analytics-followups-20261118.test.mjs), which still admits an optional activity_2029.number:
  // narrowing the database list is an ingest_event change and needs its own approval. Until then NO caller may pass a value, so none is ever sent.
  const { readdirSync, statSync } = await import("node:fs");
  const files = []; (function walk(d) { for (const n of readdirSync(d)) { const f = d + "/" + n; if (statSync(f).isDirectory()) walk(f); else if (/\.(jsx?|mjs)$/.test(n) && !/\.test\./.test(n)) files.push(f); } })(new URL("../src", import.meta.url).pathname);
  const offenders = files.filter(f => /\b(?:start|record)SiteActivity\([^)]*\bvalue\b/.test(readFileSync(f, "utf8")));
  assert.deepEqual(offenders, [], "no shipped caller passes a computed or typed value to the activity family");
  const numbered = files.filter(f => /(?:SiteActivity|\brecord)\((?!action,)[^)]*\bnumber\b/.test(readFileSync(f, "utf8"))).map(f => f.split("/src/")[1]);
  assert.deepEqual(numbered, ["lib/searchLog2029.js"], "only recordResearchTrend passes a number, and never in private research");
  const apply = rd("supabase/proposed/measurement-reliability-20261127/03-floors-by-visitor.sql");
  assert.match(apply, /'computed_refs','\[\]'::jsonb,/);
  assert.match(apply, /'computed',jsonb_build_object\('mask','\*\*\*\*\*','events'/);
  const page = rd("src/pages/Stats2029Page.jsx");
  assert.match(page, /\*\*\*\*\*/);
  assert.match(page, /!Array\.isArray\(d\.computed\)/, "an older server answer (a list of values) is ignored");
  assert.doesNotMatch(page, /d\.computed\.map|d\.computed\?\.length/, "no value of a personal calculation is ever drawn");
  // opening a PUBLIC number page keeps showing the number itself
  assert.match(page, /numbers\.map\(x => <li key=\{x\.n\}><Link to=\{"\/number\/" \+ x\.n\}><b>\{x\.n\.toLocaleString/);
});
