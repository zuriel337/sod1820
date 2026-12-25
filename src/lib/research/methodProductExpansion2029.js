import { isVerifiedMethodTrace } from "./gematriaTracePresentation.js";
// The real textual product of a gematria method (ZURIEL 10.12.2026, task 337, "פעולות בפתיחת פירוט שיטה").
//
// A pure projection over the ONE canonical client gematria module (src/lib/gematria.js): the fill spellings, their identified alternatives (MILUI_VAR_OPTS),
// the substitution ciphers and the triangle prefixes are READ from there. This file keeps no spelling table, no formula table and no registry, computes no
// value of its own that the canonical module does not already compute, and never creates a registered method (the journal 6bf06a63 asks exactly that).
//
// THE IDENTITY GUARD. A product may be offered as a phrase that continues the calculation ("העבר לשורת הקלט") only if the canonical valuation of that phrase
// equals the value the method already showed:  regular(phrase) = value  (גדול-valuation for the "גדול" fill family). A product that does not pass is reported as
// `failed` and no transfer is offered: the exact wording, the method identity and the computed value travel together or not at all.
import {
  METHODS, MILUI_VAR_DEFAULT, MILUI_VAR_OPTS, methodLetters, methodResultText, miluiDemiluyTextV, miluiDemiluyValueV, miluiLettersV, miluiTextV, miluiValueV,
  normalizeForCalc, onlyHeb,
} from "../gematria.js";

const clean = (value) => value == null ? "" : String(value).trim();
const byKey = new Map(METHODS.map((method) => [method.key, method]));
const regularOf = (text) => Number(byKey.get("רגיל").fn(text));
const gadolOf = (text) => Number(byKey.get("גדול").fn(text));

export const PRODUCT_KIND = Object.freeze({ TEXT: "text", ROWS: "rows", NUMERIC: "numeric", PENDING: "pending", UNAVAILABLE: "unavailable" });

// What each registered method produces. `basis` is the canonical valuation used by the identity guard.
// "גדול" fill family: the SAME spelled phrase, valued with the final letters at their final value (the fill names end in ף/ך/ם/ן, so the value is larger).
// Verified against fn_miluy_gadol_letter for all 22 letters (journal 6bf06a63 asked for a solution that invents no spelling).
const TEXT_PRODUCTS = Object.freeze({
  "מילוי": Object.freeze({ family: "fill", basis: "regular", note: "שמות האותיות במילוי הקנוני" }),
  "מילוי גדול": Object.freeze({ family: "fill", basis: "gadol", note: "אותו נוסח מילוי; הסופיות בערכן הגדול" }),
  "מילוי דמילוי": Object.freeze({ family: "demiluy", basis: "regular", note: "מילוי של המילוי" }),
  "מילוי דמילוי גדול": Object.freeze({ family: "demiluy", basis: "gadol", note: "מילוי של המילוי; הסופיות בערכן הגדול" }),
  "מילוי בלבד": Object.freeze({ family: "fill_only", basis: "regular", note: "המילוי בלי האות עצמה" }),
  "מילוי בלבד גדול": Object.freeze({ family: "fill_only", basis: "gadol", note: "המילוי בלי האות עצמה; הסופיות בערכן הגדול" }),
  "אתבש": Object.freeze({ family: "cipher", basis: "regular", note: "האותיות אחרי ההחלפה" }),
  "אלבם": Object.freeze({ family: "cipher", basis: "regular", note: "האותיות אחרי ההחלפה" }),
  "אטבח": Object.freeze({ family: "cipher", basis: "regular", note: "האותיות אחרי ההחלפה" }),
  "אטבח_רבנו_חנאל": Object.freeze({ family: "cipher", basis: "regular", note: "האותיות אחרי ההחלפה" }),
  "אותיות אחרי": Object.freeze({ family: "cipher", basis: "regular", note: "האות הבאה בא״ב" }),
  "אותיות לפני": Object.freeze({ family: "cipher", basis: "regular", note: "האות הקודמת בא״ב" }),
});
const ROW_PRODUCTS = Object.freeze({
  "משולש מילה": Object.freeze({ direction: "prefix", note: "כל שורה היא קידומת של הביטוי" }),
  "ריבוע": Object.freeze({ direction: "word", note: "כל מילה מתחילה שורה חדשה" }),
  "משולש הפוך": Object.freeze({ direction: "suffix", note: "כל שורה היא סיומת של הביטוי" }),
});

/** Which kind of product a method has, by key alone (no expression needed): the action bar decides what to show before anything is generated. */
export function productKindOf(methodKey) {
  const key = clean(methodKey);
  if (TEXT_PRODUCTS[key]) return PRODUCT_KIND.TEXT;
  if (ROW_PRODUCTS[key]) return PRODUCT_KIND.ROWS;
  return PRODUCT_KIND.NUMERIC;
}
export const isFillFamily = (methodKey) => ["fill", "demiluy"].includes(TEXT_PRODUCTS[clean(methodKey)]?.family);

const basisOf = (basis, text) => basis === "gadol" ? gadolOf(text) : regularOf(text);
const BASIS_LABEL = Object.freeze({ regular: "רגיל", gadol: "גדול (סופיות)" });

function identity(basis, phrase, expected) {
  const computed = phrase ? basisOf(basis, phrase) : 0;
  const ok = Number.isFinite(Number(expected)) && computed === Number(expected) && computed > 0;
  return Object.freeze({ status: ok ? "verified" : "failed", basis, basisLabel: BASIS_LABEL[basis], computed, expected: Number(expected) });
}

/** The cleaned, calculable expression (the same normalisation the engine mirror uses). */
export const calculableExpression = (expression) => normalizeForCalc(expression);

function fillOnlyPhrase(expression) {
  // "מילוי בלבד": each letter's fill spelling WITHOUT the letter itself (the fill minus the letter): אלף → לף.
  return onlyHeb(expression).map((letter) => (miluiTextV(letter, MILUI_VAR_DEFAULT) || "").slice(1)).filter(Boolean).join(" ");
}

function cipherLedger(methodKey, expression) {
  const detail = methodLetters(methodKey, expression);
  return detail?.segs?.map((seg) => ({ from: seg.from, name: seg.to, val: seg.val })) || null;
}

function rowsFor(methodKey, expression, expected, trace) {
  // קדמי has letter contributions, not text prefixes. In ריבוע the
  // authoritative trace restarts at each word, unlike משולש מילה.
  if (methodKey === "ריבוע") {
    if (!isVerifiedMethodTrace(trace, { expression, methodKey, expectedValue: expected })
      || trace.semantics?.per_word_reset !== true || !Array.isArray(trace.steps)) return null;
    const rows = [];
    for (const group of trace.steps) {
      if (!Array.isArray(group.steps)) return null;
      let phrase = "";
      for (const step of group.steps) {
        phrase += clean(step.token);
        const value = Number(step.prefix_subtotal);
        if (!phrase || !Number.isSafeInteger(value) || regularOf(phrase) !== value) return null;
        rows.push({ id: `row-${rows.length}`, index: rows.length, phrase, value, letters: phrase.length });
      }
    }
    const total = rows.reduce((sum, row) => sum + row.value, 0);
    return rows.length ? { rows, total, matches: total === expected } : null;
  }
  const config = ROW_PRODUCTS[methodKey];
  const words = clean(expression).split(/\s+/).filter(Boolean);
  const letters = []; // every Hebrew letter with the index of its word, in order
  words.forEach((word, wordIndex) => onlyHeb(word).forEach((letter) => letters.push({ letter, wordIndex })));
  if (!letters.length) return null;
  const build = (slice) => {
    const parts = [];
    for (const item of slice) {
      if (!parts[item.wordIndex]) parts[item.wordIndex] = "";
      parts[item.wordIndex] += item.letter;
    }
    return parts.filter(Boolean).join(" ");
  };
  const rows = [];
  const count = letters.length;
  for (let index = 0; index < count; index += 1) {
    const slice = config.direction === "prefix" ? letters.slice(0, index + 1) : letters.slice(index);
    const phrase = build(slice);
    rows.push({ id: `row-${index}`, index, phrase, value: regularOf(phrase), letters: slice.length });
  }
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return { rows, total, matches: Number(expected) === total };
}

function numericEquation(methodKey, expression, expected) {
  const detail = methodLetters(methodKey, expression);
  const segs = detail?.segs || [];
  const values = segs.map((seg) => Number(seg.val)).filter((n) => Number.isFinite(n));
  if (!values.length || values.length !== segs.length) return null;
  const sum = values.reduce((a, b) => a + b, 0);
  if (sum !== Number(expected)) return null; // an equation that does not add up to the shown value is never shown
  return { terms: values, labels: segs.map((seg) => clean(seg.label || seg.ch || seg.from)), text: `${values.join(" + ")} = ${sum}` };
}

/**
 * The product of ONE method for ONE expression.
 * @returns {{kind:string, methodKey:string, expression:string, value:number, phrase?:string, rows?:object[], total?:number, ledger?:object[], identity?:object, equation?:object, note:string, transferable:boolean, copyText:string}}
 */
export function buildMethodProduct({ methodKey, expression, value, variants = null, trace = null } = {}) {
  const key = clean(methodKey);
  const expr = clean(expression);
  const expected = Number(value);
  const base = { methodKey: key, expression: expr, value: expected };
  if (!key || !expr || !Number.isFinite(expected) || !onlyHeb(expr).length) {
    return Object.freeze({ ...base, kind: PRODUCT_KIND.UNAVAILABLE, note: "אין תוצר לשיטה זו עבור הקלט הנוכחי.", transferable: false, copyText: "" });
  }

  const text = TEXT_PRODUCTS[key];
  if (text) {
    let phrase = "";
    let ledger = null;
    if (text.family === "fill") { phrase = miluiTextV(expr, variants || MILUI_VAR_DEFAULT); ledger = miluiLettersV(expr, variants || MILUI_VAR_DEFAULT, false)?.segs || null; }
    else if (text.family === "demiluy") { phrase = miluiDemiluyTextV(expr, variants || MILUI_VAR_DEFAULT); ledger = miluiLettersV(expr, variants || MILUI_VAR_DEFAULT, true)?.segs || null; }
    else if (text.family === "fill_only") phrase = fillOnlyPhrase(expr);
    else {
      // For substituted letters the verified trace takes precedence over a
      // historical client spelling. Never return the input as its own cipher.
      const steps = trace?.steps;
      if (isVerifiedMethodTrace(trace, { expression: expr, methodKey: key, expectedValue: expected })
        && Array.isArray(steps) && steps.length && steps.every(step => clean(step.transformed_token))) {
        ledger = steps.map(step => ({ from: step.token, name: step.transformed_token, val: step.contribution }));
        phrase = ledger.map(step => step.name).join("");
      } else if (key !== "אטבח") {
        phrase = methodResultText(key, expr);
        ledger = cipherLedger(key, expr);
      }
    }
    const proof = identity(text.basis, phrase, expected);
    const ok = proof.status === "verified";
    return Object.freeze({
      ...base, kind: ok ? PRODUCT_KIND.TEXT : PRODUCT_KIND.PENDING, family: text.family, phrase, ledger, identity: proof, note: ok ? text.note : "התוצר לא עבר את שער הזהות מול ערך השיטה ולכן אינו מוצע להעברה.",
      transferable: ok, copyText: ok ? phrase : "",
    });
  }

  if (ROW_PRODUCTS[key]) {
    const built = rowsFor(key, expr, expected, trace);
    if (!built) return Object.freeze({ ...base, kind: PRODUCT_KIND.UNAVAILABLE, note: "אין שורות לביטוי זה.", transferable: false, copyText: "" });
    return Object.freeze({
      ...base, kind: built.matches ? PRODUCT_KIND.ROWS : PRODUCT_KIND.PENDING, rows: built.rows, total: built.total,
      identity: Object.freeze({ status: built.matches ? "verified" : "failed", basis: "sum", basisLabel: "סכום השורות", computed: built.total, expected }),
      note: built.matches ? ROW_PRODUCTS[key].note : "סכום השורות אינו שווה לערך השיטה ולכן השורות אינן מוצעות להעברה.",
      transferable: built.matches, copyText: built.matches ? built.rows[built.rows.length - 1].phrase : "",
    });
  }

  const equation = numericEquation(key, expr, expected);
  return Object.freeze({
    ...base, kind: PRODUCT_KIND.NUMERIC, equation, note: "אין ביטוי טקסטואלי תקף בשיטה זו.", transferable: false, copyText: equation ? equation.text : `${expected}`,
  });
}

/** The row chosen by the reader and what it is, kept apart from the total (ZURIEL 10.12.2026: the value of the chosen row is not the value of the whole triangle). */
export function selectProductRow(product, rowId) {
  const rows = product?.rows || [];
  const row = rows.find((item) => item.id === rowId) || rows[rows.length - 1] || null;
  if (!row) return null;
  return Object.freeze({
    row, rowValue: row.value, totalValue: product.total, rowOfTotal: `${row.value} מתוך ${product.total}`,
    description: `שורה ${row.index + 1} מתוך ${rows.length} · ערך השורה ${row.value} · ערך המשולש הכולל ${product.total}`,
  });
}

// ===== Alternative fill formulas: identified, never registered =====
// Only the three letters the canonical module already lists (ה/ו/ת) have identified alternatives. The canonical default stays the default; nothing here changes a value
// that was saved or shown before, and an alternative is a RESEARCH INPUT, not a registered method (journal 6bf06a63).
export const FILL_VARIANT_LETTERS = Object.freeze(Object.keys(MILUI_VAR_OPTS));
export const FILL_VARIANT_DEFAULT = Object.freeze({ ...MILUI_VAR_DEFAULT });
export const FILL_VARIANT_OPTIONS = Object.freeze(Object.fromEntries(Object.entries(MILUI_VAR_OPTS).map(([letter, options]) => [letter, Object.freeze([...options])])));

/** A variant choice reduced to exactly what differs from the default; unknown letters or spellings are dropped, so nothing outside the canonical list can be requested. */
export function normalizeFillVariants(choice) {
  const picked = {};
  for (const letter of FILL_VARIANT_LETTERS) {
    const wanted = clean(choice?.[letter]);
    picked[letter] = FILL_VARIANT_OPTIONS[letter].includes(wanted) ? wanted : FILL_VARIANT_DEFAULT[letter];
  }
  return Object.freeze(picked);
}
export const isDefaultFillVariants = (variants) => FILL_VARIANT_LETTERS.every((letter) => normalizeFillVariants(variants)[letter] === FILL_VARIANT_DEFAULT[letter]);
export const fillVariantLabel = (variants) => {
  const picked = normalizeFillVariants(variants);
  return FILL_VARIANT_LETTERS.map((letter) => `${letter}=${picked[letter]}`).join(" · ");
};

/** The alternative-fill result next to the default one: exact phrase, per-letter ledger, the value and the difference. Identity-checked like any other product. */
export function buildFillVariantProduct({ expression, variants, demiluy = false } = {}) {
  const expr = clean(expression);
  const picked = normalizeFillVariants(variants);
  const defaultValue = demiluy ? miluiDemiluyValueV(expr, FILL_VARIANT_DEFAULT) : miluiValueV(expr, FILL_VARIANT_DEFAULT);
  const value = demiluy ? miluiDemiluyValueV(expr, picked) : miluiValueV(expr, picked);
  const phrase = demiluy ? miluiDemiluyTextV(expr, picked) : miluiTextV(expr, picked);
  const ledger = miluiLettersV(expr, picked, demiluy)?.segs || [];
  const proof = identity("regular", phrase, value);
  return Object.freeze({
    kind: PRODUCT_KIND.TEXT, registered: false, family: demiluy ? "demiluy" : "fill", expression: expr, variants: picked, variantLabel: fillVariantLabel(picked),
    isDefault: isDefaultFillVariants(picked), phrase, value, defaultValue, delta: value - defaultValue, ledger, identity: proof,
    transferable: proof.status === "verified" && Boolean(phrase), copyText: proof.status === "verified" ? phrase : "",
    note: "נוסח חלופי מזוהה מהמודול הקנוני · אינו שיטה רשומה ואינו משנה ערך שמור.",
  });
}

/** Where a product goes when the reader continues from it: the one place that turns a product into an input line, so the wording is never re-typed. */
export function productToInput(product, { rowId = null, variant = null } = {}) {
  if (variant) return variant.transferable ? Object.freeze({ text: variant.phrase, methodKey: product?.methodKey || null, sourceExpression: variant.expression, sourceValue: variant.value, sourceKind: "fill_variant", variantLabel: variant.variantLabel }) : null;
  if (!product?.transferable) return null;
  if (product.kind === PRODUCT_KIND.ROWS) {
    const chosen = selectProductRow(product, rowId);
    return chosen ? Object.freeze({ text: chosen.row.phrase, methodKey: product.methodKey, sourceExpression: product.expression, sourceValue: chosen.rowValue, sourceKind: "row", rowIndex: chosen.row.index, totalValue: product.total }) : null;
  }
  return Object.freeze({ text: product.phrase, methodKey: product.methodKey, sourceExpression: product.expression, sourceValue: product.value, sourceKind: "text" });
}

/**
 * The advanced comparison of the fill (a premium capability): for every letter of the expression that has identified alternatives, what each alternative would do to the
 * value when it alone is switched, next to the default. Derived only from the canonical module; a letter the expression does not contain is not listed.
 */
export function buildVariantComparison({ expression, demiluy = false } = {}) {
  const expr = clean(expression);
  const letters = new Set(onlyHeb(expr));
  const valueOf = (variants) => demiluy ? miluiDemiluyValueV(expr, variants) : miluiValueV(expr, variants);
  const defaultValue = valueOf(FILL_VARIANT_DEFAULT);
  const rows = [];
  for (const letter of FILL_VARIANT_LETTERS) {
    if (!letters.has(letter)) continue;
    for (const option of FILL_VARIANT_OPTIONS[letter]) {
      const variants = normalizeFillVariants({ [letter]: option });
      const value = valueOf(variants);
      rows.push(Object.freeze({ letter, option, isDefault: option === FILL_VARIANT_DEFAULT[letter], value, delta: value - defaultValue }));
    }
  }
  return Object.freeze({ expression: expr, demiluy, defaultValue, rows: Object.freeze(rows) });
}
