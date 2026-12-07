import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The Home order of ZURIEL 2.12.2026 (the Legacy royal home's structure in today's design): opening, ONE band (five updates beside the flagship), tools.
const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
const latest = readFileSync(new URL("../src/components/experience2029/PostLatestUpdates2029.jsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/components/experience2029/postLatestUpdates2029.css", import.meta.url), "utf8");
const homeCss = readFileSync(new URL("../src/components/experience2029/homeComposition2029.css", import.meta.url), "utf8");

test("the order: opening, the band (updates + flagship), then the tools, then the rest as before", () => {
  // The classic layout is the LAST return of the composition (the living layout returns earlier, in its own order).
  const classic = home.slice(home.lastIndexOf('data-experience-capability="home-composition"'));
  const at = text => classic.indexOf(text);
  const order = ['className="h29-band"', "<HomeOpening onNavigate", "<PostLatestUpdates2029 home", "<HomeFlagshipRegion", "<HomeTools2029 calculator={calculator}", "h29-stream-slot", 'title="אוצר המלוכה"'].map(at);
  assert.ok(order.every(index => index > 0), "every block exists once");
  assert.deepEqual([...order], [...order].sort((a, b) => a - b), "in the recommended order");
  assert.equal((home.match(/<Section label="כלים וכניסות">/g) || []).length, 1, "the tools section is one component, used by both layouts");
});

test("the Home shows five updates in one column; a Post still shows ten in two", () => {
  assert.match(latest, /export const HOME_LATEST_FIRST = 5;/);
  assert.match(latest, /export const POST_LATEST_FIRST = 10/);
  assert.match(home, /firstCount=\{HOME_LATEST_FIRST\}/);
  assert.match(latest, /const first = firstCount;/);
  assert.match(css, /\.sod29-home-latest \.h29-live-list \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.doesNotMatch(css, /@media \(min-width: 761px\) \{\s*\.sod29-home-latest/, "no two-column home list");
  assert.match(css, /@media \(min-width: 761px\)\{\.sod29-post-latest \.h29-live-list\{grid-template-columns:repeat\(2/);
});

test("the flagship card is measured by its own column, not the page", () => {
  // The opening, the updates and the map card are direct siblings (the release gates read "opening + updates" and "updates + flagship"); the card itself is the container.
  assert.match(home, /<HomeFlagshipRegion state=\{seriesState\}/);
  assert.doesNotMatch(home, /h29-band-side/);
  assert.match(homeCss, /\.h29-band > \[data-home-flagship\] \{ container-type: inline-size; container-name: h29;/);
  assert.match(homeCss, /\.h29-band > \[data-home-royal-opening\] \{ grid-column: 1 \/ -1; \}/);
});

test("the band is two columns only on a wide container and stacks on a phone", () => {
  assert.match(homeCss, /\.h29-band \{ display: grid; grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(homeCss, /@container h29 \(min-width: 821px\) \{ \.h29-band \{ grid-template-columns: minmax\(0, 7fr\) minmax\(0, 5fr\); \} \}/);
});
