import { makeUniversalFinding } from "./universalFinding.js";
import { isRegularMethodIdentity } from "./methodIdentity.js";

// One existing Human-Gate authority for equal-Regular phrase prominence.
//
// LeadOrderEditor writes public.gematria_words.lead_rank. Legacy and Number 2029 already read that
// field. This adapter lets the canonical Result Bundle consume the same rows; it never creates a
// second hierarchy, ranks methods, recalculates Gematria or changes the source row.
export const NUMBER_PHRASE_PRESENTATION_AUTHORITY = Object.freeze({
  table: "public.gematria_words",
  field: "lead_rank",
  ref: "public.gematria_words.lead_rank",
  scope: "equal_regular_phrase_prominence",
  method: "רגיל",
  version: 1,
});

export const NUMBER_PHRASE_PRESENTATION_LIMIT = 24;

const clean = (value) => value == null ? "" : String(value).trim();

function safeNumber(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function safeRank(value) {
  const rank = Number(value);
  return Number.isSafeInteger(rank) && rank > 0 ? rank : null;
}

function orderedRegularRows(rows, number) {
  const seen = new Set();
  return (Array.isArray(rows) ? rows : [])
    .map((row, sourceIndex) => ({ row, sourceIndex, rank: safeRank(row?.lead_rank) }))
    .filter(({ row }) => (
      clean(row?.id)
      && clean(row?.phrase)
      && safeNumber(row?.ragil) === number
      && row?.is_verified === true
      && row?.is_published === true
      && row?.is_encrypted !== true
    ))
    .sort((a, b) => {
      if (a.rank != null && b.rank != null) return a.rank - b.rank || a.sourceIndex - b.sourceIndex;
      if (a.rank != null) return -1;
      if (b.rank != null) return 1;
      return a.sourceIndex - b.sourceIndex;
    })
    .filter(({ row }) => {
      const phrase = clean(row.phrase);
      if (seen.has(phrase)) return false;
      seen.add(phrase);
      return true;
    })
    .slice(0, NUMBER_PHRASE_PRESENTATION_LIMIT);
}

function isSameRegularFinding(finding, phrase, number) {
  if (finding?.kind !== "gematria") return false;
  if (clean(finding?.subject?.label) !== phrase) return false;
  if (safeNumber(finding?.subject?.value) !== number) return false;
  return [
    finding?.source?.method,
    finding?.verification?.engine_method_tested,
    finding?.verification?.claimed_method,
  ].some(isRegularMethodIdentity);
}

export function numberLeadOrderRowToUniversalFinding(row, { number } = {}) {
  const value = safeNumber(number ?? row?.ragil);
  const phrase = clean(row?.phrase);
  const id = clean(row?.id);
  const leadRank = safeRank(row?.lead_rank);
  if (value == null || !phrase || !id) return null;
  if (row?.is_verified !== true || row?.is_published !== true || row?.is_encrypted === true) return null;

  const sourceRef = `gematria_words:${id}`;
  const nodeId = clean(row?.node_id);
  return makeUniversalFinding({
    kind: "gematria",
    stage: null,
    status: null,
    subject: { type: "phrase", key: phrase, label: phrase, value, lang: "he" },
    source: {
      engine: "gematria-corpus",
      adapter: leadRank == null ? "number-regular-corpus-v1" : "number-lead-order-v1",
      name: "מאגר הגימטריה המאומת",
      sourceRef,
      method: NUMBER_PHRASE_PRESENTATION_AUTHORITY.method,
      corpus: "gematria_words",
      lang: "he",
    },
    identity: {
      sourceIdentity: { table: "gematria_words", id },
      entityRef: nodeId ? `node:${nodeId}` : null,
    },
    // The stored row is a published, verified corpus claim. This adapter does not rerun the engine,
    // so it leaves the claim-vs-engine verification state honestly unknown instead of self-matching.
    verification: {
      claimed_expression: phrase,
      claimed_method: NUMBER_PHRASE_PRESENTATION_AUTHORITY.method,
      claimed_value: value,
      engine_method_tested: null,
      engine_result: null,
      statement_lang: "he",
      verification_state: null,
    },
    evidence: {
      refs: [sourceRef],
      facts: [{
        type: "published-gematria-phrase",
        expression: phrase,
        method: NUMBER_PHRASE_PRESENTATION_AUTHORITY.method,
        value,
        status: "verified_published",
        lead_rank: leadRank,
        authority: leadRank == null ? "public.gematria_words" : NUMBER_PHRASE_PRESENTATION_AUTHORITY.ref,
        presentation_scope: leadRank == null ? "equal_regular_phrase_projection" : NUMBER_PHRASE_PRESENTATION_AUTHORITY.scope,
      }],
    },
    access: {
      tier: "public",
      reason: "caller-scoped public gematria_words row admitted only when verified and published",
    },
    provenance: {
      createdBy: "CORPUS:gematria_words",
      createdAt: row?.created_at || undefined,
      inputRef: `number:${value}`,
    },
    projection: {
      anchors: [{ space: "number", value }],
      dimensions: {
        presentation: {
          authority: leadRank == null ? "public.gematria_words" : NUMBER_PHRASE_PRESENTATION_AUTHORITY.ref,
          scope: leadRank == null ? "equal_regular_phrase_projection" : NUMBER_PHRASE_PRESENTATION_AUTHORITY.scope,
          leadRank,
        },
      },
    },
    view: { rendererHints: { role: "curated-regular-phrase" } },
  });
}

/**
 * Project the bounded verified/published Regular corpus rows in the same order used by the Number
 * page: explicit Human-Gate lead_rank first, then the remaining Regular rows in source order. Only
 * real lead_rank values become Result-Bundle ranking entries; fallback order is never presented as
 * a Human-Gate decision. Existing Findings remain byte-for-byte untouched.
 */
export function mergeNumberPhrasePresentationOrder({ findings = [], rows = [], number } = {}) {
  const value = safeNumber(number);
  const sourceFindings = Array.isArray(findings) ? findings : [];
  if (value == null) return Object.freeze({ findings: sourceFindings, ranking: [], added_count: 0, row_count: 0 });

  const projectedRegular = [];
  const ranking = [];
  let added = 0;
  const ordered = orderedRegularRows(rows, value);

  for (const { row, rank } of ordered) {
    const phrase = clean(row.phrase);
    let finding = sourceFindings.find((candidate) => isSameRegularFinding(candidate, phrase, value));
    if (!finding) {
      finding = numberLeadOrderRowToUniversalFinding(row, { number: value });
      if (!finding) continue;
      added++;
    }
    projectedRegular.push(finding);
    if (rank != null) {
      ranking.push({
        finding_id: finding.id,
        rank,
        score: null,
        axes: {
          authority: NUMBER_PHRASE_PRESENTATION_AUTHORITY.ref,
          presentation_scope: NUMBER_PHRASE_PRESENTATION_AUTHORITY.scope,
          method: NUMBER_PHRASE_PRESENTATION_AUTHORITY.method,
          number: value,
          lead_rank: rank,
        },
        reasons: ["סדר ביטויים ידני קיים בדף המספר"],
      });
    }
  }

  const projectedIds = new Set(projectedRegular.map((finding) => finding.id));
  const merged = [...projectedRegular, ...sourceFindings.filter((finding) => !projectedIds.has(finding?.id))];

  return Object.freeze({
    findings: Object.freeze(merged),
    ranking: Object.freeze(ranking),
    added_count: added,
    row_count: ordered.length,
  });
}

// A room counts occurrences, not the 24 distinct phrases selected for prominence.
// Accept only existing admitted topic projections. Keep the source's quotes and
// the current public dictionary as separate measures, even for the same value.
// Caller supplies the existing public reader, never an elevated fallback.
export async function readTopicNumberOccurrences2029(projections, publicClient, { signal } = {}) {
  const rooms = new Map();
  const byValue = new Map();
  for (const topic of projections) {
    const pool = topic?.numberCollection;
    if (!pool || topic.withheld !== false || !topic.sourceRef?.startsWith("topic_cards:")
      || !Number.isSafeInteger(pool.value) || pool.value < 1 || pool.value !== topic.heroNumber
      || !["explicit-auto", "import-attribution"].includes(pool.basis)
      || pool.quotedPhraseCount !== topic.phrases?.length) continue;
    if (!byValue.has(pool.value)) byValue.set(pool.value, new Map());
    rooms.set(topic.sourceRef, {
      sourceRef: topic.sourceRef, value: pool.value, quotedPhraseCount: pool.quotedPhraseCount,
      state: "unavailable", count: null, occurrences: [],
    });
  }
  const values = [...byValue.keys()];
  const size = 400;
  for (let i = 0; i < values.length; i += 24) {
    const batch = values.slice(i, i + 24);
    let total = null;
    const seen = new Set();
    try {
      do {
        signal?.throwIfAborted();
        let request = publicClient.from("gematria_words")
          .select("id,phrase,ragil,is_verified,is_published,is_encrypted", { count: "exact" })
          .eq("is_verified", true).eq("is_published", true)
          .or("is_encrypted.is.null,is_encrypted.eq.false").in("ragil", batch)
          .order("id").range(seen.size, seen.size + size - 1);
        if (signal) request = request.abortSignal(signal);
        const { data, error, count } = await request;
        signal?.throwIfAborted();
        if (error || !Number.isSafeInteger(count) || count < 0 || (total !== null && count !== total)
          || !Array.isArray(data) || data.length > size || (!data.length && seen.size < count)) {
          throw new Error("incomplete_dictionary");
        }
        total = count;
        for (const row of data) {
          const finding = (row.is_encrypted === false || row.is_encrypted === null)
            && batch.includes(row.ragil) && numberLeadOrderRowToUniversalFinding(row);
          if (!finding || seen.has(finding.source.sourceRef)) throw new Error("invalid_occurrence");
          seen.add(finding.source.sourceRef);
          byValue.get(row.ragil).set(finding.source.sourceRef, finding);
        }
      } while (seen.size < total);
      if (seen.size !== total) throw new Error("dictionary_drift");
      for (const room of rooms.values()) {
        if (!batch.includes(room.value)) continue;
        room.occurrences = Array.from(byValue.get(room.value).values());
        room.count = room.occurrences.length;
        room.state = "ready";
      }
    } catch (error) {
      signal?.throwIfAborted();
      if (error?.name === "AbortError") throw error;
      // A partial page is neither a zero nor an exact count. Other batches can still open.
    }
  }
  return rooms;
}
