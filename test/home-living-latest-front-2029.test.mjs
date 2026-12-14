import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// ZURIEL 7.12.2026 (narrow fix): the living Home keeps its design, structure and section order; the ONE addition is the existing "עדכונים אחרונים" display
// at the head of the content front: seven Posts by verified content-update time, no unedited Dimension Five, "פתח עוד" for the rest.
const read = name => readFileSync(new URL(`../src/components/experience2029/${name}`, import.meta.url), "utf8");
const living = read("HomeLiving2029.jsx");
const home = read("HomeComposition2029.jsx");
const latest = read("PostLatestUpdates2029.jsx");

test("the list shows seven; the classic five and the Post's ten are unchanged", () => {
  assert.match(latest, /export const HOME_LATEST_LIVING = 7;/);
  assert.match(latest, /export const HOME_LATEST_FIRST = 5;/);
  assert.match(latest, /export const POST_LATEST_FIRST = 10/);
  assert.match(latest, /<PostLatestUpdates2029 home lead firstCount=\{HOME_LATEST_LIVING\}/, "seven Posts including the lead plus public library arrivals");
  assert.match(home, /latestUpdates=\{<HomeLatestFront2029 media=\{homeUpdateMedia\} leadMedia=\{homeLeadMedia\} postsOnly=\{postsOnly\} \/>\}/, "the living Home passes it as one slot");
  assert.match(latest, /filter\(model => model\.seriesKey !== "dimension-five" \|\| model\.row\.edited\)/, "only edited series posts may reach the Home list");
  assert.match(latest, /data-post-latest-more="true"/, "open more");
});

test("discoveries follow the seven-post list immediately, all other sections retain their relative order", () => {
  const body = living.slice(living.indexOf('<div className="hl29 r29"'));
  const order = [...body.matchAll(/<(Opening|RealityMap|ThisTime|Videos|InlinePlayer|Treasure|Stream|Thread|Calculator|Pulse|OrGeula|Revelation|World|Ciphers|Gate|Contact)\b|\{(latestUpdates|buildingNote)\}/g)].map(match => match[1] || match[2]);
  assert.deepEqual(order, ["Opening", "latestUpdates", "ThisTime", "buildingNote", "RealityMap", "Videos", "InlinePlayer", "Treasure", "Stream", "Thread", "Calculator", "Pulse", "OrGeula", "Revelation", "World", "Ciphers", "Gate", "Contact"]);
  assert.match(living, /<Opening lead=\{mapItems\[0\] \|\| null\}/, "the opening keeps its lead card");
});

test("the classic band and the composition tail are untouched", () => {
  assert.match(home, /<PostLatestUpdates2029 home firstCount=\{HOME_LATEST_FIRST\} postsOnly=\{postsOnly\} media=\{homeUpdateMedia\} onOpenNow=\{onOpenNow\}>/);
  assert.match(home, /<HomeStandalonePosts exclude=\{standaloneExclude\}/);
});
