// The independent review of 2.1.2027 (journal 1d0707b9): parsing of a method inside a relation question,
// identity of the evidence compared, continuity of a pair and of a selection, and the room focus.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  razielPairReference,
  resolveRazielCanonicalRequest,
} from "../src/lib/research/razielSemanticIntentGate.js";
import {
  projectRazielConversationResolution,
  resolveRazielConversationTurn,
} from "../src/lib/research/razielConversationResolver.js";
import { buildRazielSessionRequest, createRazielRequestContextSnapshot } from "../src/lib/research/razielSessionRequest2029.js";
import { buildRazielGroundedSourceComposer, razielProjectionNamesExpression } from "../src/lib/research/razielGroundedSourceComposer.js";

const pairOf = (question) => {
  const request = resolveRazielCanonicalRequest(question);
  return [request.kind, request.subjects.map((item) => item.label), request.requested_method];
};

test("a method named in a relation question is a lens, never part of an expression", () => {
  for (const question of [
    "מה הקשר בין משיח לנחש בשיטת גדול",
    "מה הקשר בשיטת גדול בין משיח לנחש",
    "מה הקשר בין משיח לנחש בגדול",
    "מה הקשר בין משיח לבין נחש בגימטריה גדולה",
  ]) assert.deepEqual(pairOf(question), ["expression_pair", ["משיח", "נחש"], "גדול"], question);
  assert.deepEqual(pairOf("מה הקשר בין אור גדול לחושך"), ["expression_pair", ["אור גדול", "חושך"], null]);
});

test("an arrow is a relation sign and a page address is not an expression", () => {
  assert.deepEqual(pairOf("מה הקשר בין שלום ↔ אור"), ["expression_pair", ["שלום", "אור"], null]);
  assert.deepEqual(pairOf("משיח ↔ נחש"), ["expression_pair", ["משיח", "נחש"], null]);
  assert.notEqual(resolveRazielCanonicalRequest("מה הקשר בין דף כ״ה ע״א לנחש").kind, "expression_pair");
});

const pairThread = [{ role: "user", text: "מה הקשר בין משיח לנחש" }];
const project = (question, thread = [], surfaceSemantic = null) => (
  projectRazielConversationResolution(resolveRazielConversationTurn({ question, thread, surfaceSemantic }))
);
const shape = (value) => value && [value.referent_source, value.requested_action, value.identities.map((item) => item.label)];

test("both sides of a pair stay bound across a method change and a reference to them", () => {
  for (const question of ["בשיטת גדול", "ובשיטת מילוי", "ומה בגדול", "מה הקשר ביניהם"]) {
    assert.deepEqual(shape(project(question, pairThread)), ["prior_user_turn", "connect", ["משיח", "נחש"]], question);
  }
  assert.equal(razielPairReference("מה הקשר ביניהם בשיטת מילוי").method, "מילוי");
});

const focus = {
  surface: "number",
  subject: { type: "number", id: "596", label: "596" },
  number: { root: "596", expression: "שומרים", method: "מילוי", crossingPartner: "ירושלים" },
};

test("a selected crossing is asked about with both of its sides in the visible order", () => {
  for (const question of ["מה הקשר", "למה הם מחוברים"]) {
    assert.deepEqual(shape(project(question, [], focus)), ["surface_selection", "connect", ["שומרים", "ירושלים"]], question);
  }
  assert.equal(project("מה הקשר", []), null, "with nothing selected and nothing asked, no pair is invented");
});

const requestFor = (question, view) => buildRazielSessionRequest({
  question,
  state: { thread: [] },
  contextSnapshot: createRazielRequestContextSnapshot({ subject: { type: "number", id: "156", label: "156" } }, view),
  facts: "שורש עמוד: 156\nמוקד מספר: ציון → 156\nקוראים עכשיו: מקור",
});

test("two method buttons send two different requests", () => {
  const sent = (methodKey) => requestFor("מה לבדוק עכשיו?", {
    numberFocus: { root: 596, expression: "שומרים", method: "רגיל", methodKey },
  }).surfaceSemantic.number.method;
  assert.deepEqual([sent("רגיל"), sent("מילוי")], ["רגיל", "מילוי"]);
});

test("a question about its own subject is not sent through the room's number", () => {
  const view = { numberFocus: { root: 156, expression: "ציון", result: 156 } };
  const foreign = requestFor("מה הגימטריה של ברכה", view);
  assert.equal(foreign.surfaceSemantic?.number, undefined);
  assert.doesNotMatch(`${foreign.facts} ${foreign.context || ""}`, /156/);
  assert.match(foreign.facts, /קוראים עכשיו: מקור/);

  const local = requestFor("מה הגימטריה של ציון", view);
  assert.equal(local.surfaceSemantic.number.expression, "ציון");
  assert.match(local.facts, /מוקד מספר: ציון/);
});

// The values below are inputs to the comparison, not calculations made here.
const projection = (named, values) => ({
  model_input: {
    calculation_expressions: [named],
    findings: [],
    capabilities: [{ key: "crossings", status: "negative_result", negative_result: { searched: true }, access_filtered: { count: 0 } }],
    calculation_profile: Object.entries(values).map(([key, value]) => ({ method_key: key, method_label: key, value, method_version: 1 })),
  },
  guards: { existing_result_bundle_is_authority: true },
});
const answer = (first, second, requestedMethod) => buildRazielGroundedSourceComposer([{
  subject: { type: "expression", value: "אור", relatedExpression: "רז", ...(requestedMethod ? { requestedMethod } : {}) },
  projection: first,
  relatedProjection: second,
}]).direct_answer;

test("a bundle computed for another word is never compared", () => {
  const out = answer(projection("אור", { "רגיל": 207 }), projection("שלום", { "רגיל": 207 }));
  assert.equal(out.kind, "exact_expression_relation_unverified");
  assert.doesNotMatch(out.answer, /207/);
  assert.equal(razielProjectionNamesExpression(projection("אוֹר", {}), "אור"), true);
  assert.equal(razielProjectionNamesExpression({ model_input: {} }, "אור"), null);
});

test("a requested method that equals the regular value is still answered in that method", () => {
  const values = { "רגיל": 207, "גדול": 207 };
  const out = answer(projection("אור", values), projection("רז", values), "גדול");
  assert.match(out.answer, /אור = רז = 207 בשיטת גדול/);
});

test("two versions of a method are not the same method, and a denial names the method asked", () => {
  const other = projection("רז", { "רגיל": 207 });
  other.model_input.calculation_profile[0].method_version = 2;
  assert.equal(answer(projection("אור", { "רגיל": 207 }), other).kind, "exact_expression_relation_unverified");
  const negative = answer(projection("אור", { "מילוי": 1 }), projection("רז", { "מילוי": 2 }), "מילוי");
  assert.match(negative.answer, /^בשיטת מילוי לא נמצא שוויון ערכים/);
});
