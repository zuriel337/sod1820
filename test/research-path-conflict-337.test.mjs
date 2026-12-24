// A path saved from two devices: one bounded recovery with the same key, and nothing the reader chose meanwhile is lost.
import test from "node:test";
import assert from "node:assert/strict";
import { supabase } from "../src/lib/supabase.js";
import { saveResearchPathSnapshot } from "../src/lib/research/researchPathRemote.js";
import { continueResearchPathContext } from "../src/lib/research/researchPathRuntime.js";

const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const page = n => ({ subject: { id: String(n), type: "number", label: String(n), href: `/number/${n}` }, lens: "number" });
const started = continueResearchPathContext(page(1), { surface: "number" }).context;
const context = { ...started, journey: { ...started.journey, id, revisionNo: 1 } };
const later = continueResearchPathContext({ ...context, ...page(2) }, { surface: "number" }).context;

function server(t, latest = { ok: true, path_id: id, revision_no: 4, steps: [] }) {
  const calls = [];
  t.mock.method(supabase, "rpc", async (name, args) => {
    calls.push([name.replace(/^fn_research_path_|_v1$/g, ""), args.p_expected_revision_no, args.p_save_key]);
    if (name.includes("resume")) return { data: latest, error: null };
    return { data: args.p_expected_revision_no === 4 ? { ok: true, path_id: id, revision_id: id, revision_no: 5, steps: args.p_steps } : { ok: false, error: "revision_conflict" }, error: null };
  });
  return calls;
}
const save = options => saveResearchPathSnapshot({ context, chosenOnly: true, pathId: id, expectedRevisionNo: 1, saveKey: "one", ...options });

test("a conflict reads the latest revision once and saves again with the same key", async (t) => {
  const calls = server(t);
  const result = await save();
  assert.equal(result.ok, true);
  assert.deepEqual(calls, [["append", 1, "one"], ["resume", undefined, undefined], ["append", 4, "one"]]);
  const journey = result.journeyAfter(later);
  assert.equal(journey.revisionNo, 5); assert.equal(journey.id, id);
  assert.equal(journey.pendingSteps.length, later.journey.pendingSteps.length - context.journey.pendingSteps.length);
  assert.equal(journey.pendingSteps.at(-1).entity_ref, "2", "chosen while the save was out");
  assert.equal(result.journeyAfter({ ...later, journey: { ...later.journey, id: "another" } }), null, "another path is not touched");
});

test("a closed session, or a second conflict, does not try again", async (t) => {
  const calls = server(t);
  assert.equal((await save({ stillOpen: () => false })).error, "revision_conflict");
  assert.equal(calls.length, 1);
  t.mock.restoreAll();
  const again = server(t, { ok: true, path_id: id, revision_no: 3, steps: [] });
  assert.equal((await save()).error, "revision_conflict");
  assert.equal(again.length, 3);
});
