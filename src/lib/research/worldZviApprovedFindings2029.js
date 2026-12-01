import { channelUpdateOccurrenceId, contributorSourceLocator } from "./worldContributorSourceLocator.js";
import { worldPreviewMaterialExclusion } from "./worldPreviewMaterialScope.js";
import { ZVI_REVIEWED_FINDINGS } from "./zviReviewedFindings2029.js";
import { universalFindingId } from "./universalFinding.js";
import { researchPublicStatusPresentation, resolveResearchObjectPresentation } from "./researchObjectPresentation.js";
import { fullscanResearchIdForOccurrence, readFullscanDisplaySource } from "./tzviFullscanSourceProjection.js";
import { documentedClaimPartition } from "./worldFindingClusters.js";

// This reader is bounded to the existing public contributor view. The source
// contributor is provenance, not a claim that the source owner authored a row.
export const ZVI_SOURCE_CONTRIBUTOR_ID = "c66f0464-0928-490e-be9b-66d8a87e7fc8";
export const ZVI_APPROVED_PAGE_SIZE = 25;
export const ZVI_REVIEWED_PAGE_SIZE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/;
const text = (value) => value == null ? "" : String(value).replace(/\s+/g, " ").trim();
const mentionsOwner = (value) => text(value).normalize("NFKD").replace(/[\u0591-\u05c7\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").includes("צוריאל");
// Public research should not become a contact directory. Do not alter the
// stored record; keep it out of this public list pending review.
const hasContactDetails = (value) => {
  const valueText = text(value);
  return /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(valueText)
    || /(?:^|[^\d])(?:\+972[\s().\-\u2010-\u2015]*|0)(?:5\d|[23489])(?:[\s().\-\u2010-\u2015]*\d){7}(?!\d)/.test(valueText)
    || /(?:^|[^\d])\+[1-9]\d{0,2}(?:[\s().\-\u2010-\u2015]*\d){7,14}(?!\d)/.test(valueText);
};
// ONE display policy for a research row (review finding CR-X2, 13.11.2026), used by the list (project below), the exact finding
// (worldPublicFindingReader) and the share card (api/og.js). It runs over the fields those surfaces actually show, not only the
// stored statement: the stored Hebrew presentation (title, summary, source label, context line) and what the shared presenter derives
// from it. A row with a contact detail in any of them, or an owner mention in its statement, contributor or human-written Hebrew
// texts, is kept out of every surface. Nothing is stored or rewritten. (The derived fallback title is not checked for the owner
// name: the presenter itself writes it for "Zuriel research thread" statements, which stay as they are.)
function storedHebrewVariant(row) {
  const variants = row?.meta?.ext?.presentation?.variants;
  const he = variants && typeof variants === "object" ? variants.he : null;
  return he && typeof he === "object" ? he : {};
}
export function researchRowDisplayPolicyOk(row) {
  let derived;
  try { derived = resolveResearchObjectPresentation(row, { locale: "he" }) || {}; } catch { return false; }
  const he = storedHebrewVariant(row);
  const contactTexts = [row?.statement, row?.contributor, derived.title, derived.summary, derived.sourceLabel, derived.contextLine,
    he.title, he.summary, he.source_label, he.context_line];
  const ownerTexts = [row?.statement, row?.contributor, he.title, he.summary, derived.summary];
  return !contactTexts.some(hasContactDetails) && !ownerTexts.some(mentionsOwner);
}
const RESEARCH_ROLES = Object.freeze(["research_statement", "research_analysis", "extraction_observation"]);
const KIND_LABELS = Object.freeze({
  question: "שאלת מחקר", hypothesis: "השערה", observation: "תצפית",
  relation: "קשר לבדיקה", fact: "טענת מחקר", equality: "חישוב",
});
const ROLE_LABELS = Object.freeze({
  research_analysis: "ניתוח מחקרי",
  extraction_observation: "חילוץ מחקרי · לבדיקה מול המקור",
  source_material: "חומר מקור · לבדיקה",
});
const researchRole = (row) => text(row?.meta?.ext?.presentation?.statement_role);
const isExactCanonicalMatch = (row) => text(row?.status).toLowerCase() === "canonical"
  && Boolean(text(row?.promoted_node_id)) && row?.engine_verified === true
  && text(row?.engine_detail?.verification_state).toLowerCase() === "match";
const acceptedResearch = (row) => RESEARCH_ROLES.includes(researchRole(row)) || isExactCanonicalMatch(row);

function personalOnly(meta) {
  const scope = meta?.ext?.personal_scope ?? meta?.personal_scope;
  return text(typeof scope === "object" ? scope?.scope : scope).toLowerCase() === "person_only";
}

function project(row, { reviewed = false, contributorId = ZVI_SOURCE_CONTRIBUTOR_ID,
  admittedSourceRef = null, admittedSourceHref = null, allowUnverified = false } = {}) {
  const governance = researchPublicStatusPresentation(text(row?.status));
  if (!UUID.test(text(row?.id)) || (contributorId && text(row?.source_contributor_id) !== contributorId)
    || text(row?.privacy_scope).toLowerCase() !== "public"
    // The Zvi lists below are Human-Gate verified lists and stay fail-closed to a candidate. The
    // shared public discovery projection (allowUnverified) also admits a public candidate with its
    // stored status and the "טרם אומת" label (ZURIEL 12.11.2026).
    || !governance || (!governance.verified && !allowUnverified) || personalOnly(row?.meta)
    || (!reviewed && !acceptedResearch(row))
    || !researchRowDisplayPolicyOk(row)) return null;
  const source = contributorSourceLocator(row.source_ref, { slug: "tzvi-opoc" });
  const sourceId = channelUpdateOccurrenceId(row.source_ref);
  const ocrFlags = [row?.meta?.ext?.wa_channel_intake?.ocr_used, row?.meta?.ext?.presentation?.ocr_used,
    row?.meta?.ext?.ocr_used, row?.meta?.ocr_used];
  const statement = text(row.statement);
  const chars = Array.from(statement);
  const title = chars.slice(0, 240).join("") || (governance.verified ? "ממצא ציבורי מאושר" : "ממצא ציבורי");
  const zviCluster = row.source_contributor_id === ZVI_SOURCE_CONTRIBUTOR_ID ? documentedClaimPartition(row) : null;
  return Object.freeze({
    id: text(row.id),
    sourceRef: admittedSourceRef || (sourceId && source.exact ? `channel_updates:${sourceId}` : null),
    findingRef: universalFindingId({
      kind: "research-object",
      sourceIdentity: { researchObjectId: text(row.id) },
      subjectKey: text(row.id),
    }),
    href: `/world?${new URLSearchParams({ finding: text(row.id) })}`,
    publicationState: text(row.status).toLowerCase(),
    // This DTO does not carry enough scoped truth evidence to certify a state.
    verificationState: null,
    title,
    displayTerms: (Array.isArray(row.terms) ? row.terms : []).filter(term =>
      typeof term === "string" && /\p{L}/u.test(term) && title.includes(term)).slice(0, 12),
    summaryTruncated: chars.length > 240,
    contributor: text(row.contributor) || null,
    kindLabel: KIND_LABELS[text(row.kind).toLowerCase()] || "ממצא מחקר",
    roleLabel: ROLE_LABELS[researchRole(row)] || null,
    status: text(row.status).toLowerCase(),
    statusLabel: governance.label,
    humanGateVerified: governance.verified,
    createdAt: TIMESTAMP.test(text(row.created_at)) ? text(row.created_at) : null,
    ocrNeedsReview: /ocr/i.test(text(row.statement))
      || ocrFlags.some((flag) => flag === true || text(flag).toLowerCase() === "true"),
    findingHref: `/world?${new URLSearchParams({ finding: text(row.id) })}`,
    sourceHref: admittedSourceRef ? admittedSourceHref : (source.exact ? source.href : null),
    ...(row.source_contributor_id === ZVI_SOURCE_CONTRIBUTOR_ID ? { zviSource: true, zviCluster } : {}),
  });
}

// Shared admission/presentation seam, not another contributor-specific corpus.
// Public discovery must keep these guards instead of admitting every approved row.
export async function publicResearchPresentationEligible(row, { subtle = globalThis.crypto?.subtle } = {}) {
  if (!project(row, { reviewed: true, contributorId: null, allowUnverified: true })
    || worldPreviewMaterialExclusion(row, "research_object")) return false;
  if (acceptedResearch(row)) return true;
  // This historical manifest reviews exact Zvi identities only. It cannot certify
  // a different contributor, changed wording or an arbitrary approved source.
  if (text(row.source_contributor_id) !== ZVI_SOURCE_CONTRIBUTOR_ID) return false;
  const entry = ZVI_REVIEWED_FINDINGS.find((item) => item.id === row.id);
  return Boolean(entry && await reviewedFingerprint(row, subtle) === entry.fingerprint);
}

export function projectPublicResearchFinding(row, { sourceRef, sourceHref = null } = {}) {
  if (!sourceRef) return null;
  return project(row, { reviewed: true, contributorId: null, allowUnverified: true,
    admittedSourceRef: sourceRef, admittedSourceHref: sourceHref });
}

async function livePublicSourceIds(client, rows) {
  const ids = [...new Set(rows.map((row) => channelUpdateOccurrenceId(row?.source_ref)).filter(Boolean))];
  if (!ids.length) return new Set();
  const result = await client.from("channel_updates").select("id,status,channel").in("id", ids).eq("status", "live");
  if (result.error || !Array.isArray(result.data)) throw result.error || new Error("public_sources_unavailable");
  return new Set(result.data.filter((source) => text(source?.status) === "live"
    && !worldPreviewMaterialExclusion(source, "source_message")).map((source) => text(source?.id)));
}

async function reviewedFingerprint(row, subtle) {
  if (!subtle || typeof subtle.digest !== "function" || typeof TextEncoder === "undefined") {
    throw new Error("review_digest_unavailable");
  }
  const source = JSON.stringify([row.id, row.kind, row.statement, row.contributor, row.source_ref]);
  const digest = await subtle.digest("SHA-256", new TextEncoder().encode(source));
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
}

/**
 * Independently reviewed exact findings. The manifest is metadata only; each
 * record is fetched anonymously and pinned to its precise source and text.
 * The injected manifest/subtle options exist to verify this boundary in tests.
 */
export async function fetchZviReviewedFindingsPage({
  client, cursor = null, pageSize = ZVI_REVIEWED_PAGE_SIZE,
  manifest = ZVI_REVIEWED_FINDINGS, subtle = globalThis.crypto?.subtle,
} = {}) {
  const index = cursor == null ? 0 : cursor.index;
  if (!client || !Array.isArray(manifest) || !Number.isSafeInteger(index) || index < 0 || index > manifest.length
    || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > ZVI_REVIEWED_PAGE_SIZE) {
    throw new Error("invalid_reviewed_findings_page");
  }
  if (!subtle || typeof subtle.digest !== "function" || typeof TextEncoder === "undefined") throw new Error("review_digest_unavailable");
  const entries = manifest.slice(index, index + pageSize);
  const ids = entries.map((entry) => text(entry?.id));
  if (entries.some((entry) => !UUID.test(text(entry?.id)) || !/^[a-f0-9]{64}$/.test(text(entry?.fingerprint)))
    || new Set(ids).size !== ids.length) throw new Error("invalid_review_manifest");
  if (!entries.length) return Object.freeze({ rows: [], nextCursor: null, hasMore: false, omittedUnavailable: false, omittedForReview: false });
  const result = await client.from("world_contributor_research_v1")
    .select("id,created_at,kind,statement,contributor,source,source_ref,source_contributor_id,status,privacy_scope,meta,engine_verified,engine_detail,promoted_node_id,value,terms,relates")
    .in("id", ids).eq("source_contributor_id", ZVI_SOURCE_CONTRIBUTOR_ID)
    .eq("privacy_scope", "public").in("status", ["approved", "canonical"]);
  if (result.error || !Array.isArray(result.data)) throw result.error || new Error("reviewed_findings_unavailable");
  const byId = new Map(result.data.map((row) => [text(row?.id), row]));
  const foundCount = entries.filter((entry) => byId.has(entry.id)).length;
  const checked = (await Promise.all(entries.map(async (entry) => {
    const row = byId.get(entry.id);
    if (!row || (await reviewedFingerprint(row, subtle)) !== entry.fingerprint) return null;
    return !worldPreviewMaterialExclusion(row, "research_object") && project(row, { reviewed: true }) ? row : null;
  }))).filter(Boolean);
  const liveIds = await livePublicSourceIds(client, checked);
  const available = checked.filter((row) => liveIds.has(channelUpdateOccurrenceId(row.source_ref)));
  const nextIndex = index + entries.length;
  const hasMore = nextIndex < manifest.length;
  return Object.freeze({
    rows: available.map((row) => project(row, { reviewed: true })).filter(Boolean),
    nextCursor: hasMore ? { index: nextIndex } : null,
    hasMore,
    omittedUnavailable: foundCount < entries.length || available.length < checked.length,
    omittedForReview: checked.length < foundCount,
  });
}

/** One page, requested by the visitor; no writes, model calls or graph changes. */
const topicRequests = new WeakMap();

function readPublicTopics(client) {
  const previous = topicRequests.get(client);
  if (previous && Date.now() - previous.at < 300000) return previous.request;
  const request = Promise.resolve(client.from("topic_cards_public").select("id,slug,node_id").eq("status", "approved").limit(1000))
    .then(({ data, error }) => {
      if (error || !Array.isArray(data) || data.length >= 1000) throw error || new Error("public_topic_index_incomplete");
      return data;
    });
  topicRequests.set(client, { at: Date.now(), request });
  request.catch(() => { if (topicRequests.get(client)?.request === request) topicRequests.delete(client); });
  return request;
}

export async function fetchZviApprovedFindingsPage({ client, cursor = null, pageSize = ZVI_APPROVED_PAGE_SIZE, withoutTopic = false } = {}) {
  if (!client || (cursor && (!UUID.test(text(cursor.id)) || !TIMESTAMP.test(text(cursor.createdAt))))
      || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 50) throw new Error("invalid_public_findings_page");
  let query = client.from("world_contributor_research_v1")
    .select("id,created_at,kind,statement,contributor,source,source_ref,source_contributor_id,status,privacy_scope,meta,engine_verified,engine_detail,promoted_node_id,value,terms,relates")
    .eq("source_contributor_id", ZVI_SOURCE_CONTRIBUTOR_ID)
    .eq("privacy_scope", "public").in("status", ["approved", "canonical"])
    .or("meta->ext->presentation->>statement_role.in.(research_statement,research_analysis,extraction_observation),and(status.eq.canonical,promoted_node_id.not.is.null,engine_verified.eq.true,engine_detail->>verification_state.eq.match)")
    .not("statement", "ilike", "%צוריאל%")
    .order("created_at", { ascending: false }).order("id", { ascending: false });
  if (cursor) query = query.or(`created_at.lt."${cursor.createdAt}",and(created_at.eq."${cursor.createdAt}",id.lt.${cursor.id})`);
  const { data, error } = await query.limit(pageSize + 1);
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error("public_findings_unavailable");
  const page = data.slice(0, pageSize);
  // An approved research object is not sufficient to make its source public.
  // Confirm the exact source through the anonymous client before exposing text.
  const vetted = page.filter((row) => project(row) && !worldPreviewMaterialExclusion(row, "research_object"));
  const liveIds = await livePublicSourceIds(client, vetted);
  const eligible = vetted.filter((row) => liveIds.has(channelUpdateOccurrenceId(row?.source_ref)));
  let filtered = eligible;
  if (withoutTopic && eligible.length) {
    const [topics, { documentedTopicTargets }] = await Promise.all([readPublicTopics(client), import("./worldPublicFindingReader.js")]);
    const ids = new Set(topics.map(row => row.id)), slugs = new Set(topics.map(row => row.slug));
    const nodes = new Set(topics.map(row => row.node_id).filter(Boolean));
    filtered = eligible.filter(row => {
      const targets = documentedTopicTargets(row);
      return !targets.ids.some(id => ids.has(id)) && !targets.slugs.some(slug => slugs.has(slug))
        && !targets.nodeIds.some(id => nodes.has(id));
    });
  }
  const visible = filtered.map(row => project(row)).filter(Boolean);
  const last = page.at(-1);
  const nextCursor = data.length > pageSize ? { id: text(last?.id), createdAt: text(last?.created_at) } : null;
  if (nextCursor && (!UUID.test(nextCursor.id) || !TIMESTAMP.test(nextCursor.createdAt))) throw new Error("public_findings_cursor_unavailable");
  return Object.freeze({
    rows: visible,
    hasMore: data.length > pageSize,
    nextCursor,
    omittedUnavailable: eligible.length < vetted.length,
    omittedForReview: vetted.length < page.length,
  });
}

// Shared, bounded reader for exact structured value or exact source occurrence.
// Results still pass the same public, identity, review and live-source guards.
async function fetchZviExactFindingsPage({ client, cursor, pageSize, manifest, subtle, filter }) {
  const reviewedById = new Map(manifest.map((entry) => [text(entry?.id), text(entry?.fingerprint)]));
  const fullscanId = filter.type === "source" ? fullscanResearchIdForOccurrence(filter.sourceRef) : null;
  const displaySources = new Map();
  const projectionOptions = row => displaySources.has(row.id)
    ? { reviewed: true, contributorId: null, admittedSourceRef: displaySources.get(row.id),
      admittedSourceHref: contributorSourceLocator(displaySources.get(row.id), { slug: "tzvi-opoc" }).href }
    : { reviewed: true };
  let query = client.from("world_contributor_research_v1")
    .select("id,created_at,kind,statement,contributor,source,source_ref,source_contributor_id,status,privacy_scope,meta,engine_verified,engine_detail,promoted_node_id,value")
    .eq("privacy_scope", "public").in("status", ["approved", "canonical"])
    .order("created_at", { ascending: false }).order("id", { ascending: false });
  if (fullscanId) query = query.or(`and(source_contributor_id.eq.${ZVI_SOURCE_CONTRIBUTOR_ID},or(source_ref.eq.${filter.sourceRef},source_ref.like.${filter.sourceRef}#%)),id.eq.${fullscanId}`);
  else query = query.eq("source_contributor_id", ZVI_SOURCE_CONTRIBUTOR_ID);
  if (filter.type === "number") query = query.eq("value", filter.value);
  else if (!fullscanId) query = query.or(`source_ref.eq.${filter.sourceRef},source_ref.like.${filter.sourceRef}#%`);
  if (cursor) query = query.or(`created_at.lt."${cursor.createdAt}",and(created_at.eq."${cursor.createdAt}",id.lt.${cursor.id})`);
  const { data, error } = await query.limit(pageSize + 1);
  if (error || !Array.isArray(data)) throw error || new Error("zvi_exact_findings_unavailable");
  const page = data.slice(0, pageSize);
  const checks = await Promise.all(page.map(async (row) => {
    if (filter.type === "number" && (
      // Do not coerce missing, blank or boolean values to zero.
      row?.value == null || !["number", "string"].includes(typeof row.value)
      || (typeof row.value === "string" && !row.value.trim())
      || !Number.isSafeInteger(Number(row.value)) || Number(row.value) !== filter.value
    )) return null;
    if (row?.id === fullscanId) {
      const display = await readFullscanDisplaySource(client, row);
      if (display?.sourceRef !== filter.sourceRef) return null;
      displaySources.set(row.id, display.sourceRef);
    }
    const rowSourceRef = text(row?.source_ref);
    if (!displaySources.has(row.id) && filter.type === "source" && rowSourceRef !== filter.sourceRef
      && !rowSourceRef.startsWith(`${filter.sourceRef}#`)) return null;
    if (worldPreviewMaterialExclusion(row, "research_object") || !project(row, projectionOptions(row))) return null;
    if (acceptedResearch(row)) return row;
    const fingerprint = reviewedById.get(text(row.id));
    if (!/^[a-f0-9]{64}$/.test(fingerprint || "")) return null;
    return await reviewedFingerprint(row, subtle) === fingerprint ? row : null;
  }));
  const vetted = checks.filter(Boolean);
  const liveIds = await livePublicSourceIds(client, vetted);
  const eligible = vetted.filter((row) => displaySources.has(row.id) || liveIds.has(channelUpdateOccurrenceId(row?.source_ref)));
  const last = page.at(-1);
  const nextCursor = data.length > pageSize ? { id: text(last?.id), createdAt: text(last?.created_at) } : null;
  if (nextCursor && (!UUID.test(nextCursor.id) || !TIMESTAMP.test(nextCursor.createdAt))) {
    throw new Error("zvi_exact_findings_cursor_unavailable");
  }
  return Object.freeze({
    rows: eligible.map((row) => filter.type === "number"
      ? Object.freeze({ ...project(row, { reviewed: true }), claimedNumber: filter.value })
      : Object.freeze({ ...project(row, projectionOptions(row)), sourceOccurrenceRef: text(row.source_ref) })),
    hasMore: data.length > pageSize,
    nextCursor,
    omittedUnavailable: eligible.length < vetted.length,
    omittedForReview: vetted.length < page.length,
  });
}

/**
 * Lookup by a structured value; it is a claim, not a verified calculation or
 * graph relation. An unclassified record requires its reviewed fingerprint.
 */
export async function fetchZviNumberFindingsPage({
  client, value, cursor = null, pageSize = ZVI_APPROVED_PAGE_SIZE,
  manifest = ZVI_REVIEWED_FINDINGS, subtle = globalThis.crypto?.subtle,
} = {}) {
  if (!client || !Number.isSafeInteger(value) || !Array.isArray(manifest)
    || (cursor && (!UUID.test(text(cursor.id)) || !TIMESTAMP.test(text(cursor.createdAt))))
    || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 50) {
    throw new Error("invalid_zvi_number_findings_page");
  }
  return fetchZviExactFindingsPage({ client, cursor, pageSize, manifest, subtle, filter: { type: "number", value } });
}

/**
 * Lookup of one exact public channel occurrence, including anchored claims
 * under that same source_ref. Text, another source prefix and arbitrary
 * caller-provided PostgREST fragments are never used to select a source.
 */
export async function fetchZviSourceFindingsPage({
  client, sourceRef, cursor = null, pageSize = ZVI_APPROVED_PAGE_SIZE,
  manifest = ZVI_REVIEWED_FINDINGS, subtle = globalThis.crypto?.subtle,
} = {}) {
  const sourceId = typeof sourceRef === "string" ? channelUpdateOccurrenceId(sourceRef) : null;
  if (!client || !sourceId || sourceRef !== `channel_updates:${sourceId}` || !Array.isArray(manifest)
    || (cursor && (!UUID.test(text(cursor.id)) || !TIMESTAMP.test(text(cursor.createdAt))))
    || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 50) {
    throw new Error("invalid_zvi_source_findings_page");
  }
  return fetchZviExactFindingsPage({ client, cursor, pageSize, manifest, subtle, filter: { type: "source", sourceRef } });
}
