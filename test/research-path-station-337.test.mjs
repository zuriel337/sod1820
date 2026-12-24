// Package 12: a station keeps its fixed key and how the reader came to it; older saved steps keep working as they were.
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeResearchPathStep } from "../src/lib/research/researchContext.js";
import { buildResearchPathStep, contextFromResearchPathStep, continueResearchPathContext, researchPathStepKey, sameResearchPathStep } from "../src/lib/research/researchPathRuntime.js";
import { contextFromResearchPathSnapshot, buildResearchPathRepresentation, researchPathStepsForSave } from "../src/lib/research/researchPathSave2029.js";

const at = (href, extra = {}) => ({ subject: { id: "424", type: "number", label: "424", href }, lens: "number",
  selection: { entityType: "number", entityId: "424", expression: "משיח בן דוד", method: "רגיל", methodVersion: "1" }, ...extra });
const station = { stationKey: "studio:number.424", transition: "graph", treeEdge: "f102e96b-9eac-4e76-a4d5-e73fea7b650d",
  representation: { visual: "prisma", role: "bridge" }, reason: "ערך משותף" };
const saved = step => JSON.parse(JSON.stringify(step));

test("a station keeps its key, transition, tree edge and representation through save and reload", () => {
  const step = saved(buildResearchPathStep(at("/number/424"), station));
  const back = normalizeResearchPathStep(step);
  assert.equal(back.station_key, "studio:number.424");
  assert.equal(back.transition, "graph");
  assert.equal(back.tree_edge, station.treeEdge);
  assert.deepEqual(back.representation, station.representation);
  assert.equal(back.reason, station.reason);
  assert.deepEqual(back, step);
});

test("a key is never a position, a display text or an object, and nothing is derived", () => {
  for (const bad of ["7", 7, "משיח", "two words", "", null, {}, ["a"], "a".repeat(161)])
    assert.equal("station_key" in buildResearchPathStep(at("/number/424"), { stationKey: bad }), false, String(bad));
  const plain = buildResearchPathStep(at("/number/424"));
  for (const name of ["station_key", "transition", "tree_edge", "representation"]) assert.equal(name in plain, false);
  assert.equal("representation" in buildResearchPathStep(at("/number/424"), { representation: { visual: "מנסרה", copy: { a: 1 } } }), false);
});

test("one station from two addresses is one; another choice at the same station is another step", () => {
  const a = buildResearchPathStep(at("/number/424"), station), b = buildResearchPathStep(at("/number/424?focus=x"), station);
  assert.equal(researchPathStepKey(a), researchPathStepKey(b));
  const other = buildResearchPathStep(at("/number/424", { selection: { method: "מסתתר", expression: "משיח בן דוד" } }), station);
  assert.equal(sameResearchPathStep(a, other), false);
  assert.equal(sameResearchPathStep(a, buildResearchPathStep(at("/number/424"), { ...station, stationKey: "studio:other" })), false);
  const first = continueResearchPathContext(at("/number/424"), station);
  const again = continueResearchPathContext({ ...first.context, ...at("/number/424?focus=x") }, station);
  assert.equal(again.changed, false);
  assert.equal(again.context.journey.pendingSteps.length, 1);
  assert.equal(again.context.journey.pendingSteps[0].tree_edge, station.treeEdge);
});

test("a step saved before the key keeps its exact old identity and still opens", () => {
  const old = { step_index: 3, entity_type: "number", entity_ref: "424", label_key: "424", href: "/number/424", surface: null, lens: "number",
    locator: null, selection: null, reason: null, context: { subject: { id: "424", type: "number", label: "424", href: "/number/424" },
      selection: null, lens: "number", dimensions: {}, locale: "he" } };
  assert.equal(researchPathStepKey(old), JSON.stringify(["number", "424", "/number/424", "number", null]));
  assert.notEqual(researchPathStepKey(old), researchPathStepKey({ ...old, href: "/2029/number/424" }));
  assert.equal(contextFromResearchPathStep(old, null).subject.href, "/number/424");
  // The keyed station is not added again next to the same step saved without a key.
  assert.equal(sameResearchPathStep(old, { ...old, station_key: "studio:number.424" }), true);
});

test("saving after a keyed choice does not add the same place twice, and a late trace does not erase the station", () => {
  const chosen = continueResearchPathContext(at("/number/424", { selection: { focusKind: "expression", expression: "משיח בן דוד", method: "רגיל" } }), station).context;
  assert.equal(researchPathStepsForSave(chosen).length, 1);
  const traced = researchPathStepsForSave({ ...chosen, selection: { ...chosen.selection, findingId: "trace:1" } });
  assert.equal(traced.length, 1);
  assert.equal(traced[0].selection.findingId, "trace:1");
  assert.equal(traced[0].station_key, station.stationKey);
  assert.equal(traced[0].reason, station.reason);
});

test("the reader's language is never saved, and a saved path never changes it", () => {
  const context = at("/en/number/424?focus=x", { locale: "en" });
  const step = buildResearchPathStep(context);
  assert.equal(step.href, "/number/424?focus=x");
  assert.equal(step.context.subject.href, "/number/424?focus=x");
  assert.equal("locale" in step.context, false);
  assert.equal("locale" in buildResearchPathRepresentation(context).context, false);
  assert.equal(buildResearchPathRepresentation(context).href, "/number/424?focus=x");
  assert.equal(buildResearchPathStep(at("/en")).href, "/");
  assert.equal(buildResearchPathStep(at("/els")).href, "/els");
  assert.equal(buildResearchPathStep(at("/entity/en")).href, "/entity/en");
  assert.equal(buildResearchPathStep(at("/en//other.example")).href, "/en//other.example", "never turned into another host");
  assert.equal(contextFromResearchPathStep({ ...step, context: { ...step.context, locale: "he" } }, { locale: "en" }).locale, "en");
  const snapshot = { ok: true, path_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", steps: [step],
    representation: { context: { ...context, locale: "he" } } };
  assert.equal(contextFromResearchPathSnapshot(snapshot, { locale: "en" }).locale, "en");
  assert.equal(contextFromResearchPathSnapshot(snapshot).locale, null);
});
