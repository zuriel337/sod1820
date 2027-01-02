// ZURIEL 1.1.2027: the river of hints stands open on the Home with the drawn number first, and the year window waits under it behind one button.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { DISCOVERY_SEQUENCES } from "../src/lib/research/timeDiscoveries2029.js";

const read = (file) => fs.readFileSync(new URL("../src/components/experience2029/" + file, import.meta.url), "utf8");

test("the river opens on the drawn number, with its record right under it", () => {
  assert.deepEqual(DISCOVERY_SEQUENCES[0].stations.map((station) => station.kind), ["draw", "record", "split", "addition"]);
  assert.equal(DISCOVERY_SEQUENCES[0].stations[0].value, 787);
  assert.match(read("DiscoverySequence2029.jsx"), /useState\(sequences\[0\]\?\.id \?\? null\)/);
});

test("the year window keeps its address and is loaded only when asked", () => {
  const home = read("HomeLiving2029.jsx");
  assert.match(home, /id:'hl29-now'[^\n]*'data-home-living':'discovery'/);
  assert.match(home, /asked=location\.hash==='#hl29-now'/);
  assert.match(home, /opened\.current&&L\.jsx\('div'/, "nothing of the window stands before the first opening");
  assert.match(home, /riverEntry, h\('div',\{className:'beside337',children:\[thisTime,fallGate\]\}\)/, "the button stands under the river");
  assert.match(read("DiscoveryTicker2029.jsx"), /querySelector\("\[data-time-open\]"\)\?\.click\(\)/);
});

test("the open river below the first screen is painted only when the reader comes near, with its height held", () => {
  const css = read("homeWhole337.css");
  assert.match(css, /#home-river-entry\{content-visibility:auto;contain-intrinsic-block-size:auto 1394px\}/);
  // ZURIEL 2.1.2027: on a computer the river lies across the hall, so its held place is the height of one row, before and after it arrives.
  assert.match(css, /@media \(min-width:1100px\)\{#home-river-entry\{contain-intrinsic-block-size:auto 530px\}#home-river-entry>div:not\(\[class\]\)\{min-height:530px!important\}\}/);
  assert.match(css, /& \.seqentry337 \.seq29-river ol\{position:relative;grid-auto-flow:column/);
});
