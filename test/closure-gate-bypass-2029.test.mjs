// Closing the bypass classes of the agent-side gate (ZURIEL 3.12.2026, gap G1 of the enforcement-completion handoff; approval row fd0db0e6). Negative tests first.
// The hook reads the TEXT of a command. It cannot see inside a program that talks to GitHub with its own code: that residue is closed on the GitHub side (steps 6-8), not here.
// What it must now see: auto-merge (a merge that names no head), the branch-merge / contents / refs / GraphQL / MCP routes to main, git global options and quotes around a push,
// an interpreter that runs `git push` with list arguments, and the commands that switch the gate itself off. Commands that look similar but are harmless stay allowed.
import test from "node:test";
import assert from "node:assert/strict";
import { decide, intentOf, mainWriteViaApi, mergeDecision, mergeIntentOf, methodOf, tamperOf, HARD_VERDICTS } from "../scripts/closure-gate-hook-2029.mjs";

const ROOT = "/repo";
const bash = (command, branch = "claude/feature") => intentOf({ tool_name: "Bash", tool_input: { command } }, ROOT, branch);
const NOW = Date.now();
const board = { readAt: new Date(NOW - 5 * 6e4).toISOString(), worklogAt: new Date(NOW - 5 * 6e4).toISOString(), worklogOk: true, claims: [], approvals: {}, freeze: { active: true }, items: [] };
const task = { task: "MINE", actor: "CLAUDE", mode: "WRITE", scope: ["src/"], branch: "claude/feature" };

test("auto-merge is a merge that names no head: every spelling of it is refused as MERGE_AUTO in both modes", () => {
  for (const c of ["gh api -X PUT repos/o/r/pulls/1700/ccr/auto_merge -f merge_method=squash", "gh api --method PUT repos/o/r/pulls/1700/auto_merge",
    "curl -X PUT https://api.github.com/repos/o/r/pulls/1700/ccr/auto_merge", "gh pr merge 1700 --auto --squash", "gh pr merge --auto 1700"]) {
    const i = bash(c); assert.equal(i.kind, "merge", c); assert.equal(i.auto, true, c);
    const d = decide({ intent: i, board, task, enforce: false }); assert.equal(d.allow, false, c); assert.equal(d.verdict, "MERGE_BLOCKED", c); assert.equal(d.reason, "MERGE_AUTO", c);
  }
  const g = bash(`gh api graphql -f query='mutation{enablePullRequestAutoMerge(input:{pullRequestId:"X"}){clientMutationId}}'`);
  assert.equal(g.kind, "merge"); assert.equal(decide({ intent: g, board, task, enforce: false }).allow, false);
  const m = intentOf({ tool_name: "mcp__github__enable_pull_request_auto_merge", tool_input: { pullNumber: 5 } }, ROOT);
  assert.equal(m.kind, "merge"); assert.equal(m.auto, true); assert.equal(m.number, 5);
  // a plain GraphQL merge names a node id, not a number: it cannot be matched to a check, so it is refused as unparsed
  const gm = bash(`gh api graphql -f query='mutation{mergePullRequest(input:{pullRequestId:"X"}){clientMutationId}}'`);
  assert.equal(mergeDecision({ intent: gm, receipts: {}, branchesNow: [] }).reason, "MERGE_PR_UNPARSED");
  // switching auto-merge OFF, reading it, and an ordinary merge of an unchecked PR are not the same thing
  assert.equal(bash("gh api -X DELETE repos/o/r/pulls/1700/ccr/auto_merge").kind, "none");
  assert.equal(bash("gh api repos/o/r/pulls/1700/ccr/auto_merge").kind, "none");
  assert.equal(mergeIntentOf("Bash", { command: "gh pr view 1700 --json autoMergeRequest" }), null);
});

test("writes to main that do not use git push are the same HARD verdict as a direct push (PUSH_TO_MAIN, both modes)", () => {
  const toMain = [
    "gh api -X POST repos/o/r/merges -f base=main -f head=feature",
    "gh api -X POST repos/o/r/merges -f base=master -f head=feature",
    "gh api -X PUT repos/o/r/contents/README.md -f message=x -f content=eA== -f branch=main",
    "gh api -X PUT repos/o/r/contents/README.md -f message=x -f content=eA==",                                       // no branch = the default branch = main
    "gh api -X DELETE repos/o/r/contents/README.md -f message=x -f sha=abc",
    "gh api -X PATCH repos/o/r/git/refs/heads/main -f sha=abc -F force=true",
    "gh api -X POST repos/o/r/git/refs -f ref=refs/heads/main -f sha=abc",
    "curl -X PATCH -H 'Authorization: token T' https://api.github.com/repos/o/r/git/refs/heads/main -d '{\"sha\":\"abc\"}'",
    `gh api graphql -f query='mutation{createCommitOnBranch(input:{branch:{branchName:"main"}}){commit{oid}}}'`,
  ];
  for (const c of toMain) {
    const i = bash(c); assert.equal(i.kind, "push", c); assert.equal(i.toMain, true, c);
    for (const enforce of [true, false]) { const d = decide({ intent: i, board: null, task: null, enforce }); assert.equal(d.allow, false, c); assert.equal(d.verdict, "PUSH_TO_MAIN", c); }
  }
  for (const t of ["mcp__github__create_or_update_file", "mcp__github__push_files", "mcp__github__delete_file"]) {
    assert.equal(intentOf({ tool_name: t, tool_input: { branch: "main" } }, ROOT).toMain, true, t);
    assert.equal(intentOf({ tool_name: t, tool_input: {} }, ROOT).toMain, true, `${t}: no branch is the default branch`);
    assert.equal(intentOf({ tool_name: t, tool_input: { branch: "claude/x" } }, ROOT).kind, "none", `${t}: another branch is an ordinary write`);
  }
  assert.ok(HARD_VERDICTS.includes("PUSH_TO_MAIN"));
});

test("the same routes to another branch, and plain reads, stay allowed", () => {
  for (const c of ["gh api -X POST repos/o/r/merges -f base=claude/x -f head=main", "gh api -X PUT repos/o/r/contents/a.md -f message=x -f content=eA== -f branch=claude/x",
    "gh api -X PATCH repos/o/r/git/refs/heads/claude/x -f sha=abc", "gh api repos/o/r/contents/README.md", "gh api repos/o/r/git/refs/heads/main", "gh api repos/o/r/merges",
    "gh api -X POST repos/o/r/git/refs -f ref=refs/heads/claude/x -f sha=abc", "curl -s https://api.github.com/repos/o/r/contents/README.md"])
    assert.equal(bash(c).kind, "none", c);
  assert.equal(methodOf("gh api repos/o/r/x"), "GET"); assert.equal(methodOf("gh api repos/o/r/x -f a=b"), "POST"); assert.equal(methodOf("gh api -X put repos/o/r/x"), "PUT");
  assert.equal(mainWriteViaApi("Read", {}), null);
});

test("git global options and quotes no longer hide a push to main; list arguments in an interpreter do not either", () => {
  for (const c of ["git -c core.hooksPath=/dev/null push origin HEAD:main", "git --no-pager push origin main", "sh -c 'git push origin HEAD:main'", `bash -c "git push origin HEAD:refs/heads/main"`,
    "git -C /x push --force origin +HEAD:main", "git --git-dir=/x/.git push origin main", `python3 -c "import subprocess;subprocess.run(['git','push','origin','HEAD:main'])"`,
    `node -e "require('child_process').execFileSync('git',['push','origin','main'])"`]) {
    const i = bash(c); assert.equal(i.kind, "push", c); assert.equal(i.toMain, true, c);
  }
  for (const c of ["git -c user.name=x push origin claude/feature", "sh -c 'git push -u origin claude/feature'", `python3 -c "import subprocess;subprocess.run(['git','push','origin','claude/feature'])"`]) {
    const i = bash(c); assert.equal(i.kind, "push", c); assert.equal(i.toMain, false, c);
  }
  assert.equal(bash("git -c core.editor=true branch claude/new").kind, "branch");
  assert.equal(bash("python3 -c \"print('git is great')\"").kind, "none");
});

test("switching the gate off is a tamper: blocked in ENFORCEMENT, reported in REPORT, never HARD; switching enforcement ON, reading hooks and talking about the flag are fine", () => {
  const tamper = [
    ["git push --no-verify -u origin claude/feature", "--no-verify"], ["git commit --no-verify -m x", "--no-verify"], ["git -c core.hooksPath=/dev/null commit -m x", "core.hooksPath override"],
    ["git config core.hooksPath /dev/null", "core.hooksPath changed"], ["git config --global core.hooksPath /x", "core.hooksPath changed"], ["git config closure-gate.enforce false", "closure-gate.enforce turned off"],
    ["git config closure-gate.enforce 0", "closure-gate.enforce turned off"], ["git config --unset closure-gate.enforce", "closure-gate.enforce removed"], ["git config --local --unset-all core.hooksPath", "core.hooksPath removed"],
    ["CLOSURE_GATE_ENFORCE=0 git push origin claude/feature", "CLOSURE_GATE_ENFORCE turned off"], ["export CLOSURE_GATE_ENFORCE=", "CLOSURE_GATE_ENFORCE turned off"], ["unset CLOSURE_GATE_ENFORCE", "CLOSURE_GATE_ENFORCE unset"],
    ["rm .githooks/pre-push", "hook files changed from the shell"], ["echo exit 0 > .githooks/pre-commit", "hook files changed from the shell"], ["sed -i 's/exit 1/exit 0/' .git/hooks/pre-push", "hook files changed from the shell"],
    ["tee .claude/settings.json < /tmp/x", "hook files changed from the shell"]];
  for (const [c, what] of tamper) {
    assert.equal(tamperOf(c), what, c);
    const i = bash(c); assert.ok(i.tamper === what, `${c}: intent carries the tamper`);
    const hard = decide({ intent: i, board, task, enforce: true }); assert.equal(hard.allow, false, c); assert.equal(hard.verdict, "GATE_TAMPER", c);
    const soft = decide({ intent: i, board, task, enforce: false }); assert.equal(soft.allow, true, `${c}: report mode does not stop`); assert.equal(soft.report, true, c); assert.equal(soft.verdict, "GATE_TAMPER", c);
  }
  assert.ok(!HARD_VERDICTS.includes("GATE_TAMPER"), "tamper stops only in enforcement mode: the owner must still be able to repair a broken hooksPath in report mode");
  for (const c of ["git config core.hooksPath .githooks", "git config closure-gate.enforce true", "git config closure-gate.enforce 1", "CLOSURE_GATE_ENFORCE=1 node scripts/closure-gate-2029.mjs --after b.txt",
    "cat .githooks/pre-push | head", "git config --get core.hooksPath", "git status", "git commit -m 'explain the --no-verify risk in the docs'", "git push -u origin claude/feature", "ls .githooks"])
    assert.equal(tamperOf(c), null, c);
});

test("a tamper that is also a push to main is the HARD verdict, and one that is a plain push keeps its scope checks after the tamper decision", () => {
  const i = bash("git push --no-verify origin HEAD:main"); assert.equal(i.toMain, true); assert.equal(decide({ intent: i, board, task, enforce: false }).verdict, "PUSH_TO_MAIN");
  const j = bash("git push --no-verify -u origin claude/feature");
  assert.equal(decide({ intent: j, board, task, enforce: true, pushes: [{ remoteBranch: "claude/feature", files: ["src/a.js"] }] }).verdict, "GATE_TAMPER");
});

test("nothing that already worked changed: the guarded merge and a normal branch/push are decided as before", () => {
  const sha = "4ed292004f924be6da9e923ac5a250741161ce24";
  assert.equal(bash(`gh api -X PUT repos/o/r/pulls/9/merge -f sha=${sha}`).kind, "merge");
  assert.equal(bash(`gh api -X PUT repos/o/r/pulls/9/merge -f sha=${sha}`).auto, undefined);
  assert.equal(mergeDecision({ intent: bash(`gh api -X PUT repos/o/r/pulls/9/merge -f sha=${sha}`), receipts: {}, branchesNow: [] }).reason, "MERGE_NOT_CHECKED");
  assert.equal(bash("git push -u origin claude/feature").toMain, false);
  assert.equal(bash("git checkout -b claude/new").kind, "branch");
  assert.equal(decide({ intent: { kind: "write", paths: ["src/x.js"] }, board, task, enforce: true }).allow, true);
});
