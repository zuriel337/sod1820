import { supabase } from "../supabase.js";
import { normalizeResearchContext } from "./researchContext.js";
import { buildResearchPathStep, contextFromResearchPathStep, isResearchPathId, researchPathOperationKey, researchPathStepKey } from "./researchPathRuntime.js";
import { buildResearchPathIdentityMetadata, buildResearchPathRepresentation, researchPathStepsForSave } from "./researchPathSave2029.js";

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

async function appendResearchPath({
  context,
  href = null,
  label = null,
  surface = null,
  pathId = null,
  expectedRevisionNo = null,
  saveKey = null,
  chosenOnly = false,
} = {}) {
  if (!supabase) return { ok: false, error: "supabase_unavailable" };
  const steps = researchPathStepsForSave(context, { href, label, surface, chosenOnly });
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
function journeyAfterSave(current, result) {
  return now => {
    const latest = normalizeResearchContext(now);
    if (!latest?.subject || latest.journey?.id !== current.journey?.id) return null;
    const captured = current.journey?.pendingSteps || [];
    const pending = latest.journey?.pendingSteps || [];
    const acknowledged = captured.every((step, index) => researchPathStepKey(step) === researchPathStepKey(pending[index]));
    const remaining = acknowledged ? pending.slice(captured.length) : pending;
    const position = Math.max(0, (Array.isArray(result.steps) ? result.steps.length : 1) - 1);
    return { ...latest.journey, root: current.journey?.root || current.subject,
      id: result.path_id, kind: "research_path", position: position + remaining.length,
      revisionId: result.revision_id, revisionNo: result.revision_no,
      pendingSteps: remaining, lastSavedStep: result.steps?.at(-1) || null };
  };
}

export async function saveResearchPathSnapshot({ stillOpen = () => true, ...options } = {}) {
  let result = await appendResearchPath(options);
  // One bounded recovery pass: a second tab/device may have appended after
  // this Context was loaded. Refresh the latest revision and retry with the
  // SAME operation key so a network-uncertain first write remains idempotent.
  if (stillOpen() && options.pathId && result?.error === "revision_conflict") {
    const latest = await getLatestResearchPath(options.pathId);
    if (stillOpen() && latest?.ok && Number.isInteger(latest.revision_no)) {
      result = await appendResearchPath({ ...options, expectedRevisionNo: latest.revision_no });
    }
  }
  return result?.ok ? { ...result, journeyAfter: journeyAfterSave(options.context, result) } : result;
}

export async function forkResearchPathSnapshot({
  parentPathId,
  parentRevisionId,
  branchPointStepIndex,
  context,
  href = null,
  label = null,
  surface = null,
  forkKey = null,
} = {}) {
  if (!supabase) return { ok: false, error: "supabase_unavailable" };
  if (!isResearchPathId(parentPathId) || !isResearchPathId(parentRevisionId)) {
    return { ok: false, error: "invalid_parent_path" };
  }
  const step = buildResearchPathStep(context, { href, label, surface });
  const representation = buildResearchPathRepresentation(context, { href, label, surface });
  if (!step || !representation) return { ok: false, error: "no_research_context" };

  const { data, error } = await supabase.rpc("fn_research_path_fork_v1", {
    p_parent_path_id: parentPathId,
    p_parent_revision_id: parentRevisionId,
    p_branch_point_step_index: Number.isInteger(branchPointStepIndex) ? branchPointStepIndex : 0,
    p_branch_steps: [step],
    p_identity_metadata: buildResearchPathIdentityMetadata(context),
    p_provenance: {
      source: "system-frame-2029",
      surface: cleanText(surface, 80),
    },
    p_representation: representation,
    p_fork_key: cleanText(forkKey, 160) || researchPathOperationKey("fork"),
  });
  if (error) return rpcError(error);
  return data || { ok: false, error: "fork_failed" };
}
