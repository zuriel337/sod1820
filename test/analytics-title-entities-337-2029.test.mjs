// ANALYTICS_337 (journal 1143f9af, ee06866f, 001e6590): HTML entities in titles never reach the tab, og/twitter titles, the Article headline,
// the server document or GA4 page_title; the community chat is searched by its name, not by "קוד המציאות בזמן אמת".
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { decodePublicEntities } from "../src/lib/presentation/contentTitle.js";
import { COMMUNITY_CHAT_SEO_TITLE } from "../src/lib/research/communityChatSeo2029.js";

test("1 the shared decoder: known entities become text, once and bounded; unknown and invalid stay as they are; the existing decoder (contentTitle.js) serves the SEO projection and the server", () => {
  assert.equal(decodePublicEntities("&quot;ציטוט&quot; &#8211; כותרת"), '"ציטוט" – כותרת');
  assert.equal(decodePublicEntities("&#x2013; &hellip; &amp;quot;"), '– … "', "hex, named, and a double-encoded quote");
  assert.equal(decodePublicEntities("אבג"), "אבג"); assert.equal(decodePublicEntities(""), ""); assert.equal(decodePublicEntities(null), "");
  assert.equal(decodePublicEntities("&notanentity; & &#0; &#99999999;"), "&notanentity; & &#0; &#99999999;", "unknown / invalid references are kept");
  assert.equal(decodePublicEntities("&amp;".repeat(1) + "x"), "&x");
  assert.equal(decodePublicEntities("&amp;amp;amp;amp;amp;amp;"), "&amp;amp;", "bounded passes (4)");
});

function pageWith(run) {
  const dom = new JSDOM("<!doctype html><html><head><title>x</title></head><body></body></html>", { url: "https://sod1820.co.il/post/x" });
  const keep = { document: globalThis.document, window: globalThis.window };
  globalThis.document = dom.window.document; globalThis.window = dom.window;
  try { return run(dom.window.document); } finally { globalThis.document = keep.document; globalThis.window = keep.window; }
}

test("2 client projection: the Post page hands a decoded title to the SEO owner, so the tab, og:title, twitter:title, og:image:alt, Article headline and the <title> GA4 reads carry text (posts 31 / 192 / 1177 shape)", async () => {
  const page = readFileSync(new URL("../src/pages/Post2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /import \{ humanContentTitle, decodePublicEntities \} from "\.\.\/lib\/presentation\/contentTitle\.js"/);
  assert.match(page, /applySeo\(\{\s*\/\/[^\n]*\n\s*title: decodePublicEntities\(projection\.post\.title\),/, "the admitted post title is decoded where the SEO owner is called");
  const { applySeo, composeSeoTitle } = await import("../src/lib/seo.js");
  assert.equal(composeSeoTitle("העולם · סוד 1820"), "העולם · סוד 1820", "the site name is still added only once");
  for (const raw of ["&quot;ציטוט&quot; &#8211; כותרת", "ציטוט &amp;quot;כפול&amp;quot; &#x2013; כותרת"]) {
    pageWith((doc) => {
      const text = decodePublicEntities(raw);
      applySeo({ title: text, description: "תיאור", path: "/post/x", type: "article", publishedTime: "2026-01-01T00:00:00Z" });
      const meta = (k, v) => doc.head.querySelector(`meta[${k}="${v}"]`)?.getAttribute("content");
      const want = `${text} · סוד 1820`;
      assert.equal(doc.title, want); assert.equal(meta("property", "og:title"), want); assert.equal(meta("name", "twitter:title"), want);
      assert.doesNotMatch(`${doc.title}${meta("property", "og:image:alt")}`, /&(?:quot|amp|#\d+|#x[0-9a-f]+);/i);
      const ld = JSON.parse(doc.getElementById("sod-article-ld").textContent);
      assert.doesNotMatch(ld.headline, /&(?:quot|amp|#\d+|#x[0-9a-f]+);/i); assert.match(ld.headline, /–/);
      // GA4 page_title = publicPageviewFields(): title.textContent of this very <title> (analytics.js cannot be imported under node: import.meta.env).
      const titleEl = doc.head.querySelector("title");
      assert.equal(titleEl.textContent, want, "the <title> element GA4 reads carries the text");
      assert.equal(titleEl.dataset.analyticsPath, "/post/x");
    });
  }
});

test("2b GA4 page_title is the projected <title> text (source contract of publicPageviewFields)", () => {
  const src = readFileSync(new URL("../src/lib/analytics.js", import.meta.url), "utf8");
  assert.match(src, /pageTitle = String\(title\.textContent \|\| doc\.title \|\| "SOD1820"\)\.slice\(0, 300\)/);
});

test("3 the shared SEO owner is unchanged (the eager shell budget): no decoder is imported into seo.js, and a plain title stays untouched", async () => {
  const seo = readFileSync(new URL("../src/lib/seo.js", import.meta.url), "utf8");
  assert.doesNotMatch(seo, /decodePublicEntities|contentTitle/, "seo.js is in the eager graph; importing the decoder there adds an eager file");
  const { applySeo } = await import("../src/lib/seo.js");
  pageWith((doc) => { applySeo({ title: "AT&T מול 5 > 3", path: "/post/y" }); assert.equal(doc.title, "AT&T מול 5 > 3 · סוד 1820"); });
});

test("4 server document: api/og.js decodes known entities in titles before escaping (no hole, no literal entity), and still escapes for the markup", async () => {
  const src = readFileSync(new URL("../api/og.js", import.meta.url), "utf8");
  assert.match(src, /import \{ decodePublicEntities \} from "\.\.\/src\/lib\/presentation\/contentTitle\.js"/);
  const strip = src.match(/const stripHtml = (\(s = ''\) => [^\n]+);/)[1];
  const stripHtml = new Function("decodePublicEntities", `return ${strip}`)(decodePublicEntities);
  assert.equal(stripHtml("&quot;ציטוט&quot; &#8211; <b>כותרת</b>"), '"ציטוט" – כותרת');
  assert.equal(stripHtml("א &nbsp; ב &unknownthing; ג"), "א ב ג", "unknown entities are still dropped, spaces collapsed");
  const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  assert.equal(esc(stripHtml("&lt;b&gt; &quot;x&quot;")), "&lt;b&gt; &quot;x&quot;", "decoded markup characters are escaped again on output");
});

test("5 community chat: no 'קוד המציאות בזמן אמת' in the SEO title; the interface name stays; one title for browser and server; the brand is not doubled", () => {
  assert.equal(COMMUNITY_CHAT_SEO_TITLE, "צ׳אט הקהילה | סוד 1820 כי לה׳ המלוכה");
  assert.doesNotMatch(COMMUNITY_CHAT_SEO_TITLE, /קוד המציאות|SOD1820/);
  const og = readFileSync(new URL("../api/og.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("../src/components/community2029/CommunityLive2029.jsx", import.meta.url), "utf8");
  assert.match(og, /'\/community\/chat': \{ title: COMMUNITY_CHAT_SEO_TITLE,/);
  assert.match(page, /applySeo\(\{ fullTitle: COMMUNITY_CHAT_SEO_TITLE, title: "צ'אט הקהילה"/);
  assert.doesNotMatch(og.match(/'\/community\/chat': \{[^}]*\}[^}]*\}/s)[0], /title: "[^"]*קוד המציאות/);
  assert.match(page, /צ'אט הקהילה/, "the interface name (H1, menu) is unchanged");
  // The share card keeps the interface name, the gold invitation line and the brand frame, and no longer carries the "reality code · live" sub-caption.
  const card = og.match(/'\/community\/chat': \{[^\n]*\n[^\n]*\n\s*card: (\{[^\n]*\})/)[1];
  assert.match(card, /w: "צ'אט הקהילה"/);
  assert.match(card, /cap: 'מה מתגלה עכשיו\?'/);
  assert.doesNotMatch(card, /sub:|קוד המציאות|בזמן אמת/);
});
