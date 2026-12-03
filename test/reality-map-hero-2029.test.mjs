import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { HERO_KINDS_2029, realityMapHeroFor } from "../src/lib/research/realityMapHero2029.js";

// The opening of a reality-map Post (ZURIEL 3.12.2026 round 6; Design V2 §10). A projection of the existing header from facts the Post carries.

test("the opening is chosen from the Post's own title and cover, in a fixed order", () => {
  assert.deepEqual(realityMapHeroFor({ title: "בנט — לשון המאזניים? 14, 1,400 ו־14,000" }), { kind: "numeric", focal: "14", scale: "l" });
  assert.equal(realityMapHeroFor({ title: "טיסה 1073 — 14,000 רגל, 363" }).focal, "1073");
  assert.equal(realityMapHeroFor({ title: "אותיות תשפ״ז ובית יהודה" }).kind, "letters");
  assert.equal(realityMapHeroFor({ title: "אותיות תשפ״ז ובית יהודה" }).focal, "תשפ״ז");
  assert.equal(realityMapHeroFor({ title: "שינה, שפה וסימטריה", hasCover: true }).kind, "media");
  assert.equal(realityMapHeroFor({ title: "דין, תשובה ויגן", hasCover: false }).kind, "typographic");
  // a number wins over a cover; a single digit is not an identity
  assert.equal(realityMapHeroFor({ title: "שנת 2026", hasCover: true }).kind, "numeric");
  assert.equal(realityMapHeroFor({ title: "פרק 7 בספר", hasCover: false }).kind, "typographic");
});

test("size follows the room the focal text needs; the result is always a known kind and scale", () => {
  assert.equal(realityMapHeroFor({ title: "שנת 78" }).scale, "l");
  assert.equal(realityMapHeroFor({ title: "שנת 1,073" }).scale, "m");
  assert.equal(realityMapHeroFor({ title: "מספר 12,345,678" }).scale, "s");
  for (const title of ["", "  ", "א", "x".repeat(300)]) {
    const hero = realityMapHeroFor({ title });
    assert.ok(HERO_KINDS_2029.includes(hero.kind));
    assert.ok(["l", "m", "s"].includes(hero.scale));
  }
  assert.deepEqual(realityMapHeroFor(), { kind: "typographic", focal: null, scale: "l" });
});

test("it is pure: no input is modified and nothing is computed from outside the title and the cover flag", () => {
  const input = Object.freeze({ title: "631 וברית מלח", hasCover: true, extra: "x" });
  assert.deepEqual(realityMapHeroFor(input), realityMapHeroFor({ ...input }));
});

test("scope: the opening is wired only for the reality-map series and its CSS answers only to data-reality-map", () => {
  const page = fs.readFileSync(new URL("../src/pages/Post2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /const mapHero = protoOn && realityMap\.active \? realityMapHeroFor\(/);
  assert.match(page, /"data-hero-kind": mapHero\.kind/);
  const css = fs.readFileSync(new URL("../src/pages/post2029-reality-map-hero.css", import.meta.url), "utf8");
  const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map((rule) => rule.split("{")[0].trim()).filter((s) => s && !s.startsWith("@"));
  assert.ok(selectors.length > 10);
  for (const selector of selectors) assert.match(selector, /data-reality-map/, `unscoped selector: ${selector.slice(0, 80)}`);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /#[0-9a-f]{3,8}\b/i, "no literal colour: every colour is a role of the Royal palette");
});

test("one cover, never two: the cover is the one existing figure and the focal text is decorative CSS content", () => {
  const css = fs.readFileSync(new URL("../src/pages/post2029-reality-map-hero.css", import.meta.url), "utf8");
  assert.match(css, /content:attr\(data-hero-focal\) \/ ""/, "the numeral/letters carry an empty alternative so a reader never hears them twice");
  const page = fs.readFileSync(new URL("../src/pages/Post2029Page.jsx", import.meta.url), "utf8");
  assert.equal((page.match(/<CanonicalMediaFigure2029 item=\{coverItem\}/g) || []).length, 1);
  assert.match(page, /classification\.credit && !mapHero/, "the credit is shown once: in the opening for this series, not again in the details");
});
