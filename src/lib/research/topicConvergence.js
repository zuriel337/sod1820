import { supabase } from "../supabase.js";
import { makeUniversalFinding } from "./universalFinding.js";
import { canonicalTopicSlug, topicSourceSlugCandidates } from "./topicCanonicalSlugAliases.js";

// Canonical Topic/Convergence/Reality-Graph -> Universal Finding adapter.
//
// ONE TREE LAW: this is a READ-ONLY projection of the existing canonical graph/editorial
// sources. It does not create a second graph, does not copy topic_cards into a new store,
// does not create research_objects, and does not promote/canonicalize/publish anything.
//
// Ownership:
//   topic_cards = edited convergence source (when present)
//   nodes/edges  = canonical Reality Graph projection
//   Universal Finding = research envelope only, never storage owner
//
// Truth discipline:
//   - editorial approval is source governance, NOT epistemic stage
//   - graph presence is NOT verification of an interpretation/claim
//   - therefore stage/status/verification_state remain null here
//   - exact source-native identities and graph relation refs are preserved

const nonEmpty = (v) => String(v ?? "").trim();

// FOUNDATION_CLOSURE_BEFORE_WORLD_V1 (work_log dispatch 77ba98ae, audit 77d82836): a convergence
// node's numeric identity is stored either as metadata.numbers (array) OR metadata.value (scalar) —
// both are real, live shapes (verified: 39/219 vs 173/219 of today's convergence nodes, 0 with
// both). Neither shape is invented here; an absent/invalid value on both keys stays an honest [].
function nodeMetadataNumbers(node) {
  const arr = node?.metadata?.numbers;
  if (Array.isArray(arr)) return arr.filter(Number.isFinite);
  const scalar = node?.metadata?.value;
  return Number.isFinite(scalar) ? [scalar] : [];
}

// ── AUTHORED CONTENT BRIDGE (LEGACY_CONTENT_TO_ONE_RESEARCH_OS_BRIDGE_V1, work_log 1af998d5) ──
// topic_cards.findings is the editor/contributor-authored body of a convergence card. Until this
// pass the shared projection fetched card metadata only, so the authored content never reached
// the Universal Finding envelope (parent audit 6205ac9b). The projector below is a READ-ONLY,
// shape-accounting bridge:
//   • object shape  — hint / caveat / headline / bullets / rows / phrases / connections / posts /
//                      post / candidates / source / writer / credit / auto / writer_convergence …
//   • root-array    — {type:concept} · {n,phrase,method} · {type:post} · {type:convergence_ref}
// Every authored item becomes ONE typed evidence fact tagged claim:"source-authored" with a
// sourcePath locator (findings.<key>[i] / findings[i]). A locator is a DISPLAY position, never a
// new canonical identity (Finding id derivation is unchanged). Unknown keys/elements are kept as
// explicit `authored-unsupported` facts (field name + JSON type + raw value for authorized
// inspection) — never silently dropped, never rendered as HTML. Underscore-prefixed keys are
// INTERNAL: accounted by name only, values never projected. No method/value is ever inferred
// from a display label, and no gematria is computed here (gematria_engine_law).
// Contributor fields are ATTRIBUTION facts only — never a subject, never an entity.

export const AUTHORED_CLAIM = "source-authored";
export const TOPIC_CARD_SELECT_FIELDS =
  "id,slug,title,subtitle,numbers,highlight_numbers,status,quality,meter_score,created_at,approved_at,node_id," +
  "findings,created_by,search_terms,image_ids,occurred_at";

const ATTRIBUTION_KEYS = Object.freeze(["source", "writer", "credit", "curator"]);
const FLAG_KEYS = Object.freeze(["auto", "writer_convergence", "curated"]);

const jsonType = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
const text = (v) => (v == null ? null : (typeof v === "string" ? v.trim() : String(v).trim()) || null);
const finiteOrNull = (v) => {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const asArray = (v) => (Array.isArray(v) ? v : []);
const isObj = (v) => Boolean(v && typeof v === "object" && !Array.isArray(v));

function postRefFact(p, sourcePath, index) {
  if (!isObj(p)) return { type: "authored-unsupported", claim: AUTHORED_CLAIM, field: "posts", valueType: jsonType(p), raw: p, sourcePath, index };
  return {
    type: "authored-post-ref", claim: AUTHORED_CLAIM, sourcePath, index,
    slug: text(p.slug), title: text(p.title), wpId: finiteOrNull(p.wp_id), postId: finiteOrNull(p.id),
  };
}

function projectObjectFindings(f, root, out) {
  const keys = Object.keys(f);
  for (const key of keys) {
    const path = `${root}.${key}`;
    const val = f[key];
    if (key.startsWith("_")) {
      // Internal marker — name only. Values (may hold audit accounts/notes) never enter the envelope.
      out.internalKeys.push(key);
      if (key === "_do_not_publish" && val === true) out.flags.doNotPublish = true;
      if (key === "_research_draft" && val === true) out.flags.researchDraft = true;
      continue;
    }
    if (ATTRIBUTION_KEYS.includes(key) && (typeof val === "string" || typeof val === "number")) {
      out.facts.push({ type: "authored-attribution", claim: AUTHORED_CLAIM, field: key, text: text(val), sourcePath: path });
      continue;
    }
    if (FLAG_KEYS.includes(key) && typeof val === "boolean") {
      out.facts.push({ type: "authored-flag", claim: AUTHORED_CLAIM, field: key, value: val, sourcePath: path });
      if (key === "auto") out.flags.auto = val;
      if (key === "writer_convergence") out.flags.writerConvergence = val;
      if (key === "curated") out.flags.curated = val;
      continue;
    }
    switch (key) {
      case "headline":
      case "hint":
      case "caveat": {
        const t = typeof val === "string" ? text(val) : null;
        if (t) out.facts.push({ type: `authored-${key}`, claim: AUTHORED_CLAIM, text: t, sourcePath: path });
        else out.unsupported.push({ field: key, valueType: jsonType(val), sourcePath: path, raw: val });
        break;
      }
      case "phrases":
      case "candidates": {
        if (!Array.isArray(val)) { out.unsupported.push({ field: key, valueType: jsonType(val), sourcePath: path, raw: val }); break; }
        const type = key === "phrases" ? "authored-phrase" : "authored-candidate";
        val.forEach((p, i) => {
          const t = typeof p === "string" ? text(p) : null;
          if (t) out.facts.push({ type, claim: AUTHORED_CLAIM, text: t, index: i, sourcePath: `${path}[${i}]` });
          else out.unsupported.push({ field: key, valueType: jsonType(p), sourcePath: `${path}[${i}]`, raw: p, index: i });
        });
        break;
      }
      case "bullets": {
        if (!Array.isArray(val)) { out.unsupported.push({ field: key, valueType: jsonType(val), sourcePath: path, raw: val }); break; }
        val.forEach((b, i) => {
          const p = `${path}[${i}]`;
          if (typeof b === "string") { const t = text(b); if (t) out.facts.push({ type: "authored-bullet", claim: AUTHORED_CLAIM, text: t, imageId: null, index: i, sourcePath: p }); return; }
          if (isObj(b) && (typeof b.t === "string" || b.img != null)) {
            out.facts.push({ type: "authored-bullet", claim: AUTHORED_CLAIM, text: text(b.t) || "", imageId: b.img == null ? null : String(b.img), index: i, sourcePath: p });
            return;
          }
          out.unsupported.push({ field: key, valueType: jsonType(b), sourcePath: p, raw: b, index: i });
        });
        break;
      }
      case "rows": {
        if (!Array.isArray(val)) { out.unsupported.push({ field: key, valueType: jsonType(val), sourcePath: path, raw: val }); break; }
        val.forEach((r, i) => {
          const p = `${path}[${i}]`;
          if (isObj(r)) {
            // convergence_display_law shape {p,v,note}. `v` is the AUTHOR'S claimed value; the method
            // (if any) lives verbatim in `note`. Nothing is recomputed or resolved here.
            out.facts.push({ type: "authored-row", claim: AUTHORED_CLAIM, phrase: text(r.p), value: finiteOrNull(r.v), valueRaw: r.v ?? null, note: text(r.note), index: i, sourcePath: p });
          } else if (typeof r === "string" && text(r)) {
            out.facts.push({ type: "authored-row", claim: AUTHORED_CLAIM, phrase: text(r), value: null, valueRaw: null, note: null, index: i, sourcePath: p });
          } else out.unsupported.push({ field: key, valueType: jsonType(r), sourcePath: p, raw: r, index: i });
        });
        break;
      }
      case "connections": {
        if (!Array.isArray(val)) { out.unsupported.push({ field: key, valueType: jsonType(val), sourcePath: path, raw: val }); break; }
        val.forEach((c, i) => {
          const p = `${path}[${i}]`;
          if (isObj(c)) {
            out.facts.push({
              type: "authored-connection", claim: AUTHORED_CLAIM, number: finiteOrNull(c.number), numberRaw: c.number ?? null,
              links: asArray(c.links).map(text).filter(Boolean), note: text(c.note), index: i, sourcePath: p,
            });
          } else out.unsupported.push({ field: key, valueType: jsonType(c), sourcePath: p, raw: c, index: i });
        });
        break;
      }
      case "posts": {
        if (!Array.isArray(val)) { out.unsupported.push({ field: key, valueType: jsonType(val), sourcePath: path, raw: val }); break; }
        val.forEach((p, i) => {
          const fact = postRefFact(p, `${path}[${i}]`, i);
          if (fact.type === "authored-post-ref") out.facts.push(fact);
          else out.unsupported.push({ field: key, valueType: jsonType(p), sourcePath: `${path}[${i}]`, raw: p, index: i });
        });
        break;
      }
      case "post": {
        if (isObj(val)) out.facts.push(postRefFact(val, path, null));
        else out.unsupported.push({ field: key, valueType: jsonType(val), sourcePath: path, raw: val });
        break;
      }
      default:
        out.unsupported.push({ field: key, valueType: jsonType(val), sourcePath: path, raw: val });
    }
  }
}

function projectArrayFindings(arr, root, out) {
  arr.forEach((el, i) => {
    const path = `${root}[${i}]`;
    if (!isObj(el)) { out.unsupported.push({ field: null, elementType: null, valueType: jsonType(el), sourcePath: path, raw: el, index: i }); return; }
    const t = text(el.type);
    const known = new Set(["type", "title", "text", "n", "phrase", "method", "note", "hint", "id", "slug", "node"]);
    const extra = Object.fromEntries(Object.entries(el).filter(([k]) => !known.has(k)));
    const extraKeys = Object.keys(extra);
    if (t === "post") { out.facts.push({ ...postRefFact(el, path, i), extraKeys }); return; }
    if (t === "convergence_ref") {
      out.facts.push({ type: "authored-convergence-ref", claim: AUTHORED_CLAIM, nodeId: text(el.node), slug: text(el.slug), title: text(el.title), note: text(el.note), index: i, sourcePath: path, extraKeys });
      return;
    }
    if (el.n != null || el.phrase != null) {
      // Authored numeric claim. `method` is the author's label carried VERBATIM (may be composite like
      // "מסתתר/רגיל"); it is never resolved against the Registry and the value is never recomputed.
      out.facts.push({
        type: "authored-numeric-claim", claim: AUTHORED_CLAIM, value: finiteOrNull(el.n), valueRaw: el.n ?? null, phrase: text(el.phrase),
        methodLabel: text(el.method), note: text(el.note), title: text(el.title), hint: text(el.hint), elementType: t, index: i, sourcePath: path, extraKeys,
      });
      return;
    }
    if (t === "concept" || (el.text != null && el.title != null)) {
      out.facts.push({ type: "authored-concept", claim: AUTHORED_CLAIM, title: text(el.title), text: text(el.text), hint: text(el.hint), elementType: t, index: i, sourcePath: path, extraKeys });
      return;
    }
    out.unsupported.push({ field: null, elementType: t, valueType: "object", sourcePath: path, raw: el, index: i });
  });
}

/**
 * Pure, read-only projection of topic_cards.findings into typed authored facts.
 * Returns { shape, facts, unsupported, internalKeys, flags, counts }. Never throws on unknown
 * shapes, never mutates its input, never computes gematria, never resolves a method label.
 */
export function projectTopicCardContent(findings, { root = "findings" } = {}) {
  const out = {
    shape: "empty",
    facts: [],
    unsupported: [],
    internalKeys: [],
    flags: { doNotPublish: false, researchDraft: false, auto: null, writerConvergence: null, curated: null },
    counts: { supported: 0, unsupported: 0, internal: 0 },
  };
  if (findings == null) return out;
  if (Array.isArray(findings)) { out.shape = findings.length ? "array" : "empty"; projectArrayFindings(findings, root, out); }
  else if (isObj(findings)) { out.shape = Object.keys(findings).length ? "object" : "empty"; projectObjectFindings(findings, root, out); }
  else { out.shape = "unknown"; out.unsupported.push({ field: null, valueType: jsonType(findings), sourcePath: root, raw: findings }); }
  out.counts.supported = out.facts.filter(f => f.type !== "authored-attribution" && f.type !== "authored-flag").length;
  out.counts.unsupported = out.unsupported.length;
  out.counts.internal = out.internalKeys.length;
  return out;
}

// Canonical section order for renderers. Postgres jsonb does not preserve object key order, so
// object-shape sections use this fixed order (mirrors the legacy /topic layout); root-array facts
// keep their true source order inside their sections via `index`.
export const AUTHORED_SECTION_ORDER = Object.freeze([
  "headline", "hint", "concepts", "numericClaims", "rows", "phrases", "bullets",
  "connections", "candidates", "convergenceRefs", "posts", "caveat",
]);

const SECTION_OF = Object.freeze({
  "authored-headline": "headline",
  "authored-hint": "hint",
  "authored-concept": "concepts",
  "authored-numeric-claim": "numericClaims",
  "authored-row": "rows",
  "authored-phrase": "phrases",
  "authored-bullet": "bullets",
  "authored-connection": "connections",
  "authored-candidate": "candidates",
  "authored-convergence-ref": "convergenceRefs",
  "authored-post-ref": "posts",
  "authored-caveat": "caveat",
});

/**
 * Groups a Universal Finding's authored facts into ordered sections for any renderer
 * (legacy /topic, P1 Entity Hub, Research Viewer). Pure; returns null if the finding carries
 * no authored-content summary (e.g. produced before this bridge or by another adapter).
 */
export function topicConvergenceContentSections(finding) {
  const facts = asArray(finding?.evidence?.facts);
  const summary = facts.find(f => f?.type === "authored-content-summary") || null;
  if (!summary) return null;
  const sections = Object.fromEntries(AUTHORED_SECTION_ORDER.map(k => [k, []]));
  const attribution = [];
  const flags = [];
  for (const f of facts) {
    if (f?.claim !== AUTHORED_CLAIM) continue;
    if (f.type === "authored-attribution") { attribution.push(f); continue; }
    if (f.type === "authored-flag") { flags.push(f); continue; }
    const s = SECTION_OF[f.type];
    if (s) sections[s].push(f);
  }
  for (const k of AUTHORED_SECTION_ORDER) sections[k].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const source = facts.find(f => f?.type === "topic-card-source") || null;
  return {
    shape: summary.shape,
    order: AUTHORED_SECTION_ORDER.filter(k => sections[k].length),
    sections,
    attribution,
    flags: summary.flags,
    unsupported: asArray(summary.unsupported),
    internalKeys: asArray(summary.internalKeys),
    counts: summary.counts,
    createdBy: source?.created_by ?? null,
    isEmpty: !AUTHORED_SECTION_ORDER.some(k => sections[k].length),
  };
}

function graphRelationRef(edge) {
  const id = nonEmpty(edge?.id);
  return id ? `edge:${id}` : null;
}

function targetIndex(targets) {
  return Object.fromEntries((Array.isArray(targets) ? targets : [])
    .filter(t => t?.id)
    .map(t => [String(t.id), t]));
}

export function topicConvergenceToUniversalFinding(
  { card = null, node = null, edges = [], targets = [] } = {},
  { createdAt = null } = {},
) {
  const cardId = nonEmpty(card?.id);
  const nodeId = nonEmpty(node?.id || card?.node_id);
  const slug = nonEmpty(card?.slug || node?.metadata?.slug);
  const label = nonEmpty(card?.title || node?.label);

  // A convergence must have a source-native identity from at least one canonical owner.
  if ((!cardId && !nodeId) || !label) return null;

  // If a graph node is supplied, refuse to reinterpret an unrelated node type as convergence.
  if (node && node.type !== "convergence") return null;

  const sourceIdentity = cardId
    ? { owner: "topic_cards", id: cardId }
    : { owner: "nodes", id: nodeId };

  const sourceRef = cardId ? `topic_cards:${cardId}` : `nodes:${nodeId}`;
  const byTarget = targetIndex(targets);
  const relationFacts = (Array.isArray(edges) ? edges : []).flatMap((edge) => {
    if (!edge?.id || !edge?.to_node || !edge?.relation_type) return [];
    const target = byTarget[String(edge.to_node)] || null;
    return [{
      type: "graph-relation",
      edge_id: String(edge.id),
      relation_type: String(edge.relation_type),
      from_node: String(edge.from_node || nodeId || "") || null,
      to_node: String(edge.to_node),
      target_type: target?.type || null,
      target_label: target?.label || null,
    }];
  });

  const relationRefs = (Array.isArray(edges) ? edges : [])
    .map(graphRelationRef)
    .filter(Boolean);

  const numbers = Array.isArray(card?.numbers)
    ? card.numbers.filter(Number.isFinite)
    : nodeMetadataNumbers(node);

  // Authored content bridge — only when the card row actually carries `findings`. A card fetched
  // without that column (older callers) projects exactly as before: no summary, no content facts.
  const content = card && Object.prototype.hasOwnProperty.call(card, "findings")
    ? projectTopicCardContent(card.findings)
    : null;
  const contentFacts = content ? [
    ...content.facts,
    {
      type: "authored-content-summary",
      shape: content.shape,
      counts: content.counts,
      flags: content.flags,
      internalKeys: content.internalKeys,
      unsupported: content.unsupported,
    },
  ] : [];
  const contentRefs = content
    ? content.facts.filter(f => f.type === "authored-convergence-ref" && f.nodeId).map(f => `nodes:${f.nodeId}`)
    : [];

  return makeUniversalFinding({
    kind: "convergence",
    // Projection adapter does not own epistemic/governance state.
    stage: null,
    status: null,
    subject: {
      type: "convergence",
      // Already source-native (slug/nodeId/cardId), never derived from the display label —
      // stays stable regardless of subject.lang (Multilingual Identity Foundation Closure
      // contract §C).
      key: slug || nodeId || cardId,
      label,
      // topic_cards.title is Hebrew-only today (single column, no lang field yet — see
      // contract Gate 5). Declared explicitly so a future multilingual title does not
      // silently default this to the wrong language.
      lang: "he",
      value: null,
    },
    source: {
      engine: null,
      adapter: "topic-convergence-v1",
      sourceRef,
      method: null,
      corpus: null,
      lang: "he",
    },
    identity: {
      sourceIdentity,
      occurrence: null,
      entityRef: nodeId ? `node:${nodeId}` : null,
      relationRef: null,
    },
    // Graph/editorial projection does not itself perform a claim-vs-engine test.
    // Missing stays honestly unknown under truth_axes_foundation_law PR3.
    verification: { verification_state: null },
    evidence: {
      refs: [sourceRef, ...(nodeId ? [`nodes:${nodeId}`] : []), ...relationRefs, ...contentRefs],
      facts: [
        ...(cardId ? [{
          type: "topic-card-source",
          card_id: cardId,
          slug: slug || null,
          editorial_status: card?.status ?? null,
          quality: card?.quality ?? null,
          meter_score: card?.meter_score ?? null,
          subtitle: card?.subtitle ?? null,
          created_at: card?.created_at ?? null,
          approved_at: card?.approved_at ?? null,
          // Attribution only (research_intake_foundation_contract §6.1/§6.7): who authored the card,
          // never the subject of its findings and never an auto-created entity.
          created_by: card?.created_by ?? null,
          occurred_at: card?.occurred_at ?? null,
          image_ids: Array.isArray(card?.image_ids) ? card.image_ids.map(String) : [],
          highlight_numbers: Array.isArray(card?.highlight_numbers) ? card.highlight_numbers.filter(Number.isFinite) : [],
          search_terms: Array.isArray(card?.search_terms) ? card.search_terms.map(String) : [],
        }] : []),
        ...(nodeId ? [{
          type: "convergence-node",
          node_id: nodeId,
          active: node?.is_active ?? null,
          weight: node?.weight ?? null,
        }] : []),
        ...relationFacts,
        ...contentFacts,
      ],
      score: card?.meter_score ?? null,
      confidence: null,
    },
    access: {
      tier: null,
      // Represents a SOURCE-OWNED marker only (truth_axes PR1): the author flagged the body
      // "do not publish". It is not a publication decision and does not change access truth.
      reason: content?.flags?.doNotPublish ? "source-flag:_do_not_publish" : null,
    },
    provenance: {
      createdBy: "ADAPTER:topic-convergence-v1",
      createdAt: createdAt || new Date().toISOString(),
      inputRef: sourceRef,
      parentFindingIds: [],
    },
    projection: {
      anchors: numbers.map(value => ({ type: "number", value })),
      relations: relationFacts.map(f => ({
        ref: `edge:${f.edge_id}`,
        relation_type: f.relation_type,
        target: f.target_label || f.to_node,
      })),
      dimensions: {
        graph: {
          node_id: nodeId || null,
          slug: slug || null,
          source_owner: cardId ? "topic_cards" : "nodes",
          source_status: card?.status ?? null,
        },
      },
    },
    view: { rendererHints: { role: "convergence" } },
  });
}

// Read-only canonical fetch path. Approved topic_cards are the edited source; the linked
// convergence node/edges are the graph projection. No writes occur in this function.
export async function fetchCanonicalTopicConvergenceFinding(slug) {
  const requestedSlug = nonEmpty(slug);
  if (!requestedSlug) return null;
  const canonicalSlug = canonicalTopicSlug(requestedSlug);
  const candidates = topicSourceSlugCandidates(requestedSlug);

  // URL migration safety: during the two-phase canonical slug migration, a semantic new slug can
  // resolve the still-live legacy source row, and an old inbound slug can resolve the migrated row.
  // The projected card is normalized to the canonical slug so SEO/Research Context never creates
  // a second Topic identity. This bridge is representation-only and can remain as alias support.
  const { data: cardRows, error: cardError } = await supabase
    .from("topic_cards_public")
    .select(TOPIC_CARD_SELECT_FIELDS)
    .in("slug", candidates)
    .limit(candidates.length);
  if (cardError) throw cardError;
  const sourceCard = (Array.isArray(cardRows) ? cardRows : []).find((row) => row?.slug === canonicalSlug)
    || (Array.isArray(cardRows) ? cardRows[0] : null);
  if (!sourceCard) return null;
  const card = sourceCard.slug === canonicalSlug ? sourceCard : { ...sourceCard, slug: canonicalSlug };

  let node = null;
  let edges = [];
  let targets = [];

  if (card.node_id) {
    const { data: nodeRow, error: nodeError } = await supabase
      .from("nodes")
      .select("id,type,label,description,metadata,is_active,weight,created_at")
      .eq("id", card.node_id)
      .eq("type", "convergence")
      .maybeSingle();
    if (nodeError) throw nodeError;
    node = nodeRow || null;

    if (node) {
      const { data: edgeRows, error: edgeError } = await supabase
        .from("edges")
        .select("id,from_node,to_node,relation_type,metadata,created_at")
        .eq("from_node", node.id);
      if (edgeError) throw edgeError;
      edges = edgeRows || [];

      const targetIds = [...new Set(edges.map(e => e.to_node).filter(Boolean))];
      if (targetIds.length) {
        const { data: targetRows, error: targetError } = await supabase
          .from("nodes")
          .select("id,type,label,metadata,is_active")
          .in("id", targetIds);
        if (targetError) throw targetError;
        targets = targetRows || [];
      }
    }
  }

  return topicConvergenceToUniversalFinding({ card, node, edges, targets });
}

// Batched form of fetchCanonicalTopicConvergenceFinding for a LIST of slugs (entity hubs: Number / World / Topic pages).
// The per-slug function costs a card read plus, for every card with a node (all 204 live cards have one), three more
// sequential reads (convergence node, its edges, the edge targets): 4 requests per card, so number 1820 (7 topic cards)
// fired 28 requests and a 24-card hub up to 96. This resolves the same findings with one read per stage for the whole
// list (4 requests, plus one more per 25-40 ids), applying exactly the per-slug rules above: candidate slugs, canonical
// slug normalisation, "canonical row wins, else the first candidate row", node type = convergence, all edges of the node.
// If any stage could have been truncated by the PostgREST row cap, the per-slug path is used instead, so the result never
// differs from calling the single-slug function for each entry (null where it would return null).
const BATCH_NODE_CHUNK = 40;     // 40 nodes x the largest live fan-out (24 edges) stays below the 1,000-row cap
const BATCH_TARGET_CHUNK = 100;
const BATCH_SLUG_CHUNK = 40;
const BATCH_ROW_CAP = 1000;

const chunked = (list, size) => {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
};

export async function fetchCanonicalTopicConvergenceFindings(slugs) {
  const list = Array.isArray(slugs) ? slugs : [];
  const plans = list.map((slug) => {
    const requestedSlug = nonEmpty(slug);
    if (!requestedSlug) return null;
    return { canonicalSlug: canonicalTopicSlug(requestedSlug), candidates: topicSourceSlugCandidates(requestedSlug) };
  });
  const candidateSlugs = [...new Set(plans.flatMap((plan) => plan?.candidates || []))];
  if (!candidateSlugs.length) return plans.map(() => null);
  const perSlug = () => Promise.all(list.map((slug) => fetchCanonicalTopicConvergenceFinding(slug)));

  const cardPages = await Promise.all(chunked(candidateSlugs, BATCH_SLUG_CHUNK).map(async (chunk) => {
    const { data, error } = await supabase
      .from("topic_cards_public")
      .select(TOPIC_CARD_SELECT_FIELDS)
      .in("slug", chunk)
      .limit(chunk.length);
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  }));
  const cardRows = cardPages.flat();

  const cards = plans.map((plan) => {
    if (!plan) return null;
    const rows = cardRows.filter((row) => plan.candidates.includes(row?.slug));
    const sourceCard = rows.find((row) => row?.slug === plan.canonicalSlug) || rows[0];
    if (!sourceCard) return null;
    return sourceCard.slug === plan.canonicalSlug ? sourceCard : { ...sourceCard, slug: plan.canonicalSlug };
  });

  const nodeIds = [...new Set(cards.map((card) => card?.node_id).filter(Boolean))];
  const nodeById = new Map();
  if (nodeIds.length) {
    const pages = await Promise.all(chunked(nodeIds, BATCH_NODE_CHUNK).map(async (chunk) => {
      const { data, error } = await supabase
        .from("nodes")
        .select("id,type,label,description,metadata,is_active,weight,created_at")
        .in("id", chunk)
        .eq("type", "convergence");
      if (error) throw error;
      return Array.isArray(data) ? data : [];
    }));
    for (const node of pages.flat()) if (node?.id != null) nodeById.set(node.id, node);
  }

  const foundNodeIds = [...nodeById.keys()];
  let allEdges = [];
  if (foundNodeIds.length) {
    const pages = await Promise.all(chunked(foundNodeIds, BATCH_NODE_CHUNK).map(async (chunk) => {
      const { data, error } = await supabase
        .from("edges")
        .select("id,from_node,to_node,relation_type,metadata,created_at")
        .in("from_node", chunk);
      if (error) throw error;
      return Array.isArray(data) ? data : [];
    }));
    if (pages.some((page) => page.length >= BATCH_ROW_CAP)) return perSlug();
    allEdges = pages.flat();
  }

  const targetIds = [...new Set(allEdges.map((edge) => edge.to_node).filter(Boolean))];
  let allTargets = [];
  if (targetIds.length) {
    const pages = await Promise.all(chunked(targetIds, BATCH_TARGET_CHUNK).map(async (chunk) => {
      const { data, error } = await supabase
        .from("nodes")
        .select("id,type,label,metadata,is_active")
        .in("id", chunk);
      if (error) throw error;
      return Array.isArray(data) ? data : [];
    }));
    if (pages.some((page) => page.length >= BATCH_ROW_CAP)) return perSlug();
    allTargets = pages.flat();
  }

  return cards.map((card) => {
    if (!card) return null;
    const node = card.node_id ? nodeById.get(card.node_id) || null : null;
    const edges = node ? allEdges.filter((edge) => edge.from_node === node.id) : [];
    const ownTargets = new Set(edges.map((edge) => edge.to_node).filter(Boolean));
    const targets = node ? allTargets.filter((target) => ownTargets.has(target.id)) : [];
    return topicConvergenceToUniversalFinding({ card, node, edges, targets });
  });
}

// ── UNIVERSAL_EXPLORER_V1_SLICE1_GENERIC_LIST_MODE (work_log dispatch e3097bb5) ──
// Bounded, paginated, deterministically-ordered list of approved Topic/Convergence cards for a
// facet list view. Deliberately narrower than TOPIC_CARD_SELECT_FIELDS: no `findings` body, no
// per-row graph/node/edge composition — a list card needs identity + ranking signals only. Full
// authored-content + graph composition (topicConvergenceToUniversalFinding) stays a per-item,
// on-open concern for a later slice, so this never does the N+1 a naive "Finding per row" list
// would cause. topic_cards_public already filters to approved & not-_do_not_publish server-side.
const TOPIC_LIST_FIELDS = "id,slug,title,subtitle,numbers,highlight_numbers,quality,meter_score,created_by,created_at,approved_at,occurred_at";
const TOPIC_LIST_DEFAULT_LIMIT = 24;
const TOPIC_LIST_MAX_LIMIT = 100;

// GPT challenge 165a9e59 correction (2): finite, non-negative, INTEGER normalization — the prior
// `Math.max(0, Number(offset) || 0)` let Infinity and fractional values reach .range() unchanged
// (Infinity is truthy and passes `|| 0`; a fractional value like 2.7 was never truncated).
function normalizeNonNegativeInt(value, fallback = 0) {
  const n = Number(value);
  const finite = Number.isFinite(n) ? n : fallback;
  return Math.max(0, Math.trunc(finite));
}
function normalizeLimit(value, fallback, max) {
  // normalizeNonNegativeInt() already substitutes `fallback` for non-finite input — no `||`
  // here, since a legitimately-normalized 0 must stay 0 going into the max(1, ...) clamp below,
  // not get silently replaced by the fallback again (0 is falsy in JS).
  return Math.max(1, Math.min(normalizeNonNegativeInt(value, fallback), max));
}

// UNIVERSAL_EXPLORER_V1_SLICE7_SEARCH_COMPOSITION: strips Postgres LIKE wildcard chars (%,_) so
// `q` can never be interpreted as a wildcard when wrapped in our own `%term%` — same discipline
// as entityHubProjection.js's normalizeSearchTerm. This reader's fetch wraps the term in a
// multi-column `.or(...)` filter (PostgREST syntax uses `,` to separate conditions and `()` to
// group them), so `,()` are ALSO stripped here — unlike the single-column `.ilike()` case, a raw
// comma/paren here could otherwise break out of the intended filter into a second condition.
function normalizeSearchTerm(value) {
  const cleaned = nonEmpty(value).replace(/[%_,()]/g, "").trim();
  return cleaned || null;
}

// UNIVERSAL_EXPLORER_V1_SLICE8_COMBINABLE_DIMENSION_FILTERS (work_log dispatch 0302a83d):
// number-membership filter over the EXISTING public `numbers` int4[] column (already selected in
// TOPIC_LIST_FIELDS, already the field every Topic card displays its numbers from — no new
// column/semantics invented). Absent/empty input → no filter (byte-identical to pre-Slice-8).
// A present-but-unparseable value fails CLOSED (`invalid:true`, see buildTopicListQuery below) —
// it is never silently dropped (which would look like "no filter" while quietly returning the
// full unfiltered list) and never passed through to a `.contains()` call that could misbehave on
// a non-integer. Only a real finite integer is accepted; the column type itself (int4[]) is the
// authority on what a "number" is here, not an invented range.
function normalizeNumberFilter(value) {
  const raw = nonEmpty(value);
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n)) return { invalid: true };
  return { value: n };
}

// occurred_at (date) range filter — the SAME field reality_stream_law already treats as "the
// event's real-world date" and TOPIC_LIST_FIELDS already selects; live-reconciled before this
// slice (10/205 current rows carry it — sparse but unambiguous: every populated value is a real
// historical event date, e.g. meron=2021-04-30, trump=2016-11-09). A sparse column is a normal,
// honest range filter (unpopulated rows simply don't match), not an ambiguous one, so no STOP was
// needed here. Strict YYYY-MM-DD only (no lenient Date-parsing of e.g. "2025-13-45" which JS would
// otherwise silently roll over to a different real date) — anything else fails CLOSED, as does a
// `from` after `to`.
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function normalizeDateFilterValue(value) {
  const raw = nonEmpty(value);
  if (!raw) return { present: false };
  if (!ISO_DATE_RE.test(raw)) return { present: true, invalid: true };
  const d = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) return { present: true, invalid: true };
  return { present: true, value: raw };
}
function normalizeDateRangeFilter(fromRaw, toRaw) {
  const from = normalizeDateFilterValue(fromRaw);
  const to = normalizeDateFilterValue(toRaw);
  if (from.invalid || to.invalid) return { invalid: true };
  if (from.present && to.present && from.value > to.value) return { invalid: true }; // from after to — unsatisfiable range
  return { from: from.present ? from.value : null, to: to.present ? to.value : null };
}

/**
 * Pure. Builds the exact, deterministic query shape for a bounded Topic/Convergence list — no
 * network, so bounds-clamping and the stable compound ordering are unit-testable in isolation.
 * rangeEnd deliberately requests one extra row (limit+1) so the caller can detect hasMore
 * without a second COUNT query.
 *
 * rankByMeterScore (UNIVERSAL_EXPLORER_V1_SLICE5_RANKING_V1, work_log dispatch correction
 * 764b3b9b): default false preserves this function's original Slice-1 order exactly, unchanged,
 * for any existing caller. When true, prepends the existing public-safe meter_score DESC signal
 * ahead of the SAME proven approved_at DESC + id ASC tiebreak — display-order only, never a second
 * reader. This is the single canonical topic-list query shape; the Explorer's ranked topic facet
 * calls this function (via fetchTopicCardList) with rankByMeterScore:true rather than forking a
 * parallel reader (the fork was corrected out per independent audit AFTER 6050377d).
 *
 * `search` (Slice 7, work_log dispatch c0612463): a normalized, trimmed, wildcard-stripped term,
 * or null when `q` is empty/whitespace-only. Constrains the candidate set only — ranking above
 * still orders whatever matches, so search never changes the meter_score DESC → approved_at DESC
 * → id ASC contract, only which rows are eligible for it.
 *
 * `number`/`dateFrom`/`dateTo`/`invalid` (Slice 8, work_log dispatch 0302a83d): combinable with
 * `search` and with each other — every active filter narrows the SAME candidate set, all still
 * BEFORE ordering/range, never changing the order contract above. `invalid` is true when a
 * present `number`/`from`/`to` value failed validation; fetchTopicCardList below reads it and
 * short-circuits to an empty result WITHOUT ever reaching the network — fail-closed, not
 * fail-open (a broken filter must never silently degrade into "no filter, show everything").
 */
function normalizeCreatorFilter(value) {
  const raw = nonEmpty(value).trim();
  return raw ? raw.slice(0, 160) : null;
}

export function buildTopicListQuery({
  limit = TOPIC_LIST_DEFAULT_LIMIT, offset = 0, rankByMeterScore = false, sort = null, q = null, number = null, from = null, to = null, creator = null,
} = {}) {
  const cap = normalizeLimit(limit, TOPIC_LIST_DEFAULT_LIMIT, TOPIC_LIST_MAX_LIMIT);
  const safeOffset = normalizeNonNegativeInt(offset, 0);
  const order = [["approved_at", false], ["id", true]];
  if (sort === "quality") order.unshift(["quality", false]);
  if (sort === "strength" || (sort !== "date" && sort !== "quality" && rankByMeterScore)) order.unshift(["meter_score", false]);
  const numberFilter = normalizeNumberFilter(number);
  const dateFilter = normalizeDateRangeFilter(from, to);
  return {
    // [column, ascending] — most-recently-approved first, id asc as a stable tiebreaker
    // (meter_score DESC prepended when rankByMeterScore is requested).
    order,
    search: normalizeSearchTerm(q),
    creator: normalizeCreatorFilter(creator),
    number: numberFilter?.value ?? null,
    dateFrom: dateFilter?.from ?? null,
    dateTo: dateFilter?.to ?? null,
    invalid: Boolean(numberFilter?.invalid || dateFilter?.invalid),
    rangeStart: safeOffset,
    rangeEnd: safeOffset + cap,
    limit: cap,
  };
}

/**
 * Slice 7: `q` narrows the SAME canonical topic-list read with a source-side search over the
 * public-safe title/subtitle fields (topic_cards_public) BEFORE `.range()` — never a second
 * reader, never a whole-list-then-client-filter. `search_terms` is deliberately NOT searched
 * here: its live semantics (exact array-overlap vs. free text) were not reconciled in this
 * slice per the task's own caution against faking fuzzy behavior on an unverified contract —
 * left as an EXTENSION POINT, not implemented speculatively. Empty/whitespace `q` leaves the
 * query byte-identical to pre-Slice-7 behavior.
 *
 * Slice 8 (work_log dispatch 0302a83d): `number` (`.contains("numbers", [n])`, exact membership
 * in the existing public numbers int4[] column) and `dateFrom`/`dateTo` (`.gte`/`.lte` on the
 * existing public occurred_at date column) are ADDITIONAL filters on this SAME query, combined
 * with `search` and each other by plain filter chaining (PostgREST ANDs every `.eq`/`.contains`/
 * `.gte`/`.lte`/`.or` call in a chain) — one bounded source-side query, still entirely before
 * `.range()`, never a second Topic reader. An `invalid` filter (unparseable number/date, or
 * from>to) short-circuits to an empty result BEFORE any network call — fail-closed.
 */
export async function fetchTopicCardList(params = {}) {
  const q = buildTopicListQuery(params);
  const client = params.client || supabase;
  const signal = params.signal;
  if (signal?.aborted) throw new DOMException("Topic reading canceled", "AbortError");
  const includeTotal = Boolean(params?.includeTotal);
  // Search terms are only requested by the bounded public World index.  The
  // default list and its server-side search contract remain unchanged.
  const fields = params?.includeSearchTerms === true
    ? `${TOPIC_LIST_FIELDS},search_terms`
    : TOPIC_LIST_FIELDS;
  if (q.invalid) return includeTotal ? { rows: [], hasMore: false, total: 0 } : { rows: [], hasMore: false };
  const read = async ({ scope, start = q.rangeStart, end = q.rangeEnd, head = false, withCount = includeTotal } = {}) => {
    let query = client.from("topic_cards_public").select(head ? "id" : fields, { count: withCount ? "exact" : undefined, head });
    if (params.literalTitleSearch === true) {
      const literal = nonEmpty(params.q).replace(/[\\%_*]/g, "\\$&");
      if (literal) query = query.ilike("title", `%${literal}%`);
    } else if (q.search) query = query.or(`title.ilike.%${q.search}%,subtitle.ilike.%${q.search}%`);
    if (q.creator) query = query.eq("created_by", q.creator);
    if (q.number != null) query = query.contains("numbers", [q.number]);
    if (q.dateFrom) query = query.gte("occurred_at", q.dateFrom);
    if (q.dateTo) query = query.lte("occurred_at", q.dateTo);
    if (scope === "rated") query = query.gte("quality", 1).lte("quality", 10);
    if (scope === "unranked") query = query.or("quality.is.null,quality.lte.0,quality.gt.10");
    if (!head) {
      for (const [col, ascending] of q.order) {
        if (scope !== "unranked" || col !== "quality") query = query.order(col, { ascending, nullsFirst: false });
      }
      query = query.range(start, end);
    }
    if (signal) query = query.abortSignal(signal);
    const { data, error, count } = await query;
    if (error) throw error;
    return { rows: Array.isArray(data) ? data : [], count };
  };
  let rows, count;
  if (params.sort === "quality") {
    // The quality display contract treats zero as unrated and values outside 0–10 as invalid.
    // Keep them visible after rated rows, including across page boundaries.
    const { count: ratedCount } = await read({ scope: "rated", head: true, withCount: true });
    if (ratedCount == null) throw new Error("Topic quality count unavailable");
    const needsUnranked = q.rangeEnd >= ratedCount;
    const [rated, unranked] = await Promise.all([
      q.rangeStart < ratedCount
        ? read({ scope: "rated", end: Math.min(q.rangeEnd, ratedCount - 1), withCount: false })
        : { rows: [] },
      needsUnranked || includeTotal
        ? read({ scope: "unranked", start: Math.max(0, q.rangeStart - ratedCount), end: q.rangeEnd - ratedCount, head: !needsUnranked })
        : { rows: [] },
    ]);
    rows = [...rated.rows, ...unranked.rows];
    count = unranked.count == null ? null : ratedCount + unranked.count;
  } else ({ rows, count } = await read());
  if (signal?.aborted) throw new DOMException("Topic reading canceled", "AbortError");
  const result = { rows: rows.slice(0, q.limit), hasMore: rows.length > q.limit };
  if (includeTotal) result.total = count != null && Number.isFinite(Number(count)) ? Number(count) : null;
  return result;
}

export async function fetchTopicCreatorOptions({ limit = 500 } = {}) {
  const cap = normalizeLimit(limit, 500, 1000);
  const { data, error } = await supabase
    .from("topic_cards_public")
    .select("created_by")
    .not("created_by", "is", null)
    .range(0, cap - 1);
  if (error) throw error;
  return [...new Set((Array.isArray(data) ? data : [])
    .map((row) => nonEmpty(row?.created_by).trim())
    .filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "he"));
}
