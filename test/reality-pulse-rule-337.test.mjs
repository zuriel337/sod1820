import test from "node:test";
import assert from "node:assert/strict";
import { awakeFacts, awakeOf } from "../src/components/gauges2029/awake2029.js";
const of = marks => awakeFacts({ version: 1, through: "2026-12-26", days: 90, numbers: [{ n: 14, marks: "1216d1a1 1102d1 1001d1" }, { n: 99, marks, prev: "2020-01-01" }] });
const state = marks => { const f = of(marks); return ["reality", "research", "joined"].filter(k => f[k].some(x => x.n === 99)).join(" ") || null; };
test("a number wakes on three days in ninety or two in thirty, and only when it is the centre of one of them", () => {
  assert.equal(state("1216d1a1 1102d1 1001d1"), "reality");
  assert.equal(state("1216d1a1 1214d1"), "reality");
  assert.equal(state("1216d1 1102d1 1001d1"), null, "never the centre");
  assert.equal(state("1111d1a1 1102d1a1"), null, "two days, and not in the last thirty");
  assert.equal(state("1216d5a5"), null, "five records of one day are one day");
});
test("research wakes in its own layer, by the same days", () => {
  assert.equal(state("1216f3a3 1214f1a1 1212c1"), "research");
  assert.equal(state("1216g1 1214g2"), "research", "a gematria that the engine confirmed takes part");
  assert.equal(of("1216g1 1214g2").research[0].approved, 0, "and is never called approved");
  assert.deepEqual(of("1216f3a3 1214f1a1").list.map(x => x.n), [14]);
});
test("the two together count one day once and need a day of each side", () => {
  assert.equal(state("1216d1a1 1214f1a1"), "joined");
  assert.equal(state("1216d1a1 1216f1a1"), null, "one day of both is one day");
  assert.equal(state("1216d1a1 1111f1 1109g1"), "joined");
  assert.equal(state("1216d1a1 1214d1 1213f1 1212c1"), "reality research joined");
  assert.equal(of("1216d1a1 1214d1 1213f1 1212c1").reality.find(x => x.n === 99).both, true);
  assert.equal(awakeOf(of("1216d1a1 1214d1 1213f1 1212c1"), 99).days, 4);
});
