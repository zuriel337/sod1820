// The one separation of the site's publications from the community's contributions (337, 24.12.2026). Pure checks; no network, no database.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KINDS, SITE_SOURCES, kindOf, classify, communityEntries, partition, countContributions, showSitePublications, visibleItems } from "../src/lib/community/siteVsCommunity2029.js";
import { tourEntries, communityEntries as tourCommunity, kindOf as tourKind } from "../src/lib/community/communityRoyalTour2029.js";
import { publicAuthorName, SYSTEM_BYLINE } from "../src/lib/publicIdentity.js";

test("the site's own publications are a kind of their own; unknown sources are contributions, never guessed away", () => {
  for (const id of SITE_SOURCES) assert.equal(kindOf(id), "site", id);
  assert.equal(kindOf("convergence"), "tree");
  for (const id of ["torat-haremez", "gilui-yomi", "reality-code", "mail", "community", "gematria", "cipher", "something-new", "", undefined]) assert.equal(kindOf(id), "contribution", String(id));
  assert.deepEqual(Object.keys(KINDS), ["site", "contribution", "tree"]);
});
test("a site publication is never counted as a contribution of a researcher; the tree place is not one either", () => {
  const items = [{ source: "post" }, { source: "or-geula" }, { source: "torat-haremez" }, { source: "gilui-yomi" }, { source: "convergence" }, { kind: "site", source: "x" }];
  assert.equal(countContributions(items), 2);
  const p = partition(items);
  assert.equal(p.site.length, 3); assert.equal(p.contribution.length, 2); assert.equal(p.tree.length, 1);
  assert.equal(communityEntries(items).length, 3);
  assert.equal(classify({ kind: "contribution", source: "post" }), "contribution", "a kind already set on an item is respected");
  assert.equal(classify({ channel: "site-news" }), "site");
  assert.equal(classify({ sourceKind: "reality-stream" }), "site");
});
test("site publications are shown by default and hidden only by an explicit choice", () => {
  assert.equal(showSitePublications(new URLSearchParams("")), true);
  assert.equal(showSitePublications(new URLSearchParams("site=1")), true);
  assert.equal(showSitePublications(new URLSearchParams("site=0")), false);
  assert.equal(showSitePublications({ site: "0" }), false);
  const items = [{ source: "post" }, { source: "torat-haremez" }];
  assert.equal(visibleItems(items).length, 2);
  assert.equal(visibleItems(items, { showSite: false }).length, 1);
});
test("the tour uses the same shared logic (one source of truth), and the real entries split without loss", () => {
  assert.equal(tourKind("post"), kindOf("post"));
  const all = tourEntries();
  assert.equal(tourCommunity(all).length + all.filter(e => e.kind === "site").length, all.length);
  assert.ok(all.every(e => e.kind === kindOf(e.source)));
});
test("a sample credit that would be the owner's private name goes through the shared resolver and never reaches the face", () => {
  assert.equal(publicAuthorName("צוריאל"), SYSTEM_BYLINE);
  const hub = readFileSync(new URL("../src/components/community2029/CommunityHub2029.jsx", import.meta.url), "utf8");
  assert.ok(!/credit:\s*"צוריאל/.test(hub), "no literal private name as a credit");
  assert.ok(!/צוריאל/.test(hub.replace(/\/\/.*$/gm, "")), "the hub samples carry no owner name at all (owner-name-337)");
  const snap = readFileSync(new URL("../src/lib/community/communityRoyalSnapshot2029.json", import.meta.url), "utf8");
  assert.ok(!/צוריאל/.test(snap));
  for (const f of ["CommunityRoyalTour3.jsx", "RoyalT3Square2029.jsx", "RoyalT3Researcher2029.jsx", "RoyalT3Desk2029.jsx"]) {
    const src = readFileSync(new URL("../src/components/community2029/" + f, import.meta.url), "utf8");
    assert.ok(!/צוריאל|zuriel/i.test(src.replace(/\/\/.*$/gm, "")), f + " names no private identity");
  }
});
