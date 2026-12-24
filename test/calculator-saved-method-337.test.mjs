// Package 12.4: two methods of one expression are two saved items; nothing already saved changes its identity.
import test from "node:test";
import assert from "node:assert/strict";
import { buildCalculatorSavedEntity as build, calculatorSaveChoice, matchingSavedCalculatorPhrase as match } from "../src/lib/research/calculatorSavedEntity2029.js";
import { entityIdentity } from "../src/lib/research/researchSyncState.js";
import { readGematriaFindingId } from "../src/lib/research/gematriaFindingIdentity.js";

const pick = (methodKey, resultValue, extra) => ({ expression: "משיח", methodKey, methodVersion: 1, methodLabel: methodKey, resultValue, ...extra });
const A = pick("רגיל", 358), B = pick("מסתתר", 1358);
// What both calculators do on a click.
const save = (rows, selection) => {
  const entity = build(selection, match(selection, rows));
  return [...rows.filter(row => entityIdentity(row) !== entityIdentity(entity)), entity];
};

test("the first saved method keeps the phrase row; the second gets its own", () => {
  let rows = save([], A);
  assert.equal(rows[0].id, "phrase:משיח");
  assert.equal(calculatorSaveChoice(A, rows), "saved");
  assert.equal(calculatorSaveChoice(B, rows), "save");
  const first = structuredClone(rows[0]);
  rows = save(rows, B);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], first);
  assert.equal(rows[1].type, "finding");
  assert.equal(rows[1].id, rows[1].ref);
  assert.deepEqual([readGematriaFindingId(rows[1].id).expression, readGematriaFindingId(rows[1].id).methodKey], ["משיח", "מסתתר"]);
  assert.equal(rows[1].title, "משיח · מסתתר");
  assert.equal(new URL(rows[1].link, "https://x.invalid").searchParams.get("m"), "מסתתר");
  assert.equal(calculatorSaveChoice(B, rows), "saved");
  assert.equal(save(save(rows, B), A).length, 2, "saving again adds nothing");
});

test("a personal title, note and collection of either item survive", () => {
  const rows = save(save([], A), B).map((row, i) => ({ ...row, title: `שלי ${i}`, note: "הערה", coll: `c${i}`, addedAt: 5 }));
  for (const [i, selection] of [A, B].entries()) {
    const again = build(selection, match(selection, rows));
    assert.deepEqual([again.title, again.note, again.coll, again.addedAt], [`שלי ${i}`, "הערה", `c${i}`, 5]);
  }
});

test("an old row that knows its method but not its version is still this method's row", () => {
  const old = { ...save([], A)[0], metadata: { value: 358, method: "רגיל", methodVersion: null } };
  assert.equal(build(A, match(A, [old])).id, "phrase:משיח");
  assert.equal(build(B, match(B, [old])).type, "finding");
  // The same method in another version is another calculation: the old value is kept beside it.
  assert.equal(build(pick("רגיל", 358, { methodVersion: 2 }), save([], A)[0]).type, "finding");
});

test("a choice whose version is unknown behaves exactly as before", () => {
  const rows = save([], A), unknown = pick("מסתתר", 1358, { methodVersion: undefined });
  const entity = build(unknown, match(unknown, rows));
  assert.equal(entity.id, "phrase:משיח");
  assert.equal(entity.metadata.method, "מסתתר");
  assert.equal(build(pick("רגיל", null)), null);
});

test("a row from another expression is never reused", () => {
  const other = save([], pick("רגיל", 424, { expression: "דוד" }));
  assert.equal(match(A, other), null);
  assert.equal(build(A, other[0]).addedAt === other[0].addedAt && build(A, other[0]).ref === "דוד", false);
  assert.equal(match(B, save(save([], pick("רגיל", 14, { expression: "דוד" })), pick("מסתתר", 5, { expression: "דוד" }))), null);
});
