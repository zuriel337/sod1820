import test from "node:test";
import assert from "node:assert/strict";
import { OWNERSHIP_DECLARED_FROM, WORKLOG_QUERY, grantsOwnership, ownerRecord, scopeGate } from "../scripts/closure-gate-2029.mjs";

const BRANCH = "codex/337-royal", item = { kind: "pr", number: 1765, branch: BRANCH };
const after = "2027-01-05 10:00:00+00", before = "2026-12-22 10:00:00+00";
const row = (what_we_did, extra = {}) => ({ id: "r", task_key: "OTHER", from_actor: "CLAUDE", created_at: after, had_claim: true, status: "BEFORE; IN_PROGRESS", topic: "", what_we_did, open_threads: "", assignment_scope: "", ...extra });
const real = row(`ענף ${BRANCH} בראש abc`, { task_key: "REAL", from_actor: "GPT", created_at: before });

const CASES = {
  "אזכור": [`מוזכר גם #1765 ו־${BRANCH}`, "PR #1765 המשך", `ה־PR של המועמד הוא #1765`],
  "ביקורת": [`ביקורת עומק על ענף ${BRANCH}`, `סקירה: ענף ${BRANCH}`, `review of branch ${BRANCH}`, `קריאה בלבד: ענף ${BRANCH}`],
  "תלות": [`תלוי בענף ${BRANCH}`, `ממתין ל־#1765`, `אחרי מיזוג ענף ${BRANCH}`, `blocked by #1765`],
  "הסתייגות": [`לא נוגעים בקבצי #1765`, `ענף ${BRANCH} אינו בבעלותי`, `אין העברת בעלות על ${BRANCH}`, `do not touch branch ${BRANCH}`],
};
for (const [name, lines] of Object.entries(CASES)) {
  test(`${name}: a claiming row never becomes the owner through it, in either regime`, () => {
    for (const line of lines) for (const at of [before, after]) {
      const mention = row(line, { created_at: at });
      // Older rows: a plain mention keeps its earlier meaning; every other case is excluded there too.
      // The one thing older rows keep: a branch NAME, or "PR #N", stated plainly in a claiming row.
      if (name === "אזכור" && at === before && (line.includes(BRANCH) || line.startsWith("PR #"))) continue;
      assert.equal(grantsOwnership(mention, item), false, `${at.slice(0, 4)} ${line}`);
      assert.equal(ownerRecord(item, [real, mention]).taskKey, "REAL", line);
    }
  });
}

test("a declaration grants ownership: the branch, or an explicit 'owns' of the PR; a bare PR number never does", () => {
  for (const line of [`ענף ${BRANCH}`, `בענף ${BRANCH} @abc`, `ענף מבודד ${BRANCH}, ללא מיזוג`, `branch: ${BRANCH}`, "בעלות על #1765", "owns #1765"]) assert.equal(grantsOwnership(row(line), item), true, line);
  assert.equal(grantsOwnership(row("PR #1765 בעבודה"), item), false);
  assert.equal(grantsOwnership(row(`ענף ${BRANCH}-extra`), item), false, "a longer sibling is another branch");
  assert.equal(grantsOwnership(row(`ענף ${BRANCH}`, { status: "BEFORE; READ_ONLY" }), item), false, "a reading role never owns");
});

test("the reported case: an export aggregate with 'do not touch' and a real owner", () => {
  const aggregate = row(`paths: \nbranches: \nprs: #1765\nev: לא נוגעים בקבצי #1765 ולא ב-src/pages/`, { created_at: "2026-12-22 13:01:00+00" });
  assert.equal(ownerRecord(item, [real, aggregate]).taskKey, "REAL");
  assert.equal(ownerRecord(item, [aggregate]).claim, false, "alone it is reported as a mention, never as an owner");
});

test("protection kept: a mention-only record never turns another task's work into mine", () => {
  const it = { kind: "pr", label: "#1765", branch: BRANCH, files: ["src/a.js"], cls: "BLOCKED", owner: { taskKey: "ME", actor: "CLAUDE", claim: false } };
  const out = scopeGate({ scope: ["src/a.js"], taskKey: "ME", actor: "CLAUDE", items: [it], claims: [], worklogOk: true });
  assert.equal(out.blocking.length, 1);
  assert.equal(out.continuing.length, 0);
});

test("the export carries the sentences, so the aggregation cannot drop their context", () => {
  assert.match(WORKLOG_QUERY, /ev: /);
  assert.ok(Date.parse(OWNERSHIP_DECLARED_FROM) > 0);
});

test("real journal sentences (22.12.2026): a dependency named after the PR does not own it; a docs/reviews path does not cancel a declaration", () => {
  assert.equal(grantsOwnership(row("לבעלים: בדיקת השער עם היקף רחב מציגה #1765 כחוסם לפי תלות ייבוא", { created_at: before }), item), false);
  assert.equal(grantsOwnership(row(`קבלה): docs/reviews/handoff/README.md בענף ${BRANCH} (19cde338e)`, { created_at: before }), item), true);
});

test("real journal sentence (22.12.2026): 'it is not in main nor in #N' is a mention, in older rows too", () => {
  assert.equal(grantsOwnership(row("עיקר: /2029/royal-foundation אינו ב-main ואינו ב-#1765", { created_at: before }), item), false);
});

test("at the same time a recorded park decides over the aggregate of its own group, however long the aggregate is", () => {
  const branch = { kind: "branch", branch: BRANCH }, status = "PARKED · AWAITING_VISUAL_ACCEPTANCE";
  const aggregate = row(`paths: ${"src/pages/Example2029Page.jsx ".repeat(60)}\nbranches: ${BRANCH}\nprs: `, { id: "same", status });
  const park = row(`ענף: ${BRANCH}\nסיבה: ממתין לקבלה\nבעלים: CLAUDE\nתנאי חזרה: קבלה של צוריאל`, { id: "same", status, had_claim: null });
  for (const rows of [[aggregate, park], [park, aggregate]]) assert.deepEqual(ownerRecord(branch, rows).parked, { reason: "ממתין לקבלה", owner: "CLAUDE", returnWhen: "קבלה של צוריאל" });
  assert.equal(ownerRecord(branch, [park, row(`ענף ${BRANCH}`, { id: "later", created_at: "2027-01-05 11:00:00+00" })]).parked, null, "a later claim still reopens it");
});
