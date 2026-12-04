// Acceptance of the ownership lease (task family 337, 3.12.2026): scripts/lib/ownershipLease2029.mjs and its wiring into scopeGate.
// One case per situation ZURIEL named: taking a free scope, renewing by activity, release at handoff, safe expiry, a race, an old session that returns,
// a lost connection, work that was not saved, a widened scope, a shared dependency, and the one kind of conflict that must reach a person.
// With the lease OFF the gate must behave exactly as before; that is pinned too.
import test from "node:test";
import assert from "node:assert/strict";
import { activeClaims, overlaps, scopeGate, CLAIM_WINDOW_HOURS, CLAIM_RE, sessionOf } from "../scripts/closure-gate-2029.mjs";
import { LEASE_DEFAULTS, arbitrate, leasePolicy, leaseRow, leaseCall, leaseState, overlapStrength, revalidate, scopeExpansion, takeoverPlan, withLeases } from "../scripts/lib/ownershipLease2029.mjs";

const NOW = Date.parse("2026-12-04T12:00:00Z"), H = 36e5, M = 6e4;
const ago = ms => new Date(NOW - ms).toISOString();
const P = leasePolicy();
const ACT = { branches: {}, verified: "*" };   // a test that assumes the remote was checked; the CLI never sets "*" (leaseState has its own tests: gap 4)
let n = 0;
// A claim as activeClaims() produces it.
const claim = (over = {}) => ({ id: `id-${String(++n).padStart(4, "0")}`, ids: [], taskKey: "T", actor: "CLAUDE", session: "S1", at: ago(H), firstAt: ago(2 * H), paths: ["scripts/a.mjs"], branches: ["claude/t-a"], expired: false, ...over });
const withIds = c => ({ ...c, ids: c.ids.length ? c.ids : [c.id] });
const gate = (over = {}) => scopeGate({ scope: ["scripts/a.mjs"], taskKey: "NEW", actor: "CLAUDE", session: "S2", items: [], claims: [], worklogOk: true, now: NOW, lease: { activity: ACT, policy: P }, ...over });
const live = (over, activity = {}) => withIds(claim(over));

test("1 OFF: with no lease the gate is exactly what it was; a claim older than the 72h window is reported, never taken", () => {
  const old = withIds(claim({ at: ago(5 * H) }));                       // 5h silent: with the lease on this is a lapse; off it still blocks
  assert.equal(gate({ lease: null, claims: [old] }).verdict, "DECIDE_OR_FINISH_FIRST");
  const stale = withIds(claim({ at: ago((CLAIM_WINDOW_HOURS + 1) * H), expired: true }));
  const v = gate({ lease: null, claims: [stale] });
  assert.equal(v.verdict, "OPEN"); assert.ok(v.notes.some(x => /לא נחשב נטוש/.test(x)), "the old note, unchanged");
});

test("2 TAKE: a free scope is taken by the declaration itself, with no decision and no transfer", () => {
  const v = gate({ claims: [] });
  assert.equal(v.verdict, "OPEN"); assert.equal(v.exit, 0);
  const elsewhere = withIds(claim({ paths: ["docs/unrelated/"], at: ago(M) }));
  assert.equal(gate({ claims: [elsewhere] }).verdict, "OPEN", "another holder's live claim on other paths does not matter");
});

test("3 RENEW: any sign of life keeps the claim — a later log row, or a push to the branch it names; silence runs it out", () => {
  const silent = live({ at: ago(3 * H) });                                              // inside the 4h ttl
  assert.equal(leaseState(silent, { now: NOW, activity: ACT }).state, "ACTIVE");
  assert.equal(gate({ claims: [silent] }).verdict, "DECIDE_OR_FINISH_FIRST", "a live holder blocks the rival: wait or narrow, no one decides");
  const old = live({ at: ago(10 * H) });
  assert.equal(leaseState(old, { now: NOW, activity: ACT }).state, "LAPSED", "10h of silence");
  const pushed = leaseState(old, { now: NOW, activity: { branches: { "claude/t-a": ago(10 * M) } } });
  assert.equal(pushed.state, "ACTIVE"); assert.match(pushed.by, /^push:claude\/t-a$/, "the push renewed it");
  assert.equal(gate({ claims: [old], lease: { activity: { branches: { "claude/t-a": ago(10 * M) } }, policy: P } }).verdict, "DECIDE_OR_FINISH_FIRST", "a pushing holder keeps the scope");
  const grace = leaseState(live({ at: ago(4 * H + 10 * M) }), { now: NOW, activity: ACT });
  assert.equal(grace.state, "GRACE", "past ttl but inside grace: still blocks (a slow push, a reconnect)");
  assert.equal(leaseState(live({ at: ago(4 * H + 40 * M) }), { now: NOW, activity: ACT }).state, "LAPSED");
  assert.equal(leaseState(live({ at: ago(80 * H), branches: ["claude/t-a"] }), { now: NOW, activity: ACT, policy: leasePolicy({ ttlHours: 500, graceMinutes: 0 }) }).state, "LAPSED", "no hidden 72h cap and no borrowed 72h: even a typo of 500h is clamped to the 24h guard, so 80h of silence is lapsed");
  assert.equal(leasePolicy({ ttlHours: 500 }).ttlHours, 24); assert.equal(leasePolicy({ ttlHours: 0 }).ttlHours, 0.5);
});

test("4 RELEASE: an AFTER row of the holder ends the claim at once (handoff); a heartbeat row keeps it", () => {
  const row = (status, at) => ({ id: `r${++n}`, task_key: "T", from_actor: "CLAUDE", status, topic: "t", what_we_did: "session: S1\nתחום: scripts/a.mjs", assignment_scope: "scripts/a.mjs", created_at: at, first_at: ago(2 * H) });
  assert.equal(activeClaims([row("BEFORE; CLAIM; IN_PROGRESS", ago(H))], { now: NOW, activity: ACT }).length, 1);
  assert.equal(activeClaims([row("IN_PROGRESS; HEARTBEAT", ago(M))], { now: NOW, activity: ACT }).length, 1, "a renewal row is still a claim");
  assert.equal(activeClaims([row("BEFORE; CLAIM; IN_PROGRESS", ago(2 * H)), row("AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF", ago(M))], { now: NOW, activity: ACT }).length, 0, "released by handoff");
  // the rows the gate prints are in the shape the existing readers parse
  const sc = ["scripts/a.mjs"];
  assert.match(leaseRow("claim", { taskKey: "T", scope: sc, session: "S9" }).status, CLAIM_RE);
  assert.match(leaseRow("renew", { taskKey: "T", scope: sc, session: "S9" }).status, CLAIM_RE);
  assert.match(leaseRow("takeover", { taskKey: "T", scope: sc, session: "S9" }).status, CLAIM_RE);
  assert.match(leaseRow("release", { taskKey: "T", scope: sc }).status, /^AFTER_.*(SCOPE_RELEASED|OWNERSHIP_RELEASED)/);
  assert.equal(sessionOf({ what_we_did: leaseRow("claim", { taskKey: "T", scope: sc, session: "S9" }).what_we_did, topic: "" }), "S9");
  // no raw INSERT is ever instructed: the printed thing is the call of the narrow server function, with values quoted
  assert.match(leaseCall("claim", { taskKey: "T'x", scope: sc, branch: "b" }), /^select public\.closure_claim_scope\('T''x', array\['scripts\/a\.mjs'\]::text\[\], 'b', null, null\);$/);
  for (const k of ["claim", "renew", "release", "takeover"]) assert.doesNotMatch(leaseCall(k, { taskKey: "T", scope: sc, claimId: "x", lapsedId: "y" }), /insert\s+into/i);
});

test("5 SAFE EXPIRY: a lapse lets the scope be taken, but it closes nothing, approves nothing and deletes nothing", () => {
  const lapsed = live({ at: ago(10 * H) });
  const v = gate({ claims: [lapsed] });
  assert.equal(v.verdict, "TAKEOVER_OPEN"); assert.equal(v.exit, 0);
  const plan = v.takeovers[0].plan;
  assert.ok(plan.obligations.some(o => /להמשיך מהענף claude\/t-a/.test(o) && /לא לפתוח ענף מקביל/.test(o)), "the work continues on the holder's branch");
  assert.ok(plan.obligations.some(o => /אינה סגירת המשימה, אישור שחרור או מחיקת ענף/.test(o)), "the lapse is not a closure");
  assert.ok(v.notes.some(x => /פקעה/.test(x) && /לא נסגרה|אינה סגירת/.test(x) || /חובה/.test(x)));
  // a holder with an open PR that waits for a recorded approval is NOT taken over: moving its head would void the approval. This is one of the two cases that reach a person.
  const item = { kind: "pr", number: 7, branch: "claude/t-a", cls: "READY_FOR_APPROVAL", stage: "PR", label: "#7", files: [] };
  const e = gate({ claims: [lapsed], items: [item] });
  assert.equal(e.verdict, "ESCALATE_ZURIEL"); assert.equal(e.exit, 3);
  assert.match(e.notes.join(" "), /#7/);
});

test("6 RACE: two claims on one scope are decided by the log alone, the same for every reader, and a lapsed claim has no priority", () => {
  const same = ago(H);
  const a = withIds(claim({ id: "aaaa", firstAt: same, at: ago(M) })), b = withIds(claim({ id: "bbbb", taskKey: "U", firstAt: same, at: ago(M), session: "S3", branches: ["claude/u"] }));
  const wl = c => ({ ...c, lease: leaseState(c, { now: NOW, activity: ACT }) });
  const r1 = arbitrate([wl(a), wl(b)], "aaaa", overlaps), r2 = arbitrate([wl(b), wl(a)], "bbbb", overlaps);
  assert.equal(r1.verdict, "WON"); assert.equal(r2.verdict, "LOST_RACE", "equal first rows: the id decides, in either order");
  assert.equal(arbitrate([wl(b), wl(a)], "aaaa", overlaps).verdict, "WON", "the same answer for the same pair, whoever asks");
  const early = withIds(claim({ id: "zz", firstAt: ago(30 * H), at: ago(20 * H) })), late = withIds(claim({ id: "aa", taskKey: "U", firstAt: ago(H), at: ago(M), session: "S3", branches: [] }));
  assert.equal(arbitrate([wl(early), wl(late)], "aa", overlaps).verdict, "WON", "the older first row is lapsed: it does not outrank a live claim");
  assert.equal(arbitrate([wl(early), wl(late)], "zz", overlaps).verdict, "LAPSED");
  const lost = gate({ session: "S3", taskKey: "U", claimId: "bbbb", claims: [a, b].map(c => ({ ...c })) });
  assert.equal(lost.verdict, "LOST_CLAIM_RACE"); assert.equal(lost.exit, 3);
});

test("7 AN OLD SESSION RETURNS: its first row no longer wins; if the scope was taken meanwhile it must stop; if not, it renews", () => {
  const oldHolder = withIds(claim({ id: "old", firstAt: ago(30 * H), at: ago(10 * H) }));
  const taker = withIds(claim({ id: "new", taskKey: "U", session: "S2", firstAt: ago(2 * H), at: ago(M), branches: ["claude/t-a"] }));
  // off (today): the returning session's older first row beats the live holder — the hazard
  assert.equal(gate({ lease: null, taskKey: "T", session: "S1", claimId: "old", claims: [{ ...oldHolder }, { ...taker }] }).verdict, "OPEN", "today the returning session's older first row wins the race against the live taker: the hazard the lease removes");
  const back = gate({ taskKey: "T", session: "S1", claimId: "old", claims: [{ ...oldHolder }, { ...taker }] });
  assert.equal(back.verdict, "LEASE_TAKEN_OVER"); assert.equal(back.exit, 3);
  assert.match(back.notes.join(" "), /אסור לכתוב/);
  // nobody took it: the same session renews and goes on, on the same branch
  const alone = gate({ taskKey: "T", session: "S1", claimId: "old", claims: [{ ...oldHolder }] });
  assert.equal(alone.exit, 0, "free again: allowed, with a renewal");
  const claims = withLeases([oldHolder], { now: NOW, activity: ACT });
  assert.equal(revalidate({ claims, taskKey: "T", actor: "CLAUDE", session: "S1", overlaps }).verdict, "RENEW");
  assert.equal(revalidate({ claims: withLeases([live({ at: ago(M) })], { now: NOW, activity: ACT }), taskKey: "T", actor: "CLAUDE", session: "S1", overlaps }).verdict, "STILL_MINE");
  assert.equal(revalidate({ claims: [], taskKey: "T", actor: "CLAUDE", session: "S1", overlaps }).verdict, "NO_CLAIM");
  assert.equal(revalidate({ claims: [], taskKey: "T", actor: "CLAUDE", overlaps }).verdict, "IDENTITY_MISSING", "actor and task key are not an identity");
});

test("8 THE SAME TASK KEY after a lapse needs no manual transfer (the case that used to need ZURIEL)", () => {
  const lapsed = withIds(claim({ id: "prev", taskKey: "BRANCH_X", session: "S-old", firstAt: ago(30 * H), at: ago(12 * H) }));
  const off = gate({ lease: null, taskKey: "BRANCH_X", claims: [{ ...lapsed, expired: false }] });
  assert.equal(off.verdict, "DUPLICATE_OWNERSHIP", "a live-looking holder of the same key stops a newcomer");
  const v = gate({ taskKey: "BRANCH_X", strictOwnership: true, claims: [lapsed] });
  assert.equal(v.exit, 0); assert.equal(v.verdict, "TAKEOVER_OPEN");
  const live2 = withIds(claim({ id: "alive", taskKey: "BRANCH_X", session: "S-old", at: ago(M) }));
  assert.equal(gate({ taskKey: "BRANCH_X", strictOwnership: true, claims: [live2] }).verdict, "DUPLICATE_OWNERSHIP", "a live holder of the key is still protected");
});

test("9 CONNECTION LOST AND UNSAVED WORK: a push is the only heartbeat others can see; a returning holder is told to save before anything else", () => {
  const taken = withLeases([withIds(claim({ id: "h", at: ago(9 * H) })), withIds(claim({ id: "t", taskKey: "U", session: "S2", firstAt: ago(H), at: ago(M) }))], { now: NOW, activity: ACT });
  const v = revalidate({ claims: taken, claimId: "h", taskKey: "T", actor: "CLAUDE", session: "S1", head: "abcdef1234567890", overlaps, unpushed: 3, dirty: true, now: NOW });
  assert.equal(v.verdict, "TAKEN_OVER");
  assert.match(v.instructions.join("\n"), /3 קומיטים מקומיים שלא נדחפו/); assert.match(v.instructions.join("\n"), /שינויים לא שמורים/);
  assert.match(v.instructions.join("\n"), /אסור לכתוב/);
  // gap 5: unsaved work goes to a NEW rescue ref, never onto the branch of whoever holds the scope now, never forced; importing it is ZURIEL's decision
  assert.equal(v.rescue.ref, "rescue/t/s1-abcdef12-20261204"); assert.ok(v.rescue.commands.some(c => c.startsWith("git push origin") && c.includes(`refs/heads/${v.rescue.ref}`)));
  assert.ok(!v.rescue.commands.join("\n").includes("claude/t-a"), "the old holder's branch name is not a push target"); assert.ok(!/--force|-f\b/.test(v.rescue.commands.join(" ")));
  assert.match(v.instructions.join("\n"), /cherry-pick או מיזוג מענף ההצלה בלי אישור מפורש של ZURIEL/);
  assert.equal(revalidate({ claims: withLeases([withIds(claim({ id: "h2", at: ago(M) }))], { now: NOW, activity: ACT }), claimId: "h2", taskKey: "T", actor: "CLAUDE", overlaps, unpushed: 2 }).instructions.length, 1, "even a live holder is told about commits nobody can see");
});

test("10 SCOPE EXPANSION: only the added paths go through the gate; the rest stays under the old claim", () => {
  const covers = (d, r) => r === d || r.startsWith(d.replace(/\/$/, "") + "/");
  assert.deepEqual(scopeExpansion(["scripts/a.mjs", "docs/x/"], ["scripts/a.mjs", "docs/x/y.md", "scripts/b.mjs"], covers), ["scripts/b.mjs"]);
  const rival = withIds(claim({ id: "r", taskKey: "U", session: "S3", paths: ["scripts/b.mjs"], at: ago(M), branches: [] }));
  assert.equal(gate({ scope: ["scripts/a.mjs"], claims: [rival] }).verdict, "OPEN", "the original scope is untouched by a rival on the added path");
  assert.equal(gate({ scope: ["scripts/b.mjs"], claims: [rival] }).verdict, "DECIDE_OR_FINISH_FIRST", "the added path meets the live rival");
});

test("11 SHARED DEPENDENCY: an import edge alone opens with obligations (policy); a shared file still stops, and the policy can be switched off", () => {
  assert.equal(overlapStrength(["תלות ייבוא"]), "WEAK"); assert.equal(overlapStrength(["קבצים", "תלות ייבוא"]), "STRONG"); assert.equal(overlapStrength(["משמעות (אותו משטח)"]), "STRONG");
  const other = { label: "codex/els-x", cls: "AWAITING_DECISION", branch: "codex/els-x", files: ["lib/b.mjs"], kind: "branch" };
  const imports = new Map([["scripts/a.mjs", new Set(["lib/b.mjs"])]]);
  const proofs = new Map([["codex/els-x", { state: "PROVEN", obligations: [], reasons: [] }]]);
  assert.equal(gate({ items: [other], imports }).verdict, "DECIDE_OR_FINISH_FIRST", "no proof computed = information missing = the gate keeps blocking (overlap-proof-2029.test.mjs has the full matrix)");
  const weak = gate({ items: [other], imports, proofs });
  assert.equal(weak.verdict, "OPEN"); assert.match(weak.notes.join(" "), /תלות ייבוא בלבד/);
  assert.equal(gate({ items: [other], imports, proofs, lease: { activity: ACT, policy: leasePolicy({ weakOverlapOpens: false }) } }).verdict, "DECIDE_OR_FINISH_FIRST", "policy off: as before");
  assert.equal(gate({ items: [{ ...other, files: ["scripts/a.mjs"] }], imports, proofs }).verdict, "DECIDE_OR_FINISH_FIRST", "a file in common stops it, proof or not");
});

test("12 ESCALATION is only for what cannot be taken safely: two lapsed lines of work on the same files; never for age alone", () => {
  const a = withIds(claim({ id: "A", taskKey: "T1", paths: ["scripts/a.mjs"], at: ago(9 * H), branches: ["b1"] })), b = withIds(claim({ id: "B", taskKey: "T2", session: "S3", paths: ["scripts/a.mjs"], at: ago(9 * H), branches: ["b2"] }));
  const v = gate({ claims: [a, b] });
  assert.equal(v.verdict, "ESCALATE_ZURIEL"); assert.match(v.notes.join(" "), /נדרשת הכרעת מיזוג/);
  assert.equal(gate({ claims: [a] }).verdict, "TAKEOVER_OPEN", "one lapsed holder alone is simply taken over");
  assert.equal(takeoverPlan(a, { scope: ["scripts/a.mjs"], items: [], overlaps, otherLapsed: [a] }).allowed, true);
});

test("13 DEFAULTS are stated, small and overridable; nothing here changes without the switch", () => {
  assert.deepEqual(Object.keys(LEASE_DEFAULTS).sort(), ["continueQuietMinutes", "graceMinutes", "staleLogMinutes", "ttlHours", "weakOverlapOpens"]);
  assert.equal("hardCapHours" in LEASE_DEFAULTS, false, "the 72h is the law's exception validity and the old reader's reporting window: a lease borrows neither");
  assert.equal(leasePolicy({ ttlHours: 8, graceMinutes: undefined }).graceMinutes, LEASE_DEFAULTS.graceMinutes);
});
