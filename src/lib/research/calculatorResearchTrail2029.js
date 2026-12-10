// The research path of one calculator session (ZURIEL 10.12.2026, task 337, "חלונית כאן").
//
// A pure, immutable model of what the reader did: the ORIGINAL expression, the methods that were opened, the products those produced, the numbers reached, and the
// calculations the reader continued with ("transfer to the input line"). It stores no engine result of its own: every step only REMEMBERS an expression, a method and a
// value the canonical engine already returned, so going back to a step restores the same selection and re-asks the same engine. It is not a research system, a
// store or a finding; the canonical "כאן" panel only reads it (admin-only for now) and Raziel receives it as context.
//
// The frame's bottom trail and the research context are the existing carriers: `bottomTrailOf` produces the items the frame already knows how to draw, and
// `razielTrailContext` is a small plain object added to the research context dimensions.
const MAX_STEPS = 40;
const FRAME_STEPS = 6;
const clean = (value) => value == null ? "" : String(value).trim();

export const TRAIL_STEP = Object.freeze({ EXPRESSION: "expression", METHOD: "method", PRODUCT: "product", NUMBER: "number", CONTINUED: "continued" });
export const emptyTrail = () => Object.freeze({ steps: Object.freeze([]), origin: null, headId: null, returnStack: Object.freeze([]), seq: 0 });

const same = (a, b) => a && b && a.kind === b.kind && a.expression === b.expression && a.methodKey === b.methodKey && a.value === b.value && a.phrase === b.phrase;

function push(trail, raw) {
  const step = Object.freeze({
    kind: raw.kind,
    expression: clean(raw.expression),
    methodKey: clean(raw.methodKey) || null,
    methodLabel: clean(raw.methodLabel) || null,
    value: raw.value == null || raw.value === "" ? null : Number(raw.value),
    phrase: clean(raw.phrase) || null,
    note: clean(raw.note) || null,
    id: `s${trail.seq + 1}`,
  });
  const last = trail.steps[trail.steps.length - 1];
  if (same(last, step)) return { trail: Object.freeze({ ...trail, headId: last.id }), step: last };
  const steps = [...trail.steps, step].slice(-MAX_STEPS);
  return { trail: Object.freeze({ ...trail, steps: Object.freeze(steps), headId: step.id, seq: trail.seq + 1 }), step };
}

/**
 * A calculation of a NEW original expression starts a new path; the same expression keeps it. A calculation the reader CONTINUED to (a product moved to the input line)
 * keeps the path and only adds the number it reached: `continuing` is true exactly then.
 */
export function recordExpression(trail, { expression, value = null, methodKey = null, methodLabel = null, continuing = false } = {}) {
  const expr = clean(expression);
  if (!expr) return emptyTrail();
  if ((continuing && trail.origin) || (trail.origin && trail.origin === expr)) return push(trail, { kind: TRAIL_STEP.NUMBER, expression: expr, methodKey, methodLabel, value }).trail;
  const fresh = emptyTrail();
  const { trail: next, step } = push(fresh, { kind: TRAIL_STEP.EXPRESSION, expression: expr, methodKey, methodLabel, value });
  return Object.freeze({ ...next, origin: expr, headId: step.id });
}

/** A method was opened (its calculation stage) for the current expression. */
export function recordMethodOpened(trail, { expression, methodKey, methodLabel, value } = {}) {
  if (!clean(expression) || !clean(methodKey)) return trail;
  return push(trail, { kind: TRAIL_STEP.METHOD, expression, methodKey, methodLabel, value }).trail;
}

/** The product of that method was shown (the exact phrase, or the row, the method and the value it carries). */
export function recordProduct(trail, { expression, methodKey, methodLabel, value, phrase, note } = {}) {
  if (!clean(expression) || !clean(methodKey) || !clean(phrase)) return trail;
  return push(trail, { kind: TRAIL_STEP.PRODUCT, expression, methodKey, methodLabel, value, phrase, note }).trail;
}

/**
 * The reader moved a product to the input line and continued from it. The state they came from is kept on a return stack, so "back to the previous calculation"
 * restores the exact expression and method, and the research path keeps growing instead of being lost.
 */
export function recordContinuation(trail, { fromExpression, fromMethodKey, fromMethodLabel, fromValue, text, methodKey, methodLabel, sourceValue } = {}) {
  const target = clean(text);
  if (!target) return trail;
  const snapshot = Object.freeze({ expression: clean(fromExpression), methodKey: clean(fromMethodKey) || null, methodLabel: clean(fromMethodLabel) || null, value: fromValue ?? null, stepId: trail.headId });
  const { trail: next } = push(trail, { kind: TRAIL_STEP.CONTINUED, expression: target, methodKey, methodLabel, value: sourceValue, phrase: target, note: `המשך מ־${clean(fromExpression)}` });
  return Object.freeze({ ...next, origin: trail.origin || clean(fromExpression), returnStack: Object.freeze([...trail.returnStack, snapshot].slice(-MAX_STEPS)) });
}

/** What "back to the previous calculation" restores, and the trail after popping it. Nothing is lost: the steps stay on the path. */
export function returnToPrevious(trail) {
  const stack = trail.returnStack;
  if (!stack.length) return null;
  const snapshot = stack[stack.length - 1];
  return Object.freeze({ restore: snapshot, trail: Object.freeze({ ...trail, returnStack: Object.freeze(stack.slice(0, -1)), headId: snapshot.stepId || trail.headId }) });
}

export const canReturn = (trail) => trail.returnStack.length > 0;

/** Going back to ANY step of the path: the selection (expression + method + value) that step remembers, or null for a step that has none. */
export function restoreStep(trail, stepId) {
  const step = trail.steps.find((item) => item.id === stepId);
  if (!step) return null;
  const expression = step.kind === TRAIL_STEP.PRODUCT ? step.expression : step.expression;
  return Object.freeze({
    step,
    selection: Object.freeze({ expression, methodKey: step.methodKey, methodLabel: step.methodLabel, value: step.value }),
    trail: Object.freeze({ ...trail, headId: step.id }),
  });
}

const stepLabel = (step) => {
  const method = step.methodLabel || step.methodKey;
  switch (step.kind) {
    case TRAIL_STEP.EXPRESSION: return step.methodLabel && step.value != null ? `${step.expression} · ${method} ${step.value}` : step.expression;
    case TRAIL_STEP.METHOD: return `${method} ${step.value ?? ""}`.trim();
    case TRAIL_STEP.PRODUCT: return step.phrase;
    case TRAIL_STEP.CONTINUED: return `המשך: ${step.phrase}`;
    default: return `${step.expression}${step.value != null ? ` · ${step.value}` : ""}`;
  }
};
export const stepText = stepLabel;

/** The kind name a reader sees in the research path. */
export const STEP_KIND_LABEL = Object.freeze({
  [TRAIL_STEP.EXPRESSION]: "הביטוי המקורי",
  [TRAIL_STEP.METHOD]: "שיטה שנפתחה",
  [TRAIL_STEP.PRODUCT]: "התוצר",
  [TRAIL_STEP.NUMBER]: "מספר",
  [TRAIL_STEP.CONTINUED]: "המשך מחקר",
});

/** The items the frame's own trail draws (id, label, active): the last few steps, the head active. */
export function bottomTrailOf(trail) {
  return trail.steps.slice(-FRAME_STEPS).map((step) => ({ id: step.id, label: stepLabel(step), ...(step.id === trail.headId ? { active: true } : null) }));
}

/** The small plain object Raziel receives so a conversation continues the SAME research: the original expression, what was opened, the products, the numbers, the path. */
export function razielTrailContext(trail) {
  if (!trail.steps.length) return null;
  const opened = [...new Map(trail.steps.filter((s) => s.kind === TRAIL_STEP.METHOD || s.kind === TRAIL_STEP.EXPRESSION).filter((s) => s.methodKey).map((s) => [`${s.expression}::${s.methodKey}`, { expression: s.expression, methodKey: s.methodKey, value: s.value }])).values()];
  return Object.freeze({
    originalExpression: trail.origin,
    openedMethods: opened.slice(-12),
    products: trail.steps.filter((s) => s.kind === TRAIL_STEP.PRODUCT).slice(-8).map((s) => ({ expression: s.expression, methodKey: s.methodKey, phrase: s.phrase, value: s.value })),
    numbers: [...new Set(trail.steps.map((s) => s.value).filter((v) => v != null))].slice(-12),
    path: trail.steps.slice(-FRAME_STEPS).map(stepLabel),
    current: trail.steps.find((s) => s.id === trail.headId)?.expression || null,
  });
}

/** What a reader of Raziel/decoding is told about the subject: the original expression, or a product that was opened from it. Never left implicit. */
export function decodingSubjectNote({ expression, trail }) {
  const expr = clean(expression);
  const origin = clean(trail?.origin);
  if (!origin || !expr || origin === expr) return Object.freeze({ kind: "original", text: "הפענוח מתייחס לביטוי המקורי שהוקלד." });
  return Object.freeze({ kind: "product", text: `הפענוח מתייחס לתוצר שנפתח (“${expr}”), שנוצר מהביטוי המקורי “${origin}”.` });
}

/**
 * The research path as PRIMITIVES the research context accepts (strings and arrays of strings): the original expression, the methods opened, the products and the path.
 * They merge into the context's dimensions, so a Raziel conversation or the Number page that continues the research reads the same path. Empty values are omitted.
 */
export function trailDimensions(trail) {
  const context = razielTrailContext(trail);
  if (!context) return {};
  const out = { calculatorOriginal: context.originalExpression };
  if (context.path.length) out.calculatorPath = context.path.join(" › ");
  if (context.openedMethods.length) out.calculatorOpened = context.openedMethods.map((item) => `${item.methodKey}${item.value != null ? ` ${item.value}` : ""}`);
  if (context.products.length) out.calculatorProducts = context.products.map((item) => `${item.methodKey}: ${item.phrase}${item.value != null ? ` (${item.value})` : ""}`);
  return out;
}

