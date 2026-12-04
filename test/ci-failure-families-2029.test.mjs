// Acceptance of the CI failure families (task family 337, 3.12.2026): scripts/lib/ciFailureFamilies2029.mjs and the gate's `--ci-learn` mode.
// The fixtures are lines taken from real failed jobs of this repository (1–3.12.2026); the two families CI did not show in that window (infrastructure, capability loss)
// use lines marked SYNTHETIC. The point of the file: a failure is classified by what its log says, never by the name of its step; a cheap check that ran late is named;
// nothing here relaxes, skips or reruns a test; and what was not observed is not reported as observed.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FAMILIES, FAMILY_KEYS, RULES, analyze, classifyJob, collectHistory, evidenceLines, preflightFor, preflightGate, pushMetrics, repeatedFailures, rerunLedger, reportLines, testsPinning } from "../scripts/lib/ciFailureFamilies2029.mjs";

const job = (name, step, lines) => classifyJob({ job: name, steps: [step], lines });
const T0 = Date.parse("2026-12-03T10:00:00Z"), at = m => new Date(T0 + m * 6e4).toISOString();
let id = 1000;
const run = (over = {}) => { const r = { id: ++id, name: "2029 Live Contracts", conclusion: "failure", event: "pull_request", head_branch: "b1", head_sha: "sha" + id, created_at: at(0), updated_at: at(5), run_attempt: 1, ...over }; return { run_started_at: r.created_at, ...r }; };
const fj = (r, name, step, extra = {}) => ({ job: name, job_id: ++id, run: r.id, started: at(0), completed: at(3), steps: [step], ...extra });

test("1 each real failure lands in its family, by the log and not by the step name", () => {
  const stale = job("release-contracts-2029", "G1 capability sources, generated actions and existing surface regressions", ["AssertionError [ERR_ASSERTION]: docs/site-action-map-2029.json is stale: run node scripts/map-site-actions-2029.mjs"]);
  assert.equal(stale.family, "LATE_RUN"); assert.equal(stale.rule, "stale-generated-map"); assert.equal(stale.at, "PRE_PUSH");
  assert.notEqual(stale.family, "CAPABILITY_LOSS", "the words 'capability' and 'surface regressions' in a step name are not a capability loss");
  assert.equal(job("isolated-acceptance", "Build and existing shell budget", ["Error: public_reading_shell_budget_failed"]).family, "CONTRACT");
  assert.equal(job("hard-isolation", "Production build", ["shell budget: FAIL"]).rule, "shell-budget");
  assert.equal(job("release-contracts-2029", "x", ["    expected: /readingExtension=\\{!publicClassic/,", "##[error]Process completed with exit code 1."]).rule, "source-pin");
  assert.equal(job("hard-isolation", "x", ["AssertionError [ERR_ASSERTION]: The input did not match the regular expression /const passiveSourceHtml = useMemo/"]).rule, "source-pin");
  assert.equal(job("release-contracts-2029", "x", ["    expected: '2ae74351c6a05dca753a20c61f35141c861c167b2d0b94fc5793227c91e3a4c7',"]).rule, "hash-pin");
  assert.equal(job("security-sql-contracts", "x", ["FAIL: SQL files that mention public.nodes or the rule guard and are not in cl16-rule-tree-writers.json"]).family, "CONTRACT");
  assert.equal(job("live-contracts-2029", "x", ["RESULT: UNEXPECTED OUTCOME(S) — see MISMATCH lines"]).rule, "enforcement-scenarios");
  assert.equal(job("guest", "Check the site as a guest", ["FAIL Post desktop-1 dark /post/x (locator.waitFor: Timeout 30000ms exceeded.)"]).family, "FLAKY");
  assert.equal(job("public-core", "x", ["Error: expect(locator).toBeVisible() failed", "  2 failed"]).family, "CODE");
  assert.equal(job("els-browser-1", "x", ["test:fail unified research matrix places its controls left or above"]).family, "CODE");
  // SYNTHETIC: the window held no infrastructure failure and no capability loss; these pin the rules, not an observation
  assert.equal(job("x", "Install", ["npm ERR! code ECONNRESET"]).family, "INFRA");
  assert.equal(job("x", "Build", ["No space left on device"]).family, "INFRA");
  assert.equal(job("x", "Close", ["שימור יכולות: home · נגרעה יכולת בלי החלטה"]).family, "CAPABILITY_LOSS");
});

test("2 an unknown failure is CODE with LOW confidence and is counted as unclassified; it is never given a confident family", () => {
  const c = job("x", "y", ["something nobody has seen before"]);
  assert.equal(c.family, "CODE"); assert.equal(c.rule, "unclassified"); assert.equal(c.confidence, "low");
  const r = run(); const a = analyze({ runs: [r], failedJobs: [fj(r, "x", "y")], evidence: {} });
  assert.equal(a.unclassifiedRoots, 1); assert.equal(a.lowConfidenceRoots, 1);
});

test("3 an aggregate job is a verdict on its siblings: attributed to the root cause, never counted as another failure", () => {
  const r = run({ name: "ELS Core Compatibility Gate" });
  const root = fj(r, "els-browser-1", "Native browser scenarios (one disjoint third)"), agg = fj(r, "els-core-compatibility", "Require all contract and browser jobs");
  const a = analyze({ runs: [r], failedJobs: [root, agg], evidence: { [root.job_id]: ["test:fail something"], [agg.job_id]: ["BROWSER_1_RESULT: failure"] } });
  assert.equal(a.failedJobs, 2); assert.equal(a.rootJobs, 1); assert.equal(a.derivedJobs, 1);
  assert.equal(a.families.CODE.jobs, 1); assert.equal(a.families.CODE.derived, 1);
  const lone = analyze({ runs: [r], failedJobs: [agg], evidence: {} });
  assert.equal(lone.rootJobs, 0); assert.equal(lone.jobs[0].family, null, "an aggregate with no failing sibling is unattributed, not invented");
});

test("4 FLAKY is a suspicion until a rerun on the SAME sha passes; timeouts that never recovered stay suspected", () => {
  const f = run({ head_sha: "same", created_at: at(0) }), ok = run({ head_sha: "same", conclusion: "success", created_at: at(20), run_attempt: 2 });
  const j = fj(f, "guest", "Check the site as a guest");
  const ev = { [j.job_id]: ["locator.click: Timeout 30000ms exceeded."] };
  const a = analyze({ runs: [f, ok], failedJobs: [j], evidence: ev });
  assert.equal(a.confirmedFlaky, 1); assert.equal(a.jobs[0].confidence, "confirmed"); assert.equal(a.recoveredOnSameSha, 1);
  const f2 = run({ head_sha: "other" }), j2 = fj(f2, "guest", "x"), b = analyze({ runs: [f2], failedJobs: [j2], evidence: { [j2.job_id]: ["TimeoutError"] } });
  assert.equal(b.confirmedFlaky, 0); assert.equal(b.jobs[0].confidence, "suspected"); assert.equal(b.families.FLAKY.jobs, 1);
  const fixedByCommit = analyze({ runs: [run({ head_sha: "a" }), run({ head_sha: "b", conclusion: "success", created_at: at(30) })], failedJobs: [], evidence: {} });
  assert.equal(fixedByCommit.recoveredOnSameSha, 0, "a new commit that went green is a fix, not instability");
});

test("5 DUPLICATE_WORK: a cancelled run that a newer run of the same workflow and branch replaced is counted with its wall time; a lone cancel is not", () => {
  const c1 = run({ conclusion: "cancelled", created_at: at(0), updated_at: at(4), head_sha: "x1" }), c2 = run({ conclusion: "cancelled", created_at: at(5), updated_at: at(8), head_sha: "x2" }), last = run({ conclusion: "success", created_at: at(9), updated_at: at(12), head_sha: "x3" });
  const lone = run({ conclusion: "cancelled", head_branch: "other-branch", head_sha: "y1", created_at: at(0), updated_at: at(2) });
  const a = analyze({ runs: [c1, c2, last, lone], failedJobs: [], evidence: {} });
  assert.equal(a.cancelledRuns, 3); assert.equal(a.supersededCancels, 2); assert.equal(a.families.DUPLICATE_WORK.jobs, 2); assert.equal(a.families.DUPLICATE_WORK.minutes, 7);
});

test("6 rework and cost: failure cycles, minutes to the next green on a new sha, wall minutes — labelled as wall time", () => {
  const f1 = run({ head_sha: "a", created_at: at(0), updated_at: at(6) }), f2 = run({ head_sha: "b", created_at: at(20), updated_at: at(26) }), g = run({ head_sha: "c", conclusion: "success", created_at: at(50), updated_at: at(52) });
  const a = analyze({ runs: [f1, f2, g], failedJobs: [], evidence: {} });
  assert.equal(a.rework.failureCycles, 2); assert.equal(a.rework.laterGreenOnNewSha, 2); assert.equal(a.rework.medianMinutesToGreen, 50); assert.equal(a.rework.neverGreenInWindow, 0);
  assert.equal(a.cost.failedRunWallMinutes, 12);
  const never = analyze({ runs: [run({ head_sha: "z" })], failedJobs: [], evidence: {} }); assert.equal(never.rework.neverGreenInWindow, 1);
  assert.ok(reportLines(a).join("\n").includes("זמן קיר, לא חיוב ריצנים"), "the report says what the number is");
});

test("7 the same root cause on several branches is flagged: one fix paid for more than once", () => {
  const rs = ["a", "b", "c"].map(b => run({ head_branch: b })), js = rs.map(r => fj(r, "release-contracts-2029", "G1"));
  const ev = Object.fromEntries(js.map(j => [j.job_id, ["docs/site-action-map-2029.json is stale: run node scripts/map-site-actions-2029.mjs"]]));
  const a = analyze({ runs: rs, failedJobs: js, evidence: ev });
  assert.ok(a.jobs.every(j => j.repeatedOnBranches === 3)); assert.equal(a.families.LATE_RUN.repeated, 3);
});

test("8 contracts of a file: tests that read it are listed, and source readers are told apart from behavior", () => {
  const tests = { "test/a.test.mjs": `import { readFileSync } from "fs"; readFileSync("src/components/Sod2029Shell.jsx")`, "test/b.test.mjs": `import Sod2029Shell from "../src/components/Sod2029Shell.jsx"; render(<Sod2029Shell/>)`, "test/c.test.mjs": `nothing here` };
  const r = testsPinning(["src/components/Sod2029Shell.jsx"], tests);
  assert.deepEqual(r.map(x => x.test).sort(), ["test/a.test.mjs", "test/b.test.mjs"]);
  assert.equal(r.find(x => x.test === "test/a.test.mjs").reads, "מקור"); assert.equal(r.find(x => x.test === "test/b.test.mjs").reads, "התנהגות");
  assert.deepEqual(testsPinning(["src/x/Ab.jsx"], { "test/t.mjs": "Abc Abd" }), [], "a short module name does not match inside other words");
});

test("9 preflight: the cheap checks CI found late are named for the files that need them, with real commands", () => {
  const ids = p => preflightFor(p).map(c => c.id);
  assert.deepEqual(ids(["src/pages/Home2029Page.jsx"]), ["action-map"]);
  assert.ok(ids(["src/components/Sod2029Shell.jsx"]).includes("shell-budget")); assert.ok(ids(["src/components/SystemFrame2029.jsx"]).includes("shell-budget"));
  assert.ok(ids(["scripts/closure-gate-2029.mjs"]).includes("gate-suite"));
  assert.deepEqual(ids(["docs/readme.md"]), []);
  assert.ok(preflightFor(["src/a.jsx"]).every(c => /^(node|npm) /.test(c.run) && c.seconds > 0 && c.why), "every entry is a runnable command with a time and a reason");
});

test("10 the evidence of a job: failure lines are kept, build output and stack frames are dropped, size is bounded", () => {
  const log = ["2026-12-03T00:00:00.1Z (!) Some chunks are larger", "2026-12-03T00:00:00.2Z dist/assets/x-abc.js  12 kB │ gzip: 4 kB", "2026-12-03T00:00:00.3Z [INEFFECTIVE_DYNAMIC_IMPORT] x",
    "2026-12-03T00:00:01Z \u001b[31mtest:fail the dock opens its panel\u001b[0m", "2026-12-03T00:00:02Z     at Test.run (node:internal/test_runner/test:1)", "2026-12-03T00:00:03Z ##[error]Process completed with exit code 1."].join("\n");
  const l = evidenceLines(log);
  assert.ok(l.some(x => x.startsWith("test:fail the dock"))); assert.ok(l.some(x => x.startsWith("##[error]")));
  assert.ok(!l.some(x => /INEFFECTIVE|dist\/assets|node:internal|Some chunks/.test(x)));
  assert.ok(evidenceLines("test:fail x\n".repeat(100)).length <= 14);
  assert.deepEqual(evidenceLines(null), []);
});

test("11 collection is read-only and bounded: only GET paths, paged runs, jobs of failed runs only, a failed log read does not stop it", () => {
  const seen = [];
  const api = {
    json(p) { seen.push(p);
      if (/actions\/runs\?/.test(p)) return { workflow_runs: [{ id: 1, name: "W", conclusion: "failure", head_branch: "b", head_sha: "s", created_at: at(0), updated_at: at(4), run_attempt: 1 }, { id: 2, name: "W", conclusion: "success", head_branch: "b", head_sha: "t", created_at: at(5), updated_at: at(6) }] };
      if (/runs\/1\/jobs/.test(p)) return { jobs: [{ id: 11, name: "guest", conclusion: "failure", started_at: at(0), completed_at: at(3), steps: [{ name: "Check", conclusion: "failure" }, { name: "Set up", conclusion: "success" }] }, { id: 12, name: "other", conclusion: "success" }] };
      throw new Error("unexpected " + p); },
    text(p) { seen.push(p); throw new Error("log expired"); },
  };
  const h = collectHistory(api, { repo: "o/r", limit: 50 });
  assert.equal(h.runs.length, 2); assert.equal(h.failedJobs.length, 1); assert.deepEqual(h.failedJobs[0].steps, ["Check"]); assert.deepEqual(h.evidence[11], []);
  assert.ok(seen.every(p => !/-X|POST|PUT|DELETE|rerun|cancel/i.test(p)), "no write and no rerun path is ever requested");
  assert.ok(!seen.some(p => /runs\/2\/jobs/.test(p)), "a green run's jobs are not fetched");
  assert.equal(collectHistory({ json: () => ({ workflow_runs: Array.from({ length: 100 }, (_, i) => ({ id: i + 1, conclusion: "success" })) }), text: () => "" }, { repo: "o/r", limit: 120 }).runs.length, 120, "the limit holds across pages");
});

test("12 integrity: every rule names a known family and a point of prevention, and no prevention tells anyone to skip, disable, quarantine or rerun until green", () => {
  const points = new Set(["START", "DECLARE", "PRE_PUSH", "AFTER", "BUILD", "CI"]);
  for (const r of RULES) { assert.ok(FAMILIES[r.family], r.id); assert.ok(points.has(r.at), `${r.id}: ${r.at}`); assert.ok(r.prevent.length > 20, r.id); assert.ok(r.re instanceof RegExp, r.id); }
  assert.equal(new Set(RULES.map(r => r.id)).size, RULES.length, "rule ids are unique");
  for (const r of RULES) assert.ok(!/(?<!לא )(?<!ולא )(?<!אסור )(?:לדלג|להשבית|להסיר בדיקה|להעלות baseline|\bskip\b|quarantine|עד שיעבור)/i.test(r.prevent), `${r.id} weakens a test`);
  assert.deepEqual(FAMILY_KEYS, ["CODE", "CONTRACT", "CAPABILITY_LOSS", "FLAKY", "INFRA", "DUPLICATE_WORK", "LATE_RUN"], "the seven families ZURIEL named");
  // the flaky rule must say the failure is not hidden
  assert.match(RULES.find(r => r.family === "FLAKY").prevent, /לא להסתיר ולא להחליש/);
});

test("13 the gate command: usage without input, a report from a saved export, and the report states what was not observed", () => {
  const dir = mkdtempSync(join(tmpdir(), "cilearn-")), f = join(dir, "export.json");
  const r = run({ conclusion: "failure" }), j = fj(r, "release-contracts-2029", "G1");
  writeFileSync(f, JSON.stringify({ runs: [r], failedJobs: [j], evidence: { [j.job_id]: ["docs/site-action-map-2029.json is stale: run node scripts/map-site-actions-2029.mjs"] } }));
  const gate = args => spawnSync(process.execPath, ["scripts/closure-gate-2029.mjs", "--ci-learn", ...args], { encoding: "utf8", cwd: process.cwd() });
  const none = gate([]); assert.equal(none.status, 1); assert.match(none.stdout, /שימוש: --ci-learn/);
  const ok = gate([f]); assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /בדיקה שבוצעה מאוחר מדי: 1 עבודות/); assert.match(ok.stdout, /stale-generated-map/); assert.match(ok.stdout, /אובדן יכולת: 0 עבודות/);
  assert.match(ok.stdout, /מאושרות בהרצה חוזרת על אותו SHA: 0/);
});

// ---- 337, 4.12.2026: rerun ledger, push metrics, repeated failures, preflight evidence in the closing block ------------------------------------------------------------------------------
test("14 RERUN LEDGER registers reruns and their outcome, and never triggers one", () => {
  const rec = run({ id: 1, run_attempt: 2, conclusion: "success", attempts: [{ n: 1, conclusion: "failure" }], head_sha: "aaaaaaaaaaaa" });
  const still = run({ id: 2, run_attempt: 3, conclusion: "failure", attempts: [{ n: 1, conclusion: "failure" }, { n: 2, conclusion: "failure" }] });
  const ofGreen = run({ id: 3, run_attempt: 2, conclusion: "success", attempts: [{ n: 1, conclusion: "success" }] });
  const unknown = run({ id: 4, run_attempt: 2, conclusion: "success" });
  const first = run({ id: 5, run_attempt: 1, conclusion: "failure" });
  const L = rerunLedger([rec, still, ofGreen, unknown, first], [{ run: 2, family: "FLAKY", derived: false }]);
  assert.deepEqual(L.entries.map(e => [e.run, e.outcome]), [[1, "RECOVERED_ON_SAME_SHA"], [2, "STILL_FAILING"], [3, "RERUN_OF_SUCCESS"], [4, "PASSED_ON_RERUN_ATTEMPT_UNKNOWN"]]);
  assert.deepEqual([L.count, L.recovered, L.stillFailing], [4, 1, 1]); assert.deepEqual(L.entries[1].families, ["FLAKY"]); assert.equal(L.entries[0].sha, "aaaaaaaaa");
  assert.ok(!L.entries.some(e => e.run === 5), "a first attempt is not a rerun");
  assert.ok(!/rerun|workflow_dispatch|POST/i.test(JSON.stringify(Object.keys(L))), "the ledger has no action");
});
test("15 collectHistory reads the earlier attempts of rerun runs (read-only, bounded) so a recovery on the same SHA is evidence and not a guess", () => {
  const calls = [];
  const api = { json: p => { calls.push(p); if (/actions\/runs\?/.test(p)) return { workflow_runs: [{ id: 7, name: "W", conclusion: "success", head_branch: "b", head_sha: "s", created_at: at(0), updated_at: at(4), run_attempt: 3, event: "push" }, { id: 8, name: "W", conclusion: "success", head_branch: "b", head_sha: "t", created_at: at(5), updated_at: at(9), run_attempt: 1, event: "push" }] };
    if (/attempts\/1$/.test(p)) return { conclusion: "failure" }; if (/attempts\/2$/.test(p)) return { conclusion: "cancelled" }; return { jobs: [] }; }, text: () => "" };
  const h = collectHistory(api, { repo: "o/r", limit: 10 });
  assert.deepEqual(h.runs.find(r => r.id === 7).attempts, [{ n: 1, conclusion: "failure" }, { n: 2, conclusion: "cancelled" }]); assert.equal(h.runs.find(r => r.id === 8).attempts, undefined);
  assert.ok(calls.every(c => !/rerun|cancel$|POST/i.test(c)), "only GET reads of attempts");
});
test("16 PUSH METRICS measure frequency, bursts and repeated failures; they limit nothing", () => {
  const R = (branch, sha, m, o = {}) => run({ head_branch: branch, head_sha: sha, created_at: at(m), conclusion: "success", ...o });
  const runs = [R("b1", "s1", 0), R("b1", "s1", 1), R("b1", "s2", 5), R("b1", "s3", 200), R("b2", "t1", 10), R("b2", "t2", 400)];
  const P = pushMetrics(runs, { burstMinutes: 15 });
  assert.deepEqual([P.pushes, P.branches, P.bursts, P.burstShare], [5, 2, 1, 0.33]); assert.equal(P.busiest[0].branch, "b1"); assert.equal(P.medianMinutesBetweenPushes, 195);
  assert.equal("limit" in P || "max" in P, false);
  const root = (b, j, rule) => ({ run_: { head_branch: b }, job: j, rule });
  const rep = repeatedFailures([root("b1", "j", "source-pin"), root("b1", "j", "source-pin"), root("b1", "j", "source-pin"), root("b2", "j", "source-pin"), root("b1", "k", "hash-pin")]);
  assert.deepEqual([rep.signatures, rep.extraFailures, rep.top[0].times], [1, 2, 3]);
  const a = analyze({ runs, failedJobs: [] }); assert.ok(a.pushes && a.ledger && a.repeated); assert.ok(reportLines(a).some(l => /דחיפות: 5 ב־2 ענפים/.test(l) && /אין הגבלה/.test(l)));
});
test("17 PREFLIGHT EVIDENCE in the closing block: a note by default, a problem when switched on; PASSED must be on the claimed head; nothing required when no check applies", () => {
  const files = ["scripts/lib/capabilityGate2029.mjs", "src/pages/Home2029Page.jsx"], head = "0123456789abcdef";
  const none = preflightGate("", { files, head }); assert.deepEqual(none.required.sort(), ["action-map", "gate-suite"]); assert.equal(none.problems.length, 0); assert.equal(none.notes.length, 2);
  const on = preflightGate("", { files, head, enforce: true }); assert.equal(on.problems.length, 2); assert.equal(on.notes.length, 0);
  const full = "בדיקה מקדימה: action-map · PASSED@0123456\nבדיקה מקדימה: gate-suite · PASSED@0123456789abcdef";
  assert.deepEqual(preflightGate(full, { files, head, enforce: true }), { required: none.required, problems: [], notes: [] });
  assert.match(preflightGate("בדיקה מקדימה: action-map · PASSED@aaaaaaa\nבדיקה מקדימה: gate-suite · PASSED@0123456", { files, head, enforce: true }).problems[0], /אינה צמודה לראש/, "a check run on another commit does not count");
  assert.match(preflightGate("בדיקה מקדימה: action-map · PASSED\nבדיקה מקדימה: gate-suite · PASSED@0123456", { files, head, enforce: true }).problems[0], /חסר @sha/);
  assert.match(preflightGate("בדיקה מקדימה: action-map · FAILED@0123456\nבדיקה מקדימה: gate-suite · PASSED@0123456", { files, head, enforce: true }).problems[0], /FAILED/);
  assert.deepEqual(preflightGate("", { files: ["docs/x.md"], head, enforce: true }), { required: [], problems: [], notes: [] }, "no applicable check: nothing is demanded");
});
test("18 afterGate carries the preflight result only when the closing options ask for it (default result unchanged)", async () => {
  const { afterGate } = await import("../scripts/closure-gate-2029.mjs");
  const off = afterGate("x", null, { touchedFiles: ["src/pages/Home2029Page.jsx"] }); assert.equal(off.preflight, null);
  const note = afterGate("x", null, { touchedFiles: ["src/pages/Home2029Page.jsx"], preflight: { enforce: false }, headSha: "0123456789" }); assert.equal(note.preflight.notes.length, 1); assert.ok(!note.problems.some(p => /בדיקה מקדימה/.test(p)));
  const hard = afterGate("x", null, { touchedFiles: ["src/pages/Home2029Page.jsx"], preflight: { enforce: true }, headSha: "0123456789" }); assert.ok(hard.problems.some(p => /בדיקה מקדימה action-map/.test(p)));
});

// ---- 337, 4.12.2026: preflight evidence is a receipt the gate wrote, not only a sentence the agent wrote ----
import { receiptOf, receiptState } from "../scripts/lib/ciFailureFamilies2029.mjs";
test("19 PREFLIGHT RECEIPTS: LOCAL_RECEIPT only for the same command, the FULL head, the real tree, a clean tree, an unedited seal and exit 0; a sentence alone is ATTESTED_ONLY; a false PASSED is a problem in every mode", () => {
  const files = ["scripts/lib/capabilityGate2029.mjs"], head = "0123456789abcdef0123456789abcdef01234567", tree = "t".repeat(40), [check] = preflightFor(files);
  const rec = (o = {}) => receiptOf({ check, head, tree, clean: true, exit: 0, startedAt: "a", finishedAt: "b", output: "ok", ...o });
  const line = `בדיקה מקדימה: ${check.id} · PASSED@${head.slice(0, 9)}`;
  assert.equal(receiptState(rec(), check, head, tree), "PASSED");
  assert.equal(receiptState(rec({ head: "f".repeat(40) }), check, head, tree), "OTHER_HEAD", "a receipt of another commit does not count");
  assert.equal(receiptState(rec({ head: head.slice(0, 7) }), check, head, tree), "OTHER_HEAD", "a prefix is not the head");
  assert.equal(receiptState(rec(), check, head.slice(0, 9), tree), "OTHER_HEAD", "a claimed short sha is not the head");
  assert.equal(receiptState(rec({ tree: "u".repeat(40) }), check, head, tree), "OTHER_TREE");
  assert.equal(receiptState(rec(), check, head, null), "OTHER_TREE", "an unknown tree proves nothing");
  assert.equal(receiptState(rec({ clean: false }), check, head, tree), "DIRTY_TREE", "a run over uncommitted files says nothing about the commit");
  assert.equal(receiptState(rec({ check: { id: check.id, run: "node -e 0" } }), check, head, tree), "OTHER_COMMAND", "a weakened command invalidates the receipt");
  assert.equal(receiptState({ ...rec(), exit: 0, outputSha: "0".repeat(16) }, check, head, tree), "TAMPERED_OR_OLD", "a field edited by hand breaks the seal");
  assert.equal(receiptState({ ...rec({ exit: 1 }), exit: 0 }, check, head, tree), "TAMPERED_OR_OLD", "turning a FAILED into a pass by editing the exit breaks the seal");
  assert.equal(receiptState({ ...rec(), v: 1 }, check, head, tree), "TAMPERED_OR_OLD");
  assert.equal(receiptState(rec({ exit: 1 }), check, head, tree), "FAILED");
  const g = (text, receipts, enforce = false) => preflightGate(text, { files, head, tree, enforce, receipts });
  assert.deepEqual(g("", { [check.id]: rec() }, true), { required: [check.id], problems: [], notes: [], tiers: { [check.id]: "LOCAL_RECEIPT" } }, "a gate-run receipt stands without the sentence");
  const sentence = g(line, {}); assert.equal(sentence.tiers[check.id], "ATTESTED_ONLY"); assert.equal(sentence.problems.length, 0); assert.match(sentence.notes[0], /הצהרה בלבד/);
  assert.equal(g(line, {}, true).problems.length, 1, "switched on, a sentence without a receipt is a problem");
  assert.equal(g(line, { [check.id]: rec({ head: "f".repeat(40) }) }, true).problems.length, 1, "the receipt of another head does not rescue it");
  assert.match(g(line, { [check.id]: rec({ exit: 1 }) }).problems[0], /הריץ אותה על הראש הזה והיא נכשלה/, "PASSED against a recorded failure is false, even in report mode");
  assert.equal(g("", {}).tiers[check.id], "MISSING");
  assert.deepEqual(preflightGate(line, { files, head, enforce: true }), { required: [check.id], problems: [], notes: [] }, "without receipts the old attestation behaviour is unchanged");
});
test("19b the gate-suite preflight is the CI list itself, and the files of this work map to it", () => {
  const ids = f => preflightFor([f]).map(c => c.id);
  for (const f of ["scripts/lib/leaseLogWrite2029.mjs", "scripts/lib/fileResolution2029.mjs", "scripts/closure-gate-hook-2029.mjs", "test/session-continuity-2029.test.mjs", "scripts/run-gate-suite-2029.mjs", ".github/workflows/legacy-production-lock.yml"]) assert.ok(ids(f).includes("gate-suite"), f);
  assert.equal(preflightFor(["scripts/lib/leaseLogWrite2029.mjs"]).find(c => c.id === "gate-suite").run, "node scripts/run-gate-suite-2029.mjs");
  const list = spawnSync("node", ["scripts/run-gate-suite-2029.mjs", "--list"], { encoding: "utf8" }); assert.equal(list.status, 0);
  const files = list.stdout.trim().split("\n"); assert.ok(files.includes("test/lease-gaps-2029.test.mjs") && files.includes("test/session-continuity-2029.test.mjs") && files.includes("test/closure-gate-hook-2029.test.mjs"));
});
test("20 PREFLIGHT --run: the gate runs the check itself in a real repository and leaves a receipt bound to the head; a dirty tree is recorded as such", () => {
  const dir = mkdtempSync(join(tmpdir(), "pf-")), sh = (c, ...a) => spawnSync(c, a, { cwd: dir, encoding: "utf8" });
  sh("git", "init", "-q"); sh("git", "config", "user.email", "t@t"); sh("git", "config", "user.name", "t"); writeFileSync(join(dir, "a.txt"), "1"); sh("git", "add", "."); sh("git", "commit", "-qm", "x");
  const head = sh("git", "rev-parse", "HEAD").stdout.trim();
  const gate = new URL("../scripts/closure-gate-2029.mjs", import.meta.url).pathname;
  const out = spawnSync("node", ["--input-type=module", "-e", `import { runPreflightChecks, readPreflightReceipts } from ${JSON.stringify(gate)};
    const checks = [{ id: "ok", run: 'node -e "process.exit(0)"' }, { id: "bad", run: 'node -e "process.exit(3)"' }];
    runPreflightChecks(process.cwd(), checks); console.log(JSON.stringify(readPreflightReceipts(process.cwd())));`], { cwd: dir, encoding: "utf8" });
  assert.equal(out.status, 0, out.stderr);
  const r = JSON.parse(out.stdout.trim().split("\n").pop());
  assert.equal(r.ok.exit, 0); assert.equal(r.bad.exit, 3); assert.equal(r.ok.head, head); assert.equal(r.ok.clean, true);
  writeFileSync(join(dir, "b.txt"), "dirty");
  const out2 = spawnSync("node", ["--input-type=module", "-e", `import { runPreflightChecks } from ${JSON.stringify(gate)}; console.log(JSON.stringify(runPreflightChecks(process.cwd(), [{ id: "ok", run: 'node -e "0"' }])[0].clean));`], { cwd: dir, encoding: "utf8" });
  assert.equal(out2.stdout.trim(), "false", "an untracked file makes the tree dirty: that receipt is not evidence");
});
