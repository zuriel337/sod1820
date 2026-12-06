import { normalizeResearchClaimForDuplicateCluster } from "./worldFindingClusters.js";

const normalizeQuote = (value) => String(value ?? "").normalize("NFC")
  .replace(/[\u0591-\u05BD\u05BF-\u05C7]/gu, "")
  .replace(/["'״׳“”‘’]/gu, "")
  .replace(/\s+/gu, " ").trim();

export function recordedFindingCalculation(row) {
  const detail = row?.engine_detail;
  if (row?.engine_verified !== true || detail?.verification_state !== "match"
    || typeof detail.claimed_expression !== "string" || !detail.claimed_expression.trim()
    || typeof detail.claimed_method !== "string" || !detail.claimed_method.trim()
    || !Number.isFinite(row.value) || detail.engine_result !== row.value) return null;
  return { expression: detail.claimed_expression, method: detail.claimed_method, value: row.value };
}

export function sourceContainsFindingExpression(sourceText, expression) {
  const quote = normalizeQuote(expression);
  const text = normalizeQuote(sourceText);
  // Quoted words must occur together and stop at word boundaries.
  if (!quote) return false;
  for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + quote.length)) {
    if (!/[\p{L}\p{N}]/u.test(text[at - 1] || "")
      && !/[\p{L}\p{N}]/u.test(text[at + quote.length] || "")) return true;
  }
  return false;
}

export function findingWordingTokens(statement) {
  return new Set((normalizeQuote(statement).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .filter(word => word.length >= 3));
}

export function relatedFindingWording(left, right,
  leftTokens = findingWordingTokens(left?.statement), rightTokens = findingWordingTokens(right?.statement)) {
  if (!left?.id || !right?.id || left.id === right.id || left.kind !== right.kind
    || left.value !== right.value || leftTokens.size < 4 || rightTokens.size < 4
    || normalizeResearchClaimForDuplicateCluster(left.statement) === normalizeResearchClaimForDuplicateCluster(right.statement)) return false;
  let shared = 0;
  for (const token of leftTokens) if (rightTokens.has(token)) shared += 1;
  // Review-only lead. A shared value or closely related text never proves equivalent evidence.
  return shared >= 4 && shared / (leftTokens.size + rightTokens.size - shared) >= 0.72;
}

export async function readZviFindingNumberLink(client, finding) {
  if (!finding?.zviCluster || !Number.isSafeInteger(finding.value) || finding.value < 0) return null;
  const canLinkCalculation = finding.recordedCalculation && finding.expressionInSource;
  const attachment = finding.documentedTreeAttachment;
  if (!canLinkCalculation && !attachment) return null;
  const request = client.from("nodes").select("id,type,label").eq("type", "number")
    .eq("label", String(finding.value)).eq("is_active", true);
  const { data, error } = await request.limit(2);
  // Duplicate graph identities are a governance question. A label alone never picks one.
  if (error || !Array.isArray(data) || data.length !== 1 || data[0].type !== "number"
    || data[0].label !== String(finding.value)) return null;
  const governed = data[0].id === attachment?.targetNodeId;
  if (!governed && !canLinkCalculation) return null;
  return {
    value: finding.value, href: finding.href,
    basis: governed ? "documented_attachment" : "verified_calculation",
  };
}
