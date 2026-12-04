// SESSION CONTINUITY (ZURIEL 4.12.2026): the session is temporary; the task, the contracts, the branch and the log are permanent. ZURIEL abandons a session after a day without a closing
// message and without releasing anything, so nothing here depends on a handoff. What is proven: an abandoned holder is recognised by silence (log AND git), the SAME actor continues from a new
// session after a short quiet window without waiting for the lease, another actor does not, the old session that comes back is refused, and missing information never opens anything.
import test from "node:test";
import assert from "node:assert/strict";
import { LEASE_DEFAULTS, continuation, continuationBrief, leasePolicy, QUIET_BOUNDS } from "../scripts/lib/ownershipLease2029.mjs";
import { applySerially, validateLogWrite } from "../scripts/lib/leaseLogWrite2029.mjs";
import { resolveItemFiles, resolveUnknownFiles, textNamesScope } from "../scripts/lib/fileResolution2029.mjs";
import { scopeGate, overlaps } from "../scripts/closure-gate-2029.mjs";

const NOW = Date.parse("2026-12-04T12:00:00Z"), H = 36e5, M = 6e4, ago = ms => new Date(NOW - ms).toISOString();
const claim = (o = {}) => ({ id: "aaaaaaaa-1", ids: ["aaaaaaaa-1"], taskKey: "T", actor: "CLAUDE", session: "old-sess", at: ago(90 * M), firstAt: ago(3 * H), paths: ["scripts/a.mjs"], branches: ["claude/t"], gen: 1, ...o });
const NEW = { actor: "CLAUDE", session: "new-sess" }, ACT = { logAgeMin: 2 };
const c = (cl, caller = NEW, activity = ACT) => continuation(cl, { caller, activity, now: NOW });

test("1 ABANDONED = PROVEN QUIET, never a declaration: the same actor continues after the quiet window, not before; the old session's own lease is a renewal", () => {
  assert.equal(c(claim({ at: ago(90 * M) })).verdict, "CONTINUE_NOW");
  assert.equal(c(claim({ at: ago(90 * M) })).kind, "continuation");
  const early = c(claim({ at: ago(20 * M) })); assert.equal(early.verdict, "STILL_ACTIVE"); assert.equal(early.allow, false); assert.ok(early.waitMin >= 39);
  assert.equal(c(claim({ at: ago(90 * M) }), { actor: "CLAUDE", session: "old-sess" }).verdict, "RENEW_OWN", "the old session itself renews; it does not 'continue' itself");
  assert.equal(c(claim({ at: ago(5 * H) })).verdict, "TAKEOVER_LAPSED", "past ttl + grace it is the ordinary takeover");
  assert.equal(c(claim({ at: ago(90 * M) }), { actor: "CLAUDE", session: "old-sess-2" }).verdict, "CONTINUE_NOW", "two sessions of one actor are two holders: a third one is a continuation too");
});
test("2 ANOTHER ACTOR NEVER SKIPS THE WAIT; missing information blocks: no identity, stale export, no branch, no time", () => {
  const g = c(claim({ at: ago(90 * M) }), { actor: "GPT", session: "sess-gpt-0001" }); assert.equal(g.verdict, "WAIT_FOR_LAPSE"); assert.equal(g.allow, false); assert.ok(g.waitMin > 150);
  assert.equal(c(claim(), { actor: "CLAUDE", session: null }).verdict, "IDENTITY_MISSING");
  assert.equal(c(claim(), NEW, { logAgeMin: 90 }).verdict, "STALE_LOG", "a stale export proves no silence");
  assert.equal(c(claim(), NEW, {}).verdict, "CONTINUE_NOW", "an export age that is not stated is the caller's to state: the SERVER re-proves silence from its own clock, this is only advice");
  assert.equal(c(claim({ branches: [] })).verdict, "REMOTE_UNVERIFIABLE");
  assert.equal(c(claim({ at: undefined })).verdict, "UNKNOWN");
});
test("3 THE WINDOW IS A GUARDED EXPERIMENT VALUE: inside 5-120 minutes, 60 by default, and it never reaches the lease itself", () => {
  assert.equal(LEASE_DEFAULTS.continueQuietMinutes, 60);
  assert.equal(leasePolicy({ continueQuietMinutes: 1 }).continueQuietMinutes, QUIET_BOUNDS.min); assert.equal(leasePolicy({ continueQuietMinutes: 9999 }).continueQuietMinutes, QUIET_BOUNDS.max);
  assert.ok(QUIET_BOUNDS.max * 60 < LEASE_DEFAULTS.ttlHours * 3600 / 2 * 2, "far below the lease");
  assert.equal(continuation(claim({ at: ago(90 * M) }), { caller: NEW, activity: ACT, now: NOW, policy: { continueQuietMinutes: 120 } }).verdict, "STILL_ACTIVE");
});

// the server path, modelled: the same refusals as closure_takeover_scope (proven on a local Postgres in run-local.sh)
const held = (o = {}) => ({ id: "L1", taskKey: "OLD", actor: "CLAUDE", session: "old-sess", gen: 1, paths: ["scripts/a.mjs"], branches: ["claude/old"], lastSignalAt: NOW - 90 * M, startedAt: NOW - 3 * H, supersededBy: null, released: false, ...o });
const tk = { kind: "takeover", taskKey: "OLD", leaseId: "L1", branch: "claude/old" };
test("4 SERVER CONTINUATION: same actor after the quiet window with git silent too = a row of kind continuation; a recent push, an unverifiable remote, a live holder, another actor are all refused", () => {
  const remote = { "claude/old": { exists: true, committedAt: NOW - 100 * M } };
  const ok = validateLogWrite(tk, { identity: NEW, log: [held()], remote, now: NOW }); assert.equal(ok.ok, true, JSON.stringify(ok)); assert.equal(ok.row.lease_kind, "continuation"); assert.equal(ok.row.generation, 2);
  assert.equal(validateLogWrite(tk, { identity: NEW, log: [held({ lastSignalAt: NOW - 90 * M })], remote: { "claude/old": { exists: true, committedAt: NOW - 5 * M } }, now: NOW }).refusal, "NOT_LAPSED", "pushed 5 minutes ago: not quiet in git");
  assert.equal(validateLogWrite(tk, { identity: NEW, log: [held()], remote: {}, now: NOW }).refusal, "REMOTE_UNVERIFIABLE", "missing information blocks");
  assert.equal(validateLogWrite(tk, { identity: NEW, log: [held({ lastSignalAt: NOW - 30 * M })], remote, now: NOW }).refusal, "NOT_LAPSED", "30 minutes: the old session is alive");
  assert.equal(validateLogWrite(tk, { identity: { actor: "GPT", session: "sess-gpt-0001" }, log: [held()], remote, now: NOW }).refusal, "NOT_LAPSED", "another actor waits for the lease");
  const lapsed = validateLogWrite(tk, { identity: { actor: "GPT", session: "sess-gpt-0001" }, log: [held({ lastSignalAt: NOW - 9 * H })], remote: { "claude/old": { exists: true, committedAt: NOW - 9 * H } }, now: NOW });
  assert.equal(lapsed.ok, true); assert.equal(lapsed.row.lease_kind, "takeover", "past the lease it is the ordinary takeover, whoever asks");
});
test("5 THE OLD SESSION THAT COMES BACK IS FENCED, and two continuations of one lease cannot both win; a renewal that arrives first wins the race and the continuation is then refused", () => {
  const remote = { "claude/old": { exists: true, committedAt: NOW - 100 * M } }, old = { actor: "CLAUDE", session: "old-sess" };
  const a = applySerially([{ req: tk, identity: NEW }, { req: { ...tk, taskKey: "OLD2" }, identity: { actor: "CLAUDE", session: "sess-third-0001" } }], [held()], { now: NOW, remote });
  assert.deepEqual(a.results.map(r => r.ok), [true, false]); assert.equal(a.results[1].refusal, "SUPERSEDED");
  const back = applySerially([{ req: { kind: "heartbeat", leaseId: "L1", branch: "claude/old" }, identity: old }], a.log, { now: NOW, remote });
  assert.equal(back.results[0].ok, false); assert.equal(back.results[0].refusal, "SUPERSEDED", "renew by the returning old session is refused");
  const race = applySerially([{ req: { kind: "heartbeat", leaseId: "L1", branch: "claude/old" }, identity: old }, { req: tk, identity: NEW }], [held()], { now: NOW, remote });
  assert.deepEqual(race.results.map(r => r.ok), [true, false]); assert.equal(race.results[1].refusal, "NOT_LAPSED", "the renewal made the holder alive again: no continuation");
});
test("6 THE BRIEF comes from durable things only (the last rows of the task, the branch, the scope, the open threads); nothing is asked of the old session", () => {
  const rows = [{ task_key: "T", created_at: ago(40 * M), topic: "337 · BEFORE · CLAIM · T · g1", what_we_did: "פתחתי את הענף\nשלב 1", open_threads: "להשלים בדיקות שליליות" }, { task_key: "T", created_at: ago(90 * M), topic: "337 · חידוש חכירה · T · g1", what_we_did: "דחיפה", open_threads: null }, { task_key: "OTHER", created_at: ago(M), topic: "x", what_we_did: "y" }];
  const b = continuationBrief({ claim: claim(), rows, now: NOW }); const t = b.lines.join("\n");
  assert.match(t, /משימה T/); assert.match(t, /claude\/t/); assert.match(t, /להשלים בדיקות שליליות/, "open threads come from the latest row that has them"); assert.doesNotMatch(t, /OTHER/);
  assert.ok(b.caveats.some(x => /לא נדחפה/.test(x)), "unpushed local work is named as not guaranteed");
  assert.match(continuationBrief({ claim: claim(), rows: [] }).lines.join("\n"), /git log/, "no open threads recorded: continue from the branch history");
});

// ---- the 101 items without a file list (git cannot answer on a shallow clone): resolved by GitHub, else judged per item; never a block on the whole scope, never an approval
test("7 FILES OF AN ITEM GIT COULD NOT READ: the PR files API; compare for a branch (identical/behind = already inside main); a cut list is not complete; an API failure is UNRESOLVED", () => {
  const pr = { kind: "pr", number: 7, label: "#7", historyUnavailable: true };
  const api = path => { if (/pulls\/7\/files/.test(path)) return [{ filename: "src/a.js" }, { filename: "src/b.js", previous_filename: "src/old.js" }]; if (/compare\/main\.\.\.gone/.test(path)) return { status: "behind", files: [] }; if (/compare\/main\.\.\.live/.test(path)) return { status: "ahead", ahead_by: 2, files: [{ filename: "x/y.js" }] }; if (/compare\/main\.\.\.huge/.test(path)) return { status: "diverged", ahead_by: 400, files: new Array(300).fill({ filename: "z.js" }) }; throw new Error("HTTP 502"); };
  assert.deepEqual(resolveItemFiles(pr, { api, repo: "r/r" }), { files: ["src/a.js", "src/b.js", "src/old.js"], basis: "pr-api", partial: false, why: null });
  assert.equal(resolveItemFiles({ kind: "branch", branch: "gone" }, { api, repo: "r/r" }).basis, "in-main-api");
  assert.deepEqual(resolveItemFiles({ kind: "branch", branch: "live" }, { api, repo: "r/r" }).files, ["x/y.js"]);
  const cut = resolveItemFiles({ kind: "branch", branch: "huge" }, { api, repo: "r/r" }); assert.equal(cut.basis, "unresolved"); assert.equal(cut.partial, true);
  assert.equal(resolveItemFiles({ kind: "branch", branch: "other" }, { api, repo: "r/r" }).basis, "unresolved", "an API failure resolves nothing and is not read as 'no files'");
  const r = resolveUnknownFiles([pr, { kind: "pr", number: 9, label: "#9", files: ["k.js"] }, { kind: "branch", label: "b", branch: "other", historyUnavailable: true }], { api, repo: "r/r" });
  assert.deepEqual(r.count, { git: 1, "pr-api": 1, "compare-api": 0, "in-main-api": 0, unresolved: 1 }); assert.deepEqual(r.unresolved, ["b"]);
});
const OPEN = { cls: "AWAITING_DECISION" };
test("8 AN UNRESOLVED ITEM IS JUDGED BY ITSELF: its own text naming my path blocks that item only; otherwise it is listed as not verified, neither blocking nor clear; the scope is not blocked as a whole", () => {
  const scope = ["scripts/lib/"], base = { scope, taskKey: "ME", actor: "CLAUDE", worklogOk: true, claims: [] };
  const mention = { ...OPEN, kind: "pr", label: "#1", title: "fix scripts/lib/x.mjs", body: "", branch: "z", files: [], filesBasis: "unresolved" };
  const silent = { ...OPEN, kind: "pr", label: "#2", title: "something", body: "no paths", branch: "y", files: [], filesBasis: "unresolved" };
  const v = scopeGate({ ...base, items: [mention, silent] });
  assert.equal(v.verdict, "DECIDE_OR_FINISH_FIRST"); assert.deepEqual(v.blocking.map(i => i.label), ["#1"]); assert.deepEqual(v.unverified, ["#2"]);
  assert.ok(v.notes.some(n => /ללא רשימת קבצים מאומתת/.test(n) && /#2/.test(n)));
  const w = scopeGate({ ...base, items: [silent] }); assert.equal(w.verdict, "OPEN", "one silent unresolved item does not block the scope"); assert.deepEqual(w.unverified, ["#2"]);
  assert.deepEqual(textNamesScope(mention, scope, overlaps), ["scripts/lib/x.mjs"]); assert.deepEqual(textNamesScope(silent, scope, overlaps), []);
});
import { quietHolders } from "../scripts/closure-gate-2029.mjs";
test("9 SESSION START names the quiet holders of the actor (information only), without anyone having declared an abandonment", () => {
  const q = quietHolders([claim({ taskKey: "A", at: ago(3 * H) }), claim({ taskKey: "B", at: ago(2 * M) }), claim({ taskKey: "C", actor: "GPT", at: ago(3 * H) })], { now: NOW, actor: "CLAUDE" });
  assert.deepEqual(q.map(x => x.taskKey), ["A"]); assert.equal(q[0].ageMin, 180);
});
test("7b FILE RESOLUTION IS BOUNDED AND CACHED BY SHA: a resolved head is never asked twice; beyond the call limit an item is UNRESOLVED (not clear); unresolved answers are not cached", () => {
  let n = 0; const store = {}; const cache = { get: k => store[k], set: (k, v) => { store[k] = v; } };
  const api = () => { n++; return [{ filename: "a.js" }]; };
  const mk = i => ({ kind: "pr", number: i, label: `#${i}`, headFull: `sha${i}`, historyUnavailable: true });
  const first = resolveUnknownFiles([mk(1), mk(2), mk(3)], { api, repo: "r/r", cache, maxCalls: 2 });
  assert.equal(n, 2); assert.deepEqual(first.unresolved, ["#3"]); assert.match(first.items[2].filesWhy, /מגבלת הקריאות/);
  const second = resolveUnknownFiles([mk(1), mk(2), mk(3)], { api, repo: "r/r", cache, maxCalls: 2 });
  assert.equal(n, 3, "only the third item asked; the first two came from the cache"); assert.equal(second.items[0].filesCached, true); assert.deepEqual(second.unresolved, []);
  const failing = resolveUnknownFiles([mk(9)], { api: () => { throw new Error("x"); }, repo: "r/r", cache }); assert.deepEqual(failing.unresolved, ["#9"]); assert.equal(store["pr:sha9"], undefined);
});
