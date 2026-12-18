const clean = (value) => value == null ? "" : String(value).trim();

const DASH_FAMILY = /[־–—‒‑]/g;
const QUOTE_FAMILY = /["'״׳`‚„“”‘’]/g;

function codePointLength(value) {
  return Array.from(clean(value)).length;
}

function unique(values) {
  return [...new Set(values.filter((value) => value != null && value !== ""))];
}

function uniqueObjects(values) {
  const seen = new Set();
  const out = [];
  for (const value of values.filter(Boolean)) {
    const key = JSON.stringify(value);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

function normalizedDimension(value) {
  return clean(value).toLowerCase();
}

function numericIdentity(value) {
  if (value == null || value === "") return "null";
  const number = Number(value);
  return Number.isFinite(number) ? `number:${number}` : `raw:${clean(value)}`;
}

/**
 * Mirrors public.fn_research_claim_uid(text), the existing conservative claim
 * identity. It intentionally keeps digits and mathematical operators distinct.
 */
export function normalizeResearchClaimForDuplicateCluster(value) {
  return clean(value)
    .toLowerCase()
    .replace(DASH_FAMILY, "-")
    .replace(QUOTE_FAMILY, "")
    .replace(/\s+/gu, "");
}

function duplicatePartitionKey(row) {
  if (row?.family !== "research_object") return null;
  const claim = normalizeResearchClaimForDuplicateCluster(row.originalStatement || row.statement);
  if (!claim) return null;

  // These axes stay in the partition key so projection-time clustering can
  // never collapse a truth, governance or access disagreement.
  return JSON.stringify([
    claim,
    normalizedDimension(row.kind),
    numericIdentity(row.value),
    normalizedDimension(row.access),
    normalizedDimension(row.status),
    normalizedDimension(row.verification),
  ]);
}

// A writer-specific lens can require finer proof without changing the existing
// World partition. Source identity is checked by its caller, never by a byline.
export function documentedClaimPartition(row) {
  const statement = clean(row?.statement);
  const claim = normalizeResearchClaimForDuplicateCluster(statement);
  if (!claim) return null;
  const kind = normalizedDimension(row.kind);
  const role = clean(row.meta?.ext?.presentation?.statement_role);
  const detail = row.engine_detail || {};
  const method = clean(detail.claimed_method || detail.method_key || detail.method);
  if (kind === "equality" && !method) return null;
  const terms = Array.isArray(row.terms) ? row.terms : [];
  const relates = Array.isArray(row.relates) ? row.relates : [];
  return JSON.stringify([claim, kind, role, numericIdentity(row.value),
    normalizedDimension(row.privacy_scope), normalizedDimension(row.status), row.engine_verified === true,
    clean(detail.verification_state), method, clean(detail.claimed_expression), clean(detail.engine_result),
    clean(row.contributor), terms, relates, clean(row.meta?.ext?.presentation?.variants?.he?.context_line)]);
}

function canonicalTextLength(row) {
  return codePointLength(row?.originalStatement || row?.statement);
}

function canonicalCompleteness(row) {
  return [
    row?.originalStatement,
    row?.secondary,
    row?.contextLine,
    row?.attributionLabel,
    row?.sourceRef,
    row?.contributor,
    row?.confidence,
  ].filter((value) => value != null && value !== "").length;
}

function compareCanonicalCandidates(left, right) {
  const byCharacters = canonicalTextLength(right) - canonicalTextLength(left);
  if (byCharacters) return byCharacters;

  const byCompleteness = canonicalCompleteness(right) - canonicalCompleteness(left);
  if (byCompleteness) return byCompleteness;

  const byConfidence = (Number(right?.confidence) || 0) - (Number(left?.confidence) || 0);
  if (byConfidence) return byConfidence;

  const byDate = clean(right?.createdAt).localeCompare(clean(left?.createdAt));
  if (byDate) return byDate;

  return clean(left?.id).localeCompare(clean(right?.id));
}

function occurrenceOf(row) {
  return {
    id: row.id,
    sourceId: row.sourceId || null,
    source: row.source || null,
    sourceLabel: row.sourceLabel || null,
    sourceRef: row.sourceRef || null,
    sourceRefs: Array.isArray(row.sourceRefs) ? [...row.sourceRefs] : [],
    contributor: row.contributor || null,
    sourceContributorId: row.sourceContributorId || null,
    createdAt: row.createdAt || null,
    statement: row.statement || null,
    originalStatement: row.originalStatement || null,
    characterCount: canonicalTextLength(row),
    confidence: row.confidence ?? null,
    treeMatches: Array.isArray(row.treeMatches) ? [...row.treeMatches] : [],
  };
}

function mergeExactDuplicateGroup(partitionKey, members) {
  const ranked = [...members].sort(compareCanonicalCandidates);
  const canonical = ranked[0];
  const occurrences = ranked
    .map(occurrenceOf)
    .sort((left, right) => clean(right.createdAt).localeCompare(clean(left.createdAt)));
  const sourceRefs = unique(ranked.flatMap((row) => [row.sourceRef, ...(row.sourceRefs || [])]));
  const contributors = unique(ranked.map((row) => row.contributor));
  const sourceContributorIds = unique(ranked.map((row) => row.sourceContributorId));
  const sourceLabels = unique(ranked.map((row) => row.sourceLabel));
  const sources = unique(ranked.map((row) => row.source));
  const treeMatches = uniqueObjects(ranked.flatMap((row) => row.treeMatches || []));
  const created = ranked.map((row) => clean(row.createdAt)).filter(Boolean).sort();

  return {
    ...canonical,
    sourceRefs,
    contributors,
    sourceContributorIds,
    sourceLabels,
    sources,
    treeMatches,
    occurrenceCount: members.length,
    duplicateOccurrenceCount: members.length - 1,
    duplicateClusterKey: partitionKey,
    duplicateClusterMode: "exact_claim_same_truth_access_governance",
    canonicalSelection: "longest_original_statement",
    canonicalCharacterCount: canonicalTextLength(canonical),
    firstSeenAt: created[0] || canonical.createdAt || null,
    lastSeenAt: created[created.length - 1] || canonical.createdAt || null,
    occurrences,
  };
}

/**
 * Non-destructive World projection clustering.
 *
 * The durable research_objects rows stay untouched. Only exact, high-confidence
 * duplicates inside the same truth/access/governance partition become one World
 * card. Every underlying occurrence and source reference remains attached.
 */
export function clusterWorldResearchRows(rows = [], { partitionKey = duplicatePartitionKey } = {}) {
  const input = Array.isArray(rows) ? rows.filter(Boolean) : [];
  const partitions = new Map();
  const passthrough = [];

  for (const row of input) {
    const key = partitionKey(row);
    if (!key) {
      passthrough.push(row);
      continue;
    }
    const members = partitions.get(key) || [];
    members.push(row);
    partitions.set(key, members);
  }

  const clustered = [];
  let duplicateGroups = 0;
  let duplicateOccurrences = 0;

  for (const [key, members] of partitions) {
    if (members.length === 1) {
      clustered.push(members[0]);
      continue;
    }
    duplicateGroups += 1;
    duplicateOccurrences += members.length - 1;
    clustered.push(mergeExactDuplicateGroup(key, members));
  }

  return {
    rows: [...clustered, ...passthrough],
    duplicateGroups,
    duplicateOccurrences,
    rawCount: input.length,
    clusteredCount: clustered.length + passthrough.length,
    mode: "exact-safe-projection",
    nonDestructive: true,
  };
}

// Display only. Mirror fn_research_source_uid exactly: ordinal suffixes are
// case-sensitive before lowercasing. A semantic fragment is part of the UID.
export function worldResearchSourceUid(ref) {
  return String(ref ?? "").replace(/#(?:batch|a)[0-9]+$/, "").replace(/^ +| +$/g, "").toLowerCase();
}

const methodOf = row => clean(row.engine_detail?.claimed_method || row.engine_detail?.method_key || row.engine_detail?.method);
const claimOf = row => normalizeResearchClaimForDuplicateCluster(row.statement);
const sourceOf = row => worldResearchSourceUid(row.source_ref);
const directParent = (a,b) => a.id === b.parent_id || b.id === a.parent_id;

// Identity, display compatibility and independence of evidence are separate
// questions. A repeated extraction is not a second independent witness.
export function worldClaimDisplayKey(row) {
  const key = documentedClaimPartition(row);
  if (!key || !sourceOf(row) || !/[\p{L}]/u.test(claimOf(row)) ||
      !clean(row.contributor) || !row.privacy_scope || !row.status || !row.kind ||
      row.meta?.ext?.revision?.superseded_by || row.meta?.ext?.personal_scope?.scope === "person_only" ||
      row.engine_detail?.verification_state?.includes?.("mismatch")) return null;
  const fragment = sourceOf(row).split("#").slice(1).join("#");
  return JSON.stringify([key, fragment, row.parent_id ?? null, row.promoted_node_id ?? null, row.owner_person_id ?? null]);
}

export function compareWorldClaim(anchor, row) {
  const sameClaim = Boolean(claimOf(anchor)) && claimOf(anchor) === claimOf(row);
  const sameIdentity = sameClaim && Boolean(sourceOf(anchor)) && sourceOf(anchor) === sourceOf(row);
  const key = worldClaimDisplayKey(anchor);
  const compatible = Boolean(key && key === worldClaimDisplayKey(row));
  const linked = directParent(anchor, row);
  const otherMethod = methodOf(anchor) && methodOf(row) && methodOf(anchor) !== methodOf(row)
    && ![methodOf(anchor), methodOf(row)].every(m => ["רגיל", "ragil"].includes(m));
  const reason = !sameClaim && !linked ? "independent"
    : otherMethod ? "method"
    : !sameClaim ? "extension"
    : !compatible ? "review"
    : sameIdentity ? "duplicate" : "recurrence";
  return { sameClaim, sameIdentity, compatible, linked, reason };
}

// The caller admits both rows and sources before projecting. The selected
// occurrence keeps its own return address, even when another is the display head.
export function projectWorldClaimOccurrences(anchor, admitted) {
  const byId = new Map(admitted.map(row => [row.id, row]));
  const current = byId.get(anchor.id);
  if (!current || current.source_ref !== anchor.source_ref || current.statement !== anchor.statement ||
      worldClaimDisplayKey(current) !== worldClaimDisplayKey(anchor)) throw Error("claim_changed");
  const comparisons = [], members = [];
  for (const row of byId.values()) {
    const check = compareWorldClaim(current, row);
    if (row.id === current.id || check.compatible) members.push(row);
    else if (check.sameClaim || check.linked) comparisons.push({ row, ...check });
  }
  const projection = clusterWorldResearchRows(members.map(row => ({
    ...row, family:"research_object", originalStatement:row.statement,
    sourceRef:row.source_ref, createdAt:row.created_at,
  })), { partitionKey:worldClaimDisplayKey });
  const canonicalId = projection.rows[0].id;
  const identities = new Map();
  const occurrences = [current, ...members.filter(r => r.id !== current.id)].map(row => {
    const uid = sourceOf(row);
    const duplicateOf = identities.get(uid) || null;
    if (uid && !duplicateOf) identities.set(uid, row.id);
    return { row, duplicateOf };
  });
  return { canonicalId, occurrences, comparisons, identityCount:identities.size,
    sourceCount:new Set(members.map(row => sourceOf(row).split("#")[0]).filter(Boolean)).size };
}

// A single extracted operand cannot verify a frequency or an entire
// operation. Keep that word's independent value in the terms reader.
export function applicableClaimCheck(row, check) {
  if (!check || check.recorded || check.arithmetic || row?.terms?.length !== 1) return check;
  const statement = clean(row.statement);
  if (/פעמים|מופיע[האיותם]*\s|מספר ההופעות|[×*+÷]|\d\s*[xX]\s*\d/u.test(statement)) return null;
  return check;
}
