import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { postHasHeroCalculator2029, heroCalculatorHref2029, heroCalculatorRows2029, heroCalculatorExpression2029 } from "../src/lib/research/postHeroCalculator2029.js";
import { buildCalculator2029FastPreview } from "../src/lib/research/calculator2029FastPreview.js";

test("only the allowlisted post opens with the calculator", () => {
  assert.equal(postHasHeroCalculator2029({ id: 1387 }), true);
  assert.equal(postHasHeroCalculator2029({ id: "1387" }), true);
  assert.equal(postHasHeroCalculator2029({ id: 5 }), false);
  assert.equal(postHasHeroCalculator2029(null), false);
});

test("the typed expression travels to the professional calculator; empty keeps the clean address", () => {
  assert.equal(heroCalculatorHref2029(""), "/gematria");
  assert.equal(heroCalculatorHref2029("   "), "/gematria");
  assert.equal(heroCalculatorHref2029(" שלום  עולם "), `/gematria?q=${encodeURIComponent("שלום עולם")}`);
  assert.equal(heroCalculatorExpression2029("א".repeat(300)).length, 120);
});

test("rows come from the existing engine (no second engine): regular value of שלום is 376", () => {
  const rows = heroCalculatorRows2029(buildCalculator2029FastPreview, "שלום");
  assert.equal(rows.headline.value, 376);
  assert.ok(rows.others.length >= 1);
  const none = heroCalculatorRows2029(buildCalculator2029FastPreview, "hello");
  assert.equal(none.headline, null);
  assert.deepEqual(heroCalculatorRows2029(buildCalculator2029FastPreview, ""), { expression: "", headline: null, others: [] });
});

test("no iframe and no static engine import in the component", () => {
  const src = readFileSync(new URL("../src/components/experience2029/PostHeroCalculator2029.jsx", import.meta.url), "utf8");
  assert.ok(!/iframe/i.test(src));
  assert.ok(!/^import .*calculator2029FastPreview/m.test(src));
});
