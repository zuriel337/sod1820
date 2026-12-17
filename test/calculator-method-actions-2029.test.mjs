import test from "node:test";
import assert from "node:assert/strict";
import { METHODS } from "../src/lib/gematria.js";
import {
  FILL_VARIANT_DEFAULT, PRODUCT_KIND, buildFillVariantProduct, buildMethodProduct, isDefaultFillVariants, normalizeFillVariants, productKindOf, productToInput, selectProductRow,
} from "../src/lib/research/methodProductExpansion2029.js";

// The acceptance clause (ZURIEL 10.12.2026): every opened method detail offers actions by the method's REAL product, and a phrase is offered for the input line only
// if the canonical valuation of that phrase equals the value the method showed (the identity guard).
const fn = (key) => METHODS.find((method) => method.key === key).fn;
const value = (key, expression) => fn(key)(expression);

test("fill: the exact wording of the canonical spelling, identity-checked against the method value", () => {
  const product = buildMethodProduct({ methodKey: "מילוי", expression: "אהבה", value: 553 });
  assert.equal(product.kind, PRODUCT_KIND.TEXT);
  assert.equal(product.phrase, "אלף הי בית הי");
  assert.equal(product.identity.status, "verified");
  assert.equal(product.identity.computed, 553);
  assert.equal(product.transferable, true);
  assert.equal(product.copyText, "אלף הי בית הי");
});

test("double fill and the ciphers reproduce the values the engine reports", () => {
  const cases = [["מילוי דמילוי", 1184, "אלף למד פא הי יוד בית יוד תיו הי יוד"], ["אתבש", 880, "תצשצ"], ["אלבם", 210, "לעמע"], ["אותיות אחרי", 17, "בוגו"], ["אותיות לפני", 409, "תדאד"]];
  for (const [methodKey, expected, phrase] of cases) {
    const product = buildMethodProduct({ methodKey, expression: "אהבה", value: expected });
    assert.equal(product.phrase, phrase, methodKey);
    assert.equal(product.identity.status, "verified", methodKey);
    assert.equal(product.transferable, true, methodKey);
  }
});

test("fill gadol: the same spelled phrase valued with the final letters; verified for every letter against the fill-gadol values of the engine", () => {
  const dbGadol = { א: 831, ב: 412, ג: 83, ד: 434, ה: 15, ו: 22, ז: 717, ח: 418, ט: 419, י: 20, כ: 820, ל: 74, מ: 640, נ: 756, ס: 600, ע: 780, פ: 81, צ: 104, ק: 906, ר: 510, ש: 1010, ת: 416 };
  for (const [letter, expected] of Object.entries(dbGadol)) {
    const product = buildMethodProduct({ methodKey: "מילוי גדול", expression: letter, value: expected });
    assert.equal(product.identity.status, "verified", `${letter}=${expected}`);
    assert.equal(product.identity.basis, "gadol");
    assert.equal(product.phrase, buildMethodProduct({ methodKey: "מילוי", expression: letter, value: value("מילוי", letter) }).phrase, "no new spelling is invented");
  }
  const word = buildMethodProduct({ methodKey: "מילוי גדול", expression: "אהבה", value: 1273 });
  assert.equal(word.identity.status, "verified");
  assert.equal(word.phrase, "אלף הי בית הי");
});

test("a wrong value never produces a transferable phrase", () => {
  const product = buildMethodProduct({ methodKey: "מילוי", expression: "אהבה", value: 554 });
  assert.equal(product.transferable, false);
  assert.equal(product.kind, PRODUCT_KIND.PENDING);
  assert.equal(product.identity.status, "failed");
  assert.equal(product.copyText, "");
});

test("triangle: rows are valid phrases, the chosen row and the total are kept apart", () => {
  const product = buildMethodProduct({ methodKey: "משולש מילה", expression: "אהבה", value: 28 });
  assert.equal(product.kind, PRODUCT_KIND.ROWS);
  assert.deepEqual(product.rows.map((row) => row.phrase), ["א", "אה", "אהב", "אהבה"]);
  assert.deepEqual(product.rows.map((row) => row.value), [1, 6, 8, 13]);
  assert.equal(product.total, 28);
  const chosen = selectProductRow(product, "row-2");
  assert.equal(chosen.rowValue, 8);
  assert.equal(chosen.totalValue, 28);
  assert.match(chosen.description, /ערך השורה 8/);
  assert.match(chosen.description, /ערך המשולש הכולל 28/);
  const transfer = productToInput(product, { rowId: "row-2" });
  assert.equal(transfer.text, "אהב");
  assert.equal(transfer.sourceValue, 8, "the transferred phrase carries the value of the ROW, not of the whole triangle");
  assert.equal(transfer.totalValue, 28);
  const reverse = buildMethodProduct({ methodKey: "משולש הפוך", expression: "אהבה", value: 37 });
  assert.equal(reverse.kind, PRODUCT_KIND.ROWS);
  assert.equal(reverse.identity.status, "verified");
  assert.deepEqual(reverse.rows.map((row) => row.phrase), ["אהבה", "הבה", "בה", "ה"]);
});

test("triangle on a phrase keeps the word breaks of every row", () => {
  const product = buildMethodProduct({ methodKey: "משולש מילה", expression: "אהבה שלום", value: value("קדמי", "אהבה שלום") });
  assert.ok(product.rows.some((row) => row.phrase.includes(" ")), "a row that crosses the word break keeps the break");
});

test("numeric-only methods have no textual product and no transfer: only the relevant actions remain", () => {
  for (const methodKey of ["מסתתר", "הכפלה", "משולש מדרגות", "רגיל", "סידורי"]) {
    assert.equal(productKindOf(methodKey), PRODUCT_KIND.NUMERIC, methodKey);
  }
  const hidden = buildMethodProduct({ methodKey: "מסתתר", expression: "אהבה", value: 10 });
  assert.equal(hidden.kind, PRODUCT_KIND.NUMERIC);
  assert.equal(hidden.transferable, false);
  assert.equal(hidden.phrase, undefined);
  assert.equal(hidden.equation?.text, "4 + 3 + 3 = 10");
  assert.equal(hidden.note, "אין ביטוי טקסטואלי תקף בשיטה זו.");
  assert.equal(productToInput(hidden), null);
});

test("a method with no Hebrew letters or a missing value has no product", () => {
  assert.equal(buildMethodProduct({ methodKey: "מילוי", expression: "abc", value: 1 }).kind, PRODUCT_KIND.UNAVAILABLE);
  assert.equal(buildMethodProduct({ methodKey: "מילוי", expression: "אהבה", value: NaN }).kind, PRODUCT_KIND.UNAVAILABLE);
});

test("alternative fill formulas: the journal's four live cases, identified and never registered", () => {
  const cases = [
    ["חנוכיה", { ה: "הא", ו: "וו" }, 681, 662, "חית נון וו כף יוד הא"],
    ["ואלה", { ה: "הא", ו: "וו" }, 222, 203, "וו אלף למד הא"],
    ["כסלו", { ו: "וו" }, 316, 306, "כף סמך למד וו"],
    ["וישלח", { ו: "וו" }, 894, 884, "וו יוד שין למד חית"],
  ];
  for (const [expression, variants, defaultValue, altValue, phrase] of cases) {
    const alt = buildFillVariantProduct({ expression, variants });
    assert.equal(alt.defaultValue, defaultValue, expression);
    assert.equal(alt.value, altValue, expression);
    assert.equal(alt.phrase, phrase, expression);
    assert.equal(alt.registered, false);
    assert.equal(alt.isDefault, false);
    assert.equal(alt.delta, altValue - defaultValue);
    assert.equal(alt.identity.status, "verified");
    assert.ok(alt.ledger.length >= 3, "a per-letter ledger");
    assert.match(alt.note, /אינו שיטה רשומה/);
  }
});

test("only the canonical alternatives can be requested; anything else falls back to the default", () => {
  const picked = normalizeFillVariants({ ה: "הה", ו: "משהו", ת: "תאו", ג: "גימל2" });
  assert.deepEqual(Object.keys(picked).sort(), ["ה", "ו", "ת"].sort());
  assert.equal(picked["ה"], "הה");
  assert.equal(picked["ו"], FILL_VARIANT_DEFAULT["ו"]);
  assert.equal(isDefaultFillVariants({}), true);
  assert.equal(isDefaultFillVariants({ ה: "הא" }), false);
});

test("the alternative fill transfers with its identity, and the default fill is untouched", () => {
  const alt = buildFillVariantProduct({ expression: "חנוכיה", variants: { ה: "הא", ו: "וו" } });
  const transfer = productToInput(null, { variant: alt });
  assert.equal(transfer.text, "חית נון וו כף יוד הא");
  assert.equal(transfer.sourceKind, "fill_variant");
  assert.equal(transfer.sourceValue, 662);
  const base = buildMethodProduct({ methodKey: "מילוי", expression: "חנוכיה", value: 681 });
  assert.equal(base.identity.status, "verified", "the default stays 681");
});

test("advanced comparison lists only the letters the expression has, each option next to the default", async () => {
  const { buildVariantComparison } = await import("../src/lib/research/methodProductExpansion2029.js");
  const cmp = buildVariantComparison({ expression: "חנוכיה" });
  assert.equal(cmp.defaultValue, 681);
  assert.deepEqual([...new Set(cmp.rows.map((row) => row.letter))].sort(), ["ה", "ו"].sort(), "the word has ה and ו but no ת");
  const he = cmp.rows.filter((row) => row.letter === "ה");
  assert.equal(he.find((row) => row.isDefault).delta, 0);
  assert.equal(he.find((row) => row.option === "הא").value, 681 - 9, "הי(15) → הא(6) lowers the value by 9");
});
