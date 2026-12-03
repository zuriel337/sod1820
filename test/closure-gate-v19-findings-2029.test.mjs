// v19 findings handed over by the World session (2.12.2026), owned here with B1 (#1643):
//   1. a task's AFTER summary that merely names a branch must not outrank the row that PARKED that branch (owner resolution by the most recent claim OR park);
//   2. an approval that is valid for this PR and its exact head decides an overlap with ANOTHER PR when its recorded scope covers every shared file (never more).
import test from "node:test";
import assert from "node:assert/strict";
import { APPROVAL_STATUS, branchNamed, mergeCheck, ownerRecord, prGate, WORKLOG_QUERY, focusedWorklogQuery } from "../scripts/closure-gate-2029.mjs";

const BRANCH = "codex/heichal-one-tree-337";
const item = { branch: BRANCH, kind: "branch", number: null };
const quality = { id: "q1", task_key: "QUALITY_LADDER_337_20261201", from_actor: "CLAUDE", created_at: "2026-12-01 12:35:45+00", had_claim: true, status: "AFTER; DOC_APPENDED; READ_ONLY_PRODUCT",
  topic: "doc", what_we_did: `מפת 13 המשפחות (ענף ${BRANCH}) ממתינה לשילוב`, open_threads: "", assignment_scope: "QUALITY_LADDER_337_20261201" };
const park = { id: "p1", task_key: "HEICHAL_ONE_TREE_IMPLEMENTATION_337_20261130", from_actor: "GPT", created_at: "2026-12-02 11:16:16+00", had_claim: null, status: "PARKED; PRESERVED_FOR_ACCEPTANCE",
  topic: "השהיה", what_we_did: `ענף ${BRANCH} בראש 253c1fa9 נשמר כמסירת קבלה`, open_threads: "סיבה: מניעת כתיבה כפולה\nבעלים: Codex לקורא הציבורי\nתנאי חזרה: לאחר קבלת גרסת הקורא", assignment_scope: "337/WORLD/HEICHAL" };

test("owner: the recorded park (newer) outranks a finished task's AFTER summary that only names the branch, and carries its reason, owner and return condition", () => {
  const o = ownerRecord(item, [quality, park]);
  assert.equal(o.taskKey, park.task_key);
  assert.ok(o.parked && o.parked.reason && o.parked.owner && o.parked.returnWhen, "the park is read in full");
  assert.equal(ownerRecord(item, [park, quality]).taskKey, park.task_key, "row order does not matter");
});

test("owner: a live claim NEWER than the park still wins (the work resumed); an older claim does not hide a later park", () => {
  const resumed = { ...quality, id: "q2", task_key: "RESUME", created_at: "2026-12-02 13:00:00+00", status: "IN_PROGRESS; CLAIM", what_we_did: `המשך על ${BRANCH}` };
  assert.equal(ownerRecord(item, [park, resumed]).taskKey, "RESUME");
  assert.equal(ownerRecord(item, [resumed, { ...park, created_at: "2026-12-02 14:00:00+00" }]).taskKey, park.task_key);
  assert.equal(ownerRecord(item, [quality]).taskKey, quality.task_key, "with no park and no live claim a mention still decides, as before");
});

test("export: parked rows are rows of their own in both queries (the group's latest row may hide a park)", () => {
  assert.match(WORKLOG_QUERY, /where status ~ 'PARKED' and created_at > now\(\) - interval '30 days' and task_key is not null\n/);
  assert.match(focusedWorklogQuery({ keys: ["#1641"] }), /status ~ 'PARKED'/);
});

const FILES = ["docs/site-action-map-2029.json"];
const HEAD = "b466f8767992ff0c5c70b094a9f101bf3dc4cf29";
const NOW = Date.parse("2026-12-02T15:30:00Z");
const approvalRow = (scope, over = {}) => ({ id: "4693b328-db48-4a35-aeb5-623a9e04ecef", status: APPROVAL_STATUS, created_at: "2026-12-02T15:00:45Z",
  what_we_did: `ציטוט: ״הכרעת סדר השילוב: #1642 קודם ל־#1641. מאשר.״\nסוג: חריגה-בלתי-תלוי\nPR: #1642\nמשימה: WORLD\nראש: ${HEAD}\nתחום: ${scope}\nתוקף עד: 2026-12-02T21:00:43Z`, ...over });
const items = (extraFiles = []) => [
  { kind: "pr", number: 1642, cls: "READY_FOR_APPROVAL", head: HEAD.slice(0, 12), headFull: HEAD, headTime: "2026-12-02T14:50:00Z", files: [...FILES, "src/a.js"], body: "חריגה מאושרת: 4693b328-db48-4a35-aeb5-623a9e04ecef",
    owner: { taskKey: "WORLD", actor: "GPT", claim: true }, reasons: [] },
  { kind: "pr", number: 1641, cls: "IN_PROGRESS", head: "d5bdf7109", files: [...FILES, ...extraFiles], owner: { taskKey: "PERSONAL", actor: "CLAUDE", claim: true } },
];
const check = (approvals, its) => mergeCheck({ number: 1642, head: HEAD.slice(0, 12), items: its, claims: [], worklogOk: true, worklogAt: new Date(NOW).toISOString(), approvals, contains: () => false, now: NOW });

test("merge-check: a valid, exact-head approval whose scope covers the shared generated file decides the overlap with another PR (and says so)", () => {
  const r = check({ [approvalRow("x").id]: approvalRow(FILES.join(" ") + " src/a.js") }, items());
  assert.equal(r.verdict, "APPROVAL_READY", JSON.stringify(r.problems));
  assert.ok(r.notes.some(n => /חפיפה עם #1641 הוכרעה/.test(n)));
});

test("merge-check: it decides nothing it does not cover, nothing without a valid approval, and no head other than the exact one", () => {
  const more = check({ [approvalRow("x").id]: approvalRow(FILES.join(" ") + " src/a.js") }, items(["src/a.js"]));
  assert.equal(more.verdict, "APPROVAL_READY", "shared files src/a.js and the map are both covered here");
  const uncovered = check({ [approvalRow("x").id]: approvalRow(FILES.join(" ")) }, items(["src/a.js"]));
  assert.equal(uncovered.verdict, "APPROVAL_BLOCKED");
  assert.ok(uncovered.problems.some(p => /#1641/.test(p) || /אינו מכסה/.test(p)));
  assert.equal(check({}, items()).verdict, "APPROVAL_BLOCKED", "no recorded approval: the overlap stays");
  const stale = check({ [approvalRow("x").id]: approvalRow(FILES.join(" ") + " src/a.js", { what_we_did: approvalRow("x").what_we_did.replace(HEAD, "0".repeat(40)) }) }, items());
  assert.equal(stale.verdict, "APPROVAL_BLOCKED", "a new head needs a new approval");
});

test("prGate keeps the shared files of each overlap so an approval can be matched against them", () => {
  const its = items(); const g = prGate({ number: 1642, body: its[0].body, items: its.map(i => ({ ...i })), contains: () => false });
  assert.deepEqual(g.overlapDetail.map(d => [d.number, d.files]), [[1641, FILES]]);
});

test("owner: a branch is named as a whole name; a longer sibling's rows do not become the shorter branch's claims", () => {
  assert.equal(branchNamed("ענף ccr-x-b1-export", "ccr-x"), false);
  assert.equal(branchNamed("ענף ccr-x", "ccr-x"), true);
  assert.equal(branchNamed("הענף ccr-x. נשמר", "ccr-x"), true);
  assert.equal(branchNamed("ccr-x.y-z", "ccr-x"), false);
  assert.equal(branchNamed("ccr-x-b1 ו־ccr-x", "ccr-x"), true);
  const dev = { branch: "ccr-x", kind: "branch", number: null };
  const claimOnSibling = { id: "s1", task_key: "SIB", from_actor: "CLAUDE", created_at: "2026-12-02 17:00:00+00", had_claim: true, status: "IN_PROGRESS; CLAIM", topic: "t", what_we_did: "ענף ccr-x-b1-export", open_threads: "", assignment_scope: "" };
  const parkOfDev = { id: "p2", task_key: "PARK_X", from_actor: "CLAUDE", created_at: "2026-12-02 16:00:00+00", had_claim: null, status: "PARKED; OVERLAP", topic: "השהיה", what_we_did: "ccr-x\nסיבה: a\nבעלים: b\nתנאי חזרה: c", open_threads: "", assignment_scope: "" };
  assert.equal(ownerRecord(dev, [claimOnSibling, parkOfDev]).taskKey, "PARK_X");
});

test("owner: a park row that names an open PR only as the context of a branch it parked is not a statement about that PR", () => {
  const pr = { branch: "ccr-y", kind: "pr", number: 1640 };
  const claim = { id: "c1", task_key: "CLAIM_Y", from_actor: "CLAUDE", created_at: "2026-12-02 15:00:00+00", had_claim: true, status: "IN_PROGRESS; CLAIM", topic: "t", what_we_did: "PR #1640 ענף ccr-y", open_threads: "", assignment_scope: "" };
  const parkOther = { id: "p3", task_key: "PARK_Z", from_actor: "CLAUDE", created_at: "2026-12-02 16:00:00+00", had_claim: null, status: "PARKED; OVERLAP_DECISION_1640", topic: "השהיה", what_we_did: "claude/other\nסיבה: חפיפה ב־#1640\nבעלים: b\nתנאי חזרה: c", open_threads: "", assignment_scope: "" };
  assert.equal(ownerRecord(pr, [claim, parkOther]).taskKey, "CLAIM_Y");
  assert.equal(ownerRecord({ branch: "claude/other", kind: "branch", number: null }, [claim, parkOther]).taskKey, "PARK_Z");
});

test("owner: a park exported twice (aggregate of its group and the full row) is read from the full row", () => {
  const full = { id: "p9", task_key: "PARK_G", from_actor: "CLAUDE", created_at: "2026-12-02 17:00:00+00", had_claim: null, status: "PARKED; OVERLAP", topic: "השהיה", what_we_did: "ccr-q\nסיבה: חפיפה\nבעלים: CLAUDE\nתנאי חזרה: אחרי מיזוג", open_threads: "", assignment_scope: "" };
  const aggregate = { ...full, what_we_did: "paths: \nbranches: ccr-q\nprs: " };
  for (const rows of [[aggregate, full], [full, aggregate]]) { const o = ownerRecord({ branch: "ccr-q", kind: "branch", number: null }, rows); assert.ok(o.parked.reason && o.parked.returnWhen); }
});

test("owner: a branch named only inside a recorded approval's scope is not owned by that approval's task; real ownership is untouched", () => {
  const dev = { branch: "ccr-w", kind: "branch", number: null };
  const approval = { id: "a1", task_key: "OTHER_TASK", from_actor: "GPT", created_at: "2026-12-02 19:06:00+00", had_claim: null, status: APPROVAL_STATUS, topic: "אישור", what_we_did: "ציטוט: ...\nתחום: ccr-w src/a.js\nראש: abc", open_threads: "", assignment_scope: "" };
  assert.equal(ownerRecord(dev, [approval]), null, "an approval alone is no owner");
  const realClaim = { id: "c9", task_key: "REAL_OWNER", from_actor: "CLAUDE", created_at: "2026-12-02 12:00:00+00", had_claim: true, status: "IN_PROGRESS; BEFORE; CLAIM", topic: "בעלות", what_we_did: "ענף ccr-w", open_threads: "", assignment_scope: "" };
  assert.equal(ownerRecord(dev, [realClaim, approval]).taskKey, "REAL_OWNER", "a newer approval naming the branch does not take the ownership");
  assert.equal(ownerRecord(dev, [approval, realClaim]).taskKey, "REAL_OWNER");
  // an export aggregate of a group that held a claim keeps counting even when its latest row is an approval
  const aggregate = { ...approval, id: "g1", task_key: "OWN_GROUP", from_actor: "CLAUDE", had_claim: true, what_we_did: "paths: src/a.js\nbranches: ccr-w\nprs: #1700" };
  assert.equal(ownerRecord(dev, [aggregate]).taskKey, "OWN_GROUP");
});

test("export: approval rows never feed the aggregated paths, branches and PRs of their task group", () => {
  assert.match(WORKLOG_QUERY, /from r where status <> 'ZURIEL_APPROVAL_RECORDED'\),/);
  assert.match(focusedWorklogQuery({ keys: ["#1"], taskKey: "T" }), /from r where status <> 'ZURIEL_APPROVAL_RECORDED'\),/);
});

test("owner: a group's AFTER summary (it once held a claim) that names a PR never outranks a live claim on that PR; a real claim, newer or older, keeps deciding by time", () => {
  const pr = { branch: "ccr-m", kind: "pr", number: 1700 };
  const liveClaim = { id: "l1", task_key: "REAL_OWNER", from_actor: "CLAUDE", created_at: "2026-12-02 12:00:00+00", had_claim: true, status: "IN_PROGRESS; BEFORE; CLAIM", topic: "בעלות", what_we_did: "PR #1700 ענף ccr-m", open_threads: "", assignment_scope: "" };
  // the aggregate of another task's group: latest row is an AFTER summary that mentions the PR; the group held a claim earlier (had_claim true)
  const aggregate = { id: "g2", task_key: "OTHER_GROUP", from_actor: "GPT", created_at: "2026-12-02 21:13:00+00", had_claim: true, status: "AFTER_RELEASE_REVIEW; BRANCH_ONLY", topic: "סיכום", what_we_did: "paths: src/x.js\nbranches: \nprs: #1700", open_threads: "", assignment_scope: "" };
  assert.equal(ownerRecord(pr, [aggregate, liveClaim]).taskKey, "REAL_OWNER", "the newer AFTER aggregate does not take the PR");
  assert.equal(ownerRecord(pr, [liveClaim, aggregate]).taskKey, "REAL_OWNER", "row order does not matter");
  assert.equal(ownerRecord(pr, [aggregate]).taskKey, "OTHER_GROUP", "with no live claim the historical claimant still decides, as before");
  assert.equal(ownerRecord(pr, [aggregate]).claim, true);
  // ownership really moves with a NEWER live claim by another task
  const newerClaim = { ...liveClaim, id: "l2", task_key: "NEW_OWNER", from_actor: "GPT", created_at: "2026-12-02 15:00:00+00", what_we_did: "PR #1700 המשך" };
  assert.equal(ownerRecord(pr, [liveClaim, newerClaim, aggregate]).taskKey, "NEW_OWNER");
  // an older live claim is not hidden by a newer AFTER aggregate; a recorded park on a branch still competes with live claims by time
  const dev = { branch: "ccr-m", kind: "branch", number: null };
  const park = { id: "pk", task_key: "PARK_M", from_actor: "CLAUDE", created_at: "2026-12-02 14:00:00+00", had_claim: null, status: "PARKED; X", topic: "השהיה", what_we_did: "ccr-m\nסיבה: a\nבעלים: b\nתנאי חזרה: c", open_threads: "", assignment_scope: "" };
  assert.equal(ownerRecord(dev, [liveClaim, park, aggregate]).taskKey, "PARK_M", "the park (newer) beats the older live claim and the historical aggregate");
});

// 3.12.2026 (337): the export aggregate of a task carries the status of the task's LATEST row and lists every branch its rows named. When that latest row parks ANOTHER branch,
// the aggregate must not speak for this branch with no reason: the full park row that names it decides. Negative cases keep it exact.
const AGG_BRANCH = "gpt/canonical-contract-hierarchy-audit-20261123";
const aggItem = { branch: AGG_BRANCH, kind: "branch", number: null };
const fullPark = { id: "full", task_key: "PARKED_G22", from_actor: "CLAUDE", created_at: "2026-12-02 11:50:48+00", had_claim: null, status: "PARKED; CLEANUP_PACKAGE",
  topic: "השהיה", what_we_did: `ענפים: ${AGG_BRANCH}, gpt/other-a`, open_threads: "סיבה: ענפים שלא עודכנו, ללא PR\nבעלים: GPT\nתנאי חזרה: בקשת חידוש מ־ZURIEL", assignment_scope: "" };
const aggregate = { id: "agg", task_key: "PARKED_G22", from_actor: "CLAUDE", created_at: "2026-12-02 17:28:59+00", had_claim: false, status: "PARKED; OVERLAP_DECISION_1640",
  topic: "השהיה: claude/stats-package", what_we_did: `paths: .github/workflows/x.yml\nbranches: ${AGG_BRANCH} claude/stats-package\nprs: #1640`, open_threads: "חזרה אחרי מיזוג #1640", assignment_scope: "" };

test("park: a later aggregate that only lists the branch does not hide the full park row (reason, owner, return condition)", () => {
  for (const rows of [[fullPark, aggregate], [aggregate, fullPark]]) {
    const o = ownerRecord(aggItem, rows);
    assert.equal(o.id, "full"); assert.ok(o.parked.reason && o.parked.owner && o.parked.returnWhen);
  }
});

test("park: negative cases — no full row, an incomplete row, a live claim after the park, and a park of an open PR all keep their old meaning", () => {
  const none = ownerRecord(aggItem, [aggregate]); assert.equal(none.id, "agg"); assert.ok(!none.parked.reason, "an aggregate alone stays an incomplete park");
  const noReturn = { ...fullPark, open_threads: "סיבה: x\nבעלים: GPT" };
  assert.ok(!ownerRecord(aggItem, [noReturn, aggregate]).parked.returnWhen, "a full row without a return condition is not borrowed");
  const claim = { id: "c", task_key: "WORK", from_actor: "CLAUDE", created_at: "2026-12-03 09:00:00+00", had_claim: true, status: "IN_PROGRESS; CLAIM", topic: "עבודה", what_we_did: `ענף ${AGG_BRANCH}`, open_threads: "", assignment_scope: "" };
  const o = ownerRecord(aggItem, [fullPark, aggregate, claim]); assert.equal(o.id, "c", "a newer live claim decides, as before"); assert.ok(o.claim);
  const claimedAggregate = { ...aggregate, had_claim: true };
  assert.equal(ownerRecord(aggItem, [fullPark, claimedAggregate]).id, "agg", "an aggregate whose group holds a claim is not replaced");
  const pr = { kind: "pr", number: 1640, branch: "x" };
  assert.notEqual(ownerRecord(pr, [fullPark, { ...aggregate, what_we_did: "#1640" }])?.id, "full", "a park never decides for an open PR");
});

// 3.12.2026 (#1475): a PR that the owner PARKED stays parked when an older task group that once claimed it (and filed an AFTER summary naming it) is exported as a historical claimant.
const parkedPr = { id: "cf926ca4", task_key: "PARKED_337_20261202_1475", from_actor: "CLAUDE", created_at: "2026-12-02 11:50:48+00", had_claim: null, status: "PARKED; CLEANUP_PACKAGE_337_20261202", topic: "השהיה מתועדת: #1475 gpt/royal-one-design-contract-matrix-20261121", what_we_did: "#1475 gpt/royal-one-design-contract-matrix-20261121\nהחלטה: אושר.", open_threads: "סיבה: טיוטה ישנה\nבעלים: GPT (בעלים היסטורי; ZURIEL מכריע)\nתנאי חזרה: בקשת חידוש מ־ZURIEL", assignment_scope: "" };
const historicalGroup = { id: "9f8a6fe6", task_key: "HOME_SHARED_UPDATES_337", from_actor: "GPT", created_at: "2026-12-02 12:30:00+00", had_claim: true, status: "AFTER_SCOPE_RELEASED", topic: "מסירה", what_we_did: "שוחרר התחום.\nראה גם PR #1475", open_threads: "", assignment_scope: "" };
const pr1475 = { branch: "gpt/royal-one-design-contract-matrix-20261121", kind: "pr", number: 1475 };

test("owner: a PR's own recorded park outranks a historical claimant group that only names the PR", () => {
  for (const rows of [[parkedPr, historicalGroup], [historicalGroup, parkedPr]]) {
    const o = ownerRecord(pr1475, rows);
    assert.equal(o.taskKey, parkedPr.task_key);
    assert.ok(o.parked && o.parked.reason && o.parked.owner && o.parked.returnWhen);
  }
});

test("owner: a park whose subject is another PR does not park this one (the number only appears in its reason)", () => {
  const parkOther = { ...parkedPr, id: "po", task_key: "PARKED_X_1581", topic: "השהיה: #1581", what_we_did: "#1581 claude/other\nסיבה: חפיפה עם #1475", open_threads: "סיבה: חפיפה עם #1475\nבעלים: b\nתנאי חזרה: c" };
  assert.equal(ownerRecord(pr1475, [parkOther, historicalGroup]).taskKey, historicalGroup.task_key);
});

test("owner: a live claim newer than the PR's park wins (work resumed); an incomplete park is not recorded as parked", () => {
  const resumed = { id: "rs", task_key: "RESUME_1475", from_actor: "CLAUDE", created_at: "2026-12-03 09:00:00+00", had_claim: true, status: "IN_PROGRESS; CLAIM", topic: "חידוש", what_we_did: "#1475 חודש בהוראת ZURIEL", open_threads: "", assignment_scope: "" };
  assert.equal(ownerRecord(pr1475, [parkedPr, historicalGroup, resumed]).taskKey, "RESUME_1475");
  const incomplete = { ...parkedPr, open_threads: "סיבה: טיוטה ישנה" };
  const o = ownerRecord(pr1475, [incomplete, historicalGroup]);
  assert.equal(o.taskKey, incomplete.task_key);
  assert.ok(!(o.parked && o.parked.reason && o.parked.owner && o.parked.returnWhen && o.parked.returnWhen.length), "no return condition: not a complete park");
});
