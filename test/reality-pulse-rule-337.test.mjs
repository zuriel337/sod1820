import test from "node:test";
import assert from "node:assert/strict";
import { awakeFacts, awakeOf } from "../src/components/gauges2029/awake2029.js";
const of = marks => awakeFacts({ version: 1, through: "2026-12-26", days: 90, numbers: [{ n: 14, marks: "1216d1a1 1102d1 1001d1" }, { n: 99, marks, prev: "2020-01-01" }] });
const state = marks => { const x = awakeOf(of(marks), 99); return x ? (x.awake ? "awake" : "rising") : null; };
test("a number wakes on three days in ninety or two in thirty, and only when it is the centre of one of them", () => {
  assert.equal(state("1216d1a1 1102d1 1001d1"), "awake");
  assert.equal(state("1216d1a1 1214d1"), "awake");
  assert.equal(state("1216d1 1102d1 1001d1"), null, "never the centre");
  assert.equal(state("1111d1a1 1102d1a1"), null, "two days, and not in the last thirty");
  assert.equal(state("1216d5a5"), null, "five records of one day are one day");
});
test("findings and ciphers never wake a number; they are a layer beside the pulse", () => {
  assert.equal(state("1216f3a3 1214f1a1 1212c1"), "rising");
  assert.equal(state("1216d1a1 1214f1a1"), null, "a finding does not complete a day of documentation");
  assert.deepEqual(of("1216f3a3 1214f1a1").list.map(x => x.n), [14]);
});
