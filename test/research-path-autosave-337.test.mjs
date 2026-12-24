// Package 12.6: autosave saves only a path the reader started, and says "saved" only after the server's receipt.
import test from "node:test";
import assert from "node:assert/strict";
import { createResearchPathAutosave, startResearchPathAutosave, pathAutosaveWork, PATH_AUTOSAVE_QUIET_MS } from "../src/lib/research/researchPathAutosave2029.js";
import { PATH_AUTOSAVE_TEXT } from "../src/lib/research/pathSaveText2029.js";
import { continueResearchPathContext } from "../src/lib/research/researchPathRuntime.js";
import { researchPathStepsForSave } from "../src/lib/research/researchPathSave2029.js";

const page = n => ({ subject: { id: String(n), type: "number", label: String(n), href: `/number/${n}` }, lens: "number" });
const start = n => continueResearchPathContext(page(n), { surface: "number" }).context;
const add = (context, n) => continueResearchPathContext({ ...context, ...page(n) }, { surface: "number" }).context;
const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

// A clock and a provider: a receipt clears exactly the steps that were sent, as ResearchProvider does.
function rig(context, answers = []) {
  const r = { context, calls: [], phases: [], timers: new Map(), online: true, n: 0 };
  r.auto = createResearchPathAutosave({
    read: () => r.context, online: () => r.online, onChange: phase => r.phases.push(phase), newKey: () => `key-${++r.n}`,
    later: (run, ms) => { const t = {}; r.timers.set(t, { run, ms }); return t; }, cancel: t => r.timers.delete(t),
    save: async options => {
      const steps = researchPathStepsForSave(r.context, options);
      r.calls.push({ ...options, refs: steps.map(step => step.entity_ref) });
      const answer = answers.length ? answers.shift() : { ok: true };
      if (answer instanceof Error) throw answer;
      if (answer.during) r.context = answer.during(r.context);
      if (!answer.ok) return answer;
      r.context = { ...r.context, journey: { ...r.context.journey, id, lastSavedStep: steps.at(-1), pendingSteps: r.context.journey.pendingSteps.slice(steps.length) } };
      return { path_id: id, ...answer };
    },
  });
  r.tick = async () => { const [[t, { run, ms }]] = r.timers; r.timers.delete(t); await run(); return ms; };
  return r;
}

test("reading pages saves nothing and starts nothing", () => {
  const r = rig(page(1));
  r.auto.changed(); r.context = page(2); r.auto.changed();
  assert.equal(r.timers.size, 0);
  assert.equal(r.auto.phase, "idle");
  assert.equal(pathAutosaveWork({ ...start(1), dimensions: { journey2029Active: false } }), null, "a path that ended");
});

test("a started path is saved once after a quiet moment, without the page that is only open", async () => {
  const r = rig(start(1));
  r.auto.changed();
  r.context = add(r.context, 2); r.auto.changed();
  r.context = { ...r.context, ...page(3) }; r.auto.changed();
  assert.equal(r.timers.size, 1);
  assert.equal(await r.tick(), PATH_AUTOSAVE_QUIET_MS);
  assert.deepEqual(r.calls, [{ chosenOnly: true, saveKey: "key-1", refs: ["1", "2"] }]);
  assert.deepEqual(r.phases, ["pending", "saving", "saved"]);
  r.auto.changed();
  assert.equal(r.timers.size, 0);
  assert.equal(r.auto.phase, "saved");
});

test("a lost answer is tried again with the same key and is never called saved", async () => {
  const r = rig(start(1), [new Error("network"), { ok: false, error: "save_failed" }, { ok: true }]);
  r.auto.changed(); await r.tick();
  assert.equal(r.auto.phase, "waiting");
  assert.equal(PATH_AUTOSAVE_TEXT.waiting, "ממתין לסנכרון");
  r.auto.changed();
  assert.equal(r.timers.size, 1, "reading on does not hurry the retry");
  assert.equal(await r.tick(), 15000);
  assert.equal(await r.tick(), 60000);
  assert.deepEqual(r.calls.map(call => call.saveKey), ["key-1", "key-1", "key-1"]);
  assert.equal(r.auto.phase, "saved");
});

test("an answer without a receipt is not a save", async () => {
  const r = rig(start(1), [{ ok: true, path_id: null }]);
  r.auto.changed(); await r.tick();
  assert.equal(r.auto.phase, "waiting");
});

test("a step chosen during a save is saved after it", async () => {
  const r = rig(start(1), [{ ok: true, during: context => add(context, 2) }]);
  r.auto.changed(); await r.tick();
  assert.equal(r.auto.phase, "pending");
  await r.tick();
  assert.deepEqual(r.calls.map(call => call.refs), [["1"], ["2"]]);
  assert.equal(r.auto.phase, "saved");
});

test("a refusal stops; offline waits; only a retry continues", async () => {
  const r = rig(start(1), [{ ok: false, error: "feature_locked" }, { ok: true }]);
  r.auto.changed(); await r.tick();
  assert.equal(r.auto.phase, "stopped");
  r.auto.changed();
  assert.equal(r.timers.size, 0);
  r.online = false; await r.auto.retry();
  assert.equal(r.auto.phase, "waiting");
  assert.equal(r.calls.length, 1);
  r.online = true; await r.auto.retry();
  assert.equal(r.auto.phase, "saved");
});

test("a closed controller neither saves nor reports", async () => {
  const r = rig(start(1));
  r.auto.changed(); r.auto.close();
  assert.equal(r.timers.size, 0);
  await r.auto.retry(); r.auto.changed();
  assert.equal(r.calls.length, 0);
});

test("a path that touched the life journey is never saved by itself", async () => {
  const person = { subject: { id: "person:1", type: "person", label: "אדם", href: "/2029/journey" }, lens: "person",
    dimensions: { lifeJourneyView: "finding", lifeJourneyPersonRef: "person:1" } };
  const life = continueResearchPathContext(person, { kind: "person_life", surface: "life_journey_2029", href: "/2029/journey" }).context;
  const joined = continueResearchPathContext({ ...start(1), ...person }, { surface: "life_journey_2029", href: "/2029/journey" }).context;
  const from = continueResearchPathContext({ ...page(5), returnTo: { subject: person.subject, href: "/2029/journey", label: "אדם" } }, { surface: "number" }).context;
  for (const [name, context] of Object.entries({ life, joined, from, after: add(life, 7) })) {
    assert.ok(context.journey.pendingSteps.length, name);
    const r = rig(context);
    r.auto.changed(); assert.equal(r.timers.size, 0, name); assert.equal(pathAutosaveWork(context), null, name);
    await r.auto.retry(); assert.equal(r.calls.length, 0, name);
  }
  // The public journeys library is an ordinary place.
  assert.ok(pathAutosaveWork(continueResearchPathContext({ subject: { id: "1237", type: "topic", label: "1237", href: "/journeys/1237" }, lens: "topic" }, { surface: "journeys" }).context));
});

test("the provider's start follows the Context, uses the latest save, and stops completely", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const followers = new Set(), calls = [], phases = [], slot = { save: async () => calls.push("old") };
  let context = page(1);
  const runtime = { getSnapshot: () => ({ context }), subscribe: fn => { followers.add(fn); return () => followers.delete(fn); } };
  const move = next => { context = next; followers.forEach(fn => fn()); };
  const stop = startResearchPathAutosave(runtime, slot, phase => phases.push(phase));
  move(page(2)); t.mock.timers.tick(PATH_AUTOSAVE_QUIET_MS);
  assert.deepEqual(phases, [], "reading only");
  slot.save = async options => { calls.push(options.chosenOnly); return { ok: true, path_id: id }; };
  move(start(3)); assert.deepEqual(phases, ["pending"]);
  t.mock.timers.tick(PATH_AUTOSAVE_QUIET_MS); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, [true]); assert.equal(phases.at(-1), "saved");
  stop();
  assert.equal(followers.size, 0); assert.equal(slot.retry, null);
  move(start(4)); t.mock.timers.tick(PATH_AUTOSAVE_QUIET_MS);
  assert.deepEqual(calls, [true]);
});
