// The first-document article of a Post (OLD_POST_ARTICLE_FIRST, and NEW_POST_ARTICLE_FIRST for Posts written on the site, ZURIEL 16.11.2026), server
// side: who gets it, what it contains, and
// that every other answer (and every failure) is exactly today's document. Runs the real document handler with the real metadata reader over a
// stubbed public API. Needs the generated document: run `node scripts/build-public-reading-production.mjs` first (CI does, in the same step).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { publicReadingDocumentHandler } from "../public-reading-deploy/api/public-document.js";
import { withArticleFirst2029, withColdArticleFirst2029, loadArticleFirstRenderer, _resetArticleFirstForTests, _resetWarmedForTests, postImageCopiesOf2029 } from "../public-reading-deploy/api/article-first.js";
import { buildArticleFragments2029 } from "../scripts/lib/article-first-build-fragments.mjs";
import { readArticleFragment2029 } from "../public-reading-deploy/article-first-fragments.js";
import { postArticleSourceHtmlFromRow2029, postArticleSourceKey2029, postArticleProofKey2029 } from "../src/lib/research/postArticlePipeline2029.js";
import { postClassification2029 } from "../src/lib/research/postClassification2029.js";
import { documentArticleBodyMatches } from "../src/lib/research/postArticleAdoption2029.js";

const SITE = "https://sod1820.co.il";
const TEMPLATE = readFileSync(new URL("../public-reading-deploy/.generated/2029.html", import.meta.url), "utf8");
// what every document without the article answers: today's document, without the build's inert article-first template
const PLAIN = TEMPLATE.replace(/<template id="sod29-article-first-css">[\s\S]*?<\/template>/, "");
const row = (extra = {}) => ({ id: 31, wp_id: 36173, slug: "%d7%aa%d7%a4%d7%99%d7%9c%d7%94-%d7%9c%d7%a8%d7%a4%d7%95%d7%90%d7%94", source: "wordpress", title: "תפילה לרפואה &#8211; הינוקא",
  excerpt: "", author: "מזכה הרבים", date: "2025-08-18T00:10:41+00:00", modified: "2025-08-18T00:12:03+00:00", tags: ["תפילה"], categories: ["רמזים מצדיקים"],
  image_url: "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2025/08/c1a17b6b6ed632f2.webp",
  content: '<p><img src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2025/08/c1a17b6b6ed632f2.webp" width="1070" height="1506" alt=""></p>\n<p>פסקה ראשונה של התפילה, <a href="/%d7%a2%d7%95%d7%93">קישור פנימי</a>.</p>\n<h3><a name="_Toc1"></a>כותרת משנה</h3>\n<p>פסקה שנייה.</p><script>alert(1)</script><style>p{color:red}</style>', ...extra });
const PATH = "/%D7%AA%D7%A4%D7%99%D7%9C%D7%94-%D7%9C%D7%A8%D7%A4%D7%95%D7%90%D7%94";
const provenFor = post => ({ [String(post.id)]: postArticleProofKey2029(post) });

function response() {
  return { headers: new Map(), code: null, body: "", setHeader(k, v) { this.headers.set(k.toLowerCase(), String(v)); }, status(c) { this.code = c; return this; }, send(v) { this.body = String(v); return this; } };
}
const req = path => ({ method: "GET", headers: { host: "sod1820.co.il" }, url: path, query: { ...Object.fromEntries(new URL(path, SITE).searchParams), path: new URL(path, SITE).pathname } });
async function serve(path, { rows, outage = false, proven, guard, readFragment }) {
  const original = globalThis.fetch;
  globalThis.fetch = async url => {
    if (outage) throw new TypeError("synthetic outage");
    if (String(url).includes("/rest/v1/posts?")) return Response.json(rows);
    return Response.json([]);
  };
  try {
    const res = response();
    await publicReadingDocumentHandler({ authorized: () => true, indexable: origin => origin === SITE, readDocument: async () => TEMPLATE,
      articleFirst(html, options) {
        const input = { ...options, proven, ...(guard !== undefined ? { guard } : {}) };
        return readFragment ? withColdArticleFirst2029(html, input, readFragment) : withArticleFirst2029(html, input);
      } })(req(path), res);
    return res;
  } finally { globalThis.fetch = original; }
}
const articleOf = html => new JSDOM(html).window.document.getElementById("sod29-ssr-article");

test("the first request can serve the proven build fragment but hidden, unavailable and changed rows cannot reuse it", async () => {
  const directory = await mkdtemp(join(tmpdir(), "sod-cold-article-"));
  const post = row();
  const proven = provenFor(post);
  let reads = 0;
  const readFragment = async file => {
    reads++;
    return readArticleFragment2029(file, pathToFileURL(directory + "/"));
  };
  try {
    const built = await buildArticleFragments2029({ directory, proven, rows: [post, row({ tags: ["טיוטה"] })] });
    assert.equal(built.count, 1);
    assert.ok(built.bytes > 0);
    _resetArticleFirstForTests();
    const cold = await serve(PATH, { rows: [post], proven, readFragment });
    assert.equal(cold.code, 200);
    assert.equal(cold.headers.get("x-sod-article-first"), "served");
    assert.match(articleOf(cold.body).querySelector("[data-ssr-body]").textContent, /פסקה ראשונה/);
    const admission = cold.body.indexOf('<script type="module" async>(async function startPublicReading');
    assert.ok(admission > cold.body.indexOf("פסקה ראשונה"), "the existing gate starts after the browser has the article");
    assert.ok(admission < cold.body.indexOf("<link data-sod-article-first-full"), "the gate does not wait for the full styles");
    assert.equal(cold.body.match(/async function startPublicReading/g).length, 1, "there is one admission script");
    assert.equal(reads, 1);
    assert.equal((await serve(PATH, { rows: [post], outage: true, proven, readFragment })).code, 503);
    assert.equal((await serve(PATH, { rows: [row({ tags: ["טיוטה"] })], proven, readFragment })).code, 404);
    assert.equal(articleOf((await serve(`${PATH}?unit=one`, { rows: [post], proven, readFragment })).body), null);
    assert.equal(reads, 1, "nothing looks up build bytes without the current admission");
    const edited = await serve(PATH, { rows: [row({ title: "כותרת חדשה" })], proven, readFragment });
    assert.equal(edited.headers.get("x-sod-article-first"), "warming");
    assert.equal(articleOf(edited.body), null);
    assert.equal(reads, 2, "changed metadata names a different artifact file");
    await loadArticleFirstRenderer();
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test("a render can be reused for the same admitted input, but a changed title or path is rendered anew", async () => {
  _resetArticleFirstForTests();
  let creates = 0;
  class ObservedDom extends JSDOM {
    constructor(...args) {
      super(...args);
      const document = this.window.document;
      const create = document.createElement.bind(document);
      document.createElement = (...args) => { creates++; return create(...args); };
    }
  }
  const renderer = await loadArticleFirstRenderer({ importDom: async () => ({ JSDOM: ObservedDom }) });
  const post = row();
  const original = renderer.render(post, PATH);
  const count = creates;
  assert.ok(count > 0);
  assert.equal(renderer.render({ ...post }, PATH), original);
  assert.equal(creates, count, "a fresh admitted copy of the same row avoids reparsing the article");
  assert.match(renderer.render({ ...post, title: "כותרת מעודכנת" }, PATH), /כותרת מעודכנת/);
  assert.ok(creates > count);
  const changedCount = creates;
  renderer.render({ ...post, title: "כותרת מעודכנת" }, PATH.toLowerCase());
  assert.ok(creates > changedCount, "the original request path also belongs to the render key");
});

test("a cold instance answers exactly as today and loads the server DOM in the background; the next answer carries the article", async () => {
  _resetArticleFirstForTests();
  const post = row();
  const cold = await serve(PATH, { rows: [post], proven: provenFor(post) });
  assert.equal(cold.code, 200);
  assert.equal(cold.headers.get("x-sod-article-first"), "warming");
  assert.equal(articleOf(cold.body), null, "no article while the server DOM is not loaded");
  await loadArticleFirstRenderer();
  const warm = await serve(PATH, { rows: [post], proven: provenFor(post) });
  assert.equal(warm.headers.get("x-sod-article-first"), "served");
  const article = articleOf(warm.body);
  assert.ok(article, "the article is in the first document");
  const medal = article.querySelectorAll('.sod29-page-intro[data-intro-variant="compact"][data-intro-symbol-only] .r29-medal');
  assert.equal(medal.length, 1, "the original post address paints the section emblem once");
  assert.equal(medal[0].querySelector("svg").dataset.iconName, "posts");
  assert.equal(medal[0].closest("section").nextElementSibling.tagName, "ARTICLE");
  assert.equal(article.querySelectorAll("h1").length, 1, "the post keeps its own heading");
  assert.equal(article.dataset.ssrPost, "31"); assert.equal(article.dataset.ssrSource, postArticleSourceKey2029(post.content));
  assert.equal(article.querySelector("h1").textContent, "תפילה לרפואה – הינוקא", "the page's own title");
  assert.match(article.querySelector(".sod29-reading-byline").textContent, /ייחוס במקור: מזכה הרבים/);
  assert.equal(article.querySelector("article.sod29-reading-post").querySelectorAll("script").length, 0, "no script of the Post survives");
  assert.deepEqual([...article.querySelectorAll("script")].map(node => Object.keys(node.dataset)), [["sodArticleFirstFrame"], ["sodArticleFirstAlign"]], "the frame's own theme script and the one shared alignment script (Design V2 §14.14 item 4a), nothing else");
  // inside the page's frame, with the page's header: the royal gate (the cover, inside the hero), chips, details and the action slot, then the text (ZURIEL 25.11.2026: no legend, no section tabs)
  assert.equal(article.className, "sod29-root closed-shell native-frame surface-post sidebar-collapsed");
  assert.ok(article.querySelector(".sod29-main > .sod29-main-stage.has-context-rail > main.sod29-content > article.sod29-reading-post"));
  assert.deepEqual([...article.querySelector("article.sod29-reading-post").children].map(node => node.className),
    ["sod29-reading-hero", "sod29-reading-layout"]);
  assert.equal(article.querySelectorAll(".sod29-semantic-legend, .sod29-surface-tabs").length, 0, "no legend and no section tabs in the first document");
  assert.ok(article.querySelector(".sod29-reading-hero .sod29-post-actions-slot"), "the action slot is reserved (document and page draw the same box)");
  assert.deepEqual([...article.querySelector(".sod29-reading-hero-copy > .k29-cats").children].map(node => node.textContent.trim()),
    postClassification2029(post).items.filter(item => item.role !== "legacy-media-label").map(item => `${item.prefix}: ${item.name}`), "the page's own chips");
  assert.ok([...article.querySelectorAll("button")].every(node => node.getAttribute("aria-disabled") === "true"), "its buttons are inactive until the page takes over");
  assert.ok(article.querySelector('a[href="/%d7%a2%d7%95%d7%93"]'), "internal links kept");
  assert.ok(article.querySelector('a[name="_Toc1"]'), "anchors kept");
  // the body is exactly the page pipeline's output (the duplicate cover mark aside), with the originals' widths the document carries
  const { window } = new JSDOM("<!doctype html><body></body>");
  globalThis.document = window.document; globalThis.CSSStyleSheet = window.CSSStyleSheet;
  const facts = article.dataset.ssrImageFacts ? JSON.parse(article.dataset.ssrImageFacts) : null;
  let expected; try { expected = postArticleSourceHtmlFromRow2029(post, { facts }); } finally { delete globalThis.document; delete globalThis.CSSStyleSheet; }
  const body = article.querySelector('[data-ssr-body="true"]').cloneNode(true);
  body.querySelectorAll("[data-duplicate-cover]").forEach(node => node.removeAttribute("data-duplicate-cover"));
  const mine = window.document.createElement("template"); mine.innerHTML = expected;
  assert.equal(body.innerHTML, mine.innerHTML);
  // the page's own stylesheets are real stylesheets in this document only
  const { document } = new JSDOM(warm.body).window;
  assert.ok(document.querySelector('link[rel="stylesheet"][href^="/assets/Post2029Page-"]'), "the Post page stylesheet is linked");
  assert.equal(cold.body.includes("sod29-article-first-css"), false, "a document without the article does not carry the template");
  assert.equal(document.getElementById("sod29-article-first-css"), null, "the inert template was opened");
  assert.ok(document.head.querySelector("script[data-sod-article-first-theme]"), "the reader's theme is set before the first paint");
  // the first paint waits for the first-paint stylesheet only: no stylesheet in the head blocks it; the full stylesheets come after the article
  assert.ok(document.head.querySelector("style[data-sod-article-first-critical]"), "the first-paint stylesheet is in the head");
  const reserve = document.head.querySelector("style[data-sod-article-first]");
  assert.ok(reserve, "header space is reserved before any streamed body can paint");
  assert.equal(document.querySelectorAll("style[data-sod-article-first]").length, 1);
  assert.equal((reserve.textContent.match(/html\.sod-af-first #root,html:has\(/g) || []).length, 3, "all three header sizes apply even before the article node is parsed");
  assert.match(reserve.textContent, /html:has\(#sod29-ssr-article:not\(\[data-ssr-standalone\]\)\) #root/, "the existing reservation survives full CSS and ends on article adoption");
  assert.equal(document.head.querySelectorAll('link[rel="stylesheet"][href^="/assets/"]').length, 0, "no render-blocking stylesheet in the head");
  const full = [...document.querySelectorAll("link[data-sod-article-first-full]")];
  assert.ok(full.length >= 3 && full.every(link => link.parentElement === document.body), "the full stylesheets are in the body");
  assert.ok(full.every(link => link.compareDocumentPosition(document.getElementById("sod29-ssr-article")) & 2 /* the article precedes */), "after the article");
  assert.ok(full.some(link => /\/assets\/2029-[^/]+\.css$/.test(link.getAttribute("href"))), "the entry stylesheet moved with them");
  // and the metadata is the same as today's
  for (const name of ["canonical", "robots"]) {
    const a = new JSDOM(cold.body).window.document, b = document;
    const pick = d => name === "canonical" ? d.querySelector('link[rel="canonical"]')?.href : d.querySelector('meta[name="robots"]')?.content;
    assert.equal(pick(b), pick(a), name);
  }
  assert.equal(warm.headers.get("x-robots-tag"), cold.headers.get("x-robots-tag"));
});

test("not proven, edited, special, hidden, missing, unavailable, another address or a query: today's document, never an article", async () => {
  await loadArticleFirstRenderer();
  const post = row();
  const cases = [
    ["not on the list", PATH, { rows: [post], proven: {} }, 200, "not-proven"],
    ["edited since the proof", PATH, { rows: [{ ...post, content: post.content + "<p>עוד</p>" }], proven: provenFor(post) }, 200, "not-proven"],
    ["a query string", PATH + "?proto=0", { rows: [post], proven: provenFor(post) }, 200, "not-eligible"],
    ["the /post/ address", "/post/" + post.slug, { rows: [post], proven: provenFor(post) }, 200, "not-eligible"],
    ["a site Post at another address than its own", "/native", { rows: [{ ...post, id: 5138, wp_id: null, source: "ai", slug: "native" }], proven: provenFor(post) }, 200, "not-eligible"],
    ["a forum post", PATH, { rows: [{ ...post, tags: ["פורום"] }], proven: provenFor(post) }, 404, "not-eligible"],
    ["missing", PATH, { rows: [], proven: provenFor(post) }, 404, "not-eligible"],
    ["source unavailable", PATH, { rows: [post], outage: true, proven: provenFor(post) }, 503, null],
  ];
  for (const [label, path, options, code, state] of cases) {
    const res = await serve(path, options);
    assert.equal(res.code, code, label);
    if (state) assert.equal(res.headers.get("x-sod-article-first"), state, label);
    assert.equal(articleOf(res.body || "<html></html>"), null, label);
  }
});

// NEW_POST_ARTICLE_FIRST (ZURIEL 16.11.2026): a Post written on the site, at its own /post/ address.
const sitePost = () => ({ ...row(), id: 5138, wp_id: null, source: "ai", slug: "native-post" });
test("a site Post at its own /post/ address: served when proven; without a proof only when no left-out first-paint rule could apply", async () => {
  await loadArticleFirstRenderer();
  const post = sitePost(), path = "/post/native-post";
  const proven = await serve(path, { rows: [post], proven: provenFor(post) });
  assert.equal(proven.headers.get("x-sod-article-first"), "served");
  assert.equal(articleOf(proven.body).dataset.ssrPost, "5138");
  // published after the proof: not on the list
  const fresh = await serve(path, { rows: [post], proven: {}, guard: { tags: [], classes: [], ids: [], attributes: [], attributeValues: [] } });
  assert.equal(fresh.code, 200);
  assert.equal(fresh.headers.get("x-sod-article-first"), "served-new");
  const article = articleOf(fresh.body);
  assert.ok(article, "a new Post carries its article");
  assert.equal(article.dataset.ssrPost, "5138");
  // the page adopts it: its own pipeline, with the widths the document carries, gives exactly the same body
  const { window } = new JSDOM("<!doctype html><body></body>", { url: SITE });
  globalThis.document = window.document; globalThis.CSSStyleSheet = window.CSSStyleSheet;
  try {
    const facts = article.dataset.ssrImageFacts ? JSON.parse(article.dataset.ssrImageFacts) : null;
    assert.ok(documentArticleBodyMatches(article.querySelector('[data-ssr-body="true"]'), postArticleSourceHtmlFromRow2029(post, { facts })), "exactly the page's own article");
  } finally { delete globalThis.document; delete globalThis.CSSStyleSheet; }
  // it names something a left-out rule depends on (a class, a tag, an attribute name or an attribute value): today's document
  for (const guard of [{ classes: ["sod29-reading-byline"] }, { tags: ["h1"] }, { attributes: ["data-ssr-body"] }, { attributeValues: ["data-ssr-body=true"] }]) {
    const guarded = await serve(path, { rows: [post], proven: {}, guard });
    assert.equal(guarded.headers.get("x-sod-article-first"), "new-guarded", JSON.stringify(guard));
    assert.equal(articleOf(guarded.body), null, JSON.stringify(guard));
    assert.equal(guarded.body.includes('id="sod29-article-first-css"'), false, "and without the build's template");
  }
  // an instance without its guard file gives no new Post its article
  const noGuard = await serve(path, { rows: [post], proven: {}, guard: null });
  assert.equal(noGuard.headers.get("x-sod-article-first"), "not-proven");
  assert.equal(articleOf(noGuard.body), null);
  // an imported Post that is not on the list never takes the new-Post path
  const imported = await serve(PATH, { rows: [row()], proven: {}, guard: { classes: [] } });
  assert.equal(imported.headers.get("x-sod-article-first"), "not-proven");
});

test("the build's guard holds only names outside the proven vocabulary, and a guarded name keeps a new Post on today's path", () => {
  const guard = JSON.parse(readFileSync(new URL("../public-reading-deploy/.generated/article-first-guard.json", import.meta.url), "utf8"));
  const vocabulary = JSON.parse(readFileSync(new URL("../public-reading-deploy/article-first-vocabulary.json", import.meta.url), "utf8"));
  assert.ok(guard.classes.length > 0 && Array.isArray(guard.tags) && Array.isArray(guard.attributeValues));
  for (const name of guard.classes) assert.equal(vocabulary.classes.includes(name), false, name);
  for (const name of guard.ids) assert.equal(vocabulary.ids.includes(name), false, name);
  for (const name of guard.tags) assert.equal(vocabulary.tags.includes(name), false, name);
  for (const pair of guard.attributeValues) {
    const [name, ...rest] = pair.split("="); const values = vocabulary.attributes[name];
    assert.ok(Array.isArray(values) && !values.includes(rest.join("=")), `${pair}: a value the vocabulary does not hold`);
  }
});

test("with the build's real guard, ordinary new Posts get their article and a guarded name keeps today's document", async () => {
  await loadArticleFirstRenderer();
  const guard = JSON.parse(readFileSync(new URL("../public-reading-deploy/.generated/article-first-guard.json", import.meta.url), "utf8"));
  const post = sitePost(), path = "/post/native-post";
  assert.equal((await serve(path, { rows: [post], proven: {}, guard })).headers.get("x-sod-article-first"), "served-new");
  const guarded = { ...post, content: post.content + "<p><del>1819</del> 1820</p>" };
  assert.ok(guard.tags.includes("del"), "the fixture relies on <del> being guarded in this build");
  assert.equal((await serve(path, { rows: [guarded], proven: {}, guard })).headers.get("x-sod-article-first"), "new-guarded");
});

test("a site Post's image copies are asked for once after the answer (ready for the next readers); never an imported Post's, never twice", async () => {
  await loadArticleFirstRenderer(); _resetWarmedForTests();
  const asked = [];
  const warm = async (url, init) => { asked.push({ url, accept: init?.headers?.accept }); return new Response(new Uint8Array(4)); };
  const post = sitePost();
  const out = withArticleFirst2029(TEMPLATE, { path: "/post/native-post", status: 200, post, proven: {}, guard: {}, warm });
  assert.equal(out.state, "served-new");
  await new Promise(done => setTimeout(done, 20));
  const copies = postImageCopiesOf2029(out.html);
  assert.ok(copies.length >= 1 && copies.every(url => url.includes("/storage/v1/render/image/public/")), JSON.stringify(copies));
  assert.deepEqual(asked.map(item => item.url).sort(), copies.slice(0, 16).sort(), "every copy the article offers, as a browser asks for it");
  assert.ok(asked.every(item => /image\/avif,image\/webp/.test(item.accept)));
  withArticleFirst2029(TEMPLATE, { path: "/post/native-post", status: 200, post, proven: {}, guard: {}, warm });
  await new Promise(done => setTimeout(done, 20));
  assert.equal(asked.length, copies.slice(0, 16).length, "once per instance");
  const imported = withArticleFirst2029(TEMPLATE, { path: PATH, status: 200, post: row(), proven: provenFor(row()), warm: async () => { throw new Error("an imported Post is not warmed here"); } });
  assert.equal(imported.state, "served");
  _resetWarmedForTests();
  const failing = withArticleFirst2029(TEMPLATE, { path: "/post/native-post", status: 200, post, proven: {}, guard: {}, warm: async () => { throw new Error("synthetic outage"); } });
  assert.equal(failing.state, "served-new", "a failed warm-up never changes the answer");
  await new Promise(done => setTimeout(done, 20));
});

test("a render failure or a server DOM that cannot load leaves today's document", async () => {
  _resetArticleFirstForTests();
  await assert.rejects(loadArticleFirstRenderer({ importDom: async () => { throw new Error("synthetic: no jsdom"); } }));
  const post = row();
  const still = withArticleFirst2029(TEMPLATE, { path: PATH, status: 200, post, proven: provenFor(post), load: () => Promise.reject(new Error("synthetic")) });
  assert.equal(still.state, "warming"); assert.equal(still.html, PLAIN);
  await loadArticleFirstRenderer();
  const broken = withArticleFirst2029(TEMPLATE, { path: PATH, status: 200, post: { ...post, get content() { throw new Error("synthetic render failure"); } }, proven: new Proxy({}, { get: () => undefined }) });
  assert.equal(broken.html, PLAIN);
  const noTemplate = withArticleFirst2029(TEMPLATE.replace(/<template id="sod29-article-first-css">[\s\S]*?<\/template>/, ""), { path: PATH, status: 200, post, proven: provenFor(post) });
  assert.equal(noTemplate.state, "off", "a build without the template (a stale proof) serves no article and loads nothing");
  assert.equal(noTemplate.html, TEMPLATE.replace(/<template id="sod29-article-first-css">[\s\S]*?<\/template>/, ""));
});

test("a cold instance hands the load of the server DOM to the platform's waitUntil, so it can finish after the answer", async () => {
  _resetArticleFirstForTests();
  const kept = [];
  const key = Symbol.for("@vercel/request-context");
  globalThis[key] = { get: () => ({ waitUntil: promise => kept.push(promise) }) };
  try {
    const post = row();
    const cold = withArticleFirst2029(TEMPLATE, { path: PATH, status: 200, post, proven: provenFor(post) });
    assert.equal(cold.state, "warming"); assert.equal(cold.html, PLAIN);
    assert.equal(kept.length, 1, "the load was handed to waitUntil");
    await kept[0];
    assert.equal(withArticleFirst2029(TEMPLATE, { path: PATH, status: 200, post, proven: provenFor(post) }).state, "served", "the kept load finished");
  } finally { delete globalThis[key]; }
});

test("the proof is bound to the post's voice as well as its source", async () => {
  await loadArticleFirstRenderer();
  const post = row(); const real = postArticleProofKey2029(post);
  const otherVoice = real.replace(/:[^:]+$/, real.endsWith(":original") ? ":unspecified" : ":original");
  assert.equal(withArticleFirst2029(TEMPLATE, { path: PATH, status: 200, post, proven: { [String(post.id)]: real } }).state, "served");
  assert.equal(withArticleFirst2029(TEMPLATE, { path: PATH, status: 200, post, proven: { [String(post.id)]: otherVoice } }).state, "not-proven");
});

// The real widths of the originals (16.11.2026): copies only where they are smaller than the original, the original the widest candidate; the
// document carries exactly this Post's widths so the page offers the same copies (documentImageFactsFor).
test("with the originals' real widths, the cover and the article offer only smaller copies and the document carries exactly their widths", async () => {
  await loadArticleFirstRenderer();
  const post = row(); const cover = post.image_url; const other = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/2020/01/not-here.jpg";
  const out = withArticleFirst2029(TEMPLATE, { path: PATH, status: 200, post, proven: provenFor(post), facts: { [cover]: [1070, 1506, 154000], [other]: [3000, 2000, 900000] } });
  assert.equal(out.state, "served");
  const { window } = new JSDOM(out.html); const doc = window.document;
  const frame = doc.getElementById("sod29-ssr-article");
  assert.deepEqual(JSON.parse(frame.dataset.ssrImageFacts), { [cover]: 1070 }, "only this Post's own originals, width only");
  const widths = set => set.split(", ").map(entry => entry.split(" ")[1]);
  const coverImage = doc.querySelector("[data-ssr-cover] img");
  assert.deepEqual(widths(coverImage.getAttribute("srcset")), ["480w", "768w", "1070w"]);
  // the royal gate takes the cover's own shape (1070 × 1506) and asks for a copy of the width it is really drawn at
  assert.equal(coverImage.getAttribute("sizes"), "(max-width: 760px) min(calc(74vw - 32px), 158px), 256px");
  assert.equal(doc.querySelector(".sod29-reading-hero-grid").getAttribute("style"), "--gate-ratio: 0.71; --gate-natural: 1070px; --gate-lines: 1; --gate-under: 1.76; --gate-lines-s: 1; --gate-under-s: 1.76;");
  assert.equal(frame.dataset.ssrCoverSize, "1070x1506", "the page draws the same window (postArticleAdoption2029 documentCoverSizeFor)");
  assert.equal(coverImage.getAttribute("srcset").split(", ").at(-1), `${cover} 1070w`, "the widest candidate is the original itself");
  const body = doc.querySelector('[data-ssr-body] img');
  assert.deepEqual(widths(body.getAttribute("srcset")), ["480w", "768w", "1070w"]);
  assert.match(body.getAttribute("sizes"), /100vw - 68px/);
  // the page adopts it: its own pipeline with the widths the document carries gives exactly the same article (and without them it would not)
  globalThis.document = window.document;
  try {
    const pageFacts = JSON.parse(frame.dataset.ssrImageFacts);
    assert.equal(documentArticleBodyMatches(doc.querySelector('[data-ssr-body]'), postArticleSourceHtmlFromRow2029(post, { facts: pageFacts })), true);
    assert.equal(documentArticleBodyMatches(doc.querySelector('[data-ssr-body]'), postArticleSourceHtmlFromRow2029(post)), false);
  } finally { delete globalThis.document; }
  // without widths: as before (four copies), and no widths in the document
  const plain = withArticleFirst2029(TEMPLATE, { path: PATH, status: 200, post, proven: provenFor(post), facts: {} });
  const plainDoc = new JSDOM(plain.html).window.document;
  assert.equal(plainDoc.getElementById("sod29-ssr-article").hasAttribute("data-ssr-image-facts"), false);
  assert.deepEqual(widths(plainDoc.querySelector("[data-ssr-cover] img").getAttribute("srcset")), ["480w", "768w", "1080w", "1600w"]);
});

// ZURIEL 25.11.2026: the first document carries no in-page tab row, no symbol legend and none of the words סיווג במקור / סיווג ישן, exactly like the page.
test("the first document has no in-page tab row, no symbol legend and no classification captions", async () => {
  const source = readFileSync(new URL("../src/lib/research/postArticleDocument2029.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /sod29-surface-tabs|sod29-semantic-legend|sectionNavHtml|SEMANTIC_LEGEND/);
  assert.doesNotMatch(source, /סיווג במקור|סיווג ישן|סיווג לא במקור/);
});
