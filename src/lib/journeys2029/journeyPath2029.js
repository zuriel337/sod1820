// Royal Journeys · one join point for every room (337, 26.12.2026).
// A room's research journey IS the existing research path: ResearchProvider keeps it in the shared Context
// (context.journey.pendingSteps) and saves it through fn_research_path_* (researchPathRemote.js). A journey of package 14 is the
// same path, read as stations. This file only translates between the two; it keeps no store, no room state and no copy.
// The life journey is never read here: its steps are left out, and a list never shows it.
import { normalizeResearchContext, normalizeResearchPathStep } from "../research/researchContext.js";
import { contextFromResearchPathStep, isNumberTraceEnrichment } from "../research/researchPathRuntime.js";
import { stationFindingId, stationMethodVersion, withMethodVersion } from "../research/stationFinding.js";
import { PICK_SOURCES, cleanPickedFrom, hasLifeTrace } from "./journeyModel2029.js";

// The room a step was taken in, by the surface name the room already passes to continueResearchPath.
export const SURFACE_PICK = Object.freeze({
  books: "book", book: "book", number: "number", els: "cipher", topic: "topic", world: "world", reality: "stream", stream: "stream",
  heichal: "hall", gematria: "calculator", "calculator-pro-2029": "calculator", journey: "journey", journey_2029: "journey",
});

export const pickSourceOfSurface = (surface) => (Object.hasOwn(SURFACE_PICK, surface) ? SURFACE_PICK[surface] : null);
export const isLifeStep = (step) => !step || step.surface === "life_journey_2029" || hasLifeTrace(step);

/** A path step as a station: the same envelope, plus where it was taken (picked_from) when the room is known. */
export function stationFromPathStep(step) {
  if (isLifeStep(step)) return null;
  const safe = normalizeResearchPathStep(step);
  if (!safe) return null;
  const source = pickSourceOfSurface(safe.surface);
  const from = source && cleanPickedFrom({ source, ref: safe.entity_ref, href: safe.href, station_key: safe.station_key });
  return { ...safe, ...(from && { picked_from: from }) };
}

/** The stations of the journey the reader is walking now, in order, without the life journey. */
export function stationsFromResearchContext(context) {
  const steps = [...(context?.journey?.lastSavedStep ? [context.journey.lastSavedStep] : []), ...(context?.journey?.pendingSteps || [])];
  return steps.map(stationFromPathStep).filter(Boolean);
}

/** What a station says it is: the room, the method, the calculation, the result, and the way back. Display only. */
export function stationTrace(station) {
  const s = station?.selection || station?.context?.selection || {};
  const source = station?.picked_from?.source || pickSourceOfSurface(station?.surface);
  return {
    room: source ? PICK_SOURCES[source] : null,
    label: station?.label_key || null,
    method: s.method || null,
    methodVersion: station ? stationMethodVersion(station) : null,
    // The same id a reader gets for this finding in the calculator, on the number page and in the Hall.
    findingId: station ? stationFindingId(station) : null,
    partner: s.crossingPartner || null,
    // A result from an experimental method says so; it is never shown as a verified finding.
    verification: station?.representation?.verification || null,
    expression: s.expression || s.term || null,
    result: s.resultValue ?? null,
    locus: s.skip != null ? { term: s.term || null, skip: s.skip, start: s.start ?? null, corpus: s.corpus || null } : null,
    locator: station?.locator || s.locator || null,
    href: station?.href || null,
  };
}

// One station is one exact focus: the same number in another phrase, method, partner or cipher locus is another station, and so is
// another chosen version of the method or another chosen finding, exactly as the live path keeps them (sameResearchPathStep).
// The version written beside the choice when a station is saved (stationFinding.js) is not a choice: the same place walked again,
// after the method's version moved, is still one station and keeps the version it was saved with.
const FOCUS = ["expression", "method", "methodVersion", "findingId", "crossingPartner", "term", "skip", "start"];
const focusOf = (s) => FOCUS.map((k) => s?.selection?.[k] ?? null).join("\u001f");
const sameStation = (a, b) => a.entity_type === b.entity_type && a.entity_ref === b.entity_ref && (a.locator || null) === (b.locator || null)
  && (a.href || null) === (b.href || null) && focusOf(a) === focusOf(b);

/**
 * Save the journey the reader is walking: a new one, or the next revision of one of theirs (pathId).
 * The store is the journeys store (local in a preview, remote through 14a on the site); stations already in it are not doubled.
 */
export async function saveJourneyFromContext(store, context, { pathId = null, title = null, saveKey = null } = {}) {
  // In the cloud the save is the provider's append of the steps still pending. A life-journey trace refuses the whole save:
  // dropping it silently would hide from the reader that something private was about to be stored (the 14a rule).
  if (store.appendFromContext) {
    const pending = normalizeResearchContext(context)?.journey?.pendingSteps || [];
    if (pending.some(isLifeStep)) return { ok: false, error: "life_journey_private" };
    if (!pending.length) return pathId ? { ...(await store.latest(pathId)), unchanged: true } : { ok: false, error: "save_required" };
    const latest = pathId ? await store.latest(pathId) : null;
    if (pathId && !latest?.ok) return latest || { ok: false, error: "not_found" };
    return store.appendFromContext(context, { pathId, expectedRevisionNo: latest?.revision_no ?? null, savedCount: latest?.steps?.length ?? null, saveKey });
  }
  const walked = stationsFromResearchContext(context).map(withMethodVersion);
  if (!walked.length) return { ok: false, error: "save_required" };
  if (!pathId) return store.create({ title: title || walked[0].label_key || "מסע", stations: walked });
  const latest = await store.latest(pathId);
  if (!latest?.ok) return latest || { ok: false, error: "not_found" };
  // A finding that arrived late for a choice already saved is not a new choice (isNumberTraceEnrichment).
  const fresh = walked.filter((s) => !latest.steps.some((t) => sameStation(s, t) || isNumberTraceEnrichment(t, s)));
  if (!fresh.length) return { ...latest, unchanged: true };
  return store.save(pathId, { stations: [...latest.steps, ...fresh], expectedRevisionNo: latest.revision_no });
}

/** "המסעות שלי": every journey of the reader, never the life journey. */
export async function myJourneys(store) {
  const r = await store.list();
  // Until 14a's list_v1 is applied the cloud has no list; the latest journey still opens (resume_v1 with no id), honestly as one.
  if (r?.error === "not_applied" && store.latest) {
    const last = await store.latest(null);
    if (!last?.ok || !last.steps?.length || last.steps.some(isLifeStep)) return { ok: true, partial: "list_not_applied", total: 0, items: [] };
    return { ok: true, partial: "list_not_applied", total: 1, items: [{ path_id: last.path_id, revision_no: last.revision_no, station_count: last.steps.length,
      title: last.representation?.label || last.steps[0]?.label_key || "המסע האחרון", life_journey: false }] };
  }
  if (!r?.ok) return r;
  const items = r.items.filter((j) => !j.life_journey);
  return { ...r, total: items.length, items };
}

/** Reopen a saved journey at a station: the room's exact Context and its address, through the provider's own reader. */
export function reopenAtStation(station, current, { position = 0 } = {}) {
  if (isLifeStep(station)) return null;
  const context = contextFromResearchPathStep(station, current, { position });
  return context ? { context, href: context.subject?.href || station.href || null } : null;
}

/**
 * Pick a saved journey up again, at its last station or at the one the reader chose: the room's exact Context, with the journey
 * active in the provider's own resumed shape (journey.id, lastSavedStep, nothing pending). A reader keeps several journeys and
 * moves between them; the next station is added to the one that is active, and saving it makes its next revision.
 */
export async function resumeJourney(store, pathId, current = null, { index = null } = {}) {
  const latest = await store.latest(pathId);
  if (!latest?.ok || !latest.steps?.length || latest.steps.some(isLifeStep)) return null;
  const at = index == null ? latest.steps.length - 1 : Math.max(0, Math.min(latest.steps.length - 1, index));
  const back = reopenAtStation(latest.steps[at], current, { position: at });
  if (!back) return null;
  const context = normalizeResearchContext({ ...back.context, journey: { kind: "research_path", id: pathId,
    root: latest.steps[0].context?.subject || null, position: at, revisionNo: latest.revision_no ?? null,
    pendingSteps: [], lastSavedStep: latest.steps.at(-1) } });
  return { context, href: back.href, stations: latest.steps.map(stationFromPathStep).filter(Boolean), revisionNo: latest.revision_no };
}
