// Closure gate hardening (ZURIEL 2.12.2026) — only the new cases: freshness before significant actions, duplicate ownership of one
// task_key, push scope and branch, worktrees, enforcement mode in CI and git hooks, the approval gate, failed reads, and the gap
// between an approved contract and its implementation (reference case: the follow actions).
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { APPROVAL_STATUS, activeClaims, afterGate, claimRace, classifyItem, contractGate, evaluate, mergeCheck, normalizeRows, parseContractLines, readCheckRuns, readyGates, scopeGate } from "../scripts/closure-gate-2029.mjs";
import { decide, newBranchName } from "../scripts/closure-gate-hook-2029.mjs";

const GATE = new URL("../scripts/closure-gate-2029.mjs", import.meta.url).pathname;
const HOOK = new URL("../scripts/closure-gate-hook-2029.mjs", import.meta.url).pathname;
const NOW = Date.parse("2026-12-02T10:00:00Z");
const at = min => new Date(NOW - min * 6e4).toISOString();
const REQUIRED = ["legacy-production-lock", "live-contracts-2029"];
const green = REQUIRED.map(name => ({ name, conclusion: "success", completedAt: at(60) }));
const row = (o = {}) => ({ id: "00000000-0000-4000-8000-000000000001", task_key: "T", from_actor: "CLAUDE", created_at: at(10), status: "BEFORE; IN_PROGRESS", topic: "", what_we_did: "", open_threads: "", ...o });
const pr = (o = {}) => ({ kind: "pr", number: 100, label: "#100", branch: "claude/x", head: "aaaaaaaaaaaa", headFull: "a".repeat(40), headTime: at(300), files: ["src/a.js"], behind: 0, idleDays: 0,
  inMain: false, allPatchesInMain: false, absorbedPct: 0, checks: green, mergeable: "clean", dependsOn: [], body: "", ...o });
const board = (o = {}) => ({ readAt: at(5), worklogAt: at(5), worklogOk: true, claims: [], approvals: {}, freeze: { active: false }, items: [], ...o });
const task = (o = {}) => ({ task: "NEW", actor: "CLAUDE", mode: "WRITE", scope: ["src/new/"], branch: "claude/new", ...o });

test("1 freshness: a 12-hour-old picture cannot allow a branch, a commit or a push; a write needs a picture of up to 4 hours", () => {
  const w = { kind: "write", paths: ["src/new/x.js"] };
  const old = h => board({ readAt: at(h * 60), worklogAt: at(h * 60) });
  assert.equal(decide({ intent: w, board: old(3), task: task(), now: NOW }).allow, true);
  assert.equal(decide({ intent: w, board: old(5), task: task(), now: NOW }).verdict, "COORDINATION_UNVERIFIED");
  for (const kind of ["branch", "commit", "push"]) {
    assert.equal(decide({ intent: { kind, name: "claude/new" }, board: old(1), task: task(), paths: ["src/new/x.js"], pushes: [{ remoteBranch: "claude/new", files: ["src/new/x.js"] }], now: NOW }).verdict, "COORDINATION_UNVERIFIED", `${kind} on a 1-hour picture`);
    assert.equal(decide({ intent: { kind, name: "claude/new" }, board: old(12), task: task(), paths: ["src/new/x.js"], now: NOW }).allow, false, `${kind} on a 12-hour picture`);
  }
  assert.equal(decide({ intent: { kind: "commit" }, board: board({ worklogAt: at(120) }), task: task(), paths: ["src/new/x.js"], now: NOW }).verdict, "COORDINATION_UNVERIFIED", "a fresh picture over an old work-log export");
  assert.equal(decide({ intent: { kind: "commit" }, board: board({ worklogOk: false }), task: task(), paths: ["src/new/x.js"], now: NOW }).verdict, "COORDINATION_UNVERIFIED");
  assert.equal(decide({ intent: { kind: "commit" }, board: board(), task: task(), paths: ["src/new/x.js"], drift: ["gpt/other"], now: NOW }).verdict, "COORDINATION_UNVERIFIED", "a branch moved since the picture");
  assert.equal(decide({ intent: { kind: "commit" }, board: board(), task: task(), paths: ["src/new/x.js"], now: NOW, branchNow: "claude/new" }).allow, true, "a fresh picture allows independent work");
  assert.equal(decide({ intent: { kind: "none" }, board: null, task: null, now: NOW }).allow, true, "reading is never stopped");
});

test("2 one task_key, two holders: another actor or another session cannot take over a held key; continuing needs the claim id or session", () => {
  const A = row({ id: "11111111-1111-4111-8111-111111111111", task_key: "K", from_actor: "CLAUDE", created_at: at(120), what_we_did: "תחום: src/x/\nסשן: S1" });
  const B = row({ id: "22222222-2222-4222-8222-222222222222", task_key: "K", from_actor: "GPT", created_at: at(30), what_we_did: "תחום: src/x/" });
  const C = row({ id: "33333333-3333-4333-8333-333333333333", task_key: "K", from_actor: "CLAUDE", created_at: at(20), what_we_did: "תחום: src/x/\nסשן: S2" });
  const claims = activeClaims([A, B, C], { now: NOW });
  assert.equal(claims.length, 3, "(task, actor, session) are three holders");
  const gate = o => scopeGate({ scope: ["src/x/f.js"], taskKey: "K", items: [], claims, worklogOk: true, strictOwnership: true, now: NOW, ...o });
  assert.equal(gate({ actor: "GPT", claimId: B.id }).verdict, "DUPLICATE_OWNERSHIP", "another actor on a held key");
  assert.equal(gate({ actor: "CLAUDE", session: "S2" }).verdict, "DUPLICATE_OWNERSHIP", "a second session of the same actor");
  assert.equal(gate({ actor: "CLAUDE", claimId: C.id }).verdict, "DUPLICATE_OWNERSHIP", "its own claim id does not beat an earlier holder");
  assert.equal(gate({ actor: "CLAUDE", session: "S1" }).exit, 0, "the earlier holder continues with its session");
  assert.equal(gate({ actor: "CLAUDE", claimId: A.id }).exit, 0, "or with its claim id");
  assert.equal(gate({ actor: "CLAUDE" }).verdict, "DUPLICATE_OWNERSHIP", "strict: no proof, no continuation of a held key");
  assert.equal(claimRace(claims, A.id).verdict, "WON"); assert.equal(claimRace(claims, B.id).verdict, "LOST_RACE", "earliest first row wins whatever the task_key");
  const lone = activeClaims([A], { now: NOW });
  assert.equal(scopeGate({ scope: ["src/x/f.js"], taskKey: "K", actor: "CLAUDE", items: [], claims: lone, worklogOk: true, now: NOW }).exit, 0, "read side: the lone holder is not blocked");
  assert.equal(scopeGate({ scope: ["src/y.js"], taskKey: "OTHER", actor: "GPT", items: [], claims, worklogOk: true, strictOwnership: true, now: NOW }).verdict, "OPEN", "an independent key is not blocked");
});

test("3 push: every file of every pushed ref must be in the declared scope and the ref must be the declared branch; never main", () => {
  const p = (o = {}) => ({ intent: { kind: "push" }, board: board(), task: task(), now: NOW, pushes: [{ remoteBranch: "claude/new", files: ["src/new/a.js"] }], ...o });
  assert.equal(decide(p()).allow, true);
  assert.equal(decide(p({ pushes: [{ remoteBranch: "claude/new", files: ["src/new/a.js", "docs/other.md"] }] })).verdict, "OUTSIDE_DECLARED_SCOPE");
  assert.equal(decide(p({ pushes: [{ remoteBranch: "claude/other", files: ["src/new/a.js"] }] })).verdict, "BRANCH_MISMATCH");
  assert.equal(decide(p({ pushes: [{ remoteBranch: "main", files: ["src/new/a.js"] }] })).verdict, "PUSH_TO_MAIN");
  assert.equal(decide(p({ pushes: [{ remoteBranch: "claude/new", files: ["src/new/a.js"] }, { remoteBranch: "gpt/zzz", files: [] }] })).verdict, "BRANCH_MISMATCH", "a second ref in the same push");
  assert.equal(decide({ intent: { kind: "commit" }, board: board(), task: task(), now: NOW, paths: ["src/new/a.js"], branchNow: "gpt/zzz" }).verdict, "BRANCH_MISMATCH", "a commit on a branch other than the declared one");
  assert.equal(decide({ intent: { kind: "branch", name: "claude/second" }, board: board(), task: task(), now: NOW }).verdict, "NEW_BRANCH_NOT_DECLARED", "a new branch while the declared branch can continue");
  assert.equal(decide({ intent: { kind: "branch", name: "claude/new" }, board: board(), task: task(), now: NOW }).allow, true, "the declared branch itself");
  assert.equal(newBranchName("git checkout -b claude/q origin/main"), "claude/q"); assert.equal(newBranchName("git worktree add ../w -b feat/z"), "feat/z");
});

test("4 worktrees: the picture is shared, a declaration belongs to one worktree; hooks run inside a worktree whose .git is a file", t => {
  const dir = mkdtempSync(join(tmpdir(), "closure-wt-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env, GIT_AUTHOR_NAME: "d", GIT_AUTHOR_EMAIL: "d@example.invalid", GIT_COMMITTER_NAME: "d", GIT_COMMITTER_EMAIL: "d@example.invalid" };
  const main = join(dir, "main"), wt = join(dir, "wt");
  const g = (cwd, ...a) => spawnSync("git", a, { cwd, encoding: "utf8", env });
  mkdirSync(main); g(main, "init", "-q", "-b", "main"); mkdirSync(join(main, "src/new"), { recursive: true }); writeFileSync(join(main, "src/new/x.js"), "x\n"); g(main, "add", "-A"); g(main, "commit", "-q", "-m", "base");
  assert.equal(g(main, "worktree", "add", "-q", "-b", "claude/wt", wt).status, 0);
  assert.equal(existsSync(join(wt, ".git")) && readFileSync(join(wt, ".git"), "utf8").startsWith("gitdir:"), true, ".git is a file in a worktree");
  mkdirSync(join(main, ".git/closure-gate"), { recursive: true });
  writeFileSync(join(main, ".git/closure-gate/board.json"), JSON.stringify({ ...board(), readAt: new Date().toISOString(), worklogAt: new Date().toISOString() }));
  const claude = (cwd, p) => spawnSync(process.execPath, [HOOK, "claude-pretool"], { cwd, input: JSON.stringify(p), encoding: "utf8", env: { ...process.env, CLOSURE_GATE_ENFORCE: "1" } });
  const edit = cwd => claude(cwd, { tool_name: "Edit", tool_input: { file_path: join(cwd, "src/new/x.js") } });
  assert.equal(edit(wt).status, 2, "the worktree reads the shared picture and is undeclared there");
  const gitDir = g(wt, "rev-parse", "--absolute-git-dir").stdout.trim();
  mkdirSync(join(gitDir, "closure-gate"), { recursive: true });
  writeFileSync(join(gitDir, "closure-gate/task.json"), JSON.stringify(task({ scope: ["src/new/"], branch: "claude/wt" })));
  assert.equal(edit(wt).status, 0, "declared in this worktree");
  assert.equal(edit(main).status, 2, "the main checkout has no declaration of its own: one worktree's declaration is not another's");
  assert.equal(existsSync(join(main, ".git/closure-gate/task.json")), false);
});

// Runs the CI step exactly as written in the proposed workflow, against a stub of the gate script.
function ciStep({ enforce, script }) {
  const yml = readFileSync(new URL("../docs/reviews/closure-gate-20261201/ci-1627/closure-step.yml", import.meta.url), "utf8");
  const run = yml.split("run: |\n")[1].split("\n").map(l => l.replace(/^ {10}/, "")).join("\n");
  const dir = mkdtempSync(join(tmpdir(), "closure-ci-"));
  try {
    if (script) { mkdirSync(join(dir, "scripts")); writeFileSync(join(dir, "scripts/closure-gate-2029.mjs"), script); }
    const r = spawnSync("bash", ["-c", run], { cwd: dir, encoding: "utf8", env: { ...process.env, PR_NUMBER: "7", CLOSURE_GATE_ENFORCE: enforce ? "1" : "0", GITHUB_STEP_SUMMARY: join(dir, "summary.md") } });
    return { code: r.status, out: r.stdout + r.stderr };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const stub = (code, line = "שער סגירה ל־PR: STUB") => `${line ? `console.log(${JSON.stringify(line)});` : ""} process.exit(${code});`;

test("5 enforcement mode: a missing script, a failed read or no verdict is never a pass; report-only mode stays quiet", () => {
  assert.equal(ciStep({ enforce: false, script: null }).code, 0, "report-only: skipped");
  const missing = ciStep({ enforce: true, script: null }); assert.equal(missing.code, 1); assert.match(missing.out, /did not run is not a pass/);
  assert.equal(ciStep({ enforce: true, script: stub(0) }).code, 0, "a verdict and exit 0 pass");
  assert.equal(ciStep({ enforce: true, script: stub(3) }).code, 3, "unresolved overlap fails");
  assert.equal(ciStep({ enforce: false, script: stub(3) }).code, 0, "report-only: a warning, not a failure");
  assert.equal(ciStep({ enforce: true, script: stub(5, "שער סגירה: קריאת הנתונים נכשלה") }).code, 5, "a failed read fails in enforcement");
  assert.equal(ciStep({ enforce: true, script: "throw new Error('boom');" }).code !== 0, true, "a crash fails in enforcement");
  assert.equal(ciStep({ enforce: true, script: stub(0, "") }).code, 6, "exit 0 without a verdict line is not a pass");
  assert.equal(ciStep({ enforce: false, script: stub(0, "") }).code, 0);
  const wf = new URL("../.github/workflows/legacy-production-lock.yml", import.meta.url);
  const text = readFileSync(wf, "utf8"), step = readFileSync(new URL("../docs/reviews/closure-gate-20261201/ci-1627/closure-step.yml", import.meta.url), "utf8");
  if (text.includes("Closure gate - overlap")) assert.ok(text.includes(step), "the workflow carries exactly the tested step");
});

test("5b git hooks in enforcement mode: a missing script or node fails the commit and the push; without enforcement they stay silent", t => {
  const dir = mkdtempSync(join(tmpdir(), "closure-gh-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const hooks = ["pre-commit", "pre-push"];
  for (const h of hooks) {
    const run = enforce => spawnSync("sh", [new URL(`../.githooks/${h}`, import.meta.url).pathname], { cwd: dir, encoding: "utf8", env: { ...process.env, CLOSURE_GATE_ENFORCE: enforce ? "1" : "0" }, input: "" });
    assert.equal(run(false).status, 0, `${h}: report-only without the script`);
    const r = run(true); assert.equal(r.status, 1, `${h}: enforcement without the script`); assert.match(r.stderr, /שער הסגירה/);
  }
});

test("6 approval gate: ownership, live claims, work without a PR, exceptions against the log and the exact head — what CI cannot see", () => {
  const owner = row({ id: "44444444-4444-4444-8444-444444444444", task_key: "MINE", status: "AFTER", had_claim: true, what_we_did: "ענף claude/x · #100 · תחום: src/a.js" });
  const ev = (rows, items) => evaluate({ items, rows, required: REQUIRED, mergedSupersedes: {}, worklogAt: at(5) }, { now: NOW });
  const check = (e, o = {}) => mergeCheck({ number: 100, head: "a".repeat(12), items: e.items, claims: e.claims, worklogOk: e.worklogOk, worklogAt: e.worklogAt, approvals: e.approvals, now: NOW, ...o });
  let e = ev([owner], [pr()]);
  assert.equal(check(e).verdict, "APPROVAL_READY", check(e).problems.join("; "));
  assert.match(check(e, { head: "b".repeat(12) }).problems.join(" "), /אינו הראש הנוכחי/, "an approval is for the exact head");
  assert.match(check(e, { head: null }).problems.join(" "), /ראש מדויק/);
  assert.match(check(e, { worklogAt: at(120) }).problems.join(" "), /ישן/, "a stale work-log export");
  assert.equal(check(ev(null, [pr()]), {}).exit, 4, "unread log: ownership is unverified");
  assert.match(check(ev([row({ task_key: "X", what_we_did: "משהו אחר" })], [pr()])).problems.join(" "), /אין בעלים/);
  const foreign = row({ id: "55555555-5555-4555-8555-555555555555", task_key: "OTHER", from_actor: "GPT", what_we_did: "תחום: src/a.js" });
  assert.match(check(ev([owner, foreign], [pr()])).problems.join(" "), /טענת בעלות של GPT/, "a live claim by someone else on the same files");
  const noPr = { kind: "branch", label: "gpt/lonely", branch: "gpt/lonely", head: "bbbbbbbbbbbb", headFull: "b".repeat(40), files: ["src/a.js"], checks: [], idleDays: 1 };
  assert.match(check(ev([owner], [pr(), noPr])).problems.join(" "), /ענף בלי PR.*gpt\/lonely/, "work without a PR is covered here, not in CI");
  const ref = "66666666-6666-4666-8666-666666666666", words = pr({ body: `חריגה מאושרת: ${ref}` });
  assert.match(check(ev([owner], [words])).problems.join(" "), /אינה תקפה/, "an exception reference that the log does not confirm");
  const approval = row({ id: ref, status: APPROVAL_STATUS, from_actor: "CLAUDE", created_at: at(2), what_we_did: `ציטוט: "מאשר חריגה"\nסוג: חריגה-דחוף\nPR: #100\nראש: ${"a".repeat(12)}\nתחום: src/a.js\nתוקף עד: ${new Date(NOW + 864e5).toISOString()}` });
  const ok = check(ev([owner, approval], [words])); assert.equal(ok.verdict, "APPROVAL_READY", ok.problems.join("; ")); assert.match(ok.notes.join(" "), /אומתה ליומן/);
  assert.match(check(ev([owner], [pr({ body: "חריגה מאושרת: דחוף · ZURIEL אישר" })])).problems.join(" "), /טקסט אינו אישור/);
  assert.match(check(ev([owner], [pr({ checks: green.slice(1) })])).problems.join(" "), /מוכנה|סיווג/, "a required check that did not run");
});

test("7 failed reads never approve: an unknown ruleset, merge state or check list is not ready; an empty or error work-log export is unread", () => {
  assert.equal(readyGates(green, []).ok, false, "no required checks known");
  assert.equal(readyGates(green, undefined).requiredUnknown, true);
  const ctx = { worklogOk: true, rows: [], required: REQUIRED, mergedSupersedes: {}, openNumbers: new Set([100]) };
  assert.equal(classifyItem(pr(), ctx).cls, "READY_FOR_APPROVAL");
  for (const state of ["unknown", undefined, "behind", "blocked"]) assert.equal(classifyItem(pr({ mergeable: state }), ctx).cls, "AWAITING_DECISION", `mergeable_state ${state}`);
  assert.equal(classifyItem(pr({ mergeable: "draft" }), ctx).cls, "READY_FOR_APPROVAL");
  assert.equal(classifyItem(pr({ checksIncomplete: true }), ctx).cls, "AWAITING_DECISION", "more check runs exist than were read");
  assert.equal(classifyItem(pr(), { ...ctx, required: [] }).cls, "AWAITING_DECISION");
  assert.equal(classifyItem(pr({ historyUnavailable: true }), ctx).cls, "AWAITING_DECISION", "git facts unavailable");
  const pages = [{ total_count: 150, check_runs: Array.from({ length: 100 }, (_, i) => ({ name: `c${i}`, conclusion: "success" })) }, { total_count: 150, check_runs: Array.from({ length: 50 }, (_, i) => ({ name: `d${i}`, conclusion: i === 7 ? "failure" : "success" })) }];
  const all = readCheckRuns(p => pages[p - 1]); assert.equal(all.runs.length, 150); assert.equal(all.incomplete, false); assert.equal(readyGates(all.runs, ["c1"]).failed[0], "d7", "a failure on page 2 is seen");
  assert.equal(readCheckRuns(p => pages[p - 1], { maxPages: 1 }).incomplete, true, "a short read is flagged");
  assert.equal(normalizeRows([]), null); assert.equal(normalizeRows({ error: "timeout" }), null); assert.equal(normalizeRows([{ id: 1 }]), null);
  assert.equal(normalizeRows({ result: [row()] }).length, 1);
  assert.equal(evaluate({ items: [pr()], rows: [], required: REQUIRED }, { now: NOW }).worklogOk, false, "an empty export is not 'nobody owns anything'");
  assert.equal(afterGate("ענף: x\nPR: #1\nבעלות: a\nהיסטוריה: b\nמצב: DEPLOYED\nפעולת סגירה: c\nחוזה: אין חוזה שחל · משימת בדיקה בלבד").verdict, "INCOMPLETE", "a stage above implemented without evidence is unverified");
});

test("7b a failed read ends the process with exit 5 and says so; it never prints a pass", t => {
  const dir = mkdtempSync(join(tmpdir(), "closure-fail-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: dir });   // no origin: the first read fails
  for (const args of [["--board"], ["--start"], ["--merge-check", "7", "--head", "a".repeat(12)]]) {
    const r = spawnSync(process.execPath, [GATE, ...args], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 5, args[0]); assert.match(r.stdout, /קריאת הנתונים נכשלה/); assert.doesNotMatch(r.stdout, /APPROVAL_READY|OPEN|תקין/);
  }
});

test("8 contract versus implementation: no completion while a relevant requirement is neither implemented nor decided (reference: the follow actions)", () => {
  const base = "ענף: x@abc1234\nPR: #1\nבעלות: CLAUDE · T\nהיסטוריה: המשך של T0\nפעולת סגירה: אישור";
  const block = (state, ...lines) => [base, `מצב: ${state}`, ...lines].join("\n");
  const ev = { stage: "VERIFIED", why: "x", files: ["src/pages/Home2029Page.jsx", "src/components/followCenter2029/WatchControl2029.jsx"] };
  const impl = "חוזה: canonical_ui_components_law v13 §3 · IMPLEMENTED(test/button-family-guard-2029.test.mjs)";
  const follow = "חוזה: subscription_funnel_law v22 §WatchButton-קנוני-יחיד · IMPLEMENTED(src/components/WatchButton.jsx)";
  // Capability preservation (3.12.2026): the same UI files now also need a behavioural line per touched domain, citing a test that names them and PASSED on the claimed commit
  // (see capability-gate-2029.test.mjs for the negative cases).
  const uiTest = "import { renderToStaticMarkup } from 'react-dom/server';\nimport H from '../src/pages/Home2029Page.jsx'; import W from '../src/components/followCenter2029/WatchControl2029.jsx'; assert.ok(H && W);";
  const cap = ["שימור יכולות: design · PRESERVED(test/ui-fixture.test.mjs)", "שימור יכולות: buttons · PRESERVED(test/ui-fixture.test.mjs)", "שימור יכולות: home · PRESERVED(test/ui-fixture.test.mjs)"];   // home: Home2029Page.jsx is a home file since 3.12.2026 (capability gate), so it needs its own behavioural line
  const sha = "abc1234" + "0".repeat(33);
  const runProof = { head: sha, clean: true, local: { "test/ui-fixture.test.mjs": { head: sha, exit: 0 } } };
  const fileExists = f => ["test/button-family-guard-2029.test.mjs", "src/components/WatchButton.jsx"].includes(f);
  const opts = { fileExists, readFile: p => p === "test/ui-fixture.test.mjs" ? uiTest : null, runProof };
  // the reference case as it stands: home draws variant 2029, a post opens a dialog with check2029 — an OPEN requirement
  const openLine = "חוזה: subscription_funnel_law v22 §WatchButton-קנוני-יחיד · OPEN(בית: variant 2029; פוסט: כפתור מעקב שפותח דיאלוג עם check2029; אין בדיקת אחידות)";
  assert.equal(afterGate(block("VERIFIED", impl, follow, ...cap, "הושלם"), ev, opts).verdict, "OK");
  { const noHome = afterGate(block("VERIFIED", impl, follow, ...cap.filter(l => !/ home /.test(l)), "הושלם"), ev, opts);   // the line is required, not decorative: without it the home page file is not covered
    assert.equal(noHome.verdict, "INCOMPLETE"); assert.match(noHome.problems.join(" "), /home|דף הבית/, "the missing home line is named"); }
  const blocked = afterGate(block("VERIFIED", impl, openLine, "הושלם"), ev, opts);
  assert.equal(blocked.verdict, "INCOMPLETE"); assert.match(blocked.problems.join(" "), /הושלם.*דרישות חוזה פתוחות.*subscription_funnel_law/, "done is blocked by an OPEN requirement");
  assert.equal(afterGate(block("IMPLEMENTED · BRANCH-ONLY", impl, openLine, ...cap), { ...ev, stage: "IMPLEMENTED" }, opts).verdict, "OK", "honest partial work may be reported without 'done'");
  assert.match(afterGate(block("IMPLEMENTED", "חוזה: אין חוזה שחל · משימה פנימית"), { ...ev, stage: "IMPLEMENTED" }, opts).problems.join(" "), /אינו תקף/, "'no contract applies' is refused when UI files were touched");
  assert.match(afterGate(block("IMPLEMENTED", impl), { ...ev, stage: "IMPLEMENTED" }, opts).problems.join(" "), /subscription_funnel_law/, "a follow/watch file needs the follow owner's line");
  assert.match(afterGate(block("IMPLEMENTED"), { ...ev, stage: "IMPLEMENTED", files: ["scripts/x.mjs"] }, opts).problems.join(" "), /חסרה שורת חוזה/, "silence is not 'no contract applies'");
  assert.equal(afterGate(block("IMPLEMENTED", "חוזה: אין חוזה שחל · תשתית סקריפטים בלבד"), { stage: "IMPLEMENTED", why: "x", files: ["scripts/x.mjs"] }, opts).verdict, "OK", "an infrastructure task may say so, with a reason");
  assert.match(contractGate(block("IMPLEMENTED", "חוזה: canonical_ui_components_law v13 §3 · IMPLEMENTED(test/missing.test.mjs)"), { claimed: "IMPLEMENTED", fileExists }).problems.join(" "), /לא נמצאה במאגר/, "evidence must exist in the repository");
  assert.match(contractGate("חוזה: x v1 §1 · IMPLEMENTED(עבר בדיקה)", { claimed: "IMPLEMENTED", fileExists }).problems.join(" "), /בלי ראיה/, "'tests passed' is not evidence");
  const decided = id => `חוזה: canonical_ui_components_law v13 §3 · DECIDED(${id})`, rid = "77777777-7777-4777-8777-777777777777";
  assert.equal(contractGate(decided(rid), { claimed: "IMPLEMENTED", rows: [{ id: rid, from_actor: "ZURIEL", status: "DECISION" }] }).problems.length, 0);
  assert.match(contractGate(decided(rid), { claimed: "IMPLEMENTED", rows: [{ id: rid, from_actor: "GPT", status: "AFTER" }] }).problems.join(" "), /אינה החלטה של ZURIEL/, "a decision must be ZURIEL's");
  assert.match(contractGate(decided(rid), { claimed: "IMPLEMENTED", done: true }).problems.join(" "), /בלי אימות/, "no log access: done cannot be confirmed");
  assert.match(contractGate("חוזה: canonical_ui_components_law v12 §3 · OPEN(סיבה ארוכה מספיק)", { claimed: "IMPLEMENTED", rules: [{ rule_id: "canonical_ui_components_law", rule_version: 13 }] }).problems.join(" "), /הפעילה היא v13/, "a cited version that is no longer active");
  assert.equal(parseContractLines("חוזה: שורה שבורה").at(0).kind, "MALFORMED");
});

test("9 independent work is not blocked by any of this: no contract lines are demanded below IMPLEMENTED, nor for read-only work", () => {
  assert.equal(afterGate("ענף: x\nPR: -\nבעלות: a\nהיסטוריה: b\nמצב: PLANNED\nפעולת סגירה: c").verdict, "OK", "a plan needs no contract line");
  assert.equal(decide({ intent: { kind: "write", paths: ["src/new/x.js"] }, board: board(), task: task(), now: NOW }).allow, true);
  assert.equal(decide({ intent: { kind: "none" }, board: null, task: null, now: NOW }).allow, true);
});
