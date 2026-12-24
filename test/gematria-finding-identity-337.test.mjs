// Package 12.1: one gematria finding has one identity, whichever page it was found on.
import test from "node:test";
import assert from "node:assert/strict";
import { cutOrdinals, gematriaFindingIdentity, gematriaIdentityOfSavedPhrase, readGematriaFindingId } from "../src/lib/research/gematriaFindingIdentity.js";
import { universalFindingId } from "../src/lib/research/universalFinding.js";
import { buildCalculatorSavedEntity } from "../src/lib/research/calculatorSavedEntity2029.js";

const base = { expression: "משיח בן דוד", methodKey: "רגיל", methodVersion: 1 };
const id = extra => gematriaFindingIdentity({ ...base, ...extra })?.id;

test("the same finding from two pages is one finding", () => {
  assert.ok(id());
  assert.equal(id({ value: 424, label: "רגיל", page: "/number/424" }), id({ value: 424, label: "ערך רגיל", page: "/gematria" }));
  assert.equal(id({ expression: " מָשִׁיחַ  בֶּן דָּוִד " }), id());
  assert.equal(id({ expression: 'משיח בן דו"ד' }), id());
  assert.equal(id({ methodVersion: "1" }), id());
});

test("what nobody can see, and the case of a Latin letter, do not make a second finding", () => {
  assert.equal(id({ expression: "\u200fמשיח\u200b בן\u2069 דוד\ufeff" }), id());
  assert.equal(id({ expression: "Torah", methodKey: "en_ordinal" }), id({ expression: "TORAH", methodKey: "en_ordinal" }));
});

test("what changes the finding changes the identity", () => {
  const all = [id(), id({ expression: "דוד בן משיח" }), id({ methodKey: "מסתתר" }), id({ methodVersion: 2 }),
    id({ cut: [0, 1], cellCount: 9 }), id({ cut: [0, 2], cellCount: 9 }), id({ cut: [0, 1], cellCount: 12 }),
    id({ textSource: "verse:rut:4:22" }), id({ textSource: "verse:rut:4:21" })];
  assert.equal(new Set(all).size, all.length);
});

test("two methods that shared a label stay two findings", () => {
  // The registry can move the label of one method to another; the key and its version cannot be confused.
  assert.notEqual(id({ methodKey: "אטבח", methodVersion: 1, label: "אטב״ח" }), id({ methodKey: "אטבח_רבנו_חנאל", methodVersion: 2, label: "אטב״ח" }));
});

test("a cut is the chosen letters, not the order of the clicks", () => {
  assert.equal(id({ cut: [4, 0, 4, 2], cellCount: 9 }), id({ cut: [0, 2, 4], cellCount: 9 }));
  assert.equal(id({ cut: [], cellCount: 9 }), id());
  assert.equal(id({ cut: [0, 1, 2], cellCount: 3 }), id());
});

test("the same letters are one cut as a line, a square and a triangle", () => {
  const line = cutOrdinals(["0-3", "0-4"], [6]);
  assert.deepEqual(line, [3, 4]);
  assert.deepEqual(cutOrdinals(["1-0", "1-1"], [3, 3]), line);
  assert.deepEqual(cutOrdinals(["2-0", "2-1"], [1, 2, 3]), line);
});

test("an unknown is never guessed", () => {
  assert.equal(id({ methodVersion: null }), undefined);
  assert.equal(id({ methodVersion: "" }), undefined);
  assert.equal(id({ methodVersion: 0 }), undefined);
  assert.equal(id({ methodKey: " " }), undefined);
  assert.equal(id({ expression: "" }), undefined);
  assert.equal(id({ cut: [9], cellCount: 9 }), undefined);
  assert.equal(id({ cut: [0] }), undefined);
  assert.equal(id({ cut: ["0-1"], cellCount: 9 }), undefined);
  for (const methodVersion of [true, [1], 1.5, "1.0", "v1", -1]) assert.equal(id({ methodVersion }), undefined);
  // A caption is not a source: the same verse can be captioned in many ways.
  assert.equal(id({ textSource: "רות ד׳ כ״ב" }), undefined);
  // A bare number has no letters, so it is not an expression.
  assert.equal(id({ expression: "424" }), undefined);
  assert.equal(cutOrdinals(["3-0"], [6]), null);
  assert.equal(cutOrdinals(["0-6"], [6]), null);
  assert.equal(cutOrdinals(["x"], [6]), null);
});

test("an id reads back to exactly the same finding, and to nothing else", () => {
  for (const extra of [{}, { cut: [1, 3], cellCount: 9 }, { textSource: "verse:tehilim:22:1" }, { expression: "5787 a:b" }]) {
    const made = gematriaFindingIdentity({ ...base, ...extra });
    assert.deepEqual(readGematriaFindingId(made.id), made);
  }
  for (const bad of [null, "", "uf1:els:x:y", id() + ":x", id().replace("uf1", "uf2"), "uf1:gematria:x:%", universalFindingId({ kind: "gematria", subjectKey: "x", sourceIdentity: "[]" })])
    assert.equal(readGematriaFindingId(bad), null);
});

test("saved expressions keep their row, and are named only when the row says enough", () => {
  const saved = buildCalculatorSavedEntity({ ...base, resultValue: 424, methodLabel: "רגיל" });
  const before = structuredClone(saved);
  assert.equal(gematriaIdentityOfSavedPhrase(saved)?.id, id());
  assert.deepEqual(saved, before);
  assert.equal(saved.id, "phrase:משיח בן דוד");
  assert.equal(gematriaIdentityOfSavedPhrase({ type: "phrase", ref: "משיח", metadata: { value: 358 } }), null);
  assert.equal(gematriaIdentityOfSavedPhrase({ type: "phrase", ref: "משיח", metadata: { method: "רגיל", methodVersion: null } }), null);
  assert.equal(gematriaIdentityOfSavedPhrase({ type: "number", ref: 358 }), null);
});
