// Closure gate — branch lifecycle fixes (ZURIEL 337, 8.12.2026). The four false blocks of the week, each with its before and after:
// 1 a recorded park outranks an unreadable history · 2 replacement after a squash needs content + merge evidence · 3 overlap is by the real effect on main (deletions, conflicts) ·
// 4 a 24-hour managerial cycle for an active branch, separate from the validity of approvals. No new gate, table or approval mechanism.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ACTIVE_BRANCH_CYCLE_HOURS, CLASSES, activeClaims, APPROVAL_MAX_HOURS, CLAIM_WINDOW_HOURS, APPROVAL_STATUS, classifyItem, evaluate, mergeCheck, mergeEffect, realFiles, scopeGate, verifyApproval } from "../scripts/closure-gate-2029.mjs";

const NOW = Date.now();
const ago = h => new Date(NOW - h * 36e5).toISOString();
const REQUIRED = ["legacy-production-lock", "live-contracts-2029"];
const green = REQUIRED.map(name => ({ name, conclusion: "success", completedAt: ago(1) }));
const row = (o = {}) => ({ id: "00000000-0000-4000-8000-000000000001", task_key: "T", from_actor: "CLAUDE", created_at: ago(1), status: "BEFORE; IN_PROGRESS", topic: "", what_we_did: "", open_threads: "", ...o });
const branch = (o = {}) => ({ kind: "branch", label: "claude/work", branch: "claude/work", head: "bbbbbbbbbbbb", headFull: "b".repeat(40), headTime: ago(200), files: ["src/a.js"], behind: 5, idleDays: 8,
  inMain: false, allPatchesInMain: false, absorbedPct: 0, checks: [], ...o });
const pr = (o = {}) => ({ kind: "pr", number: 100, label: "#100", branch: "claude/pr", head: "aaaaaaaaaaaa", headFull: "a".repeat(40), headTime: ago(300), files: ["src/a.js"], behind: 0, idleDays: 0,
  inMain: false, allPatchesInMain: false, absorbedPct: 0, checks: green, mergeable: "clean", dependsOn: [], body: "", ...o });
const ctx = (rows = [], o = {}) => ({ worklogOk: true, rows, required: REQUIRED, mergedSupersedes: {}, openNumbers: new Set(), ...o });
const park = (o = {}) => row({ id: "11111111-1111-4111-8111-111111111111", task_key: "PARK", status: "PARKED", created_at: ago(30), what_we_did: "ענף claude/work\nסיבה: עבודה שאינה בשלה\nבעלים: CLAUDE\nתנאי חזרה: הכרעת ZURIEL", ...o });

test("1 a documented park outranks an unreadable history; a later claim reopens it; a park without its three lines does not count", () => {
  const unread = branch({ historyUnavailable: true });
  assert.equal(classifyItem(unread, ctx([park()])).cls, "PARKED_RECORDED", "after: parked, not 'awaiting decision'");
  assert.equal(classifyItem(unread, ctx([])).cls, "AWAITING_DECISION", "no park: an unreadable history still proves nothing");
  assert.equal(classifyItem(unread, ctx([park({ what_we_did: "ענף claude/work\nסיבה: x" })])).cls, "AWAITING_DECISION", "incomplete park");
  const reopened = row({ id: "22222222-2222-4222-8222-222222222222", task_key: "NEW", created_at: ago(2), status: "BEFORE; IN_PROGRESS", what_we_did: "ממשיך בענף claude/work" });
  assert.notEqual(classifyItem(unread, ctx([park(), reopened])).cls, "PARKED_RECORDED", "ownership reopened by a newer claim");
  // proof of replacement still comes first when the history is readable
  assert.equal(classifyItem(branch({ inMain: true }), ctx([park()])).cls, "SUPERSEDED_PROVEN");
});

test("2 replacement after a squash is proven by content AND merge, never by a declaration or by similar lines alone", () => {
  const rows = [];
  const proven = classifyItem(branch({ contentInMain: true, mergedPr: 1686, absorbedPct: 100 }), ctx(rows));
  assert.equal(proven.cls, "SUPERSEDED_PROVEN"); assert.match(proven.reasons[0], /#1686/);
  const declared = classifyItem(pr({ number: 7, contentInMain: false, absorbedPct: 100 }), ctx(rows, { mergedSupersedes: { 7: 1686 } }));
  assert.equal(declared.cls, "SUPERSEDED_CANDIDATE", "a declaration without content proof is a candidate");
  const similar = classifyItem(branch({ contentInMain: false, absorbedPct: 100 }), ctx(rows));
  assert.equal(similar.cls, "SUPERSEDED_CANDIDATE", "similar lines without proof");
  const noMerge = classifyItem(branch({ contentInMain: true, absorbedPct: 100 }), ctx(rows));
  assert.equal(noMerge.cls, "SUPERSEDED_CANDIDATE", "content alone, no merged PR: still reviewed");
  const unreadable = classifyItem(branch({ contentInMain: null, mergedPr: 1686, absorbedPct: 100 }), ctx(rows));
  assert.equal(unreadable.cls, "SUPERSEDED_CANDIDATE", "merge effect unreadable: not proven");
  const viaDeclaredPr = classifyItem(pr({ number: 7, contentInMain: true }), ctx(rows, { mergedSupersedes: { 7: 1686 } }));
  assert.equal(viaDeclaredPr.cls, "SUPERSEDED_PROVEN", "a merged PR that names it + content proof");
});

test("3 mergeEffect on a real repository: squash = no effect; a deletion and a conflict are real effects", () => {
  const dir = mkdtempSync(join(tmpdir(), "gate-lifecycle-"));
  try {
    const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" };
    const git = (...a) => execFileSync("git", a, { cwd: dir, encoding: "utf8", env }).trim();
    git("init", "-q", "-b", "main");
    mkdirSync(join(dir, "src")); writeFileSync(join(dir, "src/a.js"), "a1\na2\na3\n"); writeFileSync(join(dir, "src/b.js"), "b1\n"); writeFileSync(join(dir, "src/c.js"), "c1\n");
    git("add", "-A"); git("commit", "-qm", "base");
    const base = git("rev-parse", "HEAD");
    // the squashed branch: edits a.js in two commits
    git("checkout", "-qb", "squashed"); writeFileSync(join(dir, "src/a.js"), "a1\na2 changed\na3\n"); git("commit", "-qam", "s1"); writeFileSync(join(dir, "src/a.js"), "a1\na2 changed\na3\na4\n"); git("commit", "-qam", "s2");
    const squashed = git("rev-parse", "HEAD");
    // a branch that deletes b.js and one that edits c.js against a diverging main
    git("checkout", "-q", "-b", "deleter", base); unlinkSync(join(dir, "src/b.js")); git("commit", "-qam", "del"); const deleter = git("rev-parse", "HEAD");
    git("checkout", "-q", "-b", "conflicting", base); writeFileSync(join(dir, "src/c.js"), "c-branch\n"); git("commit", "-qam", "c-branch"); const conflicting = git("rev-parse", "HEAD");
    // main: the squash commit (same content, new commit) and a diverging c.js
    git("checkout", "-q", "main"); writeFileSync(join(dir, "src/a.js"), "a1\na2 changed\na3\na4\n"); git("commit", "-qam", "squash of the branch"); writeFileSync(join(dir, "src/c.js"), "c-main\n"); git("commit", "-qam", "c-main");
    const main = git("rev-parse", "HEAD");
    assert.throws(() => git("merge-base", "--is-ancestor", squashed, main), "the squashed head is NOT in main's history");
    assert.deepEqual(mergeEffect(dir, main, squashed), { contentInMain: true, effectiveFiles: [] });
    const d = mergeEffect(dir, main, deleter);
    assert.equal(d.contentInMain, false); assert.deepEqual(d.effectiveFiles, ["src/b.js"], "a deletion is an effect");
    const c = mergeEffect(dir, main, conflicting);
    assert.equal(c.contentInMain, false); assert.ok(c.effectiveFiles.includes("src/c.js"), "a conflict is an effect");
    assert.deepEqual(mergeEffect(dir, main, "0".repeat(40)), { contentInMain: null, effectiveFiles: null }, "unreadable is null, never 'no effect'");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("4 overlap is judged by the real effect: a branch whose content is already in main no longer blocks a PR; a deletion or a conflict still does", () => {
  const owner = row({ task_key: "REL", what_we_did: "ענף claude/pr · #100", had_claim: true, created_at: ago(1) });
  const check = items => { const e = evaluate({ items, rows: [owner], required: REQUIRED, worklogAt: ago(0.1) }, { now: NOW }); return mergeCheck({ number: 100, head: "a".repeat(12), items: e.items, claims: e.claims, worklogOk: true, worklogAt: e.worklogAt, approvals: e.approvals, now: NOW }); };
  const files = ["src/a.js", "src/b.js"];
  const before = check([pr({ files }), branch({ files, absorbedPct: 100, effectiveFiles: null })]);
  assert.equal(before.verdict, "APPROVAL_BLOCKED", "touched-files fallback keeps the conservative behavior when the effect is unreadable");
  const after = check([pr({ files }), branch({ files, absorbedPct: 100, effectiveFiles: [], contentInMain: true })]);
  assert.equal(after.verdict, "APPROVAL_READY", `no real effect, no overlap: ${after.problems}`);
  assert.equal(check([pr({ files }), branch({ files: ["src/a.js"], effectiveFiles: ["src/b.js"], absorbedPct: 100 })]).verdict, "APPROVAL_BLOCKED", "a deletion of a shared file is a real overlap");
  assert.equal(check([pr({ files }), branch({ files: ["src/a.js"], effectiveFiles: ["src/zzz.js"], absorbedPct: 100 })]).verdict, "APPROVAL_READY", "a real effect elsewhere does not overlap");
  assert.deepEqual(realFiles({ files: ["x"], effectiveFiles: [] }), []); assert.deepEqual(realFiles({ files: ["x"], effectiveFiles: null }), ["x"]);
  // the scope gate reads the same effect, and a live claim on the scope still blocks (real ownership is kept)
  const board = scopeGate({ worklogOk: true, scope: ["src/a.js"], taskKey: "NEW", actor: "CLAUDE", items: [branch({ files: ["src/a.js"], effectiveFiles: [], cls: "SUPERSEDED_CANDIDATE", reasons: [], absorbedPct: 100 })], claims: [], approvals: {}, now: NOW });
  assert.equal(board.blocking.length, 0, "a branch with no real effect does not block new work on its old files");
  const claimed = scopeGate({ worklogOk: true, scope: ["src/a.js"], taskKey: "NEW", actor: "CLAUDE", items: [], claims: [{ id: "c1", ids: ["c1"], taskKey: "OTHER", actor: "GPT", session: null, at: ago(2), firstAt: ago(2), paths: ["src/a.js"], branches: [], expired: false }], approvals: {}, now: NOW });
  assert.ok(claimed.rivalClaims.length, "a live claim on the path still blocks");
});

test("5 the 24-hour cycle of an active branch is separate from the validity of approvals", () => {
  assert.deepEqual([ACTIVE_BRANCH_CYCLE_HOURS, APPROVAL_MAX_HOURS, CLAIM_WINDOW_HOURS], [24, 72, 72]);
  const claim = h => row({ created_at: ago(h), what_we_did: "ענף claude/work" });
  assert.equal(classifyItem(branch(), ctx([claim(3)])).cls, "IN_PROGRESS", "inside the cycle");
  const over = classifyItem(branch(), ctx([claim(30)]));
  assert.equal(over.cls, "AWAITING_DECISION"); assert.match(over.reasons.join(" "), /24 שעות.*להשלים, לשחרר או למסור/);
  assert.equal(classifyItem(branch({ headTime: ago(2) }), ctx([claim(30)])).cls, "IN_PROGRESS", "a fresh commit on the branch is activity");
  // approvals keep their own 72-hour ceiling: a 48-hour approval is valid, a 4-day one is not, whatever the branch cycle is
  const ap = hours => row({ id: "33333333-3333-4333-8333-333333333333", status: APPROVAL_STATUS, created_at: ago(1), what_we_did: `ציטוט: "מאשר חריגה"\nסוג: חריגה-דחוף\nמשימה: T\nתחום: src/\nתוקף עד: ${new Date(NOW - 36e5 + hours * 36e5).toISOString()}` });
  assert.equal(verifyApproval(ap(48), { scope: ["src/a.js"], taskKey: "T", now: NOW }).valid, true, "48h approval, beyond the 24h branch cycle, is valid");
  const long = verifyApproval(ap(96), { scope: ["src/a.js"], taskKey: "T", now: NOW });
  assert.equal(long.valid, false); assert.match(long.problems.join(" "), /72 שעות/);
});

test("6 the 24-hour cycle never expires real ownership and creates no new block: same blocking at every age, owner kept, other sessions still stopped", () => {
  const claim = h => row({ created_at: ago(h), what_we_did: "ענף claude/work\npaths: src/work/" });
  for (const h of [1, 20, 25, 47, 71, 73, 200]) {
    const c = classifyItem(branch({ headTime: ago(h + 1) }), ctx([claim(h)]));
    assert.equal(c.owner?.taskKey, "T", `the owner record is kept at ${h}h`);
    assert.equal(c.owner?.claim, true, `still a claim at ${h}h`);
    assert.ok(["IN_PROGRESS", "AWAITING_DECISION"].includes(c.cls), `${h}h: ${c.cls}`);
    assert.equal(CLASSES[c.cls].blocks, true, "blocks exactly as before the cycle existed (IN_PROGRESS then, AWAITING_DECISION now)");
  }
  // the decision class is not 'abandoned' and not a release: the claim itself (the thing that stops other sessions) still lives until the 72-hour window, then is reported, not dropped
  const claims = activeClaims([claim(30)], { now: NOW });
  assert.equal(claims.length, 1); assert.equal(claims[0].expired, false, "a 30-hour claim is not expired by the 24-hour cycle");
  assert.equal(activeClaims([claim(80)], { now: NOW })[0].expired, true, "expiry stays at the existing 72-hour horizon, and the gate only reports it");
  const other = scopeGate({ worklogOk: true, scope: ["src/work/x.js"], taskKey: "OTHER", actor: "GPT", items: [], claims, approvals: {}, now: NOW });
  assert.ok(other.rivalClaims.length, "another session is still stopped by a 30-hour-old claim on its paths");
  const mine = scopeGate({ worklogOk: true, scope: ["src/work/x.js"], taskKey: "T", actor: "CLAUDE", items: [], claims, approvals: {}, now: NOW });
  assert.equal(mine.rivalClaims.length, 0); assert.notEqual(mine.verdict, "DECIDE_OR_FINISH_FIRST", "the owner keeps working on its own scope");
  // a PR that is ready is never turned into a decision item by the cycle
  assert.equal(classifyItem(pr({ headTime: ago(100) }), ctx([claim(30)], { openNumbers: new Set([100]) })).cls, "READY_FOR_APPROVAL");
});
