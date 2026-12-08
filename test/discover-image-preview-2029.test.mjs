// Owner decision 4f449608 (ZURIEL 8.12.2026): every admitted ("index") public page allows large image previews, which Discover needs.
// The directive is part of the same robots list in the HTML tag, the crawler header and the browser tag; a noindex page never gets it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const og = readFileSync(new URL("../api/og.js", import.meta.url), "utf8");
const seo = readFileSync(new URL("../src/lib/seo.js", import.meta.url), "utf8");

test("the server adds max-image-preview:large only to an admitted page, in the tag and in the header", () => {
  const helper = /const robotsWithImagePreview = value => (.+);\n/.exec(og);
  assert.ok(helper, "robotsWithImagePreview exists");
  const fn = new Function(`return ${helper[0].replace(/^const robotsWithImagePreview = /, "").replace(/;\n$/, "")}`)();
  assert.equal(fn("index, follow"), "index, follow, max-image-preview:large");
  assert.equal(fn("noindex, follow"), "noindex, follow");
  assert.equal(fn("noindex, nofollow"), "noindex, nofollow");
  assert.equal(fn("index, follow, max-image-preview:large"), "index, follow, max-image-preview:large");
  assert.match(og, /<meta name="robots" content="\$\{esc\(robotsWithImagePreview\(robots\)\)\}"\/>/);
  assert.match(og, /res\.setHeader\('X-Robots-Tag', robotsWithImagePreview\(robots\)\)/);
  assert.doesNotMatch(og, /<meta name="robots" content="\$\{esc\(robots\)\}"\/>/, "no tag bypasses the helper");
});

test("the browser tag carries the directive for an admitted page and not for noindex", () => {
  assert.match(seo, /"index, follow, max-image-preview:large"/);
  assert.match(seo, /"noindex, follow" : "noindex, nofollow"\) : "index, follow, max-image-preview:large"/);
  assert.doesNotMatch(seo, /"noindex[^"]*max-image-preview/);
});
