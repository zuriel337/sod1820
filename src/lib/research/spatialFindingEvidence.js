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

function productFactors(expression) {
  const left = text(expression).split("=")[0].trim();
  if (!/^\d+(?:\s*[×*]\s*\d+)+$/.test(left)) return [];
  const factors = left.split(/[×*]/).map(Number);
  return factors.every(Number.isSafeInteger) ? factors : [];
}

function productSignature(factors) {
  return factors.length ? [...factors].sort((a, b) => a - b).join("×") : null;
}

function faceProduct(spatial, op) {
  const assignments = list(spatial?.assignments).filter((item) => item?.target === "each_face");
  const faces = list(spatial?.structuralProperties).filter((item) => item?.key === "faces");
  if (op.operationKey !== "multiply" || assignments.length !== 1 || faces.length !== 1) return null;
  const [{ expression, value, repetitionsPerPart }] = assignments;
  const count = faces[0].value;
  const quantities = [count, repetitionsPerPart, value];
  if (!text(expression) || !quantities.every((item) => Number.isSafeInteger(item) && item > 0)
    || productSignature(quantities) !== productSignature(productFactors(op.expression))) return null;

  // Group only the quantities that the model explicitly assigns to this shape.
  // Matching a recorded step does not change the status of the overall path.
  const repeatedUnits = count * repetitionsPerPart;
  const valueAcrossFaces = count * value;
  if (!Number.isSafeInteger(repeatedUnits) || !Number.isSafeInteger(valueAcrossFaces)
    || repeatedUnits * value !== op.result) return null;
  return {
    count, repetitionsPerPart, expression, value,
    steps: [
      { factors: [repeatedUnits, value], result: op.result, expression },
      { factors: [repetitionsPerPart, valueAcrossFaces], result: op.result },
      { factors: [count, value], result: valueAcrossFaces, expression },
    ],
  };
}

function engineProduct(row) {
  const detail = row?.engine_detail?.compound;
  const claim = projectRecordedCompound(row);
  if (!claim?.verified) return null;
  if (detail.kind === "number-product-equals-phrase" && Number.isSafeInteger(detail.a) && Number.isSafeInteger(detail.b)) {
    return productSignature([detail.a, detail.b]);
  }
  const operands = claim.steps.filter((step) => step.kind === "gematria");
  if (operands.length === 1) {
    const quantity = detail.quantity ?? claim.formula.match(/×\s*(\d+)/)?.[1];
    if (Number.isSafeInteger(Number(quantity))) return productSignature([operands[0].value, Number(quantity)]);
  }
  return productSignature(productFactors(claim.formula));
}

function sourceProduct(statement, result) {
  // Historical pending claims can include a Hebrew label around the first factor.
  const match = text(statement).match(/^[^\d×*=+−÷]*(\d+)\s*\)?\s*[×*]\s*(\d+)\s*=\s*(\d+)(?!\d)/);
  if (!match || Number(match[3]) !== result) return null;
  const factors = match.slice(1, 3).map(Number);
  return factors.every(Number.isSafeInteger) ? productSignature(factors) : null;
}

export function projectSpatialFindingEvidence(row) {
  if (!publicModel(row)) return null;
  const metadata = row.metadata;
  const operations = list(metadata.spatial?.operations).slice(0, 24)
    .filter((op) => text(op?.expression) && Number.isSafeInteger(op?.result))
    .map((op) => ({
      expression: op.expression, result: op.result,
      status: /^CONFIRMED\b/.test(op.verification_status) ? "documented"
        : /^UNKNOWN\b/.test(op.verification_status) ? "pending" : "unclassified",
      exactId: UUID.test(op.research_object_id || "") ? op.research_object_id : null,
      faceProduct: faceProduct(metadata.spatial, op),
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
  const factors = productSignature(productFactors(op.expression));
  const steps = list(op.faceProduct?.steps);
  const calls = [];
  if (ids.length) calls.push(eligible(client.from("research_objects").select(FIELDS)).in("id", ids).limit(24));
  if (factors && op.status === "pending" && model.sources.length) {
    calls.push(eligible(client.from("research_objects").select(FIELDS))
      .in("source_ref", model.sources).eq("value", op.result).order("id").limit(36));
  }
  const results = await Promise.all(calls);
  const found = new Map();
  for (const result of results) {
    if (result.error) throw result.error;
    for (const row of list(result.data)) {
      if (!UUID.test(row.id || "")) continue;
      const verified = engineProduct(row);
      const stepIndex = verified && refs.includes(row.id) ? steps.findIndex((step) => step.result === row.value
        && productSignature(step.factors) === verified
        && (!step.expression || !row.engine_detail.compound.operand
          || text(row.engine_detail.compound.operand.phrase) === text(step.expression))) : -1;
      const direct = row.value === op.result && (row.id === op.exactId || (factors && (verified === factors
        || (op.status === "pending" && model.sources.includes(row.source_ref) && sourceProduct(row.statement, op.result) === factors))));
      if (direct || stepIndex >= 0) found.set(row.id, { order: stepIndex + 1, intermediate: !direct && row.value !== op.result });
    }
  }
  const candidates = [...found].sort(([, a], [, b]) => a.order - b.order);
  const admitted = await Promise.allSettled(candidates.map(([id]) => readFinding(id, { publicClient: () => client })));
  return admitted.flatMap((row, index) => {
    const [id, match] = candidates[index];
    const value = row.status === "fulfilled" ? row.value : null;
    return value?.sourceId === id && value.sourceHref && !value.sourceLocatorMissing
      ? [{ id, href: value.canonicalFindingHref, label: value.statement, intermediate: match.intermediate }]
      : [];
  });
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
