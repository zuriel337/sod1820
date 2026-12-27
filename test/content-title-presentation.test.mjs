import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "./royal-open-lists-337.test.mjs"; // package 16: the open lists run in the same content job

import { humanContentTitle } from "../src/lib/presentation/contentTitle.js";

test("humanContentTitle decodes legacy entities and removes display-only post suffixes", () => {
  const raw = 'סיום המבצע באיראן ובאר שבע | צופן התורה שמראה שכוח צה&quot;ל זה כוח המשיח | חדש! גלרית דוד המלך מספר 23 | פוסט אין #3';
  const out = humanContentTitle(raw, { max: 200 });
  assert.equal(out.includes("&quot;"), false);
  assert.match(out, /צה"ל/);
  assert.equal(out.includes("פוסט אין #3"), false);
  assert.match(out, /גלרית דוד המלך מספר 23/);

  const liveLegacy = 'סיום המבצע באירן ובאר שבע | צופן התורה שמראה שכוח צה&quot;ל זה כוח המשיח | חדש! גלרית דוד המלך מספר 23 | פוסט אירן 3#';
  const liveOut = humanContentTitle(liveLegacy, { max: 240 });
  assert.equal(liveOut.includes("&quot;"), false);
  assert.equal(liveOut.includes("פוסט אירן 3#"), false);
  assert.match(liveOut, /צה"ל/);
});

test("humanContentTitle unwraps stored escaped quotes and bounds long card labels", () => {
  const raw = 'מפלגה חדשה נכנסה לזירה: \\"עמך ישראל\\" בראשות עופר וינטר | רמזים חזקים ביותר לגאולת ישראל';
  const out = humanContentTitle(raw, { max: 54 });
  assert.equal(out.includes('\\"'), false);
  assert.ok(out.length <= 55);
  assert.ok(out.endsWith("…"));
});

test("2029 post-title surfaces use the shared presentation sanitizer and bounded typography", () => {
  const number = readFileSync(new URL("../src/components/number2029/NumberLivingWorld2029.jsx", import.meta.url), "utf8");
  const world = readFileSync(new URL("../src/pages/World2029Page.jsx", import.meta.url), "utf8");
  const posts = readFileSync(new URL("../src/pages/Posts2029Page.jsx", import.meta.url), "utf8");
  const numberCss = readFileSync(new URL("../src/components/number2029/numberLivingWorld2029.css", import.meta.url), "utf8");
  const worldCss = readFileSync(new URL("../src/pages/world2029-human.css", import.meta.url), "utf8");
  const postsCss = readFileSync(new URL("../src/pages/posts2029.css", import.meta.url), "utf8");

  assert.match(number, /humanContentTitle/);
  assert.match(world, /humanContentTitle/);
  assert.match(posts, /humanContentTitle/);
  assert.match(numberCss, /-webkit-line-clamp:3/);
  assert.match(worldCss, /-webkit-line-clamp:3/);
  assert.match(numberCss, /font-size:28px/);
  // The Posts library was redesigned in #1191 (approved, live): its cards no longer clamp the title to three lines and no longer use a fixed 22px size.
  // A title there is bounded by the type tokens and by wrapping inside a card that can shrink (a title is never cut), so a long stored title cannot
  // widen the grid or the page. These are the rules that carry that bound today.
  assert.match(postsCss, /\.sod29-library-post-card\{[^}]*min-width:0;[^}]*overflow:hidden/);
  assert.match(postsCss, /\.sod29-library-post-copy\{[^}]*min-width:0/);
  assert.match(postsCss, /\.sod29-library-post-copy h2\{[^}]*font-size:var\(--s29-type-lead,21px\)[^}]*overflow-wrap:anywhere/);
  assert.match(postsCss, /\.sod29-posts-library-hero h1\{[^}]*overflow-wrap:anywhere/);
});


test("Number Living World mobile hierarchy keeps one primary action, compact orbit, and bounded relation cards", () => {
  const page = readFileSync(new URL("../src/components/number2029/NumberLivingWorld2029.jsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/components/number2029/numberLivingWorld2029.css", import.meta.url), "utf8");
  const frameCss = readFileSync(new URL("../src/components/experience2029/systemFrame2029.css", import.meta.url), "utf8");

  assert.match(page, /קשרים בולטים/);
  assert.match(page, /נקודות המשך מתוך המחקר הקיים/);
  // Owner 25.12.2026 (87796bcd): one button per action. The world is entered at the gate beside the number, not again below.
  const stage = readFileSync(new URL("../src/components/number2029/FusionNumberStage2029.jsx", import.meta.url), "utf8");
  assert.equal(stage.match(/className="rf-gate" onClick=\{onWorld\}/g)?.length, 1);
  assert.doesNotMatch(page, /פתח את העולם סביב|קח אותי למסע/);
  assert.match(css, /grid-template-columns:1fr 1fr/);
  assert.match(css, /\.sod29-lw-actions \.sod29-lw-btn\.is-primary\{grid-column:1\/-1\}/);
  assert.match(css, /\.sod29-lw-crown-orbit\{width:155px\}/);
  assert.match(css, /-webkit-line-clamp:2/);
  assert.match(css, /scroll-padding-bottom:var\(--s29-island-clearance,104px\)/);
  assert.match(frameCss, /padding-bottom:calc\(130px \+ env\(safe-area-inset-bottom,0px\)\)/);
});
