import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BOOKS, LIGHTS, PER_BOOK, PORTIONS } from "../src/components/books2029/royal/promo/lights2029.js";
import { TICKER_PROMO } from "../src/components/experience2029/tickerVerses2029.js";
import { AHAVAT_BOOK_PATH } from "../src/data/ahavatParts2029.js";

const walk = JSON.parse(readFileSync(new URL("../src/components/books2029/royal/walk/walk.data.json", import.meta.url)));
test("the lights of the Home promotion are the counted portions of the Torah, in their order", () => {
  assert.deepEqual(PORTIONS.map(p => [p.name, p.book, p.count]), walk.parashot.map(p => [p.name, p.book, p.names]));
  assert.deepEqual(PER_BOOK, walk.namesByBook); assert.equal(BOOKS.length, 5);
});
test("26 stones in each of 70 courses, and none is left over", () => { assert.equal(LIGHTS.length, 1820); assert.equal(26 * 70, LIGHTS.length); });
test("the way in is the address of the book itself, from the Home and from the ticker", () => {
  const page = readFileSync(new URL("../src/components/books2029/royal/promo/HomeBookPromo2029.jsx", import.meta.url), "utf8");
  assert.ok(page.includes(`to = "${AHAVAT_BOOK_PATH}"`)); assert.equal(TICKER_PROMO.to, AHAVAT_BOOK_PATH); assert.equal(TICKER_PROMO.anchor, "ahavat-torah");
});
test("the words of the promotion never write the Name itself and name no unapproved font", () => {
  const files = ["HomeBookPromo2029.jsx", "homeBookPromo2029.css", "lights2029.js"].map(f => readFileSync(new URL(`../src/components/books2029/royal/promo/${f}`, import.meta.url), "utf8")).join("\n");
  assert.ok(!files.includes("יהוה")); assert.ok(!/\bserif\b(?<!sans-serif)/.test(files));
});
test("the promotion measures its own column, never the window, and keeps the place of its words", () => {
  const css = readFileSync(new URL("../src/components/books2029/royal/promo/homeBookPromo2029.css", import.meta.url), "utf8");
  assert.match(css, /container:hbp\/inline-size/); assert.doesNotMatch(css, /\d(vw|vh)\b/); assert.doesNotMatch(css, /@media \((min|max)-width/); assert.match(css, /\.hbp-words\{[^}]*min-height/);
  // The build drops `translate` when it stands beside `transform` in one rule.
  for (const [, body] of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\{([^{}]*)\}/g)) assert.ok(!(/(^|;)\s*translate:/.test(body) && /(^|;)\s*transform:/.test(body)), body.slice(0, 80));
});
