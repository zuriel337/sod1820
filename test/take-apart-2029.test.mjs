// The take-apart plan: it draws only what a verified engine trace says, follows the trace kind, and fails closed.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildTakeApartPlan, stateAt, TAKE_APART_MAX_PARTS } from "../src/lib/spatial/takeApartPlan.js";

const step = (token, value, running, index, extra = {}) => ({ index, scope: "letter", token, position: index, transform: "identity", base_value: value, contribution: value, running_subtotal: running, ...extra });
const parity = value => ({ parity: true, trace_value: value, canonical_value: value });
const ledger = { input: "משיח", method_key: "רגיל", verification: parity(358), trace_kind: "LETTER_LEDGER", result: 358, steps: [step("מ", 40, 40, 1), step("ש", 300, 340, 2), step("י", 10, 350, 3), step("ח", 8, 358, 4)] };
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("a ledger trace becomes one beat per letter, ending on the engine's result", () => {
  const plan = buildTakeApartPlan({ trace: ledger, expression: "משיח", methodKey: "רגיל" });
  assert.equal(plan.state, "ready");
  assert.equal(plan.beats.length, 6);
  assert.deepEqual(plan.beats.slice(1, 5).map(beat => beat.value), [40, 340, 350, 358]);
  assert.equal(plan.beats.at(-1).value, 358);
  assert.equal(plan.parts.filter(part => part.look === "letter").length, 4);
});

test("a method the plan has never heard of is drawn by its trace kind", () => {
  const plan = buildTakeApartPlan({ trace: { ...ledger, method_key: "שיטה חדשה" }, expression: "משיח", methodKey: "שיטה חדשה" });
  assert.equal(plan.state, "ready");
  assert.equal(plan.result, 358);
});

test("fail closed: another expression, another method, an unknown kind or a broken ledger draws nothing", () => {
  for (const input of [
    { trace: ledger, expression: "דוד", methodKey: "רגיל" },
    { trace: ledger, expression: "משיח", methodKey: "מילוי" },
    { trace: { ...ledger, trace_kind: "something_new" }, expression: "משיח", methodKey: "רגיל" },
    { trace: { ...ledger, result: 400 }, expression: "משיח", methodKey: "רגיל" },
    { trace: null, expression: "משיח", methodKey: "רגיל" },
  ]) assert.equal(buildTakeApartPlan(input).state, "unavailable", JSON.stringify(input).slice(0, 80));
});

test("an expression past the part limit is reported, not drawn", () => {
  const letters = "א".repeat(TAKE_APART_MAX_PARTS + 1);
  const trace = { input: letters, method_key: "רגיל", verification: parity(letters.length), trace_kind: "LETTER_LEDGER", result: letters.length, steps: [...letters].map((ch, i) => step(ch, 1, i + 1, i + 1)) };
  assert.equal(buildTakeApartPlan({ trace, expression: letters, methodKey: "רגיל" }).state, "too_long");
});

test("every part has a state at every beat, on phone and on desktop", () => {
  for (const narrow of [true, false]) {
    const plan = buildTakeApartPlan({ trace: ledger, expression: "משיח", methodKey: "רגיל", narrow });
    for (const part of plan.parts) for (let beat = 0; beat < plan.beats.length; beat++) {
      const state = stateAt(part.keys, beat);
      assert.ok(state.p.every(Number.isFinite) && state.s.every(Number.isFinite) && Number.isFinite(state.a));
    }
  }
});

test("no second calculator, and three is loaded only when asked", () => {
  const plan = read("../src/lib/spatial/takeApartPlan.js"), entry = read("../src/components/gematria2029/TakeApartEntry2029.jsx");
  assert.doesNotMatch(plan, /from "\.\.\/gematria|GEMATRIA_VALUES|const VALUES/);
  assert.match(entry, /lazy\(\(\) => import\("\.\/TakeApart2029\.jsx"\)\)/);
  assert.doesNotMatch(entry, /from "three"|from "\.\/TakeApart2029\.jsx"|from "\.\/takeApartScene/);
});

test("after the first step no two letters of the word stand on each other", () => {
  const plan = buildTakeApartPlan({ trace: { ...ledger, method_key: "מילוי" }, expression: "משיח", methodKey: "מילוי", narrow: true });
  const letters = plan.parts.filter(part => part.look === "letter");
  for (let beat = 1; beat < plan.beats.length; beat++) {
    const xs = letters.map(part => stateAt(part.keys, beat).p[0]).sort((a, b) => a - b);
    xs.slice(1).forEach((x, i) => assert.ok(x - xs[i] >= 1.2, `beat ${beat}: ${xs.join(",")}`));
  }
});
