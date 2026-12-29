import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sitemap from "../api/sitemap.js";
import { publicReadingDocumentHandler } from "../public-reading-deploy/api/public-document.js";
import { PUBLIC_READING_PROFILE_ID } from "../src/lib/publicReadingRelease2029.js";
import { HALL_SEO_2029 } from "../src/lib/research/hallSeo2029.js";

// The Hall opened to the public on 22.12.2026 by its live switch (lock_heichal). Search engines and share cards follow that same row.
const SITE = "https://sod1820.co.il";
const INDEX = "index, follow, max-image-preview:large";
const row = (enabled, mode = "all") => [{ key: "lock_heichal", enabled, mode, message: null }];
const response = () => ({ code: null, body: "", headers: new Map(), setHeader(k, v) { this.headers.set(k.toLowerCase(), v); }, status(c) { this.code = c; return this; }, send(b) { this.body = String(b); return this; } });
async function withFetch(reader, run) { const previous = globalThis.fetch; globalThis.fetch = reader; try { return await run(); } finally { globalThis.fetch = previous; } }
const flags = rows => async url => {
  assert.match(String(url), /\/site_flags\?.*lock_heichal/, "the Hall document reads its switch and nothing else");
  if (!rows) throw Error("synthetic outage");
  return Response.json(rows);
};
async function ask(url, rows, indexable = origin => origin === SITE) {
  const res = response();
  await withFetch(flags(rows), () => publicReadingDocumentHandler({ authorized: () => true, indexable,
    readDocument: async () => '<!doctype html><html><head><title>x</title></head><body><div id="root"></div></body></html>' })(
    { method: "GET", url, headers: { host: "sod1820.co.il", "x-forwarded-proto": "https" }, query: {} }, res));
  return res;
}
const meta = (body, name) => body.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))?.[1];

test("an open Hall is indexed and shared under its own title, words, card and address", async () => {
  for (const url of ["/heichal", encodeURI("/היכל")]) {
    const res = await ask(url, row(false));
    assert.equal(res.code, 200);
    assert.equal(res.headers.get("x-robots-tag"), INDEX);
    assert.equal(meta(res.body, "robots"), INDEX);
    assert.match(res.body, new RegExp(`<title>${HALL_SEO_2029.title} · סוד 1820</title>`));
    assert.equal(meta(res.body, "og:title"), `${HALL_SEO_2029.title} · סוד 1820`);
    assert.equal(meta(res.body, "og:description"), HALL_SEO_2029.description);
    assert.match(decodeURIComponent(meta(res.body, "og:image")), /\/api\/card\?.*היכל\+המחקר/);
    assert.equal(meta(res.body, "og:url"), `${SITE}/heichal`);
    assert.ok(res.body.includes(`rel="canonical" href="${SITE}/heichal"`));
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(res.headers.get("vercel-cdn-cache-control"), undefined);
  }
});

test("a room of the open Hall keeps the share card and stays a variant of the one indexed address", async () => {
  const res = await ask("/heichal?lab=gematria", row(false));
  assert.equal(res.headers.get("x-robots-tag"), "noindex, follow");
  assert.equal(meta(res.body, "og:title"), `${HALL_SEO_2029.title} · סוד 1820`);
  assert.ok(res.body.includes(`rel="canonical" href="${SITE}/heichal"`));
});

test("a locked, missing, malformed or unreadable switch keeps the Hall out of search", async () => {
  for (const rows of [row(true), row(true, "anon"), [], [...row(false), ...row(false)], row("false"), row(false, "other"), null]) {
    const res = await ask("/heichal", rows);
    assert.equal(res.code, 200);
    assert.match(res.headers.get("x-robots-tag"), /^noindex/);
    assert.doesNotMatch(res.body, new RegExp(HALL_SEO_2029.description));
  }
});

test("a non canonical origin never indexes the open Hall, and account pages do not change", async () => {
  assert.match((await ask("/heichal", row(false), () => false)).headers.get("x-robots-tag"), /^noindex, nofollow/);
  const login = await withFetch(async () => { throw Error("an account page reads nothing"); }, async () => ask("/login", null));
  assert.equal(login.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
});

test("the sitemap lists the Hall once while it is open and stays whole when the switch cannot be read", async () => {
  for (const [rows, listed] of [[row(false), 1], [row(true), 0], [[], 0], [null, 0]]) {
    await withFetch(async raw => {
      const url = new URL(raw);
      if (url.pathname.endsWith("/site_flags")) { if (!rows) throw Error("synthetic outage"); return Response.json(rows); }
      return Response.json([], { headers: { "content-range": "*/0" } });
    }, async () => {
      const res = response();
      await sitemap({ publicFoundationPreview: true, publicReadingRelease: PUBLIC_READING_PROFILE_ID, publicReadingProductionArtifact: true, sitemapSection: "content", sitemapExcludePhrases: true }, res);
      assert.equal(res.code, 200);
      assert.equal(res.body.split(`<loc>${SITE}/heichal</loc>`).length - 1, listed);
      assert.ok(res.body.includes(`<loc>${SITE}/gematria</loc>`));
    });
  }
});

test("the page itself makes the same decision as the server document", () => {
  const page = readFileSync(new URL("../src/pages/Heichal2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /const variant = Boolean\(location\.search\);/);
  assert.match(page, /applySeo\(\{ \.\.\.HALL_SEO_2029, path: "\/heichal", noindex: variant, follow: true \}\)/);
});
