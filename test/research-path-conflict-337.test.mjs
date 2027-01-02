// A path saved from two devices: one bounded recovery with the same key, and nothing the reader chose meanwhile is lost.
import test from "node:test";
import assert from "node:assert/strict";
import { supabase } from "../src/lib/supabase.js";
import { forkResearchPathSnapshot, saveResearchPathSnapshot } from "../src/lib/research/researchPathRemote.js";
import { contextFromResearchPathStep, continueResearchPathContext } from "../src/lib/research/researchPathRuntime.js";
import { stationFindingId } from "../src/lib/research/stationFinding.js";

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
  let open = 1; // open when the save goes out, closed when its answer comes back
  assert.equal((await save({ stillOpen: () => open-- > 0 })).error, "revision_conflict");
  assert.equal(calls.length, 1);
  t.mock.restoreAll();
  const again = server(t, { ok: true, path_id: id, revision_no: 3, steps: [] });
  assert.equal((await save()).error, "revision_conflict");
  assert.equal(again.length, 3);
});

// Branching (י6). The path has three saved stations; the reader stands on one of them or on a page of their own.
const revision = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const saved = [1, 2, 3].map((n, step_index) => ({ ...continueResearchPathContext(page(n), { surface: "number" }).context.journey.pendingSteps[0], step_index }));
const parent = { ok: true, path_id: id, revision_id: revision, revision_no: 3, steps: saved };
const resumed = { ...page(3), journey: { kind: "research_path", id, revisionId: revision, revisionNo: 3, position: 2, pendingSteps: [], lastSavedStep: saved[2] } };
const word = { subject: { id: "358", type: "number", label: "358", href: "/number/358" }, selection: { expression: "משיח", method: "רגיל", resultValue: 358, focusKind: "expression" }, lens: "number" };
function forks(t, answer) {
  const sent = [];
  t.mock.method(supabase, "rpc", async (name, args) => {
    if (name.includes("resume")) return { data: parent, error: null };
    sent.push(args); return answer(sent.length, args);
  });
  return sent;
}
const made = args => ({ data: { ok: true, path_id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", revision_id: revision, revision_no: 1, steps: [...saved.slice(0, args.p_branch_point_step_index + 1), ...args.p_branch_steps].map((s, step_index) => ({ ...s, step_index })) }, error: null });
const fork = (context, options) => forkResearchPathSnapshot({ parentPathId: id, parentRevisionId: revision, context, surface: "number", ...options });

test("a branch's first station carries the version of its method, so it names its finding like a saved one", async (t) => {
  const sent = forks(t, (n, args) => made(args));
  const result = await fork({ ...resumed, ...word });
  assert.equal(result.ok, true);
  assert.equal(sent[0].p_branch_point_step_index, 2);
  assert.equal(sent[0].p_branch_steps[0].representation.method_version, "1");
  assert.ok(stationFindingId(sent[0].p_branch_steps[0]));
  const journey = result.journeyAfter({ ...resumed, ...word });
  assert.deepEqual([journey.id, journey.position, journey.pendingSteps.length], [result.path_id, 3, 0]);
});

test("one attempt keeps one key until it is answered; a confirmed branch, or another place, gets its own", async (t) => {
  const sent = forks(t, (n, args) => n === 1 ? { data: null, error: { code: "network", message: "lost" } } : made(args));
  const attempt = {};
  assert.equal((await fork({ ...resumed, ...word }, { attempt })).ok, false);
  assert.equal((await fork({ ...resumed, ...word }, { attempt })).ok, true);
  assert.equal(sent[0].p_fork_key, sent[1].p_fork_key, "the answer was lost: the server is asked for the same branch");
  await fork({ ...resumed, ...word }, { attempt });
  assert.notEqual(sent[2].p_fork_key, sent[1].p_fork_key, "a second branch the reader asked for");
  attempt.fork = { signature: "another", key: "fork:another" };
  await fork({ ...resumed, ...word }, { attempt });
  assert.notEqual(sent[3].p_fork_key, "fork:another");
});

test("a branch never starts with stations that still wait, in a closed session, or from the life journey", async (t) => {
  const sent = forks(t, (n, args) => made(args));
  const waiting = continueResearchPathContext({ ...resumed, ...page(4) }, { surface: "number" }).context;
  assert.equal((await fork(waiting)).error, "pending_not_saved");
  assert.equal((await fork(resumed, { stillOpen: () => false })).error, "session_unavailable");
  const life = { subject: { id: "p1", type: "person", label: "x", href: "/2029/journey" }, lens: "life" };
  assert.equal((await fork({ ...resumed, ...life })).error, "life_journey_private");
  assert.equal(sent.length, 0);
});

test("branching at a station does not show it twice, at the end or in the middle", async (t) => {
  const sent = forks(t, (n, args) => made(args));
  assert.equal((await fork(contextFromResearchPathStep(saved[2], resumed, { position: 2 }))).steps.length, 3);
  assert.equal((await fork(contextFromResearchPathStep(saved[1], resumed, { position: 1 }))).steps.length, 2);
  assert.deepEqual(sent.map(a => [a.p_branch_point_step_index, a.p_branch_steps.length]), [[2, 0], [1, 0]]);
});

test("a station chosen after going back says which one it left from, and stays right when another device saved first", async (t) => {
  const go = (c, n) => continueResearchPathContext({ ...c, ...page(n) }, { surface: "number" }).context;
  const forward = go(resumed, 4);
  assert.equal("transition" in forward.journey.pendingSteps[0], false, "going on from the end is not a branch");
  const back = go(contextFromResearchPathStep(saved[0], resumed, { position: 0 }), 4);
  assert.equal(back.journey.pendingSteps[0].transition, "branch:0");
  assert.equal(back.journey.position, 3, "the reader stands on the new station");
  const on = go(back, 5);
  assert.equal("transition" in on.journey.pendingSteps[1], false, "the next one follows it");
  // Back to a station that still waits (3), then on: it left from 3. Two stations of another device come before it, so it becomes 5.
  const again = go(contextFromResearchPathStep(on.journey.pendingSteps[0], on, { position: 3 }), 6);
  assert.equal(again.journey.pendingSteps[2].transition, "branch:3");
  const appended = [];
  const latest = { ...parent, revision_no: 5, steps: [...saved, ...saved.slice(0, 2)] };
  t.mock.method(supabase, "rpc", async (name, args) => {
    if (name.includes("resume")) return { data: latest, error: null };
    appended.push(args.p_steps);
    return { data: args.p_expected_revision_no === 5 ? { ok: true, path_id: id, revision_id: revision, revision_no: 6, steps: [...latest.steps, ...args.p_steps].map((s, step_index) => ({ ...s, step_index })) } : { ok: false, error: "revision_conflict" }, error: null };
  });
  const result = await saveResearchPathSnapshot({ context: again, chosenOnly: true, pathId: id, expectedRevisionNo: 3, saveKey: "one" });
  assert.deepEqual(appended.at(-1).map(s => s.transition ?? null), ["branch:0", null, "branch:5"]);
  // The save leaves the reader where they are: on a saved station, on one that moved, or at the end.
  const at = position => result.journeyAfter({ ...again, journey: { ...again.journey, position } }).position;
  assert.deepEqual([at(0), at(3), at(5)], [0, 5, 7]);
});

test("nothing is sent when the reader left before the save file loaded", async (t) => {
  const calls = server(t);
  assert.equal((await saveResearchPathSnapshot({ context, chosenOnly: true, saveKey: "one", stillOpen: () => false })).error, "session_unavailable");
  assert.equal(calls.length, 0);
});
