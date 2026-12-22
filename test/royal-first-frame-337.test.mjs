import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROYAL_FIRST_FRAME_2029, royalBackdropDocument2029, royalPalaceDocument2029 } from "../scripts/lib/royal-backdrop-document.mjs";
import { live } from "../src/components/heichal/royal20/live.js";
import { publicReadingPath } from "../src/lib/publicReadingRelease2029.js";
const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("the palace document paints the chosen light before any script or lazy stylesheet", () => {
  const source = read("2029.html");
  const palace = royalPalaceDocument2029(royalBackdropDocument2029(source));
  assert.match(palace, /<style data-royal-first-frame>/);
  assert.match(palace, /name="theme-color" content="#080f20"/);
  assert.doesNotMatch(palace, /<picture|<img[^>]*royal-connected/, "the old connected picture is not requested in the palace");
  for (const preset of ["light", "parchment"]) assert.ok(palace.includes(`html[data-theme-2029="${preset}"]{--rf-base:${ROYAL_FIRST_FRAME_2029[preset].base}`));
  assert.ok(palace.indexOf("data-royal-first-frame") < palace.indexOf("</head>"));
  assert.doesNotMatch(royalBackdropDocument2029(source), /data-royal-first-frame/, "the default document is unchanged");
});

test("the first-frame ground equals the palace ground of the frame", () => {
  const css = read("src/components/experience2029/royalHome337.css").toLowerCase();
  for (const { base } of Object.values(ROYAL_FIRST_FRAME_2029)) assert.ok(css.includes(`--q-base:${base}`), base);
});

test("the frame has no bare-text fallback of its own", () => {
  assert.doesNotMatch(read("src/components/experience2029/SystemFrame2029.jsx"), /role="status">פותח…/);
});

test("the Home front names two doors and never relies on an administrator bypass", () => {
  const home = read("src/components/experience2029/HomeLiving2029.jsx");
  const block = home.slice(home.indexOf("className:'passages337'"), home.indexOf("doc.dataset.compare337==='yes'"));
  assert.equal(block.match(/link\('/g).length, 3, "358, then the Hall or the calculator");
  assert.match(block, /hallPublic \? link\('\/heichal'/);
  assert.doesNotMatch(home, /hallAdmitted/);
  assert.match(read("src/components/experience2029/SystemFrame2029.jsx"), /const hallPublic = hallAdmitted && heichalFeature\.publicState === "open"/);
});

test("Hall rooms connect only to surfaces every visitor can open", () => {
  const capabilities = read("src/components/heichal/royal20/map.js");
  for (const [id, room] of Object.entries(live)) {
    assert.ok(capabilities.includes(`'${id}'`), id);
    assert.equal(publicReadingPath(room.to), "public", room.to);
    assert.doesNotMatch(JSON.stringify(room), /heichal-v|royal337|\/research-viewer/);
  }
});

test("the palace keeps the control names the live guest check relies on", () => {
  const calculator = read("src/components/gematria2029/CalculatorDiamond2029.jsx");
  assert.match(calculator, /id=\{quick\?'quick-calculator-pro-input':'calculator-pro-input'\}.*aria-label="שם, מילה או ביטוי/);
  assert.match(calculator, /aria-label=\{label\+\(value\?' '\+fmt\(value\):''\)/, "a method is named by its visible text first");
  assert.match(read("src/components/experience2029/SystemFrame2029.jsx"), /"התחברות לאזור האישי"/);
  assert.match(read("src/components/experience2029/HomeLiving2029.jsx"), /'aria-label':T\.gates,'data-home-gates':'start-language'/);
});
