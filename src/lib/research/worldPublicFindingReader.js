import { CONTRIBUTOR_RESEARCH_VIEW_FALLBACK, readContributorResearchView } from "./contributorResearchView.js";
import { publicPostHref, publicPostUnitHref } from "../publicPostUrls.js";
import { getPublicResearchClient } from "./researchViewMode.js";
import { publicResearchPresentationEligible, projectPublicResearchFinding, researchRowDisplayPolicyOk,
  ZVI_SOURCE_CONTRIBUTOR_ID } from "./worldZviApprovedFindings2029.js";
import { contributorSourceLocator, worldChannelOccurrenceHref } from "./worldContributorSourceLocator.js";
import { publicStorageMedia } from "../mediaEgressGuard.js";
import { fullscanOccurrenceForResearchId, readFullscanDisplaySource } from "./tzviFullscanSourceProjection.js";
import { worldPreviewMaterialExclusion } from "./worldPreviewMaterialScope.js";
import { documentedClaimPartition } from "./worldFindingClusters.js";
import { recordedFindingCalculation, sourceContainsFindingExpression, relatedFindingWording,
  readZviFindingNumberLink } from "./zviFindingEvidence.js";
import {
  buildWorldAllResearchProjection,
  findWorldPublicResearchFinding,
} from "./worldAllResearchProjection.js";

import { RESEARCH_PUBLIC_VISIBLE_STATUSES, RESEARCH_VERIFIED_PUBLIC_STATUSES } from "./researchObjectPresentation.js";

// ZURIEL 12.11.2026: an exact public finding is viewable whatever its stored status;
// candidates keep that status and are presented as "טרם אומת" (never promoted here).
const PUBLIC_RESEARCH_STATUSES = RESEARCH_PUBLIC_VISIBLE_STATUSES;
const MAX_TOPIC_TARGETS = 24;
// topic_cards.id/node_id are UUID columns, while documented number/entity tree
// keys can also be numeric or namespaced (e.g. 476, gw:...). Never put those
// values into a UUID PostgREST filter: that fails the entire public finding.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const findingPromiseCache = new Map();
const clean = (value) => value == null ? "" : String(value).trim();

function findingDisplayCalculations(row, finding, recorded, visibleText) {
  const detail = row.engine_detail || {};
  const visible = phrase => typeof phrase === "string" && phrase.trim() &&
    visibleText.some(text => text.includes(phrase));
  if (finding.verification === "match" && row.engine_verified === true) {
    if (recorded) return [recorded];
    if (detail.verified_via === "same-line source support + gematria_api" && detail.method === "ragil"
      && Number.isSafeInteger(row.value) && Array.isArray(detail.claims)) {
      return detail.claims.filter(claim => claim?.value === row.value && visible(claim.expression)
        && sourceContainsFindingExpression(claim.source_line, claim.expression)
        && sourceContainsFindingExpression(claim.source_line, String(claim.value)))
        .slice(0, 8).map(({ expression, value }) => ({ expression, value, method: "רגיל" }));
    }
  }
  if (finding.verification !== "match" && visible(detail.claimed_expression) &&
    clean(detail.claimed_method) && Number.isSafeInteger(row.value)) {
    return [{ expression: detail.claimed_expression, method: detail.claimed_method, value: row.value, pending: true,
      reviewLabel: finding.verification === "mismatch" ? "לא תאם בבדיקה" : "ממתין לאימות" }];
  }
  return [];
}

async function exactDisplayedTextFingerprint(value) {
  const text = clean(value).replace(/\s+/g, " ");
  if (!text || !globalThis.crypto?.subtle || typeof TextEncoder === "undefined") return null;
  try {
    const bytes = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
  } catch { return null; }
}

function verifiedWebUrl(value) {
  const text = clean(value);
  if (!/^https?:\/\//i.test(text)) return null;
  try {
    const url = new URL(text);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
function channelUpdateId(sourceRef) {
  const match = /^channel_updates:([^#]+)(?:#.*)?$/i.exec(clean(sourceRef));
  return match && match[1] ? match[1] : null;
}

export function documentedTopicTargets(row) {
  const matches = Array.isArray(row?.meta?.ext?.wa_channel_intake?.tree_matches)
    ? row.meta.ext.wa_channel_intake.tree_matches
    : [];
  const ids = [];
  const slugs = [];
  const nodeIds = [];
  const add = (list, value) => {
    const key = clean(value);
    if (key && !list.includes(key) && ids.length + slugs.length + nodeIds.length < MAX_TOPIC_TARGETS) list.push(key);
  };
  for (const match of matches) {
    const type = clean(match?.type).toLowerCase();
    const key = clean(match?.key);
    if (!key) continue;
    if (type === "topic") {
      if (UUID.test(key)) add(ids, key);
      else add(slugs, key);
    } else if ((type === "entity" || type === "number") && UUID.test(key)) add(nodeIds, key);
  }
  if (UUID.test(clean(row?.promoted_node_id))) add(nodeIds, row?.promoted_node_id);
  return { ids, slugs, nodeIds };
}

function postgrestValue(value) {
  return `"${clean(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

// These are persisted verification records. Engine result vectors, incidental
// numbers in prose and method alternatives are deliberately outside this lookup.
function numberClaimEvidence(value) {
  return [
    { scope: "direct_atomic_claims_only", verification_state: "match", claims: [
      { state: "match", claimed_value: value, engine_value: value },
    ] },
    { compound: { kind: "number-product-equals-phrase", status: "ENGINE_VERIFIED_COMPOSITE",
      computedTotal: value, operand: { ok: true, status: "verified", value } } },
  ];
}

export function storedPublicFindingNumberMatch(row, value, includeClaims = false) {
  if (!Number.isSafeInteger(value) || value < 0) return null;
  if (row?.value != null && /^\d+$/.test(String(row.value)) && Number(row.value) === value) return "stored-value";
  if (!includeClaims) return null;
  const targets = row?.meta?.ext?.wa_channel_intake?.tree_matches;
  if (Array.isArray(targets) && targets.some((entry) => entry?.type === "number" && entry.key === String(value))) return "documented-number-target";
  if (row?.engine_verified !== true) return null;
  const detail = row.engine_detail;
  if (detail?.scope === "direct_atomic_claims_only" && detail.verification_state === "match"
    && Array.isArray(detail.claims) && detail.claims.some((claim) => claim?.state === "match"
      && claim.claimed_value === value && claim.engine_value === value)) return "verified-source-claim";
  const { compound } = detail || {};
  if (compound?.kind === "number-product-equals-phrase" && compound.status === "ENGINE_VERIFIED_COMPOSITE"
    && compound.computedTotal === value && compound.operand?.ok === true
    && compound.operand.status === "verified" && compound.operand.value === value) return "verified-source-claim";
  return null;
}

function documentedNumbers(row) {
  const targets = row?.meta?.ext?.wa_channel_intake?.tree_matches;
  const claims = row?.engine_detail?.claims;
  const candidates = [
    row.value,
    ...(Array.isArray(targets) ? targets.filter((entry) => entry?.type === "number").map((entry) => entry.key) : []),
    ...(Array.isArray(claims) ? claims.map((claim) => claim?.claimed_value) : []),
    row?.engine_detail?.compound?.computedTotal,
  ];
  return [...new Set(candidates.filter((value) => /^\d+$/.test(String(value))).map(Number))]
    .filter((value) => storedPublicFindingNumberMatch(row, value, true)).slice(0, 24);
}

function topicTargetFilter(targets) {
  return [
    targets.ids.length ? `id.in.(${targets.ids.map(postgrestValue).join(",")})` : null,
    targets.slugs.length ? `slug.in.(${targets.slugs.map(postgrestValue).join(",")})` : null,
    targets.nodeIds.length ? `node_id.in.(${targets.nodeIds.map(postgrestValue).join(",")})` : null,
  ].filter(Boolean).join(",");
}

async function readExactSource(client, sourceRef) {
  const id = channelUpdateId(sourceRef);
  if (!id) {
    const source = exactPublicSource(sourceRef);
    if (source && ["gallery_images", "posts"].includes(source.family)) {
      const admitted = (await publicDiscoverySources(client, [{ source_ref: sourceRef }], false, Boolean(source.locator))).get(source.ref);
      if (!admitted) throw new Error("public_finding_source_unavailable");
      return { row: null, excludedRefs: [], sourceHref: admitted.sourceHref, sourceLocatorMissing: source.family === "posts"
        && clean(sourceRef).includes("#") && !admitted.unitHref };
    }
    return { row: null, excludedRefs: [] };
  }
  const { data, error } = await client.from("channel_updates")
    .select("id,channel,status,link_url,text,contributor_id")
    .eq("id", id)
    .eq("status", "live")
    .maybeSingle();
  if (error) throw error;
  if (!data || clean(data.id) !== id) throw new Error("public_finding_source_unavailable");
  const isOrGeula = clean(data.channel).toLowerCase() === "or-geula";
  return {
    row: data,
    excludedRefs: isOrGeula ? [`channel_updates:${id}`] : [],
  };
}

async function readDocumentedTopics(client, row) {
  const filter = topicTargetFilter(documentedTopicTargets(row));
  if (!filter) return [];
  // Published Topic view only: a do-not-publish card would link to a Topic that cannot open.
  const { data, error } = await client.from("topic_cards_public")
    .select("id,created_at,approved_at,slug,title,subtitle,image_ids,numbers,highlight_numbers,status,quality,meter_score,created_by,node_id")
    .eq("status", "approved")
    .or(filter)
    .limit(MAX_TOPIC_TARGETS);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

async function readWorldPublicFindingById(id, publicClient) {
  const wanted = clean(id);
  if (!wanted) return null;
  const client = publicClient();
  const { data: researchObject, error } = await client.from("research_objects")
    .select("id,created_at,kind,statement,terms,value,relates,source,source_ref,contributor,confidence,engine_verified,engine_detail,evidence,status,privacy_scope,promoted_node_id,parent_id,meta")
    .eq("id", wanted)
    .eq("privacy_scope", "public")
    .in("status", PUBLIC_RESEARCH_STATUSES)
    .maybeSingle();
  if (error) throw error;
  if (!researchObject || clean(researchObject.id) !== wanted) return null;
  // Extraction fix (13.11.2026): the exact finding follows the same display policy as the list and the share card, over the fields it
  // shows (the stored Hebrew presentation as well as the statement; review finding CR-X2) - for every status.
  if (!researchRowDisplayPolicyOk(researchObject)) return null;
  // A candidate has not passed the Human Gate, so it opens by id only when it would also be listed (research role, no excluded
  // material), exactly the admission of the finding pages.
  if (clean(researchObject.status).toLowerCase() === "candidate" && !await publicResearchPresentationEligible(researchObject)) return null;

  const fullscan = await readFullscanDisplaySource(client, researchObject);
  const [source, topics] = await Promise.all([
    readExactSource(client, fullscan?.sourceRef || researchObject.source_ref),
    readDocumentedTopics(client, researchObject),
  ]);
  const projection = buildWorldAllResearchProjection({
    researchObjects: [researchObject],
    topics,
    excludedChannelSourceRefs: source.excludedRefs,
  });
  const finding = findWorldPublicResearchFinding(projection, wanted);
  if (!finding) return null;
  const sourceHref = (fullscan && contributorSourceLocator(fullscan.sourceRef, { slug: "tzvi-opoc" }).href)
    || source.sourceHref
    || (source.row?.contributor_id === ZVI_SOURCE_CONTRIBUTOR_ID
      && contributorSourceLocator(researchObject.source_ref, { slug: "tzvi-opoc" }).href)
    || verifiedWebUrl(source.row?.link_url) || verifiedWebUrl(source.row?.text)
    || (source.row ? worldChannelOccurrenceHref(researchObject.source_ref) : null);
  const recordedCalculation = recordedFindingCalculation(researchObject);
  const visibleText = [finding.statement, finding.secondary].filter(Boolean);
  const displayTerms = (Array.isArray(researchObject.terms) ? researchObject.terms : [])
    .filter(term => typeof term === "string" && /\p{L}/u.test(term) &&
    visibleText.some(text => text.includes(term))).slice(0, 12);
  const displayCalculations = findingDisplayCalculations(researchObject, finding, recordedCalculation, visibleText);
  const sourceContributor = source.row?.contributor_id === ZVI_SOURCE_CONTRIBUTOR_ID
    ? { label: "צבי (OPOC)", href: "/community/researcher/tzvi-opoc" } : null;
  const attributionLabel = source.row && !source.row.contributor_id
    ? [finding.attributionLabel, "זהות המחבר טרם אומתה מול המקור"].filter(Boolean).join(" · ") : finding.attributionLabel;
  return { ...finding, displayTerms, displayCalculations, documentedNumbers: documentedNumbers(researchObject), attributionLabel, sourceContributor, sourceLocatorMissing: source.sourceLocatorMissing === true,
    ...(sourceContributor ? { zviCluster: documentedClaimPartition(researchObject),
      expressionInSource: Boolean(recordedCalculation && sourceContainsFindingExpression(source.row.text, recordedCalculation.expression)) } : {}),
    ...(sourceHref ? { sourceHref } : {}), ...(recordedCalculation ? { recordedCalculation } : {}) };
}

/**
 * One exact anonymous World finding read. It performs one research-object request and at most
 * two bounded enrichments (the exact channel source and documented Topic targets). A rejected
 * request is evicted so retry is real; no admin/session payload is ever cached.
 */
export function fetchWorldPublicFindingById(id, {
  publicClient = getPublicResearchClient,
  cache = publicClient === getPublicResearchClient,
} = {}) {
  const wanted = clean(id);
  if (!wanted) return Promise.resolve(null);
  // These display substitutions must re-admit the channel on every lookup.
  if (fullscanOccurrenceForResearchId(wanted)) return readWorldPublicFindingById(wanted, publicClient);
  if (!cache) return readWorldPublicFindingById(wanted, publicClient);
  if (findingPromiseCache.has(wanted)) return findingPromiseCache.get(wanted);
  const request = readWorldPublicFindingById(wanted, publicClient)
    .catch((error) => {
      findingPromiseCache.delete(wanted);
      throw error;
    });
  findingPromiseCache.set(wanted, request);
  return request;
}

export function clearWorldPublicFindingCache() {
  findingPromiseCache.clear();
}

const DISCOVERY_FIELDS = "id,created_at,kind,statement,contributor,source,source_ref,source_contributor_id,status,privacy_scope,meta,engine_verified,engine_detail,promoted_node_id,value,terms,relates";
// research_objects has no source join; the contributor is resolved only from the admitted live source.
const DISCOVERY_TABLE_FIELDS = DISCOVERY_FIELDS.replace(",source_contributor_id", "");
const TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/;
function exactPublicSource(ref) {
  const value = clean(ref);
  const match = /^(channel_updates|gallery_images):([0-9a-f-]{36})(?:#.*)?$/i.exec(value);
  if (match && UUID.test(match[2])) return { family: match[1].toLowerCase(), id: match[2], ref: `${match[1].toLowerCase()}:${match[2]}` };
  const post = /^posts:([1-9]\d*)(?:#(.*))?$/.exec(value);
  return post && Number.isSafeInteger(Number(post[1])) ? { family: "posts", id: Number(post[1]), ref: `posts:${post[1]}`, locator: post[2] } : null;
}

// Re-admit exact sources anonymously using their existing owners. Bot logs and
// unknown families do NOT become public merely because a finding is approved.
async function publicDiscoverySources(client, rows, numberMaterial = false, verifyPostUnit = false) {
  const sources = new Map(rows.map((row) => exactPublicSource(row.source_ref)).filter(Boolean).map((source) => [source.ref, source]));
  const admitted = new Map();
  const channels = [...sources.values()].filter((source) => source.family === "channel_updates");
  if (channels.length) {
    const result = await client.from("channel_updates").select(numberMaterial
      ? "id,status,channel,contributor_id,expires_at,image_url,created_at"
      : "id,status,channel,contributor_id")
      .in("id", channels.map((source) => source.id)).eq("status", "live");
    if (result.error || !Array.isArray(result.data)) throw result.error || new Error("public_sources_unavailable");
    for (const row of result.data) {
      const ref = `channel_updates:${row.id}`;
      // contributorId is an internal provenance join (the view's source_contributor_id); never output.
      if (sources.has(ref) && row.status === "live" && !worldPreviewMaterialExclusion(row, "source_message")
        && (!row.expires_at || Date.parse(row.expires_at) > Date.now())) admitted.set(ref, {
        sourceRef: ref, sourceHref: null, contributorId: clean(row.contributor_id) || null,
        ...(numberMaterial ? { hasMedia: Boolean(publicStorageMedia(row.image_url)), createdAt: row.created_at } : {}),
      });
    }
  }
  const media = [...sources.values()].filter((source) => source.family === "gallery_images");
  const posts = [...sources.values()].filter((source) => source.family === "posts");
  if (media.length || posts.length) {
    const { fetchGallerySourceContext, fetchPublicWorldPostSource } = await import("./entityHubProjection.js");
    const { gallerySourceHref2029 } = await import("./topicSourceContext.js");
    for (let offset = 0; offset < media.length; offset += 12) {
      const batch = media.slice(offset, offset + 12);
      const context = await fetchGallerySourceContext({ imageIds: batch.map((source) => source.id), client });
      for (const source of batch) {
        const occurrence = context.items?.flatMap((item) => item.occurrences || [])
          .find((entry) => entry.provenance?.sourceRef === source.ref && entry.legacyPlacement?.galleryImageId === source.id);
        const href = occurrence && gallerySourceHref2029(occurrence.legacyPlacement.wpGalleryId, source.id);
        if (href) admitted.set(source.ref, { sourceRef: source.ref, sourceHref: href });
      }
    }
    // Bound concurrency as well as page size; no source-content/engine requests.
    for (let offset = 0; offset < posts.length; offset += 4) {
      await Promise.all(posts.slice(offset, offset + 4).map(async (source) => {
        const post = await fetchPublicWorldPostSource({ postId: source.id, includeContent: verifyPostUnit, client });
        if (post?.id !== source.id || !clean(post.slug)) return;
        let unitHref = null;
        if (source.locator && rows.length === 1 && publicPostUnitHref(post, source.locator)) {
          const { publicProvenPostSourceUpdates } = await import("./postSourceUpdates2029.js");
          if (publicProvenPostSourceUpdates(post).some(unit => unit.targetId === source.locator)) unitHref = publicPostUnitHref(post, source.locator);
          else if (verifyPostUnit) {
            // A newly published, authored unit can be a source without being a
            // certified timeline update. Check its exact section in the public
            // article on demand; the post-only fallback remains safe.
            const { locateUnitFragment } = await import("./unitFragmentSavePlan2029.js");
            if (locateUnitFragment(post.content, source.locator).ok) unitHref = publicPostUnitHref(post, source.locator);
          }
        }
        admitted.set(source.ref, { sourceRef: source.ref, sourceHref: unitHref || publicPostHref(post), unitHref });
      }));
    }
  }
  return admitted;
}

/**
 * Admission of UNREVIEWED public candidates for a surface that lists them outside a finding page (the World feed).
 * Extraction fix (13.11.2026): a candidate has not passed the Human Gate, so before it is listed it must pass the SAME
 * admission as a row on a finding page: research role, no contact details, no owner mention, no excluded material
 * (publicResearchPresentationEligible), the same text rules for its evidence line, and an exact, LIVE, allowed source
 * (publicDiscoverySources). Anything unclear is dropped; a failing source read throws and the caller lists nothing.
 */
export async function admitPublicCandidateRows(client, rows) {
  const eligible = (await Promise.all((Array.isArray(rows) ? rows : []).map(async (row) => {
    if (!await publicResearchPresentationEligible(row)) return null;
    // The feed card also shows the evidence line: it must pass the same text rules as the statement.
    if (clean(row.evidence) && !await publicResearchPresentationEligible({ ...row, statement: row.evidence })) return null;
    return row;
  }))).filter(Boolean);
  if (!eligible.length) return [];
  const sources = await publicDiscoverySources(client, eligible);
  return eligible.filter((row) => sources.has(exactPublicSource(row.source_ref)?.ref));
}

/** One paginated discovery lens over existing finding/source identities.
 * Number/text/source/contributor are filters, never graph relations or verification.
 * No contributor filter is imposed unless explicitly requested by a source home.
 * Two stable tiers (ZURIEL 12.11.2026): Human-Gate verified findings in their existing
 * newest-first order, then public candidates ("טרם אומת") in the same order. A candidate
 * page never precedes the end of the verified tier, so candidates cannot displace it.
 */
export async function fetchWorldPublicFindingsPage({ client = getPublicResearchClient(),
  value = null, query = "", sourceRef = null, contributorId = null, cursor = null, pageSize = 25,
  groupByExactText = false, numberMaterial = false, batchKey = null, exactStatement = null, includeZviWording = false,
  verifiedPostUnitsOnly = false,
} = {}) {
  const q = clean(query).replace(/\s+/g, " ");
  const source = sourceRef == null ? null : exactPublicSource(sourceRef);
  const scopeParts = [value, q, source?.ref || null, contributorId];
  if (numberMaterial || batchKey) scopeParts.push(numberMaterial, batchKey);
  if (exactStatement != null) scopeParts.push(exactStatement);
  if (verifiedPostUnitsOnly) scopeParts.push("verified-post-units");
  const scope = JSON.stringify(scopeParts);
  const phase = cursor?.phase == null ? "verified" : cursor.phase;
  const tierStart = cursor?.start === true;
  if (!client || (numberMaterial && value == null) || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 50
    || (value != null && (!Number.isSafeInteger(value) || value < 0))
    || q.length > 160 || /[\u0000-\u001f]/.test(q)
    || (sourceRef != null && (!source || source.ref !== sourceRef))
    || (contributorId != null && !UUID.test(contributorId))
    || (batchKey != null && (!/^[A-Za-z0-9_-]{1,96}$/.test(batchKey) || phase !== "verified"))
    || (verifiedPostUnitsOnly && (phase !== "verified" || pageSize > 8 || numberMaterial))
    || (exactStatement != null && (contributorId !== ZVI_SOURCE_CONTRIBUTOR_ID || typeof exactStatement !== "string"
      || !exactStatement.trim() || exactStatement.length > 1500))
    || !["verified", "candidate"].includes(phase)
    || (cursor && cursor.scope !== scope)
    || (cursor && tierStart && phase !== "candidate")
    || (cursor && !tierStart && (!UUID.test(cursor.id) || !TIME.test(cursor.createdAt)))) {
    throw new Error("invalid_public_discovery_page");
  }
  // Verified tier: the existing contributor view, unchanged. Candidate tier: the same view when a
  // contributor scope needs its source join; otherwise research_objects under the same public RLS
  // (privacy_scope='public', person_only excluded by ro_public_read and again by the filter below).
  const readTier = async (tier, tierCursor, limit) => {
    const fromView = tier === "verified" || Boolean(contributorId);
    // Verified tier: v1, unchanged. Candidate tier inside a contributor scope: v2 (v1 + public candidates), falling back to v1
    // while v2 does not exist yet - v1 has no public candidates, so the tier is then simply empty.
    const run = (table) => {
      let request = client.from(table)
        .select(fromView ? DISCOVERY_FIELDS : DISCOVERY_TABLE_FIELDS).eq("privacy_scope", "public");
      request = tier === "verified" ? request.in("status", RESEARCH_VERIFIED_PUBLIC_STATUSES) : request.eq("status", "candidate");
      if (!fromView) request = request.or("meta->ext->personal_scope->>scope.is.null,meta->ext->personal_scope->>scope.neq.person_only");
      if (numberMaterial) {
        const claims = numberClaimEvidence(value).map((evidence) => `engine_detail.cs.${postgrestValue(JSON.stringify(evidence))}`);
        const targets = postgrestValue(JSON.stringify([{ type: "number", key: String(value) }]));
        const clauses = [`meta->ext->wa_channel_intake->tree_matches.cs.${targets}`,
          `and(engine_verified.eq.true,or(${claims.join(",")}))`];
        if (value <= 2147483647) clauses.unshift(`value.eq.${value}`);
        request = request.or(clauses.join(","));
      } else if (value != null) request = request.eq("value", value);
      if (contributorId) request = request.eq("source_contributor_id", contributorId);
      if (batchKey) request = request.eq("meta->ext->corpus_batch->>task_key", batchKey);
      if (exactStatement != null) request = request.eq("statement", exactStatement);
      if (verifiedPostUnitsOnly) request = request.like("source_ref", "posts:%#%")
        .eq("engine_verified", true).not("promoted_node_id", "is", null);
      // User text is a literal substring, never an interpolated PostgREST .or().
      if (q) request = request.ilike("statement", `%${q.replace(/[\\%_*]/g, "\\$&")}%`);
      if (source) request = request.or(`source_ref.eq.${source.ref},source_ref.like.${source.ref}#%`);
      if (tierCursor) request = request.or(`created_at.lt."${tierCursor.createdAt}",and(created_at.eq."${tierCursor.createdAt}",id.lt.${tierCursor.id})`);
      return request.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(limit + 1);
    };
    const result = !fromView ? await run("research_objects")
      : tier === "verified" ? await run(CONTRIBUTOR_RESEARCH_VIEW_FALLBACK)
      : await readContributorResearchView(run);
    if (result.error || !Array.isArray(result.data)) throw result.error || new Error("public_discovery_unavailable");
    return result.data.filter((row) => (tier === "verified"
      ? RESEARCH_VERIFIED_PUBLIC_STATUSES.includes(clean(row?.status).toLowerCase())
      : clean(row?.status).toLowerCase() === "candidate"));
  };
  const tierCursor = (rows) => {
    const last = rows.at(-1);
    if (!UUID.test(clean(last?.id)) || !TIME.test(clean(last?.created_at))) throw new Error("public_discovery_cursor_unavailable");
    return { id: last.id, createdAt: last.created_at };
  };
  let page = [];
  let nextCursor = null;
  if (phase === "verified") {
    const verified = await readTier("verified", cursor, pageSize);
    page = verified.slice(0, pageSize);
    if (verified.length > pageSize) nextCursor = { ...tierCursor(page), scope, phase: "verified" };
  }
  if (!verifiedPostUnitsOnly && !batchKey && !nextCursor && page.length <= pageSize) {
    const remaining = pageSize - page.length;
    const startCursor = phase === "candidate" && !tierStart ? cursor : null;
    const candidates = await readTier("candidate", startCursor, remaining);
    const taken = candidates.slice(0, remaining);
    page = [...page, ...taken];
    if (candidates.length > remaining) {
      nextCursor = taken.length ? { ...tierCursor(taken), scope, phase: "candidate" } : { scope, phase: "candidate", start: true };
    }
  }
  const checked = (await Promise.all(page.map(async (row) => {
    if (contributorId && row.source_contributor_id !== contributorId) return null;
    if (value != null && !storedPublicFindingNumberMatch(row, value, numberMaterial)) return null;
    if (q && !clean(row.statement).replace(/\s+/g, " ").toLocaleLowerCase("he").includes(q.toLocaleLowerCase("he"))) return null;
    if (source && exactPublicSource(row.source_ref)?.ref !== source.ref) return null;
    if (batchKey && row.meta?.ext?.corpus_batch?.task_key !== batchKey) return null;
    if (exactStatement != null && row.statement !== exactStatement) return null;
    if (verifiedPostUnitsOnly) {
      const exact = exactPublicSource(row.source_ref);
      if (row.engine_verified !== true || exact?.family !== "posts"
        || !publicPostUnitHref("/", exact.locator) || !UUID.test(clean(row.promoted_node_id))) return null;
    }
    return await publicResearchPresentationEligible(row) ? row : null;
  }))).filter(Boolean);
  const sources = verifiedPostUnitsOnly ? null : await publicDiscoverySources(client, checked, numberMaterial);
  const rows = [];
  const seen = new Set();
  let omittedUnavailable = false;
  let unsupportedSourceRefs = 0;
  let unavailableSourceRows = 0;
  for (const row of checked) {
    const ref = exactPublicSource(row.source_ref)?.ref;
    // Keep each authored unit occurrence distinct, even when several findings
    // cite the same article. A post without the exact section cannot lead here.
    const source = verifiedPostUnitsOnly
      ? (await publicDiscoverySources(client, [row], false, true)).get(ref)
      : sources.get(ref);
    if (verifiedPostUnitsOnly && !source?.unitHref) continue;
    if (!source) {
      omittedUnavailable = true;
      if (exactPublicSource(row.source_ref)) unavailableSourceRows += 1;
      else unsupportedSourceRefs += 1;
      continue;
    }
    const sourceContributorId = row.source_contributor_id ?? source.contributorId ?? null;
    const channelSource = source.sourceRef.startsWith("channel_updates:");
    const sourceHref = source.sourceHref || (channelSource && sourceContributorId === ZVI_SOURCE_CONTRIBUTOR_ID
      ? contributorSourceLocator(source.sourceRef, { slug: "tzvi-opoc" }).href : null);
    const finding = projectPublicResearchFinding({ ...row, source_contributor_id: source.contributorId }, { sourceRef: source.sourceRef, sourceHref });
    if (!finding || seen.has(finding.id)) continue;
    seen.add(finding.id);
    const exactTextFingerprint = groupByExactText ? await exactDisplayedTextFingerprint(row.statement) : null;
    rows.push(Object.freeze({ ...finding, ...(value == null ? {} : { claimedNumber: value }),
      ...(exactTextFingerprint ? { exactTextFingerprint } : {}),
      ...(includeZviWording && contributorId === ZVI_SOURCE_CONTRIBUTOR_ID && finding.zviSource
        ? { wordingReview: { id: row.id, statement: row.statement, kind: row.kind, value: row.value } } : {}),
      sourceOccurrenceRef: clean(row.source_ref),
      sourceRoutePrecision: source.unitHref ? "exact_post_unit" : source.sourceRef.startsWith("posts:") ? "post_only_with_stored_source_locator"
        : source.sourceRef.startsWith("gallery_images:") ? "exact_gallery_occurrence"
          : sourceHref ? "exact_channel_occurrence" : "finding_details_only",
      ...(numberMaterial ? { sourceContributorId: source.contributorId || null,
        sourceHasMedia: source.hasMedia === true, sourceCreatedAt: source.createdAt || null,
        storedEngineVerified: row.engine_verified === true } : {}),
      discoveryPath: value == null ? "source-or-text-match"
        : storedPublicFindingNumberMatch(row, value, numberMaterial) === "stored-value"
          ? "via-stored-number-not-direct-topic-edge" : `via-${storedPublicFindingNumberMatch(row, value, numberMaterial)}` }));
  }
  const hasMore = Boolean(nextCursor);
  return Object.freeze({ rows, hasMore, nextCursor,
    omittedForReview: checked.length < page.length, omittedUnavailable,
    ...(numberMaterial ? { gaps: { policy: page.length - checked.length, unsupportedSourceRefs, unavailableSourceRows } } : {}),
    coverage: { scope: "existing-public-finding-view", sourceFamilies: ["channel_updates", "gallery_images", "posts"],
      exhaustiveCorpus: false, examined: page.length, returned: rows.length, partial: hasMore || omittedUnavailable || checked.length < page.length },
  });
}

export async function fetchZviFindingOccurrences(findingId, { publicClient = getPublicResearchClient } = {}) {
  const current = await fetchWorldPublicFindingById(findingId, { publicClient });
  if (!current?.zviCluster) return { rows: [], complete: false };
  const numeric = Number.isSafeInteger(current.value) && current.value >= 0;
  if (!numeric && (!current.originalStatement || current.originalStatement.length > 1500)) return { rows: [], complete: false };
  const scope = { contributorId: ZVI_SOURCE_CONTRIBUTOR_ID, pageSize: 50,
    ...(numeric ? { value: current.value, includeZviWording: true } : { exactStatement: current.originalStatement }) };
  const client = publicClient();
  const numberLinkRequest = readZviFindingNumberLink(client, current).catch(() => null);
  const rows = [];
  const related = [];
  const currentWording = { id: findingId, statement: current.originalStatement, kind: current.kind, value: current.value };
  let cursor = null;
  let complete = true;
  for (let page = 0; page < 20; page += 1) {
    const result = await fetchWorldPublicFindingsPage({ ...scope, cursor, client });
    for (const { wordingReview, ...row } of result.rows) {
      if (row.zviCluster === current.zviCluster) {
        rows.push(row);
      } else if (related.length < 4 && wordingReview && relatedFindingWording(currentWording, wordingReview)
        && !related.some(item => item.zviCluster === row.zviCluster)) {
        related.push(row);
      }
    }
    complete = !result.hasMore;
    if (complete) break;
    cursor = result.nextCursor;
  }
  // Exact wording is a search bound for non-numeric material. Similar wording
  // that was not returned by the query is never counted as proven absent.
  return { rows, related, numberLink: await numberLinkRequest,
    topics: (current.linkedTopicRatings || []).filter(topic => topic.href), complete: complete && numeric };
}

// The World section index counts the verified public tier through this documented reader (public-content contract,
// docs/reviews/public-content-20261113/scope.json): the same view, privacy scope and verified statuses as the list above.
export function countVerifiedPublicFindings2029(client, signal = null) {
  const request = client.from(CONTRIBUTOR_RESEARCH_VIEW_FALLBACK).select("id", { head: true, count: "exact" })
    .eq("privacy_scope", "public").in("status", RESEARCH_VERIFIED_PUBLIC_STATUSES);
  return signal ? request.abortSignal(signal) : request;
}
