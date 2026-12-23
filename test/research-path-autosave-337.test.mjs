// Package 12.6: autosave saves only a path the reader started, and says "saved" only after the server's receipt.
import test from "node:test";
import assert from "node:assert/strict";
import { createResearchPathAutosave, pathAutosaveWork, PATH_AUTOSAVE_QUIET_MS, PATH_AUTOSAVE_TEXT } from "../src/lib/research/researchPathAutosave2029.js";
import { continueResearchPathContext, researchPathStepsForSave } from "../src/lib/research/researchPathRuntime.js";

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
