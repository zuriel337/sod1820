import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { royalStats } from "../src/components/contributor2029/contributorRoyalStats2029.js";
import { connectionNumbers, connectionTopics } from "../src/components/contributor2029/contributorConnections2029.js";
import { contributorRoyalVars2029 } from "../src/components/contributor2029/contributorRoyalVars2029.js";

const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const item = (id, type, over = {}) => ({ id, type, date: "2026-12-01T10:00:00Z", title: "כותרת " + id, ...over });
const row = (id, value) => ({ id, phrase: "ביטוי" + id, value, method: "רגיל", createdAt: "2026-12-24T10:00:00Z" });
const view = over => ({ items: [item("a", "findings"), item("b", "findings"), item("c", "writings"), item("d", "sources")], partial: false, deferred: false, opening: false,
  discoveries: { availability: "ok", complete: true, history: [row("1", 1237), row("2", 1237), row("3", 718)] }, ...over });

test("the numbers are the page's own complete counts and nothing else", () => {
  const s = royalStats(view());
  assert.deepEqual(s.tiles.map(t => [t.key, t.value]), [["gematria", 3], ["findings", 2], ["writings", 1], ["sources", 1]]);
  assert.equal(s.total, 4);
  assert.deepEqual(s.mix.map(m => m.key), ["findings", "writings", "sources"]);
});

test("a count that is not fully known is left out, never zero or estimated", () => {
  assert.deepEqual(royalStats(view({ partial: true })).tiles.map(t => t.key), ["gematria"]);
  assert.deepEqual(royalStats(view({ deferred: true })).mix, []);
  assert.deepEqual(royalStats(view({ opening: true })), { tiles: [], mix: [], total: 0 });
  // A discoveries history that is only a window is not a total either: no tile, no "N+".
  assert.deepEqual(royalStats(view({ discoveries: { availability: "ok", complete: false, history: [row("1", 5)] }, partial: true })).tiles, []);
  assert.ok(royalStats(view({ discoveries: { availability: "ok", complete: false, history: [row("1", 5)] } })).tiles.every(t => t.key !== "gematria"));
  assert.deepEqual(royalStats(null).tiles, []);
});

test("connections: the numbers of the writer's own discoveries, the most used first; topics only with an address", () => {
  assert.deepEqual(connectionNumbers(view().discoveries.history).map(n => [n.value, n.count]), [[1237, 2], [718, 1]]);
  const many = Array.from({ length: 12 }, (_, i) => row(String(i), 100 + i));
  assert.equal(connectionNumbers(many).length, 8);
  assert.deepEqual(connectionTopics([item("t1", "topics", { href: "/topic/x" }), item("t2", "topics"), item("w", "writings", { href: "/post/1" })]).map(t => t.id), ["t1"]);
  assert.deepEqual(connectionNumbers(null), []);
});

test("the writer surfaces take the canonical room roles, with no colour of their own", () => {
  const vars = contributorRoyalVars2029({ royalGround: "G", royalGold: "Y", onRoyalGold: "O" });
  assert.equal(vars["--royal-ground"], "G"); assert.equal(vars["--royal-gold"], "Y"); assert.match(vars["--pc-card"], /var\(--royal-ground\)/);
  const css = read("src/pages/publicContributorRoyal2029.css"), pagesrc = read("src/pages/PublicContributor2029Page.jsx"), catalog = read("src/components/contributor2029/PublicSourceCatalog2029.jsx");
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  assert.match(pagesrc, /contributorRoyalVars2029\(P\)/); assert.match(catalog, /contributorRoyalVars2029\(P\)/);
  assert.doesNotMatch(pagesrc + catalog, /"--pc-card": P\.card|"--pc-soft": P\.cardSoft/);
});

test("the writer page adds no reader: search is over the rows it holds, the discoveries history is drawn when opened", () => {
  const pagesrc = read("src/pages/PublicContributor2029Page.jsx"), focus = read("src/components/contributor2029/WriterDiscoveryFocus2029.jsx");
  assert.match(pagesrc, /picked\.rows\.filter/);
  assert.doesNotMatch(read("src/components/contributor2029/ContributorRoyalStats2029.jsx") + read("src/components/contributor2029/ContributorConnections2029.jsx"), /supabase|fetch\(|\.from\(|\.rpc\(/);
  assert.match(focus, /open \? <>\s*<ul/);
  assert.match(focus, /GematriaLine2029/);
});

test("the classic chat's seal and stylesheet are untouched; the royal surfaces override only in their own scope", () => {
  assert.match(read("src/pages/publicContributorRoyal2029.css"), /\.public-contributor-2029 \.sod29-history-seal/);
  assert.match(read("src/components/community2029/communityRoyalTour6.css"), /\.t6 \.sod29-history-seal/);
});
