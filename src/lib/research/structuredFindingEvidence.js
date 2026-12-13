import { sourceContainsFindingExpression } from "./zviFindingEvidence.js";

const text = (value) => typeof value === "string" ? value.trim() : "";
const list = (value) => Array.isArray(value) ? value : [];
const integer = Number.isSafeInteger;
const COMPOSITE_KINDS = new Set([
  "general-chain", "vertical-chain", "quantity-product", "two-phrase-product",
  "phrase-sum-chain", "number-product-equals-phrase",
]);

// Letter-order display only, aligned with fn_expression_letter_multiset_key.
function orderedLetters(value) {
  return text(value).normalize("NFC").replace(/[^א-ת]/g, "")
    .replace(/[ךםןףץ]/g, (letter) => "כמנפצ"["ךםןףץ".indexOf(letter)]);
}

function recordedRegular(row, expression) {
  const detail = row.engine_detail;
  if (detail?.claimed_expression === expression && detail.claimed_method === "רגיל"
    && detail.verification_state === "match" && detail.engine_result === row.value) return row.value;
  return detail && Object.hasOwn(detail, expression) && integer(detail[expression]?.רגיל)
    ? detail[expression].רגיל : null;
}

// An underscore joining Hebrew letters is a display separator in scripture evidence.
export function normalizeScriptureLookupSeparators(expression) {
  return expression.replace(/(?<=[א-ת])_(?=[א-ת])/gu, "-");
}

function arithmeticStep(expression, value) {
  return { expression, value, method: null, kind: "arithmetic" };
}

export function projectRecordedCompound(row) {
  const compound = row?.engine_detail?.compound;
  if (!COMPOSITE_KINDS.has(compound?.kind)) return null;
  const formula = text(compound.raw || compound.text);
  const result = compound.computedTotal ?? compound.sum ?? compound.result;
  if (!formula || formula.length > 600) return null;

  const storedOperands = compound.operand ? [compound.operand] : list(compound.operands);
  const linkValues = list(compound.linkValues);
  const steps = storedOperands.slice(0, 24)
    .map((item) => ({
      expression: text(item?.phrase), value: integer(item?.value) ? item.value : null,
      method: text(item?.method), verified: item?.ok === true && item?.status === "verified",
      kind: "gematria",
    }));
  const verified = row.engine_verified === true && compound.status === "ENGINE_VERIFIED_COMPOSITE"
    && integer(result) && (row.value == null || row.value === result)
    && storedOperands.length === steps.length && linkValues.every((value) => value === result)
    && [compound.result, compound.sum].every((value) => value == null || value === result)
    && steps.every((item) => item.verified && item.expression && item.method && integer(item.value));
  if (compound.kind === "quantity-product" && integer(compound.quantity)) {
    steps.unshift(arithmeticStep("כמות במקור", compound.quantity));
  }
  if (compound.kind === "number-product-equals-phrase" && integer(compound.a) && integer(compound.b)) {
    steps.unshift(arithmeticStep("גורם ראשון", compound.a), arithmeticStep("גורם שני", compound.b));
  }
  const equals = formula.split("=").map(text);
  const operationSteps = linkValues.length === equals.length
    ? equals.map((expression, index) => arithmeticStep(expression, linkValues[index]))
    : [];
  return {
    kind: "compound", formula, originalFormula: text(compound.origRaw) || formula,
    result: integer(result) ? result : null, verified, steps, operationSteps,
  };
}

export function projectStructuredFindingEvidence(row, { sourceText, sourceHref } = {}) {
  if (!sourceHref || row?.privacy_scope !== "public") return null;
  const compound = projectRecordedCompound(row);
  if (compound) return compound;
  if (!["approved", "canonical"].includes(row.status) || row.engine_verified !== true || !integer(row.value)) return null;

  const terms = list(row.terms).map(text);
  const scripture = terms.length === 1 && /פסוק/.test(row.statement) && terms[0].includes(" ");
  if (terms.length < 1 || terms.length > 2 || terms.some((term) => !term || term.length > 120 || !orderedLetters(term)
    || /[^א-ת֑-ׇ\s"'׳״\u05be-]/u.test(scripture ? normalizeScriptureLookupSeparators(term) : term)
    || !sourceContainsFindingExpression(sourceText || row.statement, term)
    || recordedRegular(row, term) !== row.value)) return null;

  const letters = terms.map(orderedLetters);
  if (row.kind === "relation" && terms.length === 2 && terms.every((term) => list(row.relates).includes(term))
    && letters[0] !== letters[1]
    && [...letters[0]].sort().join("") === [...letters[1]].sort().join("")) {
    return { kind: "anagram", expressions: terms, letters, value: row.value };
  }
  if (terms.length !== 1) return null;
  const [expression] = terms;
  const [forward] = letters;
  const backward = [...forward].reverse().join("");
  if (/פלינדרום/.test(row.statement) && forward.length > 1 && forward === backward) {
    return { kind: "palindrome", expression, forward, backward, value: row.value };
  }
  if (scripture) {
    return { kind: "scripture", expression, value: row.value };
  }
  return null;
}
