// Closure gate hooks (ZURIEL 2.12.2026): enforcement before writing a file, creating a branch, committing and pushing — for Claude
// (PreToolUse, exit 2 blocks) and for every agent through git hooks (Codex included). Same decisions as the gate; local cache only.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { decide, intentOf, pushTargetsMain, HARD_VERDICTS } from "../scripts/closure-gate-hook-2029.mjs";
import { boardReusable, REUSE_MINUTES } from "../scripts/closure-gate-2029.mjs";

const HOOK = new URL("../scripts/closure-gate-hook-2029.mjs", import.meta.url).pathname;
const NOW = Date.now();
const board = (o = {}) => ({ readAt: new Date(NOW - 5 * 6e4).toISOString(), worklogAt: new Date(NOW - 5 * 6e4).toISOString(), worklogOk: true, claims: [], approvals: {}, freeze: { active: true },
  items: [{ kind: "pr", label: "#11", branch: "gpt/other", cls: "AWAITING_DECISION", files: ["src/a.js"], owner: { taskKey: "OTHER", actor: "GPT" } },
          { kind: "pr", label: "#12", branch: "claude/mine", cls: "IN_PROGRESS", files: ["src/b.js"], owner: { taskKey: "MINE", actor: "CLAUDE" } }], ...o });
const task = (o = {}) => ({ task: "NEW", actor: "CLAUDE", mode: "WRITE", scope: ["src/new/"], ...o });

test("intent: writes inside the repository, branch creation and push are gated; reads, other git commands and outside files are not", () => {
  const root = "/repo";
  assert.deepEqual(intentOf({ tool_name: "Write", tool_input: { file_path: "/repo/src/a.js" } }, root), { kind: "write", paths: ["src/a.js"] });
  assert.equal(intentOf({ tool_name: "Edit", tool_input: { file_path: "/tmp/scratch/x.md" } }, root).kind, "none");
  assert.equal(intentOf({ tool_name: "Read", tool_input: { file_path: "/repo/src/a.js" } }, root).kind, "none");
  for (const cmd of ["git checkout -b claude/x", "git switch -c x", "git branch feature/x", "git -C /repo worktree add ../w -b x", "cd /repo && git checkout -B y origin/main"])
    assert.equal(intentOf({ tool_name: "Bash", tool_input: { command: cmd } }, root).kind, "branch", cmd);
  assert.equal(intentOf({ tool_name: "Bash", tool_input: { command: "git push -u origin claude/x" } }, root).kind, "push");
  for (const cmd of ["git status", "git branch -r", "git branch --show-current", "git checkout main", "git log --oneline"])
    assert.equal(intentOf({ tool_name: "Bash", tool_input: { command: cmd } }, root).kind, "none", cmd);
});

test("before writing: no fresh picture or no declared task stops writing only; reading and review are never stopped", () => {
  const w = { kind: "write", paths: ["src/new/x.js"] };
  assert.equal(decide({ intent: w, board: null, task: task() }).verdict, "COORDINATION_UNVERIFIED");
  assert.equal(decide({ intent: w, board: board({ readAt: new Date(NOW - 13 * 36e5).toISOString() }), task: task() }).verdict, "COORDINATION_UNVERIFIED");
  assert.equal(decide({ intent: w, board: board(), task: null }).verdict, "UNDECLARED");
  assert.equal(decide({ intent: { kind: "none" }, board: null, task: null }).allow, true);
  assert.equal(decide({ intent: w, board: board(), task: task({ mode: "READ_ONLY" }) }).allow, false, "a read-only task does not write");
  assert.equal(decide({ intent: { kind: "none" }, board: null, task: task({ mode: "READ_ONLY" }) }).allow, true);
});

test("before writing: outside the declared scope or over undecided work of another task is stopped; my own work and independent work pass", () => {
  assert.equal(decide({ intent: { kind: "write", paths: ["src/a.js"] }, board: board(), task: task() }).verdict, "OUTSIDE_DECLARED_SCOPE");
  assert.equal(decide({ intent: { kind: "write", paths: ["src/a.js"] }, board: board(), task: task({ scope: ["src/a.js"] }) }).verdict, "DECIDE_OR_FINISH_FIRST");
  assert.equal(decide({ intent: { kind: "write", paths: ["src/b.js"] }, board: board(), task: task({ task: "MINE", scope: ["src/b.js"] }) }).allow, true, "continuing my own work");
  assert.equal(decide({ intent: { kind: "write", paths: ["src/new/x.js"] }, board: board(), task: task() }).allow, true, "independent work");
});

test("before a branch or a push: the declared scope must be open; overlap with undecided work stops the branch, not the session", () => {
  assert.equal(decide({ intent: { kind: "branch" }, board: board(), task: task() }).allow, true);
  assert.equal(decide({ intent: { kind: "branch" }, board: board(), task: task({ scope: ["src/a.js"] }) }).allow, false);
  assert.equal(decide({ intent: { kind: "branch" }, board: board(), task: null }).verdict, "UNDECLARED", "no anonymous branches");
  assert.equal(decide({ intent: { kind: "push" }, board: board(), task: task(), pushes: [{ remoteBranch: "x", files: ["src/a.js"] }] }).allow, false, "a push carrying files outside the scope");
  assert.equal(decide({ intent: { kind: "push" }, board: board(), task: task(), pushes: [{ remoteBranch: "x", files: ["src/new/y.js"] }] }).allow, true);
});

test("drill: real git hooks (any agent) and the Claude hook as a separate process", t => {
  const dir = mkdtempSync(join(tmpdir(), "closure-hook-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  // ENFORCEMENT MODE (the switch is on): the blocking drill. Report mode is drilled after it, in the same repository.
  const env = { ...process.env, CLOSURE_GATE_ENFORCE: "1", GIT_AUTHOR_NAME: "drill", GIT_AUTHOR_EMAIL: "drill@example.invalid", GIT_COMMITTER_NAME: "drill", GIT_COMMITTER_EMAIL: "drill@example.invalid" };
  const git = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8", env });
  git("init", "-q", "-b", "main");
  mkdirSync(join(dir, "src/new"), { recursive: true }); mkdirSync(join(dir, ".githooks"));
  writeFileSync(join(dir, "src/a.js"), "a\n"); writeFileSync(join(dir, "src/new/x.js"), "x\n");
  git("add", "-A"); git("commit", "-q", "-m", "base");
  writeFileSync(join(dir, ".githooks/pre-commit"), `#!/bin/sh\nexec node ${HOOK} git-pre-commit\n`, { mode: 0o755 });
  git("config", "core.hooksPath", ".githooks");
  mkdirSync(join(dir, ".git/closure-gate"), { recursive: true });
  writeFileSync(join(dir, ".git/closure-gate/board.json"), JSON.stringify({ ...board(), readAt: new Date().toISOString(), worklogAt: new Date().toISOString() }));
  writeFileSync(join(dir, ".git/closure-gate/task.json"), JSON.stringify(task({ scope: ["src/"] })));

  writeFileSync(join(dir, "src/a.js"), "a changed\n"); git("add", "src/a.js");
  const blocked = git("commit", "-m", "touch undecided work");
  assert.notEqual(blocked.status, 0, "commit over undecided work of another task is rejected"); assert.match(blocked.stderr, /שער הסגירה/);
  git("reset", "-q", "HEAD", "src/a.js"); execFileSync("git", ["checkout", "--", "src/a.js"], { cwd: dir });
  writeFileSync(join(dir, "src/new/x.js"), "x changed\n"); git("add", "src/new/x.js");
  assert.equal(git("commit", "-q", "-m", "independent").status, 0, "independent work commits");

  const claudeIn = (e, payload) => spawnSync(process.execPath, [HOOK, "claude-pretool"], { cwd: dir, input: JSON.stringify(payload), encoding: "utf8", env: e });
  const claude = payload => claudeIn(env, payload);
  const stop = claude({ tool_name: "Edit", tool_input: { file_path: join(dir, "src/a.js") } });
  assert.equal(stop.status, 2, "Claude Code blocks on exit 2"); assert.match(stop.stderr, /DECIDE_OR_FINISH_FIRST/);
  assert.equal(claude({ tool_name: "Edit", tool_input: { file_path: join(dir, "src/new/x.js") } }).status, 0);
  rmSync(join(dir, ".git/closure-gate/task.json"));
  assert.equal(claude({ tool_name: "Bash", tool_input: { command: "git checkout -b claude/anon" } }).status, 2, "no branch before a declared task");
  assert.equal(claude({ tool_name: "Bash", tool_input: { command: "git status" } }).status, 0);
  // REPORT MODE (switch off: no env, no git config): nothing local is blocked; the same decisions are reported; a push to main is stopped in BOTH modes.
  const report = { ...env, CLOSURE_GATE_ENFORCE: "0" };
  const quiet = claudeIn(report, { tool_name: "Bash", tool_input: { command: "git checkout -b claude/anon2" } });
  assert.equal(quiet.status, 0, "report mode does not block a branch with no declared task"); assert.match(quiet.stderr, /מצב דיווח/); assert.match(quiet.stderr, /UNDECLARED|מכריזים/);
  writeFileSync(join(dir, ".git/closure-gate/task.json"), JSON.stringify(task({ scope: ["src/"] })));
  const reported = claudeIn(report, { tool_name: "Edit", tool_input: { file_path: join(dir, "src/a.js") } });
  assert.equal(reported.status, 0, "report mode reports an overlap with undecided work and does not stop the edit"); assert.match(reported.stderr, /DECIDE_OR_FINISH_FIRST/);
  assert.equal(claudeIn(env, { tool_name: "Edit", tool_input: { file_path: join(dir, "src/a.js") } }).status, 2, "the same edit is stopped in enforcement mode");
  for (const e of [report, env]) {
    for (const cmd of ["git push origin main", "git push -f origin HEAD:main", "git push --force origin +main", "git push --mirror origin", "git push origin claude/x:refs/heads/main"])
      assert.equal(claudeIn(e, { tool_name: "Bash", tool_input: { command: cmd } }).status, 2, `a direct push to main is stopped in both modes: ${cmd} (${e.CLOSURE_GATE_ENFORCE})`);
    assert.equal(claudeIn(e, { tool_name: "Bash", tool_input: { command: "git status" } }).status, 0, "read-only is never stopped");
    assert.equal(claudeIn(e, { tool_name: "Read", tool_input: { file_path: join(dir, "src/a.js") } }).status, 0);
  }
  // git config closure-gate.enforce true is the same switch as the env var
  git("config", "closure-gate.enforce", "true");
  assert.equal(claudeIn({ ...process.env, CLOSURE_GATE_ENFORCE: "" }, { tool_name: "Edit", tool_input: { file_path: join(dir, "src/a.js") } }).status, 2, "git config closure-gate.enforce true turns enforcement on");
  git("config", "--unset", "closure-gate.enforce");
  // honest limit, kept visible: git's own escape hatch skips local hooks; the CI step on the PR is the backstop
  writeFileSync(join(dir, "src/a.js"), "bypass\n"); git("add", "src/a.js");
  assert.equal(git("commit", "-q", "--no-verify", "-m", "bypass").status, 0);
});

test("two modes: report never stops local work; enforcement stops per the gate; a push to main and a READ_ONLY declaration stop in BOTH", () => {
  const w = { kind: "write", paths: ["src/a.js"] };
  const soft = [
    { intent: w, board: null, task: task() },                                                  // COORDINATION_UNVERIFIED
    { intent: w, board: board(), task: null },                                                 // UNDECLARED
    { intent: w, board: board(), task: task() },                                               // OUTSIDE_DECLARED_SCOPE
    { intent: w, board: board(), task: task({ scope: ["src/a.js"] }) },                        // DECIDE_OR_FINISH_FIRST
    { intent: { kind: "branch", name: "claude/x" }, board: board(), task: task({ branch: "claude/y" }) }  // NEW_BRANCH_NOT_DECLARED
  ];
  for (const c of soft) {
    const on = decide({ ...c, enforce: true }), off = decide({ ...c, enforce: false });
    assert.equal(on.allow, false, `enforcement stops: ${on.verdict}`); assert.equal(on.code, 2);
    assert.equal(off.allow, true, `report lets it run: ${on.verdict}`); assert.equal(off.report, true); assert.equal(off.code, 0); assert.equal(off.verdict, on.verdict); assert.equal(off.message, on.message, "the same words in both modes");
  }
  assert.equal(decide({ intent: w, board: board(), task: task({ mode: "READ_ONLY" }), enforce: false }).allow, false, "an agent's own READ_ONLY declaration holds in report mode");
  for (const enforce of [true, false]) {
    const toMain = decide({ intent: { kind: "push", toMain: true }, board: null, task: null, enforce });
    assert.equal(toMain.allow, false); assert.equal(toMain.verdict, "PUSH_TO_MAIN"); assert.equal(toMain.code, 2);
    assert.equal(decide({ intent: { kind: "push" }, board: board(), task: task(), pushes: [{ remoteBranch: "main", files: ["src/new/y.js"] }], enforce }).verdict, "PUSH_TO_MAIN", "a push list that carries main (git pre-push)");
    assert.equal(decide({ intent: { kind: "none" }, board: null, task: null, enforce }).allow, true, "reading is never stopped");
  }
  assert.deepEqual([...HARD_VERDICTS].sort(), ["MERGE_BLOCKED", "PUSH_TO_MAIN", "READ_ONLY"]);   // MERGE_BLOCKED: a merge the last --merge-check did not clear (test/closure-gate-merge-guard-2029.test.mjs)
  assert.equal(decide({ intent: { kind: "branch" }, board: board(), task: task(), enforce: false }).notes.some(n => /הקפאה פעילה/.test(n)), true, "the freeze is stated when a branch is opened, in report mode too");
});

test("a push to main is recognised however it is written; other pushes are not", () => {
  for (const c of ["git push origin main", "git push origin master", "git push -f origin HEAD:main", "git push origin +main", "git push --force-with-lease origin main", "git push origin x:refs/heads/main", "git push --all", "git push --mirror origin", "git -C /repo push origin main", "git push --delete origin main"])
    assert.equal(pushTargetsMain(c, "claude/x"), true, c);
  assert.equal(pushTargetsMain("git push", "main"), true, "a bare push from main");
  assert.equal(pushTargetsMain("git push origin HEAD", "main"), true, "HEAD while main is checked out");
  for (const c of ["git push -u origin claude/x", "git push origin claude/main-fix", "git push origin HEAD", "git push origin x:y", "git push", "git status"])
    assert.equal(pushTargetsMain(c, "claude/x"), false, c);
});

test("session start reuses a picture only while every requirement of the heaviest hook tier still holds, and never re-stamps it", () => {
  const now = Date.now(), iso = m => new Date(now - m * 6e4).toISOString();
  const b = (o = {}) => ({ v: 2, readAt: iso(5), main: "aaaaaaaaa", worklogOk: true, worklogAt: iso(5), items: [], ...o });
  const ok = (bd, o = {}) => boardReusable(bd, { now, main: "aaaaaaaaa", drift: [], ...o });
  assert.deepEqual(ok(b()), { reuse: true, ageMin: 5, moved: [] });
  assert.equal(REUSE_MINUTES, 30, "the same 30 minutes as the branch, commit and push tier of the hooks");
  assert.equal(ok(b({ readAt: iso(31) })).reuse, false, "older than 30 minutes is read again");
  assert.equal(ok(b(), { main: "bbbbbbbbb" }).reuse, false, "main moved");
  assert.deepEqual(ok(b(), { drift: ["claude/x"] }), { reuse: true, ageMin: 5, moved: ["claude/x"] }, "a moved branch is shown as a warning, not a re-read (the hooks still refuse a heavy action on it)");
  assert.equal(ok(b(), { drift: null }).reuse, false, "branch heads could not be read: not a pass");
  assert.equal(ok(b({ worklogAt: iso(45) })).reuse, false, "a work-log read older than 30 minutes is not shown as current");
  assert.equal(ok(b({ worklogOk: false, worklogAt: null })).reuse, true, "an unread log is shown as unread, not hidden");
  assert.equal(ok(b({ v: undefined })).reuse, false, "a picture in the old format is read again");
  assert.equal(ok(null).reuse, false);
});

test("session start with a valid picture makes no GitHub read (a PATH with only git and node) and keeps the picture's own age", t => {
  const dir = mkdtempSync(join(tmpdir(), "closure-reuse-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env, GIT_AUTHOR_NAME: "d", GIT_AUTHOR_EMAIL: "d@example.invalid", GIT_COMMITTER_NAME: "d", GIT_COMMITTER_EMAIL: "d@example.invalid" };
  const git = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8", env });
  git("init", "-q", "-b", "main"); writeFileSync(join(dir, "a.txt"), "a\n"); git("add", "-A"); git("commit", "-q", "-m", "base");
  const remote = join(dir, "remote.git"); spawnSync("git", ["init", "-q", "--bare", "-b", "main", remote], { env }); git("remote", "add", "origin", remote); git("push", "-q", "origin", "main");
  const main9 = git("rev-parse", "HEAD").stdout.trim().slice(0, 9);
  mkdirSync(join(dir, ".git/closure-gate"), { recursive: true });
  const readAt = new Date(Date.now() - 7 * 6e4).toISOString();
  writeFileSync(join(dir, ".git/closure-gate/board.json"), JSON.stringify({ v: 2, readAt, main: main9, worklogOk: false, worklogAt: null, production: { sha: main9, verified: true },
    items: [{ kind: "pr", label: "#9", number: 9, branch: "x/y", head: "abc", cls: "BLOCKED", stage: "IMPLEMENTED", reasons: ["נכשלו: x"], files: [], owner: null }], claims: [], approvals: {}, freeze: { active: true, since: "2026-12-01" } }));
  const bin = join(dir, "bin"); mkdirSync(bin);
  symlinkSync(spawnSync("which", ["git"], { encoding: "utf8" }).stdout.trim(), join(bin, "git")); symlinkSync(process.execPath, join(bin, "node"));
  const GATE = new URL("../scripts/closure-gate-2029.mjs", import.meta.url).pathname;
  const r = spawnSync(join(bin, "node"), [GATE, "--start", "--cache"], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: bin, CLOSURE_GATE_ENFORCE: "0" } });
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /נמצאה תקפה/); assert.match(r.stdout, /הקפאה פעילה/); assert.match(r.stdout, /#9/); assert.match(r.stdout, /מצב דיווח|דיווח:/);
  assert.equal(JSON.parse(readFileSync(join(dir, ".git/closure-gate/board.json"), "utf8")).readAt, readAt, "reuse does not re-stamp the picture");
  // a tracked branch moves on the remote: the picture is still shown (no re-read), with the warning
  git("checkout", "-q", "-b", "x/y"); writeFileSync(join(dir, "c.txt"), "c\n"); git("add", "c.txt"); git("commit", "-q", "-m", "branch"); git("push", "-q", "origin", "x/y"); git("checkout", "-q", "main");
  const bd = JSON.parse(readFileSync(join(dir, ".git/closure-gate/board.json"), "utf8")); bd.items[0].head = "0000000000"; writeFileSync(join(dir, ".git/closure-gate/board.json"), JSON.stringify(bd));
  const warn = spawnSync(join(bin, "node"), [GATE, "--start", "--cache"], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: bin, CLOSURE_GATE_ENFORCE: "0" } });
  assert.equal(warn.error, undefined, String(warn.error)); assert.match(warn.stdout, /נמצאה תקפה/); assert.match(warn.stdout, /אזהרה: 1 ענפים/); assert.match(warn.stdout, /x\/y/); assert.match(warn.stdout, /--refresh/);
  assert.equal(JSON.parse(readFileSync(join(dir, ".git/closure-gate/board.json"), "utf8")).readAt, readAt, "still not re-stamped");
  // the remote moves (a new commit on main): the picture is no longer shown, it is read again (here: the gate cannot read GitHub with only git and node on PATH, so it does not print the old picture)
  writeFileSync(join(dir, "b.txt"), "b\n"); git("add", "b.txt"); git("commit", "-q", "-m", "next"); git("push", "-q", "origin", "main");
  const moved = spawnSync(join(bin, "node"), [GATE, "--start", "--cache"], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: bin, CLOSURE_GATE_ENFORCE: "0" } });
  assert.doesNotMatch(moved.stdout, /נמצאה תקפה/, "a moved main is never shown from the old picture");
});

// Fresh-ownership notice (ZURIEL 4.12.2026): printed before commit/push from the cached export, report only, never a decision.
import { ownershipNotice } from "../scripts/closure-gate-hook-2029.mjs";
test("fresh ownership notice: identity, stale export, takeover and a clean holder; the notice never changes decide()", () => {
  const now = Date.parse("2026-12-04T12:00:00Z"), at = new Date(now - 5 * 6e4).toISOString();
  const claim = (over = {}) => ({ id: "aaaaaaaa-1111", ids: ["aaaaaaaa-1111"], actor: "CLAUDE", taskKey: "T1", session: "s1", at, firstAt: at, paths: ["scripts/x"], branches: ["claude/t1"], topic: "BEFORE; CLAIM · g1", gen: 1, ...over });
  const task = { task: "T1", actor: "CLAUDE", session: "s1", claimId: null };
  const board = (claims, over = {}) => ({ worklogOk: true, worklogAt: at, claims, ...over });
  assert.equal(ownershipNotice({ board: { worklogOk: false }, task, now }), null, "no export read: nothing to say here (the gate itself already says COORDINATION_UNVERIFIED)");
  assert.equal(ownershipNotice({ board: board([claim()]), task: { task: "T1", actor: "CLAUDE" }, now }).verdict, "IDENTITY_MISSING", "agent name + task key are not an identity");
  assert.equal(ownershipNotice({ board: board([claim()]), task, now }).exit, 0, "same session, fresh export, current generation");
  assert.equal(ownershipNotice({ board: board([claim()], { worklogAt: new Date(now - 90 * 6e4).toISOString() }), task, now }).verdict, "STALE_LOG");
  assert.equal(ownershipNotice({ board: board([claim()]), task: { ...task, session: "s2" }, now }).verdict, "NO_CLAIM", "a second session of the same agent on the same task is not the holder");
  const taker = claim({ id: "bbbbbbbb-2222", ids: ["bbbbbbbb-2222"], session: "s9", tookOver: "aaaaaaaa", gen: 2, topic: "BEFORE; CLAIM · g2 ← aaaaaaaa" });
  const v = ownershipNotice({ board: board([claim(), taker]), task, now, unpushed: 2 });
  assert.equal(v.verdict, "TAKEN_OVER"); assert.ok(v.lines.some(l => /rescue\//.test(l)), "unsaved work gets a rescue ref, never the new holder's branch");
  const d = (n) => decide({ intent: { kind: "commit", paths: ["scripts/x"] }, board: { readAt: at, worklogOk: true, worklogAt: at, items: [], claims: [], approvals: {} }, task: { task: "T1", actor: "CLAUDE", scope: ["scripts"], mode: "WRITE" }, paths: ["scripts/x"], drift: [], enforce: n, now });
  assert.deepEqual(d(false), d(false)); assert.ok(!("ownership" in d(true)), "decide() does not consult the notice");
});
