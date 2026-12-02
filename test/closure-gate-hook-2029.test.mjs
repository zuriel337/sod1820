// Closure gate hooks (ZURIEL 2.12.2026): enforcement before writing a file, creating a branch, committing and pushing — for Claude
// (PreToolUse, exit 2 blocks) and for every agent through git hooks (Codex included). Same decisions as the gate; local cache only.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decide, intentOf } from "../scripts/closure-gate-hook-2029.mjs";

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
  const env = { ...process.env, GIT_AUTHOR_NAME: "drill", GIT_AUTHOR_EMAIL: "drill@example.invalid", GIT_COMMITTER_NAME: "drill", GIT_COMMITTER_EMAIL: "drill@example.invalid" };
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

  const claude = payload => spawnSync(process.execPath, [HOOK, "claude-pretool"], { cwd: dir, input: JSON.stringify(payload), encoding: "utf8" });
  const stop = claude({ tool_name: "Edit", tool_input: { file_path: join(dir, "src/a.js") } });
  assert.equal(stop.status, 2, "Claude Code blocks on exit 2"); assert.match(stop.stderr, /DECIDE_OR_FINISH_FIRST/);
  assert.equal(claude({ tool_name: "Edit", tool_input: { file_path: join(dir, "src/new/x.js") } }).status, 0);
  rmSync(join(dir, ".git/closure-gate/task.json"));
  assert.equal(claude({ tool_name: "Bash", tool_input: { command: "git checkout -b claude/anon" } }).status, 2, "no branch before a declared task");
  assert.equal(claude({ tool_name: "Bash", tool_input: { command: "git status" } }).status, 0);
  // honest limit, kept visible: git's own escape hatch skips local hooks; the CI step on the PR is the backstop
  writeFileSync(join(dir, "src/a.js"), "bypass\n"); git("add", "src/a.js");
  assert.equal(git("commit", "-q", "--no-verify", "-m", "bypass").status, 0);
});
