import { mergeResearchContext, normalizeResearchContext, normalizeResearchPathStep } from "./researchContext.js";
import { buildJourney2029ContextPatch, journey2029StateFromContext } from "./journey2029Telemetry.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function cleanText(value, max = 240) {
  if (value == null) return null;
  const text = String(value).trim().replace(/\s+/g, " ");
  return text ? text.slice(0, max) : null;
}

export function researchPathHref(value) {
  if (typeof value !== "string" || /[\\\u0000-\u0020\u007f]/.test(value)) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value.length <= 1200 ? value : null;
}
const cleanHref = researchPathHref;
// One station has one address in every language, so a language prefix is not part of it.
const withoutLanguage = (value) => typeof value === "string" && /^\/(?:he|en|ar|fr|es|ru|de|pt)(?=\/(?!\/)|[?#]|$)/i.test(value)
  ? value.slice(3).replace(/^(?!\/)/, "/") : value;

export function researchPathOperationKey(prefix = "path") {
  try {
    if (globalThis.crypto?.randomUUID) return `${prefix}:${globalThis.crypto.randomUUID()}`;
  } catch { /* noop */ }
  return `${prefix}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
}

export function isResearchPathId(value) {
  return UUID_RE.test(String(value || ""));
}

export function researchContextForPath(context) {
  const normalized = normalizeResearchContext(context);
  if (!normalized) return null;
  // Access is current authorization state, never durable Path truth. It must be
  // re-resolved when the destination surface resumes. The language belongs to the reader, not to the Path.
  const { access: _access, updatedAt: _updatedAt, locale: _locale, ...safe } = normalized;
  return safe;
}

// stationKey, transition, treeEdge and representation come only from a caller that knows them; none is ever derived here.
export function buildResearchPathStep(context, { href = null, label = null, surface = null, reason = null,
  stationKey, transition, treeEdge, representation } = {}) {
  const safe = researchContextForPath(context);
  if (!safe?.subject?.id || !safe?.subject?.type) return null;
  safe.subject = { ...safe.subject, href: withoutLanguage(safe.subject.href) };
  return normalizeResearchPathStep({
    step_index: 0, // server owns final ordering/reindexing
    entity_type: safe.subject.type,
    entity_ref: safe.subject.id,
    locator: safe.selection?.locator || null,
    label_key: safe.subject.label || cleanText(label) || safe.subject.id,
    lens: safe.lens || null,
    href: cleanHref(withoutLanguage(href || safe.subject.href)),
    surface: cleanText(surface, 80),
    selection: safe.selection || null,
    reason: cleanText(reason),
    station_key: stationKey, transition, tree_edge: treeEdge, representation,
    context: safe,
  });
}

// With a station key the address is not part of the identity. Without one the key is exactly what it always was.
export function researchPathStepKey(step) {
  const safe = normalizeResearchPathStep(step);
  if (!safe) return null;
  const { station_key: station, entity_type: type, entity_ref: ref, href, lens, selection } = safe;
  return JSON.stringify(station ? ["station", station, type, ref, lens, selection] : [type, ref, href, lens, selection]);
}

// A keyed step and an older one can only be compared by what both of them have.
export function sameResearchPathStep(a, b) {
  return a?.station_key && b?.station_key ? researchPathStepKey(a) === researchPathStepKey(b)
    : researchPathStepKey({ ...a, station_key: null }) === researchPathStepKey({ ...b, station_key: null });
}

// A late Number trace enriches the already chosen expression/method. It is
// not a new reader choice. Distinct non-null findings/versions remain distinct.
function isNumberTraceEnrichment(previous, next) {
  if (previous?.entity_type !== "number" || next?.entity_type !== "number"
    || previous.selection?.focusKind !== "expression" || previous.selection?.findingId
    || !next.selection?.findingId) return false;
  return sameResearchPathStep(previous, { ...next, selection: { ...next.selection, findingId: null } });
}
// The late trace adds to the step that was chosen; its label, reason and station stay.
const enrichStep = (previous, step) => ({ ...previous, selection: step.selection, context: step.context });

// Explicit Start/Continue only. Ordinary page/method selection does not call this.
export function continueResearchPathContext(context, options = {}) {
  const current = normalizeResearchContext(context);
  const step = buildResearchPathStep(current, options);
  if (!step) return { ok: false, error: "no_research_context" };
  const active = Boolean(journey2029StateFromContext(current));
  const pending = [...(current.journey?.pendingSteps || [])];
  if (!active && !isResearchPathId(current.journey?.id) && current.returnTo?.subject) {
    const origin = buildResearchPathStep(current.returnTo, {
      href: current.returnTo.href, label: current.returnTo.label, reason: "source_return",
    });
    if (origin && !sameResearchPathStep(origin, step)) pending.push(origin);
  }
  const previous = pending.at(-1) || current.journey?.lastSavedStep;
  const enriched = isNumberTraceEnrichment(previous, step);
  const changed = !sameResearchPathStep(previous, step) && !enriched;
  if (enriched && pending.length) pending[pending.length - 1] = enrichStep(previous, step);
  if (changed && pending.length >= 99) return { ok: false, error: "save_required" };
  if (changed) {
    step.step_index = (current.journey?.lastSavedStep?.step_index ?? -1) + pending.length + 1;
    pending.push(step);
  }
  const patch = buildJourney2029ContextPatch({
    kind: options.kind || "general_research", mode: options.mode || "organic", sourceSurface: options.surface,
  });
  const next = mergeResearchContext(current, {
    dimensions: active ? current.dimensions : { ...current.dimensions, ...patch.dimensions },
    journey: {
      ...current.journey,
      kind: "research_path",
      id: isResearchPathId(current.journey?.id) ? current.journey.id : null,
      root: current.journey?.root || pending[0]?.context.subject || current.subject,
      position: !active ? pending.length - 1 : Math.max(0, (current.journey?.position ?? -1) + (changed ? 1 : 0)),
      pendingSteps: pending,
    },
  });
  return { ok: true, context: next, started: !active, changed };
}

// chosenOnly (autosave) keeps to the steps the reader chose; an explicit save also adds the place it was pressed in.
export function researchPathStepsForSave(context, options = {}) {
  const safe = normalizeResearchContext(context);
  const pending = [...(safe?.journey?.pendingSteps || [])];
  if (options.chosenOnly) return pending;
  const step = buildResearchPathStep(safe, options);
  if (!step) return [];
  const previous = pending.at(-1) || safe.journey?.lastSavedStep;
  if (isNumberTraceEnrichment(previous, step)) {
    if (pending.length) pending[pending.length - 1] = enrichStep(previous, step);
  } else if (!sameResearchPathStep(previous, step)) pending.push(step);
  return pending;
}

export function contextFromResearchPathStep(step, current, { returnTo = null, position = 0 } = {}) {
  const safe = normalizeResearchPathStep(step);
  if (!safe || !cleanHref(safe.href)) return null;
  return normalizeResearchContext({
    ...safe.context,
    subject: { ...safe.context.subject, href: cleanHref(safe.href) },
    journey: { ...current?.journey, position },
    dimensions: { ...safe.context.dimensions, ...Object.fromEntries(Object.entries(current?.dimensions || {}).filter(([key]) => key.startsWith("journey"))) },
    locale: current?.locale,
    returnTo,
    access: null,
  });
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
    href: cleanHref(withoutLanguage(href || safe.subject?.href)),
    label: cleanText(label || safe.subject?.label || safe.subject?.id),
    surface: cleanText(surface, 80),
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

// Remote (RPC) path calls load on demand so the shell does not pay for them.
const remote = () => import("./researchPathRemote.js");
export const getLatestResearchPath = (...a) => remote().then((m) => m.getLatestResearchPath(...a));
export const saveResearchPathSnapshot = (...a) => remote().then((m) => m.saveResearchPathSnapshot(...a));
export const forkResearchPathSnapshot = (...a) => remote().then((m) => m.forkResearchPathSnapshot(...a));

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
  return cleanHref(snapshot?.representation?.href || snapshot?.representation?.context?.subject?.href);
}
