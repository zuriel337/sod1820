// 337 (30.12.2026): the private-research switch is measured by one token and nothing else. Run: node --test test/private-switch-measure-337.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { readingNavSpec } = await import("../src/lib/publicReadingNavSpec2029.js");
const { readingActionProps } = await import("../src/lib/publicReadingTelemetry2029.js");
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");

test("the event is in the closed family and carries only the on/off token", async () => {
  const spec = { ...readingNavSpec() };
  assert.ok(spec.calc_outcome_2029.events.includes("private_switch"));
  assert.deepEqual(Object.keys(spec.calc_outcome_2029.fields).sort(), ["count", "method", "reason", "surface"]);
  const { recordPrivateSwitch } = await import("../src/lib/calculatorOutcome2029.js");
  assert.equal(typeof recordPrivateSwitch, "function");
});
test("the switch records after the choice, lazily, and never the word", () => {
  const part = read("../src/components/gematria2029/CalculatorPrivate337.jsx");
  assert.match(part, /setAnon\(!on\);void import\('..\/..\/lib\/calculatorOutcome2029\.js'\)\.then\(m=>m\.recordPrivateSwitch\(!on\)\)/);
  assert.doesNotMatch(read("../src/lib/calculatorOutcome2029.js").match(/recordPrivateSwitch[^\n]*/)[0], /expression|word|number|userId/i);
});
test("the database change is one guarded replacement with a rollback, and is not applied by this branch", () => {
  const dir = "../supabase/proposed/private-switch-measure-337-20261230/";
  const apply = read(dir + "PROPOSAL.sql"), back = read(dir + "ROLLBACK.sql");
  assert.match(apply, /PROPOSAL ONLY - NOT APPLIED/); assert.match(apply, /f0d4fdb38cc82ccb46cf123f1b1218a6/);
  assert.match(back, /ROLLBACK FOR THE PROPOSAL - NOT APPLIED/);
  assert.equal((apply.match(/private_switch/g) || []).length, 2); // the comment and the new list
});
