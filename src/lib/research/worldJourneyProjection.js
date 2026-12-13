import { canonicalResearchPublicLabel } from "../presentation/canonicalPresentation.js";
import { departEntry, historyEntryKey, readAnchor, returnDecision } from "../historyEntryMemory2029.js";
import { publicPostHref, publicPostUnitHref } from "../publicPostUrls.js";
import { buildAvailableActions, SCENE_V1_SCHEMA, TRUTH_TIERS } from "../spatial/semanticSceneCompiler.js";
import { publicBookReadingHref2029 } from "./bookPublicReadingLocation2029.js";
import { numberExpressionFocusHref } from "./numberExpressionFocus.js";
import { buildSemanticAnimationProjection } from "./semanticAnimationProjection.js";
import { sameMediaAsset, videoUrlForAnchor } from "./videoSemanticMap.js";
export const GOLDEN_WORLD_JOURNEY_878 = Object.freeze({
  id: "golden:878:v1",
  kind: "golden",
  rootValue: 878,
  label: "מסע 878",
  // ZURIEL reopened existing capabilities for this functional Preview. Other
  // builds retain the historical hold; public-source/ownership gates are unchanged.
  locked: import.meta.env?.VITE_FUNCTIONAL_UNIFIED_PREVIEW !== "true",
});

const clean = (value) => value == null ? "" : String(value).trim();
const safeInt = (value) => {
  const n = Number(value);
  return Number.isSafeInteger(n) ? n : null;
};

function firstTargetValue(row, rootValue) {
  const highlighted = Array.isArray(row?.highlight_numbers) ? row.highlight_numbers : [];
  const numbers = Array.isArray(row?.numbers) ? row.numbers : [];
  return [...highlighted, ...numbers]
    .map(safeInt)
    .find((value) => value != null && value !== rootValue) ?? null;
}

export function projectGoldenJourney878({ topicRows = [] } = {}) {
  const rootValue = GOLDEN_WORLD_JOURNEY_878.rootValue;
  const seenTargets = new Set();
  const paths = [];

  // topicRows arrive in the canonical public Topic list order (meter_score DESC → approved_at
  // DESC → id ASC). World preserves that order; it does not compute a Journey score.
  for (const row of Array.isArray(topicRows) ? topicRows : []) {
    const targetValue = firstTargetValue(row, rootValue);
    const slug = clean(row?.slug);
    if (!slug || targetValue == null || seenTargets.has(targetValue)) continue;
    seenTargets.add(targetValue);
    paths.push(Object.freeze({
      id: `878:${slug}:${targetValue}`,
      meetingSlug: slug,
      meetingTitle: clean(row?.title) || `${canonicalResearchPublicLabel("convergence")} ${targetValue}`,
      meetingSubtitle: clean(row?.subtitle) || null,
      targetValue,
      source: "topic_cards_public",
    }));
    if (paths.length >= 5) break;
  }

  return Object.freeze({
    ...GOLDEN_WORLD_JOURNEY_878,
    title: "מסע 878",
    subtitle: "878 הוא העוגן. מכאן נפתחות התכנסויות שכבר מקשרות אותו למספרים אחרים.",
    paths: Object.freeze(paths),
    source: Object.freeze({
      meetings: "topic_cards_public:number=878",
    }),
    truthNote: "המסע מציג נתיבים קיימים; הוא אינו קובע שהמסלול הוא אמת או מסקנה.",
  });
}

export async function fetchGoldenWorldJourney878() {
  // Dynamic import keeps the pure journey projector independent from browser/Supabase transport
  // in acceptance tests. The only public source used here is topic_cards_public via its canonical
  // Topic reader. We intentionally do NOT call fn_number_journey: its internal projection remains
  // a separate Number/Journey concern until that owner explicitly publishes it for this surface.
  const { fetchTopicCardList } = await import("./topicConvergence.js");
  const topics = await fetchTopicCardList({
    number: GOLDEN_WORLD_JOURNEY_878.rootValue,
    limit: 12,
    offset: 0,
    rankByMeterScore: true,
  });

  return projectGoldenJourney878({ topicRows: topics?.rows || [] });
}

// A single stop supplied by the governed reader. No discovery, inferred reverse
// edge, renderer, or grant. Review packets must never serve as the reader.
function journeyDestination(stop) {
  const { reader, sourceRef, calculation } = stop;
  if (reader?.kind === "post") {
    if (!Number.isSafeInteger(reader.post?.id) || sourceRef !== `posts:${reader.post.id}`) return null;
    const href = reader.unitId == null ? publicPostHref(reader.post) : publicPostUnitHref(reader.post, reader.unitId);
    if (!href) return null;
    if (reader.videoKey == null) return reader.item || reader.asset ? null : { href };
    const { item, videoKey } = reader;
    const { startSec, endSec } = item?.anchor ?? {};
    if (!clean(videoKey) || item?.videoKey !== videoKey || item.sourceRef !== sourceRef || !item.anchor?.id
      || item.anchor.id !== stop.locator || !/^https:\/\//.test(item.mediaUrl)
      || !sameMediaAsset(reader.asset, item.mediaUrl) || !Number.isFinite(startSec)
      || !Number.isFinite(endSec) || startSec < 0 || endSec <= startSec
      || !Number.isFinite(item.durationSec) || endSec > item.durationSec) return null;
    return { href, player: { videoKey, mediaUrl: item.mediaUrl, anchor: { id: item.anchor.id, startSec, endSec },
      seekHref: videoUrlForAnchor(item) } };
  }
  if (reader?.kind === "number") {
    if (![calculation?.expression, calculation?.method, calculation?.versionRef].every(v => typeof v === "string" && v && v === v.trim())
      || !Number.isSafeInteger(calculation.resultValue) || calculation.resultValue < 0) return null;
    return { href: numberExpressionFocusHref(calculation.resultValue, calculation) };
  }
  if (reader?.kind === "book") {
    if (!clean(reader.bookRef) || !/^\/book\/[\w-]+$/.test(reader.href) || !Number.isSafeInteger(reader.manifest?.pdfPages)
      || !sourceRef.startsWith(`${reader.bookRef}#p${reader.page}:`)) return null;
    const href = publicBookReadingHref2029(reader.href, reader.manifest, { page: reader.page });
    return href ? { href } : null;
  }
  return reader?.kind === "entity" ? { entityId: stop.focusId } : null;
}

// Pass readAllowed the opaque stop key only. It must recheck the complete
// source, evidence, endpoints, lens and entitlement on every open / Back.
export function projectSephirotStop(key, readAllowed, { reducedMotion = false, previousSignature } = {}) {
  if (typeof key !== "string" || !key.trim() || typeof readAllowed !== "function") return null;
  const stop = readAllowed(key);
  if (stop?.key !== key || stop.allowed !== true) return null;
  const { filterKey = "default", subjectId, focusId, lens, sourceRef, evidenceRef, locator, revision, truthTier, relation, calculation } = stop;
  if (![key, filterKey, subjectId, focusId, lens, sourceRef, evidenceRef, locator, revision]
    .every(v => typeof v === "string" && v.trim() === v && v)
    || !Object.values(TRUTH_TIERS).includes(truthTier)
    || [TRUTH_TIERS.CANDIDATE, TRUTH_TIERS.ENGINE_MISMATCH].includes(truthTier)) return null;
  const destination = journeyDestination(stop);
  if (!destination || Boolean(calculation) !== (stop.reader.kind === "number")) return null;

  const sceneNodes = [...new Set([subjectId, focusId])].map(id => ({ id }));
  const sceneRelations = [];
  if (relation) {
    if (!clean(relation.id) || !clean(relation.kind) || relation.from === relation.to
      || !sceneNodes.every(n => n.id === relation.from || n.id === relation.to)
      || sceneNodes.length !== 2 || evidenceRef !== `edges:${relation.id}`) return null;
    sceneRelations.push({ id: relation.id, from: relation.from, to: relation.to, kind: relation.kind, relationRef: evidenceRef });
  }
  const selection = { entityId: focusId, sourceRef, locator, versionRef: revision };
  if (calculation) {
    const { expression, method, resultValue, versionRef } = calculation;
    Object.assign(selection, { expression, method, resultValue, versionRef });
  }
  const provenance = { subjectId, filterKey, lens, sourceRef, evidenceRef, locator, revision };
  const animation = buildSemanticAnimationProjection({
    selection, provenance, truthState: truthTier, relations: sceneRelations, previousSignature, reducedMotion,
    trace: calculation && stop.trace?.versionRef === calculation.versionRef ? stop.trace : null,
  });
  // Input to the shared compiler only. scene.v1 transforms and sockets
  // remain its responsibility. Flat readers use this very same selection.
  const compilerInput = {
    filterKey,
    targetSchema: SCENE_V1_SCHEMA, subjectId, focusId, lens, selection, provenance, truthTier, sceneNodes, sceneRelations,
    availableActions: buildAvailableActions({ subjectId, sceneNodes, sceneRelations, focused: focusId, lensKeys: [lens] }),
  };
  return { key, destination, compilerInput, animation };
}

// Keep only the public resume key + revision on the existing entry anchor.
// Returning does not trust saved truth, URLs, scroll coordinates or permissions.
export function leaveSephirotStop(projection, target, entry = historyEntryKey()) {
  const anchor = readAnchor(target);
  if (!anchor || !entry || !projection) return false;
  const { subjectId, filterKey, focusId, lens, provenance } = projection.compilerInput;
  departEntry(entry, globalThis.window.scrollY, {
    ...anchor, journey: { key: projection.key, filterKey, subjectId, focusId, lens, revision: provenance.revision },
  });
  return true;
}

export function resumeSephirotStop(readAllowed, entry = historyEntryKey(), options) {
  const { returning, top, anchor } = returnDecision(entry);
  const saved = anchor?.journey;
  if (!returning || !saved || !Number.isFinite(top) || top < 0) return null;
  const projection = projectSephirotStop(saved.key, readAllowed, options);
  const input = projection?.compilerInput;
  if (!input || input.filterKey !== saved.filterKey || input.subjectId !== saved.subjectId || input.focusId !== saved.focusId
    || input.lens !== saved.lens || input.provenance.revision !== saved.revision) return null;
  return { projection, top, anchor };
}
