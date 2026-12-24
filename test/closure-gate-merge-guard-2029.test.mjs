// Merge guard (ZURIEL 2.12.2026, after #1650 was merged although the gate had answered COORDINATION_UNVERIFIED a moment before): the existing hook
// (scripts/closure-gate-hook-2029.mjs) refuses a merge unless the LAST --merge-check of that PR was APPROVAL_READY for the exact head being merged, from a
// work-log export within the approval limit, with no branch added since. Negative tests first: stale export, new branch, head change, no verification,
// any verdict other than APPROVAL_READY. The guard is HARD in both modes (it does not depend on closure-gate.enforce).
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decide, intentOf, mergeDecision, mergeIntentOf, HARD_VERDICTS } from "../scripts/closure-gate-hook-2029.mjs";
import { gateDirs, mergeReceiptOf, readMergeReceipts, remoteBranchNames, writeMergeReceipt } from "../scripts/closure-gate-2029.mjs";

const GATE = new URL("../scripts/closure-gate-2029.mjs", import.meta.url).pathname;
const HOOK = new URL("../scripts/closure-gate-hook-2029.mjs", import.meta.url).pathname;
const NOW = Date.parse("2026-12-02T22:40:00Z");
const at = min => new Date(NOW - min * 6e4).toISOString();
const HEAD = "4ed292004f924be6da9e923ac5a250741161ce24";
const BRANCHES = ["main", "ccr-a", "codex/b"];
const ready = (o = {}) => ({ number: 1650, givenHead: HEAD.slice(0, 12), headFull: HEAD, verdict: "APPROVAL_READY", exit: 0, worklogAt: at(5), branches: BRANCHES, at: at(4), ...o });
const merge = (o = {}) => ({ kind: "merge", number: 1650, sha: HEAD, command: "gh api -X PUT repos/o/r/pulls/1650/merge", ...o });
const verdictOf = (receipt, intent = merge(), o = {}) => mergeDecision({ intent, receipts: receipt ? { 1650: receipt } : {}, branchesNow: BRANCHES, now: NOW, ...o });

test("which commands are merges: the gh and curl PUT of /pulls/N/merge, gh pr merge and the MCP merge tool; reading, editing and commenting a PR are not", () => {
  const bash = command => mergeIntentOf("Bash", { command });
  const sha = HEAD;
  for (const c of [`gh api -X PUT repos/o/r/pulls/1650/merge -f merge_method=merge -f sha=${sha}`, `gh api --method PUT repos/o/r/pulls/1650/merge -f sha=${sha}`, `gh api -XPUT repos/o/r/pulls/1650/merge -F sha=${sha}`,
    `gh api -X put repos/o/r/pulls/1650/merge -f sha=${sha}`, `cd /x && gh api -X PUT repos/o/r/pulls/1650/merge -f sha=${sha} --jq .merged`,
    `curl -s -X PUT https://api.github.com/repos/o/r/pulls/1650/merge -d '{"sha":"${sha}"}'`]) {
    const i = bash(c); assert.equal(i?.kind, "merge", c); assert.equal(i.number, 1650, c); assert.equal(i.sha, sha, c);
  }
  const noSha = bash("gh api -X PUT repos/o/r/pulls/1650/merge -f merge_method=merge"); assert.equal(noSha.kind, "merge"); assert.equal(noSha.sha, null);
  assert.equal(bash("gh pr merge 1650 --merge").kind, "merge"); assert.equal(bash("gh pr merge 1650 --merge").number, 1650);
  assert.deepEqual(mergeIntentOf("mcp__github__merge_pull_request", { owner: "o", repo: "r", pullNumber: 1650, merge_method: "merge" }), { kind: "merge", number: 1650, sha: null, command: "mcp__github__merge_pull_request" });
  assert.equal(mergeIntentOf("mcp__github__merge_pull_request", { pullNumber: 7, sha: HEAD.toUpperCase() }).sha, HEAD.toUpperCase().trim(), "the tool's sha is taken as given (compared lower-case later)");
  for (const c of ["gh api repos/o/r/pulls/1650", "gh api repos/o/r/pulls/1650/files --paginate", "gh api -X PATCH repos/o/r/pulls/1650 -f state=closed", "gh api -X POST repos/o/r/pulls/1650/ccr/ready_for_review",
    "gh api repos/o/r/pulls/1650/merge", "echo 'to merge later' && git status", "gh api -X PUT repos/o/r/contents/x.md -f message=merge"])
    assert.equal(bash(c), null, c);
  // routed through the same intent function every hook already uses
  assert.equal(intentOf({ tool_name: "Bash", tool_input: { command: `gh api -X PUT repos/o/r/pulls/9/merge -f sha=${sha}` } }, "/repo").kind, "merge");
  assert.equal(intentOf({ tool_name: "mcp__github__merge_pull_request", tool_input: { pullNumber: 9 } }, "/repo").kind, "merge");
  assert.ok(HARD_VERDICTS.includes("MERGE_BLOCKED"));
});

test("negative: no check, a check that did not clear (every verdict but APPROVAL_READY), an unparsed PR", () => {
  assert.equal(verdictOf(null).reason, "MERGE_NOT_CHECKED");
  for (const v of ["COORDINATION_UNVERIFIED", "APPROVAL_BLOCKED", "UNKNOWN_PR", "EXCEPTION_NEEDS_LOG_CHECK", "INCOMPLETE", ""]) {
    const d = verdictOf(ready({ verdict: v, exit: v === "COORDINATION_UNVERIFIED" ? 4 : 3 })); assert.equal(d.allow, false, v); assert.equal(d.code, 2, v); assert.equal(d.reason, "MERGE_NOT_READY", v);
  }
  assert.equal(verdictOf(ready(), merge({ number: null })).reason, "MERGE_PR_UNPARSED");
  assert.equal(verdictOf(ready(), merge({ number: 1649 })).reason, "MERGE_NOT_CHECKED", "a receipt of another PR does not clear this one");
});

test("negative: the incident. The earlier READY is replaced by the later COORDINATION_UNVERIFIED, and the merge is refused (the last answer decides)", t => {
  const dir = mkdtempSync(join(tmpdir(), "merge-receipts-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeMergeReceipt(dir, ready());
  assert.equal(mergeDecision({ intent: merge(), receipts: readMergeReceipts(dir), branchesNow: BRANCHES, now: NOW }).allow, true, "the READY answer alone would have cleared it");
  writeMergeReceipt(dir, ready({ verdict: "COORDINATION_UNVERIFIED", exit: 4, at: at(0) }));
  const d = mergeDecision({ intent: merge(), receipts: readMergeReceipts(dir), branchesNow: BRANCHES, now: NOW });
  assert.equal(d.allow, false); assert.equal(d.reason, "MERGE_NOT_READY"); assert.match(d.message, /COORDINATION_UNVERIFIED/);
  writeMergeReceipt(dir, ready());   // a new check that clears it clears it again
  assert.equal(mergeDecision({ intent: merge(), receipts: readMergeReceipts(dir), branchesNow: BRANCHES, now: NOW }).allow, true);
});

test("negative: head. No sha in the merge, a short sha, a different head, and the head that moved after the check", () => {
  assert.equal(verdictOf(ready(), merge({ sha: null })).reason, "MERGE_NO_EXACT_HEAD");
  assert.equal(verdictOf(ready(), merge({ sha: HEAD.slice(0, 12) })).reason, "MERGE_HEAD_CHANGED", "an abbreviated sha is not the exact head");
  assert.equal(verdictOf(ready(), merge({ sha: "b".repeat(40) })).reason, "MERGE_HEAD_CHANGED");
  assert.equal(verdictOf(ready({ headFull: "c".repeat(40) })).reason, "MERGE_HEAD_CHANGED", "the receipt belongs to a different head than the one merged");
  assert.equal(verdictOf(ready({ headFull: null })).reason, "MERGE_HEAD_CHANGED", "a receipt without the full head clears nothing");
  assert.equal(verdictOf(ready(), merge({ sha: HEAD.toUpperCase() })).allow, true, "case does not matter");
});

test("negative: a stale export or a stale check (over 30 minutes), or an export with no time", () => {
  assert.equal(verdictOf(ready({ worklogAt: at(31) })).reason, "MERGE_STALE_EXPORT");
  assert.equal(verdictOf(ready({ worklogAt: null })).reason, "MERGE_STALE_EXPORT");
  assert.equal(verdictOf(ready({ worklogAt: "not a date" })).reason, "MERGE_STALE_EXPORT");
  assert.equal(verdictOf(ready({ at: at(31) })).reason, "MERGE_STALE_CHECK", "an old check on a fresh export");
  assert.equal(verdictOf(ready({ worklogAt: at(29), at: at(29) })).allow, true, "just inside the limit");
  assert.equal(verdictOf(ready(), merge(), { now: NOW + 26 * 6e4 }).reason, "MERGE_STALE_EXPORT", "time passing between the check and the merge ages the export");
});

test("negative: a new branch after the check (the case that actually happened), an unreadable branch list, and branches that only moved", () => {
  assert.equal(verdictOf(ready(), merge(), { branchesNow: [...BRANCHES, "codex/world337-spatial-acceptance-candidate"] }).reason, "MERGE_NEW_BRANCH");
  assert.match(verdictOf(ready(), merge(), { branchesNow: [...BRANCHES, "codex/new"] }).message, /codex\/new/);
  assert.equal(verdictOf(ready(), merge(), { branchesNow: null }).reason, "MERGE_BRANCHES_UNVERIFIED", "cannot read the branches now");
  assert.equal(verdictOf(ready({ branches: null })).reason, "MERGE_BRANCHES_UNVERIFIED", "could not read them at the check");
  assert.equal(verdictOf(ready(), merge(), { branchesNow: BRANCHES.slice(0, 2) }).allow, true, "a branch that disappeared (merged and deleted) is not new work");
  assert.equal(verdictOf(ready(), merge(), { branchesNow: [...BRANCHES] }).allow, true, "branches that only moved are known to the export");
});

test("positive: a READY check of the exact head, fresh, with no new branch, lets the merge through; decide() routes merges to the guard and ignores the report/enforce switch", () => {
  const ok = verdictOf(ready()); assert.equal(ok.allow, true); assert.equal(ok.code, 0); assert.equal(ok.verdict, "MERGE_CLEARED");
  for (const enforce of [true, false]) {
    const d = decide({ intent: merge(), board: null, task: null, now: NOW, enforce, receipts: { 1650: ready({ verdict: "APPROVAL_BLOCKED" }) }, branchesNow: BRANCHES });
    assert.equal(d.allow, false, `enforce=${enforce}`); assert.equal(d.code, 2, `enforce=${enforce}`); assert.equal(d.verdict, "MERGE_BLOCKED"); assert.ok(!d.report, "never downgraded to a report");
    assert.equal(decide({ intent: merge(), board: null, task: null, now: NOW, enforce, receipts: { 1650: ready() }, branchesNow: BRANCHES }).allow, true);
  }
  assert.equal(decide({ intent: { kind: "none" }, board: null, task: null, now: NOW }).allow, true, "everything that is not a merge is untouched");
});

test("end to end: the gate CLI writes the receipt on every --merge-check and the Claude hook blocks or clears the merge from it", t => {
  const dir = mkdtempSync(join(tmpdir(), "merge-e2e-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const sh = (cmd, args, cwd = dir) => execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const bare = join(dir, "origin.git"), work = join(dir, "work");
  sh("git", ["init", "-q", "--bare", "-b", "main", bare]); sh("git", ["init", "-q", "-b", "main", work]);
  sh("git", ["config", "user.email", "t@t"], work); sh("git", ["config", "user.name", "t"], work);
  writeFileSync(join(work, "a"), "1"); sh("git", ["add", "a"], work); sh("git", ["commit", "-qm", "1"], work);
  sh("git", ["remote", "add", "origin", bare], work); sh("git", ["push", "-q", "origin", "main"], work);
  const env = { ...process.env, CLOSURE_GATE_ENFORCE: "0" };   // report mode: the merge guard must still block
  const REQUIRED = ["legacy-production-lock"], green = REQUIRED.map(name => ({ name, conclusion: "success", completedAt: at(60) }));
  const prItem = { kind: "pr", number: 1650, label: "#1650", branch: "ccr-a", head: HEAD.slice(0, 12), headFull: HEAD, headTime: at(300), files: ["docs/x.md"], behind: 0, idleDays: 0, inMain: false, allPatchesInMain: false, absorbedPct: 0, checks: green, mergeable: "clean", dependsOn: [], body: "" };
  const claim = { id: "44444444-4444-4444-8444-444444444444", task_key: "MINE", from_actor: "CLAUDE", created_at: at(10), status: "BEFORE; IN_PROGRESS", had_claim: true, topic: "", what_we_did: "ענף ccr-a · #1650 · תחום: docs/x.md", open_threads: "" };
  const state = (o = {}) => { const f = join(dir, `state-${Math.random().toString(36).slice(2)}.json`); writeFileSync(f, JSON.stringify({ items: [prItem], rows: [claim], required: REQUIRED, mergedSupersedes: {}, worklogAt: new Date().toISOString(), branchNames: ["main"], ...o })); return f; };
  const check = f => spawnSync(process.execPath, [GATE, "--merge-check", "1650", "--head", HEAD, "--state", f], { cwd: work, encoding: "utf8", env });
  const hook = command => spawnSync(process.execPath, [HOOK, "claude-pretool"], { cwd: work, input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }), encoding: "utf8", env });
  const MERGE = `gh api -X PUT repos/o/r/pulls/1650/merge -f merge_method=merge -f sha=${HEAD}`;
  // (1) never checked
  let h = hook(MERGE); assert.equal(h.status, 2); assert.match(h.stderr, /MERGE_NOT_CHECKED/);
  // (2) a check that cannot be verified (empty export): COORDINATION_UNVERIFIED, exit 4, receipt written, merge blocked
  let c = check(state({ rows: [] })); assert.equal(c.status, 4, c.stdout); assert.match(c.stdout, /COORDINATION_UNVERIFIED/);
  assert.equal(readMergeReceipts(gateDirs(work).board)["1650"].verdict, "COORDINATION_UNVERIFIED");
  h = hook(MERGE); assert.equal(h.status, 2); assert.match(h.stderr, /MERGE_NOT_READY/);
  // (3) unknown PR
  c = spawnSync(process.execPath, [GATE, "--merge-check", "1650", "--head", HEAD, "--state", state({ items: [] })], { cwd: work, encoding: "utf8", env }); assert.equal(c.status, 1, c.stdout);
  assert.equal(readMergeReceipts(gateDirs(work).board)["1650"].verdict, "UNKNOWN_PR"); assert.equal(hook(MERGE).status, 2);
  // (4) a READY check clears exactly that head
  c = check(state()); assert.equal(c.status, 0, c.stdout); assert.match(c.stdout, /APPROVAL_READY/);
  const r = readMergeReceipts(gateDirs(work).board)["1650"]; assert.equal(r.verdict, "APPROVAL_READY"); assert.equal(r.headFull, HEAD); assert.deepEqual(r.branches, ["main"]);
  h = hook(MERGE); assert.equal(h.status, 0, h.stderr);
  assert.equal(hook(`gh api -X PUT repos/o/r/pulls/1650/merge -f sha=${"b".repeat(40)}`).status, 2, "another head");
  assert.equal(hook("gh api -X PUT repos/o/r/pulls/1650/merge -f merge_method=merge").status, 2, "no sha");
  assert.equal(hook(MERGE.replace("1650", "1651")).status, 2, "another PR");
  assert.equal(hook("gh api repos/o/r/pulls/1650 --jq .state").status, 0, "reading the PR is never stopped");
  // (5) a branch appears after the READY check: blocked until checked again
  sh("git", ["checkout", "-q", "-b", "codex/new-after-check"], work); sh("git", ["push", "-q", "origin", "codex/new-after-check"], work); sh("git", ["checkout", "-q", "main"], work);
  h = hook(MERGE); assert.equal(h.status, 2); assert.match(h.stderr, /MERGE_NEW_BRANCH/); assert.match(h.stderr, /codex\/new-after-check/);
  // (6) the same check run again with an export that knows the branch clears it
  c = check(state({ branchNames: undefined })); assert.equal(c.status, 0, c.stdout);
  assert.equal(hook(MERGE).status, 0);
  // (7) a stale export: the check itself refuses and the receipt says so
  c = check(state({ worklogAt: new Date(Date.now() - 45 * 6e4).toISOString() })); assert.notEqual(c.status, 0);
  h = hook(MERGE); assert.equal(h.status, 2); assert.match(h.stderr, /MERGE_NOT_READY/);
  assert.deepEqual(remoteBranchNames(work).sort(), ["codex/new-after-check", "main"]);
});

import { createHash } from "node:crypto";
import { packageProof, mapOnly, APPROVAL_STATUS, focusedWorklogQuery, verifyExport, exportDigest, EXPORT_META_KEY } from "../scripts/closure-gate-2029.mjs";

test("release decision requires paired contracts, live evidence, one current recorded quote and an unexpired decision", () => {
  const now = Date.now(), iso = offset => new Date(now+offset).toISOString();
  const id = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
  const identity = {manager:"GPT",session:"s1",scope:"job",team:"team_vtfWHZfKvdbob8gvynQb5N89",project:"prj_43q7k7QFAcWnin1tcBjce5xOi7Cq",rollback:"dpl_old"};
  const plan = {...identity,base:"a".repeat(40),steps:[{kind:"build"}],domains:[],rollbackOn:null,acceptance:"a".repeat(64)};
  const record = {plan,quote:"מאשר את החבילה",decision:"source",until:iso(60000)};
  const row = {id,status:APPROVAL_STATUS,created_at:iso(-1000),task_key:"job",from_actor:"GPT",
    what_we_did:"RELEASE_PACKAGE_V1 "+JSON.stringify(record)};
  const e = {worklogOk:true,exportMeta:{policyActive:true,at:iso(0)},mainFull:plan.base,freeze:{active:false},rows:[row]};
  const evidence = {...identity,approvalId:id,ownerVerified:true,decision:"source",main:plan.base,aliases:[],existingCandidates:0,
    digest:createHash("sha256").update(JSON.stringify(plan)).digest("hex"),next:{kind:"build"},completed:[],
    gates:{ownership:true,dependencies:true,ci:true,privacy:true,security:true,compatibility:true,recovery:true,
      platform:true,withinScope:true,noHold:true,notExecuted:true}};
  assert.ok(packageProof(e,id,evidence,now).ok);
  for (const patch of [{worklogOk:false},{exportMeta:{at:iso(0)}},{exportMeta:{policyActive:true,at:iso(-1800001)}},
    {freeze:{active:true}},{mainFull:"b".repeat(40)},{rows:[]},{rows:[row,row]},{rows:[{...row,status:"BEFORE"}]},
    {rows:[{...row,created_at:iso(-72*3600000)}]},{rows:[{...row,from_actor:"other"}]},
    {rows:[{...row,what_we_did:row.what_we_did.replace("מאשר","דוחה")}]}])
    assert.ok(!packageProof({...e,...patch},id,evidence,now).ok);
  assert.ok(!packageProof(e,id,evidence,now+60000).ok);
  for (const patch of [{ownerVerified:false},{decision:"wrong"},{digest:"wrong"},{approvalId:"wrong"}])
    assert.ok(!packageProof(e,id,{...evidence,...patch},now).ok);
  // Pin the independently reviewed values, not constants imported from the generator.
  const release = "683bc685d9422fb77cc56d05055658830b6a8da93e2975f356f5ef3ff306d143";
  const coordination = "552e126435fbdfe56b9121468b24d6ce70d6a07e094e4ce0ac0b87aa7c52f317";
  const sql = focusedWorklogQuery({keys:["job"],policy:true});
  assert.match(sql,/count\(\*\)=2 and count\(distinct rule_id\)=2 and bool_and\(coalesce/);
  assert.match(sql,/type='rule' and is_active/);
  assert.equal((sql.match(/rule_version=/g)||[]).length,2);
  for (const [id,version,hash] of [["deploy_on_request",7,release],["inter_agent_coordination_law",24,coordination]])
    assert.ok(sql.includes(`rule_id='${id}' and rule_version=${version} and encode(sha256(convert_to(description,'UTF8')),'hex')='${hash}'`));
  assert.doesNotMatch(focusedWorklogQuery({keys:["job"]}),/337-v7-v24|public\.nodes/);
  const tag = "337-v7-v24";
  const prefix = [tag,release,coordination,""].join(":");
  assert.ok(sql.includes(`'${prefix}' || d.digest`));
  const digest = exportDigest([row]);
  const marker = tag + ":" + createHash("sha256").update(prefix+digest).digest("hex");
  const meta = {task_key:EXPORT_META_KEY,status:"EXPORT_META",topic:"focused",from_actor:"GATE",created_at:iso(0),
    open_threads:'["job"]',what_we_did:`n=1;digest=${digest};mode=focused`,assignment_scope:marker};
  const pass = rows => {
    const checked = verifyExport(rows);
    return packageProof({...e,worklogOk:!!checked.rows,rows:checked.rows,exportMeta:checked.meta},id,evidence,now).ok;
  };
  assert.ok(pass([row,meta]));
  for (const scope of [null,"337-v6-v22","337-v6-v23",tag,marker+"x",marker.replace("v24","v25"),marker.replace("v7","v8")])
    assert.equal(pass([row,{...meta,assignment_scope:scope}]),false);
  for (const patch of [{topic:"other"},{from_actor:"GPT"},{status:"other"},{what_we_did:meta.what_we_did+";mode=other"}])
    assert.equal(pass([row,{...meta,...patch}]),false);
  assert.equal(pass([row]),false);
  assert.equal(pass([row,meta,meta]),false);
  const changed = {...row,topic:"different"};
  assert.equal(pass([changed,{...meta,what_we_did:`n=1;digest=${exportDigest([changed])};mode=focused`}]),false);
});

test("map ordering stops at any source, dependency, meaning or peer drift", () => {
  const file = "docs/site-action-map-2029.json";
  const me = {number:2,headFull:"a".repeat(40),files:[file,"a.js"]};
  const other = {number:1,headFull:"b".repeat(40),files:[file,"b.js"]};
  const order = {first:2,head:me.headFull,after:1,afterHead:other.headFull,generated:"a".repeat(64)};
  const context = {generated:order.generated,regenerated:true,imports:new Map(),surfaces:new Map([["a.js",new Set(["home"])]])};
  assert.ok(mapOnly(order,me,other,context));
  assert.ok(!mapOnly(order,me,other,{...context,regenerated:false}));
  assert.ok(!mapOnly(order,me,{...other,headFull:me.headFull},context));
  assert.ok(!mapOnly(order,me,{...other,files:me.files},context));
  assert.ok(!mapOnly(order,{...me,dependsOn:[1]},other,context));
  context.imports.set("a.js",new Set(["b.js"]));
  assert.ok(!mapOnly(order,me,other,context));
  context.imports.clear();
  context.surfaces.set("b.js",new Set(["home"]));
  assert.ok(!mapOnly(order,me,other,context));
});
