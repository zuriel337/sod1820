// The calculator in the opening of a Post (ZURIEL, 10.12.2026). It owns NO engine: the nine methods come from the one fast-preview engine the Home calculator
// already uses (calculator2029FastPreview.js → METHODS of gematria.js), and the full result stays in the professional calculator (/gematria), which reads the
// typed expression from `?q=` (calculatorEntryParams). This module holds only the pure rules of the hero: which posts show it, the handoff address, the display rows.

// Posts that open with the calculator. A post is added here by its id; nothing in the post's own content decides it.
export const POST_HERO_CALCULATOR_POST_IDS = Object.freeze(new Set([1387]));

export function postHasHeroCalculator2029(post) {
  const id = Number(post?.id);
  return Number.isInteger(id) && POST_HERO_CALCULATOR_POST_IDS.has(id);
}

const PRO_CALCULATOR_PATH = "/gematria";
const MAX_EXPRESSION = 120;

export function heroCalculatorExpression2029(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_EXPRESSION);
}

/** The professional calculator's address. The typed expression travels with the person (`?q=`); an empty field keeps the clean address (no query, nothing new to crawl). */
export function heroCalculatorHref2029(value) {
  const expression = heroCalculatorExpression2029(value);
  return expression ? `${PRO_CALCULATOR_PATH}?q=${encodeURIComponent(expression)}` : PRO_CALCULATOR_PATH;
}

/**
 * The rows to show for an expression: the first method is the headline, the rest are the compact grid. `build` is buildCalculator2029FastPreview.
 * Methods that do not apply to the input (no computed value) are dropped, so nothing shows an invented zero.
 */
export function heroCalculatorRows2029(build, value) {
  const expression = heroCalculatorExpression2029(value);
  if (!expression || typeof build !== "function") return { expression, headline: null, others: [] };
  const rows = (build(expression)?.methods || [])
    .filter((method) => method && method.computedValue != null && method.computedValue !== "")
    .map((method) => ({ key: method.methodKey, label: method.displayLabel, value: method.computedValue }));
  return { expression, headline: rows[0] || null, others: rows.slice(1) };
}
