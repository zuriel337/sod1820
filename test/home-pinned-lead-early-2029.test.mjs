import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fetchContentSeriesCatalog2029, resetSharedCatalogRead2029 } from "../src/lib/research/contentSeries2029Projection.js";
import { CONTENT_SERIES_2029 } from "../src/lib/research/contentSeries2029Identity.js";

test("overlapping Home catalog subscribers are ONE network read (the catalog's shared read)", async () => {
  resetSharedCatalogRead2029();
  const original = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (input) => {
    const url = String(input?.url || input);
    requests.push(url);
    return new Response("[]", { status: 200, headers: { "content-type": "application/json", "content-range": "0-0/0" } });
  };
  try {
    const first = fetchContentSeriesCatalog2029({ homeOnly: true, homeDisplay: true });
    const controller = new AbortController();
    const home = fetchContentSeriesCatalog2029({ homeOnly: true, homeDisplay: true, signal: controller.signal });
    await Promise.all([first, home]);
    const postsReads = requests.filter(url => url.includes("/rest/v1/posts"));
    assert.equal(postsReads.length, CONTENT_SERIES_2029.length, `one read per series, not two (${postsReads.length})`);
    await fetchContentSeriesCatalog2029({ homeOnly: true, homeDisplay: true });
    assert.equal(requests.filter(url => url.includes("/rest/v1/posts")).length, CONTENT_SERIES_2029.length, "within the minute the Home reuses it");
  } finally {
    globalThis.fetch = original;
    resetSharedCatalogRead2029();
  }
});

test("Home never starts its below-fold flagship cover from the shared entry", () => {
  const entry = readFileSync(new URL("../src/lib/homeAtmospherePreload2029.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("../src/pages/Home2029Page.jsx", import.meta.url), "utf8");
  const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(entry + page, /startHomePinnedLeadEarly2029|preloadPinnedCover2029/);
  assert.doesNotMatch(entry + page + home, /HomePinnedLead|data-home-pinned|h29-pinlead/);
  assert.match(home, /function Media\([^]*?loading="lazy" decoding="async"/);
});

test("Home media policy stays in the Home route and adds no entry dependency", () => {
  const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  const featured = readFileSync(new URL("../src/components/experience2029/HomeFeaturedPost2029.jsx", import.meta.url), "utf8");
  assert.match(home, /import \{ thumb \} from "..\/..\/lib\/img\.js";/);
  assert.match(home, /const HOME_MEDIA_SLOTS_2029 = \{/);
  assert.match(home, /const homeMediaProps2029 = \(url, slot = "compact"\) => \{/);
  assert.match(home, /function Media\([^]*?homeMediaProps2029\(src, slot\)[^]*?data-home-media=\{slot\}/);
  assert.match(home, /<HomeFeaturedPost2029 state=\{featured\} mediaFor=\{homeMediaProps2029\} \/>/);
  assert.match(home, /<Media src=\{item\.imageUrl\} fallback="✦" slot="series" \/>/);
  assert.match(home, /className="h29-rm-thumb" slot="compact"/);
  assert.match(home, /homeMediaProps2029\(model.thumb, "compact"\)[^]*?className="h29-live-thumb"/);
  assert.match(home, /className="h29-recent-thumb" slot="compact"/);
  assert.match(home, /fallback="▶" slot="tile" \/>/);
  assert.match(featured, /export default function HomeFeaturedPost2029\(\{ state, hideHighlights = false, mediaFor \}\)/);
  assert.match(featured, /const poster = mediaFor\(post\?\.video\?\.poster \|\| post\?\.poster, "poster"\);/);
});
