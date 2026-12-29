import { supabase } from "../supabase.js";
import { normalizeResearchContext } from "./researchContext.js";
import { buildResearchPathStep, contextFromResearchPathStep, isResearchPathId, researchPathOperationKey, researchPathStepKey, sameResearchPathStep } from "./researchPathRuntime.js";
import { buildResearchPathIdentityMetadata, buildResearchPathRepresentation, researchPathStepsForSave } from "./researchPathSave2029.js";
import { pathAutosaveWork } from "./researchPathAutosave2029.js";
import { withMethodVersion } from "./stationFinding.js";
import { moveBranchMarks } from "./pathBranchMark2029.js";

// One file for everything that starts with a save or a resume: the frame knows one address and loads nothing before it.
export { contextFromResearchPathSnapshot, resumeHrefFromResearchPath } from "./researchPathSave2029.js";
export { startResearchPathAutosave } from "./researchPathAutosave2029.js";

function cleanText(value, max = 240) {
  if (value == null) return null;
  const text = String(value).trim().replace(/\s+/g, " ");
  return text ? text.slice(0, max) : null;
}

function rpcError(error, fallback = "research_path_unavailable") {
  if (!error) return null;
  return {
    ok: false,
    error: error.code || fallback,
    message: error.message || fallback,
  };
}

export async function getLatestResearchPath(pathId = null) {
  if (pathId != null && !isResearchPathId(pathId)) return { ok: false, error: "invalid_path_id" };
  if (!supabase) return { ok: false, error: "supabase_unavailable" };
  const { data, error } = await supabase.rpc("fn_research_path_resume_v1", {
    p_path_id: isResearchPathId(pathId) ? pathId : null,
  });
  if (error) return rpcError(error);
  return data || { ok: false, error: "not_found" };
}

// How many stations of this path the reader's own copy knows as saved.
const savedStations = journey => (journey?.lastSavedStep ? journey.lastSavedStep.step_index + 1 : 0);

async function appendResearchPath({
  context,
  href = null,
  label = null,
  surface = null,
  pathId = null,
  expectedRevisionNo = null,
  saveKey = null,
  chosenOnly = false,
  savedCount = null,
} = {}) {
  if (!supabase) return { ok: false, error: "supabase_unavailable" };
  const known = savedStations(context?.journey);
  const steps = moveBranchMarks(researchPathStepsForSave(context, { href, label, surface, chosenOnly }), known, savedCount == null ? 0 : savedCount - known);
  // Without an explicit save the path resumes at the last step the reader chose, not at a page that was only open.
  const place = chosenOnly ? contextFromResearchPathStep(steps.at(-1), context, { position: context?.journey?.position }) : null;
  const representation = place ? buildResearchPathRepresentation(place, { surface }) : buildResearchPathRepresentation(context, { href, label, surface });
  if (!representation?.context?.subject) return { ok: false, error: "no_research_context" };
  if (pathId != null && !isResearchPathId(pathId)) return { ok: false, error: "invalid_path_id" };
  if (!steps.length && pathId) return getLatestResearchPath(pathId);
  if (!steps.length || steps.length > 100) return { ok: false, error: "save_required" };

  const { data, error } = await supabase.rpc("fn_research_path_append_v1", {
    p_path_id: isResearchPathId(pathId) ? pathId : null,
    p_steps: steps,
    p_identity_metadata: buildResearchPathIdentityMetadata(context),
    p_provenance: {
      source: "system-frame-2029",
      surface: cleanText(surface, 80),
    },
    p_representation: representation,
    p_expected_revision_no: Number.isInteger(expectedRevisionNo) ? expectedRevisionNo : null,
    p_save_key: cleanText(saveKey, 160) || researchPathOperationKey("save"),
  });
  if (error) return rpcError(error);
  return data || { ok: false, error: "save_failed" };
}

// The steps that were sent are done; what the reader chose meanwhile stays pending.
function journeyAfterSave(current, result, sent) {
  return now => {
    const latest = normalizeResearchContext(now);
    if (!latest?.subject || latest.journey?.id !== current.journey?.id) return null;
    const captured = current.journey?.pendingSteps || [];
    const pending = latest.journey?.pendingSteps || [];
    const acknowledged = captured.every((step, index) => researchPathStepKey(step) === researchPathStepKey(pending[index]));
    const remaining = acknowledged ? pending.slice(captured.length) : pending;
    const total = Array.isArray(result.steps) ? result.steps.length : 1;
    // A reader who went back to an earlier station stays on it; the save does not move them to the end.
    const first = savedStations(current.journey), at = latest.journey?.position;
    const back = Number.isInteger(at) && at < first + sent - 1 ? at + (at < first ? 0 : total - sent - first) : null;
    return { ...latest.journey, root: current.journey?.root || current.subject,
      id: result.path_id, kind: "research_path", position: back ?? Math.max(0, total - 1) + remaining.length,
      revisionId: result.revision_id, revisionNo: result.revision_no,
      pendingSteps: remaining, lastSavedStep: result.steps?.at(-1) || null };
  };
}

export async function saveResearchPathSnapshot({ stillOpen = () => true, ...options } = {}) {
  // This file loads with the first save. The reader may have signed out or changed account meanwhile, and nothing of theirs is sent then.
  if (!stillOpen()) return { ok: false, error: "session_unavailable" };
  let result = await appendResearchPath(options);
  // One bounded recovery pass: a second tab/device may have appended after
  // this Context was loaded. Refresh the latest revision and retry with the
  // SAME operation key so a network-uncertain first write remains idempotent.
  if (stillOpen() && options.pathId && result?.error === "revision_conflict") {
    const latest = await getLatestResearchPath(options.pathId);
    if (stillOpen() && latest?.ok && Number.isInteger(latest.revision_no)) {
      result = await appendResearchPath({ ...options, expectedRevisionNo: latest.revision_no, savedCount: latest.steps?.length ?? null });
    }
  }
  return result?.ok ? { ...result, journeyAfter: journeyAfterSave(options.context, result, researchPathStepsForSave(options.context, options).length) } : result;
}

// The branch is the reader's path now. The stations up to the branch point keep their places; what was chosen while it was being made waits in it.
function journeyAfterFork(context, result) {
  return now => {
    const steps = result.steps || [], live = normalizeResearchContext(now)?.journey;
    const pending = (live?.id === context.journey?.id ? live?.pendingSteps || [] : []).map((step, index) => ({ ...step, step_index: steps.length + index }));
    return { root: context.journey?.root || context.subject, id: result.path_id, kind: "research_path",
      position: Math.max(0, steps.length - 1) + pending.length, revisionId: result.revision_id, revisionNo: result.revision_no,
      pendingSteps: pending, lastSavedStep: steps.at(-1) || null };
  };
}

// waited: the reader's journey before the waiting stations were saved, so a place chosen among them is still the same place after it.
function branchPoint(asked, journey, waited) {
  if (!Number.isInteger(asked)) return Number.isInteger(journey?.position) ? journey.position : 0;
  const last = waited?.pendingSteps?.at(-1)?.step_index;
  return last == null || asked < savedStations(waited) ? asked : asked + savedStations(journey) - 1 - last;
}

// attempt: a slot the caller keeps for this reader. The same branch asked for again after a lost answer goes with the same key, and the
// server returns the branch it already made. The stations still waiting are the caller's to save first; with any of them, no branch starts.
export async function forkResearchPathSnapshot({
  parentPathId,
  parentRevisionId,
  branchPointStepIndex,
  context,
  href = null,
  label = null,
  surface = null,
  forkKey = null,
  attempt = {},
  waited = null,
  stillOpen = () => true,
} = {}) {
  if (!supabase) return { ok: false, error: "supabase_unavailable" };
  if (!stillOpen()) return { ok: false, error: "session_unavailable" };
  if (context?.journey?.pendingSteps?.length) return { ok: false, error: "pending_not_saved" };
  if (!isResearchPathId(parentPathId) || !isResearchPathId(parentRevisionId)) {
    return { ok: false, error: "invalid_parent_path" };
  }
  const step = buildResearchPathStep(context, { href, label, surface });
  const representation = buildResearchPathRepresentation(context, { href, label, surface });
  if (!step || !representation) return { ok: false, error: "no_research_context" };
  // The life journey stays private and closed: the autosave's own rule, on the station the branch would open with.
  if (!pathAutosaveWork({ ...context, dimensions: { ...context.dimensions, journey2029Active: true }, journey: { ...context.journey, kind: "research_path", pendingSteps: [step] } })) {
    return { ok: false, error: "life_journey_private" };
  }
  const index = branchPoint(branchPointStepIndex, context.journey, waited);
  // A branch taken while standing on its own branch point does not show that station twice.
  let point = context.journey?.lastSavedStep;
  if (point?.step_index !== index) {
    const parent = await getLatestResearchPath(parentPathId);
    if (!parent?.ok) return { ok: false, error: parent?.error || "fork_failed" };
    if (!stillOpen()) return { ok: false, error: "session_unavailable" };
    point = parent.revision_id === parentRevisionId ? parent.steps?.[index] : null;
  }
  const branchSteps = point && sameResearchPathStep(point, step) ? [] : [withMethodVersion(step)];
  const signature = JSON.stringify([parentPathId, parentRevisionId, index, branchSteps.map(researchPathStepKey)]);
  if (attempt.fork?.signature !== signature) attempt.fork = { signature, key: researchPathOperationKey("fork") };

  const { data, error } = await supabase.rpc("fn_research_path_fork_v1", {
    p_parent_path_id: parentPathId,
    p_parent_revision_id: parentRevisionId,
    p_branch_point_step_index: index,
    p_branch_steps: branchSteps,
    p_identity_metadata: buildResearchPathIdentityMetadata(context),
    p_provenance: {
      source: "system-frame-2029",
      surface: cleanText(surface, 80),
    },
    p_representation: representation,
    p_fork_key: cleanText(forkKey, 160) || attempt.fork.key,
  });
  if (error) return rpcError(error);
  if (!data?.ok) return data || { ok: false, error: "fork_failed" };
  attempt.fork = null;
  return { ...data, journeyAfter: journeyAfterFork(context, data) };
}
