// 337 · S5 (8.12.2026): the catalog map reads its independent sources in at most three lanes instead of one after the other.
// Measured before the change (docs/reviews/sitemap-catalog-lanes-20261208): 27 sequential reads, 8.8-10.7 s. The XML, its order and its fail-closed 503 do not change.
import test from "node:test";
import assert from "node:assert/strict";
import { partitionedSitemap } from "../api/sitemap.js";
import { PUBLIC_READING_PROFILE_ID } from "../src/lib/publicReadingRelease2029.js";

const profile = { publicFoundationPreview: true, publicReadingRelease: PUBLIC_READING_PROFILE_ID, publicReadingProductionArtifact: true };
const response = () => ({ headers: {}, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, status(c) { this.code = c; return this; }, send(s) { this.body = s; return this; } });
const invoke = async url => { const res = response(); await partitionedSitemap({ ...profile, url }, res); return res; };
const locs = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);

// Every source answers after a short delay and the mock records how many reads are in flight at once.
function sources(t, { failTable = null } = {}) {
  const state = { inFlight: 0, peak: 0, reads: [] };
  t.mock.method(globalThis, "fetch", async (raw, options = {}) => {
    const u = new URL(raw), method = options.method || "GET", table = u.pathname.split("/").pop();
    state.reads.push(table);
    state.inFlight++; state.peak = Math.max(state.peak, state.inFlight);
    try {
      await new Promise(resolve => setTimeout(resolve, 15));
      if (table === failTable) return new Response("unavailable", { status: 503 });
      if (table === "sitemap_numbers") return Response.json([{ value: 1820, lastmod: "2026-11-21" }], { headers: { "content-range": "0-0/1" } });
      if (table === "topic_cards_public") return Response.json([{ slug: "topic-a", approved_at: "2026-11-20T00:00:00Z" }]);
      if (table === "els_records") return Response.json([{ slug: "code-a", created_at: "2026-11-19T00:00:00Z" }]);
      if (table === "contributors") return Response.json([{ slug: "researcher-a", code: "" }]);
      if (method === "HEAD") return new Response(null, { status: 200 });
      return Response.json([]);
    } finally { state.inFlight--; }
  });
  return state;
}

test("the catalog reads its sources in lanes: reads overlap, never more than three at once", async t => {
  const state = sources(t);
  const res = await invoke("/sitemap.xml?part=catalog");
  assert.equal(res.code, 200);
  assert.ok(state.peak > 1, `the lanes overlap (peak ${state.peak})`);
  assert.ok(state.peak <= 3, `the existing bound of three concurrent reads holds (peak ${state.peak})`);
  assert.ok(!state.reads.includes("sitemap_phrases_v1"), "the catalog never reads the phrase pager");
});

test("rows keep the original source order whatever lane finishes first", async t => {
  sources(t);
  const res = await invoke("/sitemap.xml?part=catalog");
  const paths = locs(res.body);
  const at = prefix => paths.findIndex(p => p.startsWith(prefix));
  const order = ["/number/1820", "/topic/topic-a", "/codes/code-a", "/community/researcher/researcher-a"].map(at);
  assert.ok(order.every(i => i >= 0), `all four source families are listed: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order, "numbers, topics, codes, researchers keep their original order");
  assert.match(res.headers["cache-control"], /s-maxage=21600/);
});

test("a failing source in any lane still fails the whole map closed (503, uncached)", async t => {
  for (const failTable of ["topic_cards_public", "els_records", "contributors"]) {
    sources(t, { failTable });
    const res = await invoke("/sitemap.xml?part=catalog");
    assert.equal(res.code, 503, failTable);
    assert.equal(res.headers["cache-control"], "no-store", failTable);
    t.mock.restoreAll();
  }
});
