// A historical Post states a gematria in a method other than the regular one ("התגלות בגימטריה מסתתר 1237"). The number is marked by the article core with the stated registered method
// (data-stated-method); the EXPRESSION is identified here, by the existing engine and the Post's own words, never by a guess (ZURIEL 7.12.2026):
//   the words right before "בגימטריה" are the source data; a candidate is a run of 1..MAX_WORDS of them, ending at "בגימטריה"; the engine, in the STATED method, must give exactly the
//   stated number for it; and exactly ONE candidate may do so. No candidate, or more than one, leaves the expression as text (the number stays a control with the stated method).
// Pure: the engine's method function is injected (the caller loads the existing METHODS lazily), so this module owns no calculation.
export const MAX_EXPRESSION_WORDS = 6;
const WORD = /[א-ת][א-ת֑-ׇ״׳"'-]*/g;

/** Candidates for the words before "בגימטריה": returns { expression, offset, length } of the ONE verified run, or null. `before` is the text up to (not including) "בגימטריה". */
export function resolveStatedExpression(before, number, valueOf) {
  if (typeof valueOf !== "function" || !Number.isSafeInteger(number)) return null;
  const text = String(before ?? "");
  const tokens = [...text.matchAll(WORD)].map(match => ({ word: match[0], start: match.index, end: match.index + match[0].length }));
  // only the words that touch "בגימטריה": a run is cut by anything but whitespace and the quote/dash marks between words
  const tail = [];
  for (let i = tokens.length - 1; i >= 0 && tail.length < MAX_EXPRESSION_WORDS; i--) {
    const gap = text.slice(tokens[i].end, tail.length ? tail[0].start : text.length);
    if (!/^[\s"'״׳“”]*$/.test(gap)) break;
    tail.unshift(tokens[i]);
  }
  const hits = [];
  for (let k = 1; k <= tail.length; k++) {
    const run = tail.slice(tail.length - k), expression = run.map(token => token.word).join(" ");
    let value; try { value = valueOf(expression); } catch { value = null; }
    if (value === number) hits.push({ expression, offset: run[0].start, length: run[run.length - 1].end - run[0].start });
  }
  return hits.length === 1 ? hits[0] : null;
}

/** The stated-method operands of an article root, resolved in place with the engine's methods (`methods`: the existing METHODS list). Returns the number of expressions it marked. */
export function markStatedMethodExpressions(root, methods) {
  if (!root?.querySelectorAll || !Array.isArray(methods)) return 0;
  let marked = 0;
  for (const operand of [...root.querySelectorAll("button[data-stated-method][data-post-equality-operand]")]) {
    if (operand.dataset.statedResolved) continue;
    operand.dataset.statedResolved = "1";
    const method = methods.find(item => item?.key === operand.dataset.statedMethod);
    const number = Number(operand.dataset.gem);
    const prev = operand.previousSibling;
    if (!method || typeof method.fn !== "function" || !Number.isSafeInteger(number) || !prev || prev.nodeType !== 3) continue;
    const at = prev.data.lastIndexOf("בגימטריה");
    if (at < 0) continue;
    const hit = resolveStatedExpression(prev.data.slice(0, at), number, expression => method.fn(expression));
    if (!hit) continue;
    const middle = prev.splitText(hit.offset), rest = middle.splitText(hit.length);
    void rest;
    const button = operand.ownerDocument.createElement("button");
    button.type = "button"; button.className = "sod29-gematria-expression";
    button.dataset.postEqualityOperand = "true"; button.dataset.gem = hit.expression;
    button.dataset.statedMethod = method.key; button.dataset.statedValue = String(number); button.dataset.statedResolved = "1";
    button.textContent = middle.data;
    middle.replaceWith(button);
    operand.dataset.statedExpression = hit.expression;
    marked += 1;
  }
  return marked;
}
