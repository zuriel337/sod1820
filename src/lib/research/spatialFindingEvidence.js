import { getPublicResearchClient } from "./researchViewMode.js";
import { fetchWorldPublicFindingById } from "./worldPublicFindingReader.js";
import { projectRecordedCompound } from "./structuredFindingEvidence.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9][a-z0-9-]{0,100}$/i;
const list = (value) => Array.isArray(value) ? value : [];
const text = (value) => typeof value === "string" ? value.trim() : "";

function publicModel(row) {
  return row?.is_active === true && row.type === "spatial_model" && (row.metadata?.space ?? "core") === "core"
    && SLUG.test(row.metadata?.slug || "");
}

function modelHref(slug) {
  return `/world?view=explore&kind=spatial#spatial-${slug}`;
}

function product(expression) {
  const match = text(expression).match(/(\d+)\s*\)?\s*[×*]\s*(\d+)/);
  return match ? [Number(match[1]), Number(match[2])].sort((a, b) => a - b).join("×") : null;
}

function engineProduct(row) {
  const detail = row?.engine_detail?.compound;
  const claim = projectRecordedCompound(row);
  if (!claim?.verified) return null;
  const operands = claim.steps.filter((step) => step.kind === "gematria");
  if (operands.length === 1) {
    const quantity = detail.quantity ?? claim.formula.match(/×\s*(\d+)/)?.[1];
    if (Number.isSafeInteger(Number(quantity))) return product(`${operands[0].value}×${quantity}`);
  }
  return product(claim.formula);
}

export function projectSpatialFindingEvidence(row) {
  if (!publicModel(row)) return null;
  const metadata = row.metadata;
  const operations = list(metadata.spatial?.operations).slice(0, 24)
    .filter((op) => text(op?.expression) && Number.isSafeInteger(op?.result))
    .map(({ expression, result, verification_status, research_object_id }) => ({
      expression, result,
      status: /^CONFIRMED\b/.test(verification_status) ? "documented"
        : /^UNKNOWN\b/.test(verification_status) ? "pending" : "unclassified",
      exactId: UUID.test(research_object_id || "") ? research_object_id : null,
    }));
  return {
    operations,
    catalogCount: operations.length,
    backedCount: operations.some((op) => op.status !== "unclassified")
      ? operations.filter((op) => op.status === "documented").length : null,
    pendingCount: operations.filter((op) => op.status === "pending").length,
    independentSources: null,
    references: list(metadata.research_refs).slice(0, 24).filter((ref) => UUID.test(ref?.research_object_id || "")),
    sources: list(metadata.provenance?.refs ?? metadata.spatial?.provenance?.refs)
      .filter((source) => /^channel_updates:[0-9a-f-]{36}$/i.test(source)).slice(0, 12),
  };
}

// Thin review adapter. Canonical spatial ownership, the animation and the media
// assets stay with their existing owners. A successor may provide typed operation
// references through the same model metadata, without altering the World UI.
export async function readPublicSpatialFindingEvidence(slug, client = getPublicResearchClient()) {
  if (!SLUG.test(slug || "")) return null;
  const { data, error } = await client.from("nodes").select("id,type,is_active,metadata")
    .eq("type", "spatial_model").eq("is_active", true).contains("metadata", { slug }).limit(2);
  if (error) throw error;
  return data?.length === 1 && data[0].metadata?.slug === slug ? projectSpatialFindingEvidence(data[0]) : null;
}

const FIELDS = "id,statement,value,source_ref,engine_verified,engine_detail";
const eligible = (query) => query.eq("privacy_scope", "public").in("status", ["approved", "canonical"]);

export async function readPublicSpatialOperationFindings(model, index, {
  client = getPublicResearchClient(), readFinding = fetchWorldPublicFindingById,
} = {}) {
  const op = model?.operations?.[index];
  if (!op) return [];
  const refs = model.references.filter((ref) => ref.role === "mathematical_relation")
    .map((ref) => ref.research_object_id);
  const ids = [...new Set([op.exactId, ...refs].filter(Boolean))];
  const factors = product(op.expression);
  const calls = [];
  if (ids.length) calls.push(eligible(client.from("research_objects").select(FIELDS)).in("id", ids).limit(24));
  if (factors && op.status === "pending" && model.sources.length) {
    calls.push(eligible(client.from("research_objects").select(FIELDS))
      .in("source_ref", model.sources).eq("value", op.result).order("id").limit(36));
  }
  const results = await Promise.all(calls);
  const found = new Set();
  for (const result of results) {
    if (result.error) throw result.error;
    for (const row of list(result.data)) {
      if (!UUID.test(row.id || "") || row.value !== op.result) continue;
      if (row.id === op.exactId || (factors && (engineProduct(row) === factors
        || (op.status === "pending" && model.sources.includes(row.source_ref) && product(row.statement) === factors)))) {
        found.add(row.id);
      }
    }
  }
  const admitted = await Promise.allSettled([...found].map((id) => readFinding(id, { publicClient: () => client })));
  return admitted.filter((row) => row.status === "fulfilled" && row.value?.sourceHref && !row.value.sourceLocatorMissing)
    .map(({ value }) => ({ id: value.sourceId, href: value.canonicalFindingHref, label: value.statement }));
}

export async function readSpatialModelsForFinding(id, client = getPublicResearchClient()) {
  if (!UUID.test(id || "")) return [];
  const { data, error } = await client.from("nodes").select("id,type,label,is_active,metadata")
    .eq("type", "spatial_model").eq("is_active", true)
    .contains("metadata", { research_refs: [{ research_object_id: id }] }).limit(8);
  if (error) throw error;
  return list(data).filter((row) => publicModel(row) && list(row.metadata.research_refs)
    .some((ref) => ref.research_object_id === id))
    .map((row) => ({ id: row.id, label: row.label, href: modelHref(row.metadata.slug) }));
}
