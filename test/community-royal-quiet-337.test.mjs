// A quiet face (337, 24.12.2026): the visitor's page does not explain itself, date its photograph or describe how it was built; that lives in the info sheet
// and the manager view. The Royal Statistics figures are reused, three ways, and nothing here counts anything.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STAT_MODES, isStatMode, DEFAULTS, ALTERNATIVES } from "../src/lib/community/communityRoyalTour2029.js";

const read = f => readFileSync(new URL("../src/components/community2029/" + f, import.meta.url), "utf8");
const FACE = ["RoyalTourCommunity2029.jsx", "RoyalTourPeople2029.jsx", "RoyalTourParts2029.jsx", "RoyalTourRhythm2029.jsx", "RoyalTourStats2029.jsx", "CommunityRoyalTour2029.jsx"];
// a line that only the manager sees may speak technically
const visitorLines = f => (f === "RoyalTourStats2029.jsx" ? read(f).split("{viewer.admin")[0] : read(f)).split("\n").filter(l => !/viewer\.admin|manager &&|\{manager|sample/i.test(l));

test("the visitor's face carries no photograph date, caveat or build explanation", () => {
  for (const f of FACE) for (const l of visitorLines(f)) {
    if (/^\s*(\/\/|\/\*|\*)/.test(l)) continue;
    assert.doesNotMatch(l, /[>"`'][^<>{}"`']*(קפוא|צילום|מדגם|נכון ל־|בנוי מ|הקורא הקנוני|חבילה 20)/, f + ": " + l.trim().slice(0, 100));
  }
});
test("the crown of the page has no explanatory lead and no footer", () => {
  const shell = read("CommunityRoyalTour2029.jsx");
  assert.doesNotMatch(shell, /rt-crown-lead|rt-foot-note|current\.ask/);
  assert.match(shell, /rt-info/);
});
test("what the face no longer says is in the info sheet, on request", () => {
  const info = read("RoyalTourInfo2029.jsx");
  assert.match(info, /frozen|צולמו/);
  assert.match(info, /OpenWeb/);
  assert.match(read("CommunityRoyalTour2029.jsx"), /sheet === "info"/);
});
test("the figures of the statistics library are reused, quiet, and nothing is counted", () => {
  const rhythm = read("RoyalTourRhythm2029.jsx");
  assert.match(rhythm, /from "\.\/CommunityRoyalFigures2029\.jsx"/);
  assert.match(rhythm, /<WeekClock quiet/);
  assert.doesNotMatch(rhythm, /\.reduce\(|fetch\(|supabase|\.rpc\(|localStorage/);
  const fig = read("CommunityRoyalFigures2029.jsx");
  assert.match(fig, /limit && !quiet/);
});
test("three complete ways to place the statistics, each reaching the community, the square and the researcher", () => {
  assert.equal(STAT_MODES.length, 3);
  assert.deepEqual(STAT_MODES.map(m => m.id), ["crown", "plates", "observatory"]);
  assert.ok(isStatMode(DEFAULTS.stat) && !isStatMode("x"));
  const shell = read("CommunityRoyalTour2029.jsx");
  for (const tag of ["River", "Scroll", "Sky", "Square", "ResearcherPage"]) assert.match(shell, new RegExp("<" + tag + "[\\s\\S]*?stat=\\{stat\\}"), tag);
  assert.match(shell, /<Crown /); assert.match(shell, /<Door /); assert.match(shell, /<Observatory /);
  assert.match(read("RoyalTourCommunity2029.jsx"), /stat === "plates"/);
  assert.match(read("RoyalTourPeople2029.jsx"), /stat === "plates"/);
  assert.equal(ALTERNATIVES.length, 3);
});
test("the manager's desk carries the connection recommendation and names no new reader", () => {
  const desk = read("RoyalTourAdmin2029.jsx");
  assert.match(desk, /community_group_source_arrivals_v1/);
  assert.match(desk, /fetchSystemFeedPublicSources2029/);
  assert.doesNotMatch(desk, /createClient|\.rpc\(|fetch\(/);
});

test("the site's own publications are not community contributions: they stay out of the community stream and are marked where shown", async () => {
  const m = await import("../src/lib/community/communityRoyalTour2029.js");
  const all = m.tourEntries();
  assert.ok(all.some(e => e.kind === "site"), "the photograph holds site publications");
  const mine = m.communityEntries(all);
  assert.ok(mine.length > 0 && mine.every(e => e.kind !== "site"));
  for (const id of ["post", "or-geula", "site-news", "sod-hachashmal", "reality-stream"]) assert.equal(m.kindOf(id), "site", id);
  for (const id of ["torat-haremez", "gilui-yomi", "mail", "cipher", "community"]) assert.equal(m.kindOf(id), "contribution", id);
  assert.equal(m.kindOf("convergence"), "tree");
  const parts = read("RoyalTourParts2029.jsx");
  assert.match(parts, /KINDS\.site\.label/);
  const shell = read("CommunityRoyalTour2029.jsx");
  assert.match(shell, /communityEntries\(all\)/);
  assert.match(shell, /<HomeMini entries=\{all\}/);
});
