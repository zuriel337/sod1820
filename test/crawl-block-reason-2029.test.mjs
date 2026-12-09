// Block reason by category (ZURIEL 9.12.2026, item 4): the crawl log says WHY a crawler was refused or reduced, as one fixed category
// and nothing else: no agent string, address, country or path. Driven through the real middleware, as test/edge-big-number-eligibility.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";

const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const META = "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)";
const BAD = "python-requests/2.31";
const GENERIC = "FooCrawler/1.0 (+http://example.test/info)";
const CATEGORIES = new Set(["private_path", "bad_bot", "generic_bot", "empty_agent", "number_unknown", "number_empty_served"]);
let instance = 0;
async function run({ path, ua, big = async () => Response.json([27010]) }) {
  const { default: middleware } = await import(`../middleware-core.js?r=${++instance}`);
  const calls = [];
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    calls.push({ u, body: opts.body && opts.body !== "{}" ? JSON.parse(opts.body) : null });
    if (u.endsWith("/rpc/content_big_numbers")) return big(opts);
    if (u.includes("edge_blocked_countries") || u.endsWith("/rpc/blocked_countries")) return Response.json([]);
    return Response.json(null);
  };
  const pending = [];
  try {
    const headers = { "x-vercel-ip-country": "US" }; if (ua != null) headers["user-agent"] = ua;
    const res = await middleware(new Request(`https://sod1820.co.il${path}`, { headers }), { waitUntil: p => pending.push(p) });
    await Promise.allSettled(pending);
    return { res, crawl: calls.find(c => c.u.endsWith("/rpc/log_crawl"))?.body };
  } finally { globalThis.fetch = orig; }
}

test("a crawler refused on a private path: reason private_path (Googlebot and Meta alike)", async () => {
  for (const ua of [GOOGLEBOT, META]) {
    const r = await run({ path: "/research", ua });
    assert.equal(r.res.status, 403);
    assert.equal(r.crawl.p_blocked, true);
    assert.equal(r.crawl.p_reason, "private_path");
  }
});

test("a single-segment private address is also private_path (it is counted in the post/slug bucket)", async () => {
  const r = await run({ path: "/profile", ua: META });
  assert.equal(r.res.status, 403);
  assert.equal(r.crawl.p_bucket, "post/slug");
  assert.equal(r.crawl.p_reason, "private_path");
});

test("bad bot, generic bot, empty agent: three distinct categories", async () => {
  assert.equal((await run({ path: "/post/x", ua: BAD })).crawl.p_reason, "bad_bot");
  assert.equal((await run({ path: "/post/x", ua: GENERIC })).crawl.p_reason, "generic_bot");
  const empty = await run({ path: "/post/x", ua: null });
  assert.equal(empty.res.status, 403);
  assert.equal(empty.crawl.p_reason, "empty_agent");
});

test("an authorized crawler on a public page is served and logs no reason", async () => {
  for (const ua of [GOOGLEBOT, META]) {
    const r = await run({ path: "/post/some-slug", ua });
    assert.equal(r.crawl.p_blocked, false);
    assert.equal("p_reason" in r.crawl, false);
  }
});

test("an empty big number is served (200) and recorded as number_empty_served, not as blocked", async () => {
  const r = await run({ path: "/number/12345", ua: GOOGLEBOT });
  assert.equal(r.res.status, 200);
  assert.equal(r.crawl.p_blocked, false);
  assert.equal(r.crawl.p_reason, "number_empty_served");
});

test("eligibility source unavailable: 503 and recorded as number_unknown (blocked: not served)", async () => {
  const r = await run({ path: "/number/27010", ua: GOOGLEBOT, big: async () => { throw new TypeError("fetch failed"); } });
  assert.equal(r.res.status, 503);
  assert.equal(r.crawl.p_blocked, true);
  assert.equal(r.crawl.p_reason, "number_unknown");
});

test("the log body carries only the fixed fields: a category, never the agent string, address or country", async () => {
  for (const [path, ua] of [["/research", GOOGLEBOT], ["/post/x", BAD], ["/post/x", GENERIC], ["/number/12345", GOOGLEBOT]]) {
    const { crawl } = await run({ path, ua });
    assert.deepEqual(Object.keys(crawl).filter(k => !["p_bot", "p_bucket", "p_blocked", "p_reason"].includes(k)), []);
    assert.ok(!crawl.p_reason || CATEGORIES.has(crawl.p_reason), crawl.p_reason);
    const text = JSON.stringify(crawl);
    assert.doesNotMatch(text, /mozilla|python-requests|foocrawler|example\.test|\bUS\b|12345/i);
  }
});

// ── Meta's own crawlers are never refused as generic bots (the standing rule in middleware-core.js: nothing of Meta's is blocked) ──
// Their agent string carries the word "crawler" in the documentation address, which the generic rule used to read as a bad bot (9.12.2026 finding).
const WEBINDEXER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 (compatible; meta-webindexer/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))";
const EXTERNALADS = "meta-externalads/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)";
test("meta-webindexer and meta-externalads are served on public pages, counted as Meta, with no reason", async () => {
  for (const ua of [WEBINDEXER, EXTERNALADS]) {
    const r = await run({ path: "/post/some-slug", ua });
    assert.notEqual(r.res.status, 403, ua.slice(0, 30));
    assert.equal(r.crawl.p_bot, "Meta");
    assert.equal(r.crawl.p_blocked, false);
    assert.equal("p_reason" in r.crawl, false);
  }
});
test("Meta's crawlers still stop at private paths, like every crawler", async () => {
  for (const ua of [WEBINDEXER, EXTERNALADS]) {
    const r = await run({ path: "/research", ua });
    assert.equal(r.res.status, 403);
    assert.equal(r.crawl.p_reason, "private_path");
  }
});
test("an agent that only mentions Meta's documentation address, without a Meta agent token, stays a generic bot", async () => {
  const r = await run({ path: "/post/x", ua: "FooCrawler/1.0 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)" });
  assert.equal(r.res.status, 403);
  assert.equal(r.crawl.p_reason, "generic_bot");
});
