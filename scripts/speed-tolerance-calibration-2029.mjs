// Proof that the weekly timing tolerance filters noise and still sees a real slowdown. One build is compared with itself, and then with
// itself slowed on purpose, through the same browser comparison the weekly run uses. Synthetic data, local server, no budget is read or changed.
//   node scripts/speed-tolerance-calibration-2029.mjs <dist with 2029.html> <out dir>
// CALIBRATION=near runs slowdowns just above the tolerance instead: one sized for the phone timings, one for the desktop timings.
// A held request does not delay the screen one for one: run 53133688034 added 420/45 ms and measured 229-289 and 17-49, on or under the
// allowed 278-282 and 28-35. The injected sizes below aim the measured delay above the tolerance; the tolerance itself is unchanged.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { compareSamples, WEEKLY_TIME_TOLERANCE } from "./test-2029-shell-budget.mjs";

const dist = resolve(process.argv[2]), out = resolve(process.argv[3]);
const NEAR = process.env.CALIBRATION === "near";
// `widths` is where the slowdown is meant to be above the tolerance, so where it must be confirmed.
const SLOW = NEAR
  ? { near390: { coldMs: 560, returnMs: 30, widths: [390] }, near1440: { coldMs: 80, returnMs: 30, widths: [1440] } }
  : { slowed: { coldMs: 800, returnMs: 40, widths: [390, 1440] } };
const cases = { ...(NEAR ? {} : { same: {} }), ...Object.fromEntries(Object.entries(SLOW).map(([name, s]) =>
  [name, { SPEED_SLOW_COLD_MS: String(s.coldMs), SPEED_SLOW_RETURN_MS: String(s.returnMs) }])) };
// The measured primary time per round against what the tolerance allows for it, so the log shows how close a case was.
const margins = medians => medians.map(m => { const [before, after] = m.primary_ms;
  return (after - before) + "/" + Math.round(Math.max(WEEKLY_TIME_TOLERANCE.floorMs, WEEKLY_TIME_TOLERANCE.ratio * before)); }).join(" ");
const times = list => list.filter(key => key.includes("_ms"));
const report = { tolerance: WEEKLY_TIME_TOLERANCE, slowdown: SLOW, cases: {} };
mkdirSync(out, { recursive: true });
for (const [name, slow] of Object.entries(cases)) {
  const dir = resolve(out, name);
  rmSync(resolve(dir, "results.json"), { force: true });
  const run = spawnSync(process.execPath, ["test/unified-performance-2029.browser.mjs"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, ...slow, BEFORE_DIST: dist, AFTER_DIST: dist, OUT: dir, SPEED_TIME_TOLERANCE: "weekly" } });
  writeFileSync(resolve(out, name + ".log"), run.stdout + run.stderr);
  const rows = JSON.parse(readFileSync(resolve(dir, "results.json"))).runs;
  const groups = {};
  for (const width of [390, 1440]) for (const phase of ["cold", "return"]) {
    const rounds = [0, 1].map(round => rows.filter(r => r.round === round && r.profile.width === width && r.phase === phase)).filter(g => g.length)
      .map(g => [g.filter(r => r.label === "before"), g.filter(r => r.label === "after")]);
    const exact = rounds.map(([b, a]) => times(compareSamples(b, a).regressions));
    const weekly = rounds.map(([b, a]) => times(compareSamples(b, a, { timeTolerance: WEEKLY_TIME_TOLERANCE }).regressions));
    // A regression is confirmed only when both rounds show the same key. One clean round ends the question.
    const confirmed = list => list.length === 2 ? list[0].filter(key => list[1].includes(key)) : [];
    const medians = rounds.map(([b, a]) => Object.fromEntries(["primary_ms", "action_ms"].map(key => {
      const s = compareSamples(b, a).summary[key]; return [key, [Math.round(s.before.median), Math.round(s.after.median)]]; })));
    // A byte reading that moves between two runs is measurement noise outside the timing tolerance. Print the raw bytes so its source is visible.
    const byteKeys = rounds.map(([b, a]) => compareSamples(b, a).regressions.filter(key => key.includes("ytes")));
    if (byteKeys.some(list => list.length)) console.log(name, width, phase, "bytes flagged", JSON.stringify(byteKeys), "per round [before, after] of [outbound, return, requests]",
      JSON.stringify(rounds.map(pair => pair.map(g => g.map(r => [r.outboundBytes, r.bytesWindow, r.outboundRequests + r.requestCount])))));
    groups[width + " " + phase] = { rounds: rounds.length, medians, exactPerRound: exact, weeklyPerRound: weekly, confirmed: confirmed(weekly) };
  }
  report.cases[name] = { exit: run.status, groups };
  // Say in the log why the comparison itself failed, so no one needs the uploaded files to know.
  if (run.status) console.log(name, "run failed:", (run.stdout + run.stderr).split("\n").filter(line => /confirmed regression|layout shift|Error|did not|missing/.test(line)).slice(0, 12).join(" | "));
  for (const [key, g] of Object.entries(groups)) console.log(name, key, "medians", JSON.stringify(g.medians), "exact", g.exactPerRound.map(x => x.length).join("/"), "added/allowed ms", margins(g.medians), "confirmed", g.confirmed.join(",") || "none");
}
writeFileSync(resolve(out, "calibration.json"), JSON.stringify(report, null, 2));
if (!NEAR) {
  for (const [key, g] of Object.entries(report.cases.same.groups)) assert.deepEqual(g.confirmed, [], "identical build flagged: " + key);
  assert.equal(report.cases.same.exit, 0, "the comparison run itself failed on an identical build (see same.log)");
}
for (const [name, { widths }] of Object.entries(SLOW)) {
  for (const width of widths) for (const phase of ["cold", "return"])
    assert.ok(report.cases[name].groups[width + " " + phase]?.confirmed.includes("primary_ms.median"), "slowdown missed: " + name + " " + width + " " + phase);
  assert.notEqual(report.cases[name].exit, 0, "the comparison run passed a slowed build: " + name);
}
console.log("calibration: PASS");
