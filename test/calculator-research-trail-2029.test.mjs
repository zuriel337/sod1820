import test from "node:test";
import assert from "node:assert/strict";
import {
  TRAIL_STEP, bottomTrailOf, canReturn, decodingSubjectNote, emptyTrail, razielTrailContext, recordContinuation, recordExpression, recordMethodOpened, recordProduct,
  restoreStep, returnToPrevious, stepText,
} from "../src/lib/research/calculatorResearchTrail2029.js";

// "כאן" (the canonical panel, administrator only for now) shows the ORIGINAL expression, the methods opened, the products, the numbers and the path of calculations;
// the reader can go back to any step and continue with Raziel keeping the context. The model keeps no engine result of its own: it remembers selections.
const base = () => recordExpression(emptyTrail(), { expression: "אהבה", methodKey: "רגיל", methodLabel: "רגיל", value: 13 });

test("a new expression starts a path; the same expression keeps it", () => {
  let trail = base();
  assert.equal(trail.origin, "אהבה");
  assert.equal(trail.steps.length, 1);
  trail = recordExpression(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553 });
  assert.equal(trail.origin, "אהבה");
  assert.equal(trail.steps.length, 2);
  const fresh = recordExpression(trail, { expression: "שלום", value: 376, methodKey: "רגיל", methodLabel: "רגיל" });
  assert.equal(fresh.origin, "שלום");
  assert.equal(fresh.steps.length, 1, "a different original expression is a different research");
});

test("opening a method and seeing its product extend the path; identical consecutive steps are not repeated", () => {
  let trail = base();
  trail = recordMethodOpened(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553 });
  trail = recordMethodOpened(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553 });
  trail = recordProduct(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553, phrase: "אלף הי בית הי" });
  assert.deepEqual(trail.steps.map((s) => s.kind), [TRAIL_STEP.EXPRESSION, TRAIL_STEP.METHOD, TRAIL_STEP.PRODUCT]);
  assert.equal(stepText(trail.steps[2]), "אלף הי בית הי");
});

test("continuing from a product keeps the path, and 'back to the previous calculation' restores the exact selection without losing the steps", () => {
  let trail = base();
  trail = recordMethodOpened(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553 });
  trail = recordProduct(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553, phrase: "אלף הי בית הי" });
  trail = recordContinuation(trail, { fromExpression: "אהבה", fromMethodKey: "מילוי", fromMethodLabel: "מילוי", fromValue: 553, text: "אלף הי בית הי", methodKey: "מילוי", methodLabel: "מילוי", sourceValue: 553 });
  assert.equal(canReturn(trail), true);
  assert.equal(trail.origin, "אהבה", "the original expression is never replaced by its product");
  trail = recordExpression(trail, { expression: "אלף הי בית הי", value: 553, methodKey: "רגיל", methodLabel: "רגיל", continuing: true });
  assert.equal(trail.origin, "אהבה");
  const count = trail.steps.length;
  const back = returnToPrevious(trail);
  assert.equal(back.restore.expression, "אהבה");
  assert.equal(back.restore.methodKey, "מילוי");
  assert.equal(back.restore.value, 553);
  assert.equal(back.trail.steps.length, count, "going back loses nothing from the path");
  assert.equal(canReturn(back.trail), false);
  assert.equal(returnToPrevious(back.trail), null);
});

test("any step of the path can be returned to", () => {
  let trail = base();
  trail = recordMethodOpened(trail, { expression: "אהבה", methodKey: "מסתתר", methodLabel: "מסתתר", value: 10 });
  const first = trail.steps[0];
  const restored = restoreStep(trail, first.id);
  assert.equal(restored.selection.expression, "אהבה");
  assert.equal(restored.selection.methodKey, "רגיל");
  assert.equal(restored.trail.headId, first.id);
  assert.equal(restoreStep(trail, "nope"), null);
});

test("the frame's trail shows the last six steps with the head active", () => {
  let trail = base();
  for (let i = 0; i < 9; i += 1) trail = recordMethodOpened(trail, { expression: "אהבה", methodKey: `m${i}`, methodLabel: `שיטה ${i}`, value: i + 1 });
  const items = bottomTrailOf(trail);
  assert.equal(items.length, 6);
  assert.equal(items.filter((item) => item.active).length, 1);
  assert.equal(items[items.length - 1].active, true);
});

test("Raziel receives the original expression, the opened methods, the products, the numbers and the path", () => {
  let trail = base();
  trail = recordMethodOpened(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553 });
  trail = recordProduct(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553, phrase: "אלף הי בית הי" });
  const context = razielTrailContext(trail);
  assert.equal(context.originalExpression, "אהבה");
  assert.ok(context.openedMethods.some((m) => m.methodKey === "מילוי" && m.value === 553));
  assert.deepEqual(context.products[0], { expression: "אהבה", methodKey: "מילוי", phrase: "אלף הי בית הי", value: 553 });
  assert.ok(context.numbers.includes(553) && context.numbers.includes(13));
  assert.equal(razielTrailContext(emptyTrail()), null);
});

test("decoding is always told whether it speaks about the original expression or a product that was opened", () => {
  let trail = base();
  assert.equal(decodingSubjectNote({ expression: "אהבה", trail }).kind, "original");
  assert.equal(decodingSubjectNote({ expression: "אלף הי בית הי", trail }).kind, "product");
  assert.match(decodingSubjectNote({ expression: "אלף הי בית הי", trail }).text, /הביטוי המקורי “אהבה”/);
  assert.equal(decodingSubjectNote({ expression: "אהבה", trail: emptyTrail() }).kind, "original");
});

test("the model is immutable", () => {
  const trail = base();
  assert.throws(() => { "use strict"; trail.steps.push({}); });
  assert.throws(() => { "use strict"; trail.origin = "x"; });
});

test("the path reaches the research context as primitives only (strings and arrays of strings)", async () => {
  const { trailDimensions } = await import("../src/lib/research/calculatorResearchTrail2029.js");
  let trail = base();
  trail = recordMethodOpened(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553 });
  trail = recordProduct(trail, { expression: "אהבה", methodKey: "מילוי", methodLabel: "מילוי", value: 553, phrase: "אלף הי בית הי" });
  const dims = trailDimensions(trail);
  assert.equal(dims.calculatorOriginal, "אהבה");
  assert.match(dims.calculatorPath, /אהבה/);
  assert.ok(dims.calculatorProducts[0].includes("אלף הי בית הי"));
  for (const value of Object.values(dims)) assert.ok(typeof value === "string" || (Array.isArray(value) && value.every((v) => typeof v === "string")));
  assert.deepEqual(trailDimensions(emptyTrail()), {});
});
