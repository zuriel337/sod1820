// The six gaps ZURIEL asked to close BEFORE the ownership lease is activated (337, 4.12.2026), plus the report-mode experiment and the secure write path. The lease stays OFF by default.
//   1 atomic claim · 2 fresh ownership + lease id · 3 no borrowed 72h · 4 proven silence vs missing information · 5 unsaved work kept without overwriting · 6 release only on a FINAL handoff
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { activeClaims, overlaps, scopeGate, shadowReport, verifyBranches, leaseMode } from "../scripts/closure-gate-2029.mjs";
import { LEASE_DEFAULTS, freshOwnership, generationOf, handoffKind, leasePolicy, leaseRow, leaseState, releaseDecision, rescuePlan, takeoverOf, withLeases } from "../scripts/lib/ownershipLease2029.mjs";
import { AGENT_ACTORS, REFUSALS, WRITE_KINDS, applySerially, judgeLease, validateLogWrite } from "../scripts/lib/leaseLogWrite2029.mjs";
import { LEASE_EXPERIMENT_QUERY, summarizeShadow } from "../scripts/lib/leaseExperiment2029.mjs";

const NOW = Date.parse("2026-12-04T12:00:00Z"), H = 36e5, M = 6e4, ago = ms => new Date(NOW - ms).toISOString();
let n = 0;
const claim = (o = {}) => { const c = { id: `id-${++n}`, taskKey: "T", actor: "CLAUDE", session: "S1", at: ago(M), firstAt: ago(2 * H), paths: ["scripts/a.mjs"], branches: ["claude/t-a"], gen: 1, tookOver: null, expired: false, ...o }; return { ...c, ids: c.ids || [c.id] }; };
const ACT = { branches: {}, verified: "*", logAgeMin: 1 };
const lease = cs => withLeases(cs, { now: NOW, activity: ACT });

// ---------------------------------------------------------------- gap 1: atomic claim (model of the server path; identity comes from the token, never from the request)
const IDC = s => ({ actor: "CLAUDE", session: s }), IDG = s => ({ actor: "GPT", session: s });
const reqc = (o = {}) => ({ kind: "claim", taskKey: "A", scope: ["scripts/a.mjs"], branch: "claude/a", ...o });
const held = (o = {}) => ({ id: "L1", taskKey: "OLD", actor: "GPT", session: "sess-old-0001", gen: 1, paths: ["scripts/a.mjs"], branches: ["claude/old-a"], lastSignalAt: NOW - 9 * H, startedAt: NOW - 9 * H, supersededBy: null, released: false, ...o });
test("1 ATOMIC CLAIM (model of the RPC): requests are serialized; of two claims on overlapping paths exactly one is accepted, in either arrival order, and the loser is told who holds it", () => {
  const A = { req: reqc({ taskKey: "A" }), identity: IDC("sess-claude-01") }, B = { req: reqc({ taskKey: "B", branch: "gpt/b" }), identity: IDG("sess-gpt-0001") };
  for (const order of [[A, B], [B, A]]) {
    const { results } = applySerially(order, [], { now: NOW });
    assert.deepEqual(results.map(r => r.ok), [true, false]); assert.equal(results[1].refusal, "SCOPE_HELD"); assert.match(results[1].why, /מוחזק בידי/);
  }
  assert.deepEqual(applySerially([A, { ...B, req: reqc({ taskKey: "B", scope: ["docs/x/"], branch: "gpt/b" }) }], [], { now: NOW }).results.map(r => r.ok), [true, true], "disjoint scopes: both");
  assert.deepEqual(applySerially([{ ...A, req: reqc({ scope: ["src/pages/"] }) }, { ...B, req: reqc({ taskKey: "B", scope: ["src/pages/Home2029Page.jsx"], branch: "gpt/b" }) }], [], { now: NOW }).results.map(r => r.ok), [true, false], "a directory holds the files under it");
});
test("1b TWO SESSIONS OF ONE ACTOR ARE TWO HOLDERS: same task key, same actor, different session = SCOPE_HELD and NOT_HOLDER; the same session claiming twice is ALREADY_HELD", () => {
  const first = applySerially([{ req: reqc(), identity: IDC("sess-claude-01") }], [], { now: NOW });
  const L = first.log[0].id;
  assert.equal(validateLogWrite(reqc(), { identity: IDC("sess-claude-02"), log: first.log, now: NOW }).refusal, "SCOPE_HELD", "a second Claude session on the same task key is a second holder");
  assert.equal(validateLogWrite(reqc({ scope: ["scripts/b.mjs"] }), { identity: IDC("sess-claude-01"), log: first.log, now: NOW }).refusal, "ALREADY_HELD");
  for (const kind of ["heartbeat", "release"]) assert.equal(validateLogWrite({ kind, leaseId: L, branch: "claude/a" }, { identity: IDC("sess-claude-02"), log: first.log, now: NOW }).refusal, "NOT_HOLDER", `${kind} by another session`);
  assert.equal(judgeLease(L, IDC("sess-claude-02"), first.log, { now: NOW }).state, "NOT_HOLDER");
  assert.equal(judgeLease(L, IDG("sess-claude-01"), first.log, { now: NOW }).state, "NOT_HOLDER", "same session text, other actor");
  assert.equal(judgeLease(L, IDC("sess-claude-01"), first.log, { now: NOW }).state, "STILL_MINE");
  assert.equal(judgeLease(L, { actor: "CLAUDE", session: null }, first.log, { now: NOW }).state, "NOT_HOLDER", "no session identity is never the holder");
});

test("2 TAKEOVER through the same path: only of a lease the SERVER proves lapsed (log clock AND the remote answer); UNKNOWN is not lapsed; not my own; not while another live holder is there", () => {
  const log = [held()], remote = { "claude/old-a": { exists: true, committedAt: NOW - 9 * H } };
  const tk = { kind: "takeover", taskKey: "NEW", leaseId: "L1", branch: "claude/new" }, me = IDC("sess-taker-01");
  const ok = validateLogWrite(tk, { identity: me, log, remote, now: NOW }); assert.equal(ok.ok, true); assert.match(ok.row.topic, /· g2 ← L1/); assert.equal(ok.row.parent_assignment_id, "L1"); assert.deepEqual(ok.proof.map(p => p.branch), ["claude/old-a"]);
  assert.equal(validateLogWrite(tk, { identity: me, log: [held({ lastSignalAt: NOW - M })], remote, now: NOW }).refusal, "NOT_LAPSED", "alive in the log");
  assert.equal(validateLogWrite(tk, { identity: me, log, remote: { "claude/old-a": { exists: true, committedAt: NOW - H } }, now: NOW }).refusal, "NOT_LAPSED", "silent in the log, but the branch has a recent commit");
  assert.equal(validateLogWrite(tk, { identity: me, log, remote: {}, now: NOW }).refusal, "REMOTE_UNVERIFIABLE", "no answer from the remote: nothing opens");
  assert.equal(validateLogWrite(tk, { identity: me, log: [held({ branches: [] })], remote, now: NOW }).refusal, "REMOTE_UNVERIFIABLE", "a lease that names no branch cannot be proven silent in git");
  assert.equal(validateLogWrite({ ...tk, leaseId: "nope" }, { identity: me, log, remote, now: NOW }).refusal, "NO_LEASE");
  assert.equal(validateLogWrite(tk, { identity: me, log: [log[0], held({ id: "L2", taskKey: "X", session: "sess-x-000001", lastSignalAt: NOW - M })], remote, now: NOW }).refusal, "SCOPE_HELD");
  assert.equal(validateLogWrite({ ...tk, taskKey: "OLD" }, { identity: IDG("sess-old-0001"), log, remote, now: NOW }).refusal, "NOT_HOLDER", "a holder renews, it does not 'take over' itself");
  assert.equal(validateLogWrite({ ...tk, proof: { verified_branches: ["claude/old-a"] } }, { identity: me, log, remote, now: NOW }).refusal, "KIND_NOT_ALLOWED", "a caller-supplied proof is not accepted at all");
});
test("2b AFTER A TAKEOVER THE OLD HOLDER IS REFUSED: renew, release and claim; the second takeover of the same lease; a renewal racing the takeover cannot also win", () => {
  const remote = { "claude/old-a": { exists: true, committedAt: NOW - 9 * H } }, old = IDG("sess-old-0001"), me = IDC("sess-taker-01");
  const tk = { req: { kind: "takeover", taskKey: "NEW", leaseId: "L1", branch: "claude/new" }, identity: me }, rn = { req: { kind: "heartbeat", leaseId: "L1", branch: "claude/old-a" }, identity: old };
  const a = applySerially([tk, rn], [held()], { now: NOW, remote }); assert.deepEqual(a.results.map(r => r.ok), [true, false]); assert.equal(a.results[1].refusal, "SUPERSEDED");
  const b = applySerially([rn, tk], [held()], { now: NOW, remote }); assert.deepEqual(b.results.map(r => r.ok), [true, false]); assert.equal(b.results[1].refusal, "NOT_LAPSED", "renewal first: the lease is alive again, so the takeover is refused");
  const log = a.log; assert.equal(judgeLease("L1", old, log, { now: NOW }).state, "SUPERSEDED");
  assert.equal(validateLogWrite({ kind: "release", leaseId: "L1" }, { identity: old, log, now: NOW, finalHandoffs: [{ taskKey: "OLD", actor: "GPT", session: null, at: NOW }] }).refusal, "SUPERSEDED");
  assert.equal(validateLogWrite(reqc({ taskKey: "OLD", scope: ["scripts/a.mjs"] }), { identity: old, log, now: NOW }).refusal, "SCOPE_HELD", "the old session cannot claim the scope back");
  assert.equal(validateLogWrite({ kind: "takeover", taskKey: "N2", leaseId: "L1", branch: "claude/n2" }, { identity: IDC("sess-third-0001"), log, remote, now: NOW }).refusal, "SUPERSEDED");
  const lost = judgeLease("L9", IDC("sess-lost-a-01"), [held({ id: "L9", actor: "CLAUDE", session: "sess-lost-a-01", paths: ["src/lost/"] }), held({ id: "X", actor: "GPT", session: null, paths: ["src/lost/inner/"], lastSignalAt: NOW - M })], { now: NOW });
  assert.equal(lost.state, "LEASE_LOST", "lapsed and contested by another writer");
  assert.equal(validateLogWrite(reqc({ scope: ["src/old/"] }), { identity: IDC("sess-c-000001"), log: [held({ paths: ["src/old/"] })], now: NOW }).refusal, "SCOPE_LAPSED_USE_TAKEOVER", "a lapsed holder's scope is taken over with proof, never claimed around");
});

// ---------------------------------------------------------------- gap 2: fresh ownership + lease id
test("3 FRESH OWNERSHIP: no write from a stale or missing export, a missing claim, or a claim without a lease id; an old session cannot write after a transfer even if its own claim looks alive", () => {
  const base = { taskKey: "T", actor: "CLAUDE", session: "S1", overlaps, now: NOW };
  const mine = claim({ id: "m1" });
  assert.equal(freshOwnership({ ...base, claims: lease([mine]), exportAt: ago(31 * M) }).verdict, "STALE_LOG");
  assert.equal(freshOwnership({ ...base, claims: lease([mine]), exportAt: null }).exit, 4, "no export time = missing information, exit 4");
  assert.equal(freshOwnership({ ...base, claims: [], exportAt: ago(M) }).verdict, "NO_CLAIM");
  assert.equal(freshOwnership({ ...base, claims: lease([claim({ id: "legacy", gen: null })]), exportAt: ago(M) }).verdict, "LEASE_ID_UNVERIFIABLE");
  const ok = freshOwnership({ ...base, claims: lease([mine]), exportAt: ago(5 * M) }); assert.equal(ok.verdict, "STILL_MINE"); assert.equal(ok.generation, 1);
  // a later claim names mine as the one it took over: mine is 10 minutes old and ACTIVE, and still may not write
  const taker = claim({ id: "t1", taskKey: "U", session: "S2", gen: 2, tookOver: "m1", firstAt: ago(M) });
  const v = freshOwnership({ ...base, claims: lease([mine, taker]), exportAt: ago(M), head: "abcdef1234567", unpushed: 2 });
  assert.equal(v.verdict, "TAKEN_OVER"); assert.equal(v.why, "SUPERSEDED"); assert.ok(v.rescue.ref.startsWith("rescue/t/s1-abcdef12"));
});

test("4 THE LEASE ID rides in the topic the export already carries; legacy rows have none; activeClaims reads it", () => {
  const row = leaseRow("takeover", { taskKey: "NEW", lapsedClaim: { id: "0123456789abcdef", taskKey: "OLD", actor: "GPT", gen: 3 }, scope: ["scripts/a.mjs"], branch: "b", now: new Date(NOW) });
  assert.match(row.topic, /· g4 ← 01234567$/); assert.equal(generationOf(row.topic), 4); assert.equal(takeoverOf(row.topic), "01234567");
  assert.equal(generationOf(leaseRow("claim", { taskKey: "K", scope: ["scripts/a.mjs"], now: new Date(NOW) }).topic), 1);
  assert.equal(generationOf("337 · BEFORE · CLAIM · K"), null, "a legacy topic has no generation");
  const [c] = activeClaims([{ id: "r1", task_key: "NEW", from_actor: "CLAUDE", created_at: ago(M), first_at: ago(M), row_ids: ["r1"], status: "BEFORE; CLAIM; IN_PROGRESS; TAKEOVER", topic: row.topic, what_we_did: "paths: scripts/a.mjs\nbranches: b\nprs: ", assignment_scope: "scripts/a.mjs" }], { now: NOW });
  assert.equal(c.gen, 4); assert.equal(c.tookOver, "01234567");
});

// ---------------------------------------------------------------- gap 3: no borrowed 72h
test("5 NO BORROWED 72h: the lease has its own ttl + grace; no hard cap, no CLAIM_WINDOW_HOURS; a typo cannot exceed the 24h guard", () => {
  assert.equal(Object.keys(LEASE_DEFAULTS).some(k => /cap|window|72/i.test(k)), false);
  assert.deepEqual([leasePolicy({ ttlHours: 4 }).ttlHours, leasePolicy({ ttlHours: 1000 }).ttlHours, leasePolicy({ ttlHours: -3 }).ttlHours, leasePolicy({ ttlHours: "x" }).ttlHours], [4, 24, 0.5, 4]);
  assert.equal(leaseState(claim({ at: ago(30 * H) }), { now: NOW, activity: ACT }).state, "LAPSED");
  const src = readFileSync(new URL("../scripts/lib/ownershipLease2029.mjs", import.meta.url), "utf8");
  assert.equal(/hardCap|CLAIM_WINDOW_HOURS/.test(src.replace(/\/\/.*$/gm, "")), false, "no code path reads either constant");
});

// ---------------------------------------------------------------- gap 4: proven silence vs missing information
test("6 PROVEN SILENCE vs MISSING INFORMATION: a silent claim lapses only when the log is fresh and every named branch was checked against the remote; anything else is UNKNOWN and blocks", () => {
  const silent = claim({ at: ago(9 * H), branches: ["claude/x"] });
  const st = activity => leaseState(silent, { now: NOW, activity });
  assert.equal(st({ branches: {}, verified: ["claude/x"], logAgeMin: 2 }).state, "LAPSED", "verified, nothing newer");
  assert.equal(st({ branches: {}, absent: ["claude/x"], logAgeMin: 2 }).state, "LAPSED", "proven absent on the remote");
  const a = st({ branches: {}, logAgeMin: 2 }); assert.equal(a.state, "UNKNOWN"); assert.match(a.why, /לא אומת מול השרת/);
  assert.equal(st({ branches: {}, verified: ["claude/x"], logAgeMin: 90 }).state, "UNKNOWN", "stale export");
  assert.equal(st({ branches: {}, verified: ["claude/x"], logAgeMin: Infinity }).state, "UNKNOWN", "export time unknown");
  assert.equal(leaseState({ ...silent, at: "not a date", branches: [] }, { now: NOW, activity: ACT }).state, "UNKNOWN", "no usable time at all");
  assert.equal(st({ branches: { "claude/x": ago(5 * M) }, logAgeMin: 90 }).state, "ACTIVE", "a recent push proves life even if the export is stale");
  // in the gate: an UNKNOWN holder keeps the scope blocked and the note says what is missing; the lapsed one is taken
  const run = c => scopeGate({ scope: ["scripts/a.mjs"], taskKey: "NEW", actor: "CLAUDE", session: "S2", items: [], claims: [c], worklogOk: true, now: NOW, lease: { activity: { branches: {}, logAgeMin: 2 }, policy: leasePolicy() } });
  const blocked = run(silent); assert.equal(blocked.verdict, "DECIDE_OR_FINISH_FIRST"); assert.match(blocked.notes.join(" "), /מידע חסר, לא פקועה/);
  assert.equal(run({ ...silent, branches: [] }).verdict, "DECIDE_OR_FINISH_FIRST", "a claim that names no branch cannot be proven silent in git: UNKNOWN, and it blocks (v2: missing information never opens a scope)");
});

const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" } }).trim();
test("7 REAL REMOTE: a branch pushed after the local ref was fetched is seen (fetch), a deleted one is absent, an unreachable remote verifies nothing", () => {
  const root = mkdtempSync(join(tmpdir(), "lease-")), bare = join(root, "bare.git"), a = join(root, "a"), b = join(root, "b");
  git(root, "init", "-q", "--bare", "-b", "main", bare); git(root, "clone", "-q", bare, a); writeFileSync(join(a, "f"), "1"); git(a, "add", "."); git(a, "commit", "-qm", "1"); git(a, "push", "-q", "origin", "HEAD:main");
  git(a, "switch", "-qc", "claude/x"); git(a, "push", "-q", "origin", "claude/x"); git(root, "clone", "-q", bare, b);   // b has a (stale) remote-tracking ref for claude/x
  writeFileSync(join(a, "f"), "2"); git(a, "commit", "-qam", "2"); git(a, "push", "-q", "origin", "claude/x");        // a pushes AFTER b last fetched
  const v = verifyBranches(b, ["claude/x", "claude/gone"], { branches: { "claude/x": git(b, "log", "-1", "--format=%cI", "refs/remotes/origin/claude/x") } });
  assert.deepEqual(v.verified, ["claude/x"]); assert.deepEqual(v.absent, ["claude/gone"]); assert.equal(v.remoteOk, true);
  assert.equal(git(b, "rev-parse", "origin/claude/x"), git(a, "rev-parse", "HEAD"), "the stale local ref was brought up to the remote tip");
  git(b, "remote", "set-url", "origin", join(root, "missing.git"));
  const dead = verifyBranches(b, ["claude/x"], { branches: {} }); assert.equal(dead.remoteOk, false); assert.deepEqual(dead.verified, []);
  assert.equal(leaseState(claim({ at: ago(9 * H), branches: ["claude/x"] }), { now: NOW, activity: { ...dead, logAgeMin: 1 } }).state, "UNKNOWN", "cannot reach the remote = cannot prove silence");
});

// ---------------------------------------------------------------- gap 5: unsaved work
test("8 UNSAVED WORK is saved on a NEW rescue ref: never the new holder's branch, never forced, never rebased, and importing it is ZURIEL's decision", () => {
  const dirty = rescuePlan({ taskKey: "BRANCH CLOSURE/337", session: "S 1", head: "ABCDEF1234567890", dirty: true, unpushed: 2, now: NOW });
  assert.equal(dirty.ref, "rescue/branch-closure-337/s-1-abcdef12-20261204");
  assert.ok(dirty.commands[0].startsWith("git switch -c rescue/") && dirty.commands.at(-1).startsWith("git push origin HEAD:refs/heads/rescue/"));
  const clean = rescuePlan({ taskKey: "T", session: "S1", head: "abcdef1234", unpushed: 1, now: NOW });
  assert.equal(clean.commands.at(-1), `git push origin ${clean.ref}:refs/heads/${clean.ref}`);
  for (const p of [dirty, clean]) { assert.ok(p.commands.every(c => !/^git (merge|cherry-pick|rebase|reset|checkout \S+ --|stash pop)/.test(c) && !/--force|\s-f\s/.test(c)), "no destructive or importing command"); assert.match(p.rules.join(" "), /אין --force/); assert.match(p.rules.join(" "), /אישור מפורש של ZURIEL/); }
  assert.equal(rescuePlan({ taskKey: "T", session: "S1", head: "abcdef1234", now: NOW }).needed, false, "nothing unsaved: nothing to rescue");
});

// ---------------------------------------------------------------- gap 6: release only on FINAL handoff
test("9 RELEASE ONLY ON A PROPER FINAL HANDOFF: an interim or unlabelled handoff renews; a FINAL one with a valid block, no open contract, nothing unsaved releases", () => {
  assert.deepEqual(["מסירה סופית", "סוג מסירה: סופית", "FINAL_HANDOFF", "מסירת ביניים", "סוג מסירה: ביניים", "תוכן אחר", "מסירה סופית ומסירת ביניים"].map(handoffKind), ["FINAL", "FINAL", "FINAL", "INTERIM", "INTERIM", "UNSPECIFIED", "INTERIM"]);
  const fin = { text: "מסירה סופית", afterVerdict: "OK" };
  assert.deepEqual([releaseDecision(fin).release, releaseDecision(fin).row], [true, "release"]);
  for (const [why, over] of [["interim", { text: "מסירת ביניים" }], ["unlabelled", { text: "סיכום" }], ["block not OK", { afterVerdict: "INCOMPLETE" }], ["open contract", { openContracts: 1 }], ["unpushed", { unpushed: 2 }], ["dirty tree", { dirty: true }]]) {
    const r = releaseDecision({ ...fin, ...over }); assert.equal(r.release, false, why); assert.equal(r.row, "renew", why); assert.ok(r.blockers.length, why);
  }
  const mine = { id: "m", taskKey: "T", actor: "CLAUDE", session: "sess-claude-01", paths: ["scripts/a.mjs"], branches: ["claude/a"], lastSignalAt: NOW - H, startedAt: NOW - 2 * H, supersededBy: null, released: false };
  assert.equal(validateLogWrite({ kind: "release", leaseId: "m" }, { identity: IDC("sess-claude-01"), log: [mine], now: NOW }).refusal, "FINAL_HANDOFF_REQUIRED", "the write path refuses a release with no final handoff in the log");
  assert.equal(validateLogWrite({ kind: "release", leaseId: "m" }, { identity: IDC("sess-claude-01"), log: [mine], now: NOW, finalHandoffs: [{ taskKey: "T", actor: "CLAUDE", session: "sess-claude-02", at: NOW }] }).refusal, "FINAL_HANDOFF_REQUIRED", "another session's final handoff is not mine");
  assert.equal(validateLogWrite({ kind: "release", leaseId: "m" }, { identity: IDC("sess-claude-01"), log: [mine], now: NOW, finalHandoffs: [{ taskKey: "T", actor: "CLAUDE", session: "sess-claude-01", at: NOW - 3 * H }] }).refusal, "FINAL_HANDOFF_REQUIRED", "a handoff from before the lease began is not this tenure's");
  assert.equal(validateLogWrite({ kind: "release", leaseId: "m" }, { identity: IDC("sess-claude-01"), log: [mine], now: NOW, finalHandoffs: [{ taskKey: "T", actor: "CLAUDE", session: null, at: NOW - M }] }).ok, true, "a final handoff row of this holder, in the log, after the lease began");
});

// ---------------------------------------------------------------- secure write path
test("10 SECURE WRITE PATH (contract of the proposed RPC): four kinds only, status not a parameter, identity from the token only, no ZURIEL, no approval shape, no freeze key, only the holder renews or releases", () => {
  const me = IDC("sess-claude-01"), run = (o, ctx = {}) => validateLogWrite(reqc(o), { identity: me, log: [], now: NOW, ...ctx });
  const ok = run(); assert.equal(ok.ok, true); assert.equal(ok.row.status, WRITE_KINDS.claim); assert.equal(ok.row.to_actor, "ZURIEL"); assert.equal(ok.row.from_actor, "CLAUDE"); assert.equal(ok.row.dispatch_session_id, "sess-claude-01");
  const bad = (o, code, ctx) => { const r = run(o, ctx); assert.equal(r.ok, false, JSON.stringify(o)); assert.equal(r.refusal, code, JSON.stringify(o)); };
  bad({ kind: "approve" }, "KIND_NOT_ALLOWED"); bad({ status: "ZURIEL_APPROVAL_RECORDED" }, "KIND_NOT_ALLOWED"); bad({ status: "AFTER_DONE" }, "KIND_NOT_ALLOWED");
  for (const k of ["actor", "session", "generation", "proof", "activity", "to_actor", "from_actor"]) bad({ [k]: "x" }, "KIND_NOT_ALLOWED");     // identity, generation, proof and activity are never request fields
  for (const [identity, code] of [[null, "IDENTITY_UNVERIFIED"], [{}, "IDENTITY_UNVERIFIED"], [{ actor: "CLAUDE" }, "IDENTITY_UNVERIFIED"], [{ actor: "CLAUDE", session: "short" }, "IDENTITY_UNVERIFIED"], [{ actor: "ZURIEL", session: "sess-claude-01" }, "ACTOR_NOT_ALLOWED"], [{ actor: "claude", session: "sess-claude-01" }, "ACTOR_NOT_ALLOWED"], [{ actor: "CODEX", session: "sess-claude-01" }, "ACTOR_NOT_ALLOWED"]])
    assert.equal(validateLogWrite(reqc(), { identity, log: [], now: NOW }).refusal, code, JSON.stringify(identity));
  bad({ taskKey: "CLOSURE_GATE_FREEZE_337_20261201" }, "FREEZE_KEY");
  bad({ note: "ZURIEL_APPROVAL_RECORDED" }, "APPROVAL_SHAPE"); bad({ note: "ציטוט: תעלה\nסוג: מיזוג" }, "APPROVAL_SHAPE"); bad({ note: "אישור מפורש של ZURIEL למיזוג" }, "APPROVAL_SHAPE"); bad({ branch: "claude/x" , note: "ZURIEL approved the merge" }, "APPROVAL_SHAPE");
  bad({ scope: [] }, "BAD_SCOPE"); bad({ scope: ["../etc/passwd"] }, "BAD_SCOPE"); bad({ scope: ["/etc/passwd"] }, "BAD_SCOPE"); bad({ scope: Array.from({ length: 51 }, (_, i) => `src/f${i}.js`) }, "BAD_SCOPE");
  bad({ branch: null }, "BAD_BRANCH"); bad({ branch: "main" }, "BAD_BRANCH"); bad({ branch: "claude/x; drop table work_log" }, "BAD_BRANCH");
  bad({ note: "x".repeat(2001) }, "TOO_LARGE");
  const theirs = [{ id: "p", taskKey: "OTHER", actor: "GPT", session: "sess-gpt-0001", paths: ["scripts/a.mjs"], branches: ["gpt/o"], lastSignalAt: NOW - M, startedAt: NOW - H, supersededBy: null, released: false }];
  bad({ kind: "heartbeat", leaseId: "p" }, "NOT_HOLDER", { log: theirs }); bad({ kind: "release", leaseId: "p" }, "NOT_HOLDER", { log: theirs }); bad({ kind: "heartbeat", leaseId: "zzz" }, "NO_LEASE", { log: theirs });
  const asGpt = { identity: IDG("sess-gpt-0001"), log: theirs, now: NOW };
  assert.equal(validateLogWrite({ kind: "heartbeat", leaseId: "p", branch: "gpt/o" }, asGpt).ok, true, "the holder renews its own");
  assert.equal(validateLogWrite({ kind: "release", leaseId: "p" }, { ...asGpt, finalHandoffs: [{ taskKey: "OTHER", actor: "GPT", session: null, at: NOW }] }).ok, true);
  assert.equal(validateLogWrite({ kind: "heartbeat", leaseId: "p", branch: "gpt/o" }, { ...asGpt, log: [{ ...theirs[0], released: true }] }).refusal, "RELEASED");
  assert.deepEqual(Object.values(WRITE_KINDS).sort(), ["AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF", "BEFORE; CLAIM; IN_PROGRESS", "BEFORE; CLAIM; IN_PROGRESS; TAKEOVER", "IN_PROGRESS; HEARTBEAT"]);
  assert.equal(AGENT_ACTORS.includes("ZURIEL"), false);
  assert.ok(REFUSALS.length >= 19);
});

// ---------------------------------------------------------------- experiment
test("11 REPORT-MODE EXPERIMENT: shadow mode changes no verdict, keeps one local line per decision, and the summary says how often the lease WOULD have changed it", () => {
  const dir = mkdtempSync(join(tmpdir(), "shadow-")); git(dir, "init", "-q");
  assert.equal(leaseMode(dir, { CLOSURE_GATE_LEASE: "shadow" }), "shadow"); assert.equal(leaseMode(dir, { CLOSURE_GATE_LEASE: "1" }), "on"); assert.equal(leaseMode(dir, {}), "off");
  git(dir, "config", "closure-gate.lease", "shadow"); assert.equal(leaseMode(dir, { CLOSURE_GATE_LEASE: undefined }), "shadow", "the git switch");
  const old = claim({ at: ago(9 * H) }), gateWith = lz => scopeGate({ scope: ["scripts/a.mjs"], taskKey: "N", actor: "CLAUDE", session: "S2", items: [], claims: [old], worklogOk: true, now: NOW, lease: lz });
  const actual = gateWith(null), shadow = gateWith({ activity: { branches: {}, logAgeMin: 1, verified: ["claude/t-a"] }, policy: leasePolicy() });
  assert.equal(actual.verdict, "DECIDE_OR_FINISH_FIRST"); assert.equal(shadow.verdict, "TAKEOVER_OPEN");
  const rec = shadowReport(dir, actual, shadow, { task: "N", scope: ["scripts/a.mjs"], policy: leasePolicy() });
  assert.equal(rec.differs, true); assert.equal(actual.verdict, "DECIDE_OR_FINISH_FIRST", "the decision in force is untouched");
  const gdir = join(git(dir, "rev-parse", "--git-common-dir").replace(/^\.git$/, join(dir, ".git")), "closure-gate");
  const lines = readFileSync(join(gdir, "lease-shadow.jsonl"), "utf8").trim().split("\n");
  const s = summarizeShadow(lines); assert.deepEqual([s.decisions, s.differs, s.byChange["DECIDE_OR_FINISH_FIRST→TAKEOVER_OPEN"], s.settings[0]], [1, 1, 1, "4h+30m"]);
  assert.match(LEASE_EXPERIMENT_QUERY, /^-- READ ONLY/); assert.ok(!/\b(insert|update|delete|drop|alter|create)\b/i.test(LEASE_EXPERIMENT_QUERY.replace(/--.*$/gm, "")), "the measurement query only reads");
});

// ---------------------------------------------------------------- 4.12 review: identity is the SESSION, silence is proven, missing information blocks
test("12 TWO SESSIONS OF CLAUDE ARE TWO HOLDERS in the client too: no identity without a claim id or a session; a claim of another session is NOT_MINE; a no-branch claim is never proven silent", async () => {
  const { findMine } = await import("../scripts/lib/ownershipLease2029.mjs");
  const a = claim({ id: "ca", session: "SA", paths: ["scripts/a.mjs"] }), b = claim({ id: "cb", session: "SB", paths: ["scripts/b.mjs"] }), claims = lease([a, b]);
  const who = o => findMine(claims, { taskKey: "T", actor: "CLAUDE", ...o });
  assert.equal(who({}).problem.verdict, "IDENTITY_MISSING", "actor + task key is not an identity");
  assert.equal(who({ session: "SA" }).mine.id, "ca"); assert.equal(who({ session: "SB" }).mine.id, "cb"); assert.equal(who({ session: "SC" }).problem.verdict, "NO_CLAIM");
  assert.equal(who({ claimId: "ca", session: "SB" }).problem.verdict, "NOT_MINE", "naming another session's claim does not make it mine");
  assert.equal(who({ claimId: "ca" }).mine.id, "ca", "the claim id alone is an identity");
  const ctx = { claims, taskKey: "T", actor: "CLAUDE", overlaps, exportAt: ago(M), now: NOW };
  assert.equal(freshOwnership({ ...ctx }).verdict, "IDENTITY_MISSING"); assert.equal(freshOwnership({ ...ctx, session: "SA" }).verdict, "STILL_MINE");
  assert.equal(freshOwnership({ ...ctx, session: "SA", claimId: "cb" }).verdict, "NOT_MINE");
  const silentNoBranch = claim({ at: ago(9 * H), branches: [] });
  const st = leaseState(silentNoBranch, { now: NOW, activity: ACT }); assert.equal(st.state, "UNKNOWN"); assert.match(st.why, /אינה נוקבת בענף/);
});
