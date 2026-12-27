// What a saved path sends and what it gives back (research path v1). It loads with a save, a fork or a resume, never with a page.
import { normalizeResearchContext } from "./researchContext.js";
import { buildResearchPathStep, cleanPathText, enrichStep, isNumberTraceEnrichment, researchContextForPath, researchPathHref,
  sameResearchPathStep, withoutLanguage } from "./researchPathRuntime.js";
import { withMethodVersion } from "./stationFinding.js";

// chosenOnly (autosave) keeps to the steps the reader chose; an explicit save also adds the place it was pressed in.
export function researchPathStepsForSave(context, options = {}) {
  const safe = normalizeResearchContext(context);
  const pending = [...(safe?.journey?.pendingSteps || [])];
  if (options.chosenOnly) return pending.map(withMethodVersion);
  const step = buildResearchPathStep(safe, options);
  if (!step) return [];
  const previous = pending.at(-1) || safe.journey?.lastSavedStep;
  if (isNumberTraceEnrichment(previous, step)) {
    if (pending.length) pending[pending.length - 1] = enrichStep(previous, step);
  } else if (!sameResearchPathStep(previous, step)) pending.push(step);
  return pending.map(withMethodVersion);
}

export function buildResearchPathRepresentation(context, { href = null, label = null, surface = null } = {}) {
  const safe = researchContextForPath(context);
  if (!safe) return null;
  // Pending steps travel in p_steps. Keep the revision representation bounded.
  if (safe.journey) {
    const { pendingSteps: _pending, lastSavedStep: _last, ...identity } = safe.journey;
    safe.journey = identity;
  }
  return {
    schema: "research-context-v1",
    href: researchPathHref(withoutLanguage(href || safe.subject?.href)),
    label: cleanPathText(label || safe.subject?.label || safe.subject?.id),
    surface: cleanPathText(surface, 80),
    context: safe,
  };
}

export function buildResearchPathIdentityMetadata(context) {
  const safe = researchContextForPath(context);
  const root = safe?.journey?.root || safe?.subject;
  if (!root) return {};
  return {
    root_type: root.type,
    root_ref: root.id,
    root_label: root.label || root.id,
  };
}

// current is the reader's context now: a saved Path returns the research, never another language.
export function contextFromResearchPathSnapshot(snapshot, current = null) {
  if (!snapshot?.ok) return null;
  const context = researchContextForPath(snapshot?.representation?.context);
  if (!context) return null;
  const stepCount = Array.isArray(snapshot.steps) ? snapshot.steps.length : 0;
  return normalizeResearchContext({
    ...context,
    locale: current?.locale,
    access: null,
    journey: {
      root: context.journey?.root || context.subject,
      id: snapshot.path_id,
      kind: "research_path",
      position: Math.max(0, stepCount - 1),
      revisionId: snapshot.revision_id || null,
      revisionNo: snapshot.revision_no ?? null,
      pendingSteps: [],
      lastSavedStep: snapshot.steps?.at(-1) || null,
    },
  });
}

export function resumeHrefFromResearchPath(snapshot) {
  if (!snapshot?.ok) return null;
  return researchPathHref(snapshot?.representation?.href || snapshot?.representation?.context?.subject?.href);
}
