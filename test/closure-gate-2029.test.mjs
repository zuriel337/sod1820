// Closure gate (ZURIEL 1.12.2026): the decisions are pure functions over read evidence, so every agent and CI step gets the same answer.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CLASSES, absorbedShare, afterVerdict, classify, overlaps, prVerdict, scopeVerdict } from "../scripts/closure-gate-2029.mjs";

const pr = (o = {}) => ({ number: 1, files: [], behind: 0, idleDays: 0, allPatchesInMain: false, absorbedPct: 0, ci: { success: 5, failure: 0, pending: 0 }, ...o });

test("classes: superseded before stale before blocked before ready; every class names its G0 class, release state and action", () => {
  assert.equal(classify(pr({ allPatchesInMain: true, ci: { success: 0, failure: 3, pending: 0 } })), "SUPERSEDED");
  assert.equal(classify(pr({ absorbedPct: 96 })), "SUPERSEDED");
  assert.equal(classify(pr({ absorbedPct: 94 })), "READY");
  assert.equal(classify(pr({ behind: 500, ci: { success: 1, failure: 1, pending: 0 } })), "STALE");
  assert.equal(classify(pr({ idleDays: 9 })), "STALE");
  assert.equal(classify(pr({ ci: { success: 9, failure: 1, pending: 0 } })), "BLOCKED");
  assert.equal(classify(pr({ ci: { success: 9, failure: 0, pending: 2 } })), "ACTIVE");
  assert.equal(classify(pr()), "READY");
  for (const c of Object.values(CLASSES)) assert.ok(c.he && c.g0 && c.release && c.action);
  assert.deepEqual([...new Set(Object.values(CLASSES).map(c => c.g0))].sort(), ["EVIDENCE", "REBASE-CANDIDATE", "RELEASE-CANDIDATE", "RETIRE-SUPERSEDED"], "G0 classes of foundation_closure_protocol_law v8 only");
});

test("session start: open work in the same files comes first; a directory scope covers its files", () => {
  assert.ok(overlaps("src/pages", "src/pages/AdminCenter2029Page.jsx"));
  assert.ok(!overlaps("src/page", "src/pages/x.js"));
  const board = [pr({ number: 10, files: ["src/pages/A.jsx"], cls: "READY" }), pr({ number: 11, files: ["docs/x.md"], cls: "STALE" })];
  assert.equal(scopeVerdict(board, ["src/pages"]).verdict, "FINISH_EXISTING_FIRST");
  assert.equal(scopeVerdict(board, ["docs"]).verdict, "OPEN", "stale work is reported, not a blocker");
  assert.equal(scopeVerdict(board, ["scripts"]).hits.length, 0);
});

test("a PR overlapping older open work names it, or carries an exception approved by ZURIEL", () => {
  const board = [pr({ number: 20, files: ["a.js"], cls: "READY" }), pr({ number: 30, files: ["a.js", "b.js"], cls: "ACTIVE" }), pr({ number: 5, files: ["a.js"], cls: "SUPERSEDED" })];
  assert.equal(prVerdict(board, 30, "").verdict, "NAME_OLDER_WORK");
  assert.deepEqual(prVerdict(board, 30, "").unnamed.map(p => p.number), [20], "superseded work is not a blocker");
  assert.equal(prVerdict(board, 30, "המשך של #20").verdict, "OK");
  assert.equal(prVerdict(board, 30, "Supersedes #20").verdict, "OK");
  assert.equal(prVerdict(board, 30, "חריגה מאושרת: דחוף · ZURIEL 1.12 work_log abc").verdict, "OK");
  assert.equal(prVerdict(board, 30, "חריגה מאושרת: דחוף").verdict, "NAME_OLDER_WORK", "an exception names ZURIEL's approval");
});

test("closing AFTER: the closure block is complete, and 'done' needs live verification, not a commit, branch or preview", () => {
  const block = "ענף: x@abc\nPR: #1 טיוטה\nבעלות: CLAUDE · T\nהיסטוריה: מחליף את #2\nמצב: BRANCH-ONLY\nפעולת סגירה: אישור מיזוג";
  assert.equal(afterVerdict(block).verdict, "OK");
  assert.deepEqual(afterVerdict("ענף: x").missing, ["pr", "owner", "history", "state", "closing"]);
  assert.equal(afterVerdict(block + "\nהושלם").doneWithoutLive, true);
  assert.equal(afterVerdict(block + "\nהושלם · אומת באתר החי (check-site 4671)").verdict, "OK");
});

test("absorbed share counts only the PR's added lines found in main's copy of the same file", () => {
  const added = new Map([["a.js", ["const x = 1;  // one", "const y = 2;  // two"]], ["b.js", ["new line here!!"]]]);
  assert.equal(absorbedShare(added, new Map([["a.js", "  const x = 1;  // one\n"], ["b.js", ""]])), 33);
  assert.equal(absorbedShare(new Map(), new Map()), 0);
});

test("read only: the gate never writes to GitHub, git remotes or the work log", () => {
  const src = readFileSync(new URL("../scripts/closure-gate-2029.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /"-X",|--method|"push"|"merge"|branch", "-[dD]|\bdelete\b.*refs|insert into|update work_log|admin_worklog_update/i);
  assert.match(src, /READ ONLY/);
});
