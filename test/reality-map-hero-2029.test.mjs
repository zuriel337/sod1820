import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { declaredNumbersFromHtml2029, HERO_KINDS_2029, HERO_MEDALS_2029, realityMapHeroFor, titleParts2029 } from "../src/lib/research/realityMapHero2029.js";

// The opening of a reality-map Post (ZURIEL 3.12.2026 round 6; Design V2 §10). A projection of the existing header from facts the Post carries.

test("final decision: the Post's own cover is its central opening; a video Post lets the video take the stage; no image gives a typographic opening", () => {
  const title = "בנט — לשון המאזניים";
  // the cover leads whatever numbers the Post declares, with no medallion: it is never shown twice
  assert.deepEqual(realityMapHeroFor({ title, hasCover: true, numbers: [631] }), { kind: "media", focal: null, scale: "m", focalAs: null, medal: "none" });
  assert.equal(realityMapHeroFor({ title, hasCover: true, hasVideo: true }).kind, "media", "a cover that is shown stays the opening");
  // a video Post (its cover yields to the video): a compact opening, the video follows
  const video = realityMapHeroFor({ title, hasVideo: true, numbers: [631] });
  assert.deepEqual([video.kind, video.medal, video.focal], ["video", "none", null]);
  // no image: the story's number, else the title itself; the medallion is not used unless it adds value
  assert.deepEqual(realityMapHeroFor({ title, numbers: [631, 78] }), { kind: "numeric", focal: "631", scale: "m", focalAs: "ghost", medal: "none" });
  assert.deepEqual(realityMapHeroFor({ title }), { kind: "typographic", focal: null, scale: "m", focalAs: null, medal: "none" });
});

test("a number spotted in the title is NOT the choice, and a number the title already shows is never repeated behind it", () => {
  // the title names 14 and 14,000: neither is drawn again; the next declared number is the story's identity
  assert.equal(realityMapHeroFor({ title: "בנט — 14, 1,400 ו־14,000", numbers: [14, 14000, 1400, 631] }).focal, "631");
  // only numbers the Post itself declares count: a title with digits and no declared number does not become a number page
  assert.equal(realityMapHeroFor({ title: "טיסה 1073 — 14,000 רגל, 363" }).kind, "typographic");
  assert.equal(realityMapHeroFor({ title: "טיסה 1073 — 14,000 רגל, 363", hasCover: true }).kind, "media");
  // a single digit is not an identity
  assert.equal(realityMapHeroFor({ title: "פרק בספר", numbers: [7] }).kind, "typographic");
});

test("a long title gives the number to the medallion instead of the space behind the title; size follows the room needed", () => {
  const long = "מה שלמדנו על הבחירות לכנסת במשך שבועות רבים של התבוננות במספרים ובאירועים";
  const hero = realityMapHeroFor({ title: long, numbers: [271] });
  assert.deepEqual([hero.focalAs, hero.medal], ["medal", "number"]);
  assert.equal(realityMapHeroFor({ title: "קצר", numbers: [78] }).scale, "l");
  assert.equal(realityMapHeroFor({ title: "קצר", numbers: [1073] }).scale, "m");
  assert.equal(realityMapHeroFor({ title: "קצר", numbers: [12345678] }).scale, "s");
  for (const title of ["", "  ", "א", "x".repeat(300)]) {
    const hero = realityMapHeroFor({ title, numbers: [99] });
    assert.ok(HERO_KINDS_2029.includes(hero.kind));
    assert.ok(HERO_MEDALS_2029.includes(hero.medal));
    assert.ok(["l", "m", "s"].includes(hero.scale));
  }
  assert.deepEqual(realityMapHeroFor(), { kind: "typographic", focal: null, scale: "l", focalAs: null, medal: "none" });
});

test("it is pure: no input is modified and nothing is computed from outside the title, the cover flag and the declared numbers", () => {
  const input = Object.freeze({ title: "ברית מלח", hasCover: true, numbers: Object.freeze([631]), extra: "x" });
  assert.deepEqual(realityMapHeroFor(input), realityMapHeroFor({ ...input }));
});

test("the story's numbers are the ones the Post itself keeps declaring, from its own markup, most frequent first", () => {
  const html = '<span data-gem="631">631</span><b data-result="83">83</b><span data-gem="631"></span><i data-result="83"></i><u data-gem="631"></u><i data-result="83"></i><i data-gem="14"></i><i data-gem="7"></i>';
  assert.deepEqual(declaredNumbersFromHtml2029(html), ["631", "83"]);
  assert.deepEqual(declaredNumbersFromHtml2029(html, 1), ["631", "83", "14"], "a single digit is never an identity");
  assert.deepEqual(declaredNumbersFromHtml2029(null), []);
  assert.deepEqual(declaredNumbersFromHtml2029("<p>no numbers</p>"), []);
});

test("editorial titles split at a spaced dash or bar into a title and subtitle lines; in-word hyphens, quotes and identifiers stay", () => {
  assert.deepEqual(titleParts2029("טיסה 1073 — 14,000 רגל, 363 | רמזים חזקים"), { parts: ["טיסה 1073", "14,000 רגל, 363", "רמזים חזקים"], separators: [" — ", " | "] });
  assert.deepEqual(titleParts2029("בנט – לשון המאזניים?").parts, ["בנט", "לשון המאזניים?"]);
  for (const keep of ["משיח י-הוה", "בן־דוד ״ימין״", "FZ1073", "— פתיחה", "שלום —", ""]) assert.equal(titleParts2029(keep).parts.length, 1, keep);
  const t = titleParts2029("א — ב"); assert.equal(t.parts[0] + t.separators[0] + t.parts[1], "א — ב", "the separator text round-trips");
});

test("scope: the series' own opening is kept for a Post of it that has no cover; the royal gate opens every other Post, the series included; and its CSS answers only to data-reality-map", () => {
  const page = fs.readFileSync(new URL("../src/pages/Post2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /const mapHero = mapOpening && !coverItem \? realityMapHeroFor\(/);
  assert.match(page, /"data-hero-kind": mapHero\.kind/);
  const css = fs.readFileSync(new URL("../src/pages/post2029-reality-map-hero.css", import.meta.url), "utf8");
  const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map((rule) => rule.split("{")[0].trim()).filter((s) => s && !s.startsWith("@"));
  assert.ok(selectors.length > 10);
  for (const selector of selectors) assert.match(selector, /data-reality-map/, `unscoped selector: ${selector.slice(0, 80)}`);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /#[0-9a-f]{3,8}\b/i, "no literal colour: every colour is a role of the Royal palette");
});

test("one cover, never two: the cover is the one existing figure and the focal text is decorative CSS content", () => {
  const css = fs.readFileSync(new URL("../src/pages/post2029-reality-map-hero.css", import.meta.url), "utf8");
  assert.match(css, /content:attr\(data-hero-focal\) \/ ""/, "the numeral carries an empty alternative so a reader never hears them twice");
  const page = fs.readFileSync(new URL("../src/pages/Post2029Page.jsx", import.meta.url), "utf8");
  assert.equal((page.match(/<CanonicalMediaFigure2029 item=\{coverItem\}/g) || []).length, 1);
  assert.match(page, /classification\.credit && !mapOpening/, "the credit is shown once: in the opening for this series, not again in the details");
});
