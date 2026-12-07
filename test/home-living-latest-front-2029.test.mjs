import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// ZURIEL 7.12.2026 (narrow fix): the living Home keeps its design, structure and section order; the ONE addition is the existing "עדכונים אחרונים" display
// at the head of the content front: seven Posts by verified content-update time, no Dimension Five, "פתח עוד" for the rest.
const read = name => readFileSync(new URL(`../src/components/experience2029/${name}`, import.meta.url), "utf8");
const living = read("HomeLiving2029.jsx");
const home = read("HomeComposition2029.jsx");
const latest = read("PostLatestUpdates2029.jsx");

test("the list shows seven; the classic five and the Post's ten are unchanged", () => {
  assert.match(latest, /export const HOME_LATEST_LIVING = 7;/);
  assert.match(latest, /export const HOME_LATEST_FIRST = 5;/);
  assert.match(latest, /export const POST_LATEST_FIRST = 10/);
  assert.match(latest, /<PostLatestUpdates2029 home postsOnly firstCount=\{HOME_LATEST_LIVING\}/, "Posts only, seven first");
  assert.match(home, /latestUpdates=\{<HomeLatestFront2029 media=\{homeUpdateMedia\} \/>\}/, "the living Home passes it as one slot");
  assert.match(latest, /filter\(model => model\.seriesKey !== "dimension-five"\)/, "Dimension Five is never in this list");
  assert.match(latest, /data-post-latest-more="true"/, "open more");
});

test("the list sits right after the opening; every other living section keeps its place", () => {
  const body = living.slice(living.indexOf('<div className="hl29 r29"'));
  const order = [...body.matchAll(/<(Opening|RealityMap|ThisTime|Videos|InlinePlayer|Treasure|Stream|Thread|Calculator|Pulse|OrGeula|Revelation|World|Ciphers|Gate|Contact)\b|\{(latestUpdates|buildingNote)\}/g)].map(match => match[1] || match[2]);
  assert.deepEqual(order, ["Opening", "latestUpdates", "buildingNote", "RealityMap", "ThisTime", "Videos", "InlinePlayer", "Treasure", "Stream", "Thread", "Calculator", "Pulse", "OrGeula", "Revelation", "World", "Ciphers", "Gate", "Contact"]);
  assert.match(living, /<Opening lead=\{mapItems\[0\] \|\| null\}/, "the opening keeps its lead card");
});

test("the classic band and the composition tail are untouched", () => {
  assert.match(home, /<PostLatestUpdates2029 home firstCount=\{HOME_LATEST_FIRST\} postsOnly=\{postsOnly\} media=\{homeUpdateMedia\} onOpenNow=\{onOpenNow\}>/);
  assert.match(home, /<HomeStandalonePosts exclude=\{standaloneExclude\}/);
});

test("the map leaves out the Posts the list above already shows, by Post id and address slug; the opening keeps its lead", () => {
  assert.match(home, /shownAbove=\{livingFrontKeys\}/);
  assert.match(home, /postLatestModels2029\(feed, null, \{ postsOnly: true, galleryInHome: true \}\)\.slice\(0, HOME_LATEST_LIVING\)/, "the same seven models the list shows");
  assert.match(living, /const fresh = shownAbove\.length \? items\.filter\(item => !postKeys\(item\)\.some\(key => taken\.has\(key\)\)\) : items;/);
  assert.match(living, /<RealityMap items=\{mapItems\} spec=\{primarySpec\} families=\{families\} shownAbove=\{shownAbove\} \/>/);
  assert.match(living, /<Opening lead=\{mapItems\[0\] \|\| null\}/, "the opening still takes the map's first item, unfiltered");
  assert.match(living, /const few = shownAbove\.length > 0 && six\.length < 4;/, "fewer than four left: compact rows, no tall card with empty columns");
});
