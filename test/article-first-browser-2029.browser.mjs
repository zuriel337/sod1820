// "The article first" for an imported Post (OLD_POST_ARTICLE_FIRST, ZURIEL 16.11.2026), in a real Chromium with the BUILT public-reading
// artifact and its real service worker; the document is produced by the REAL server function (withArticleFirst2029 + jsdom). Proves:
//  1. the title, credit, date and body are in the document, readable before the application runs;
//  2. the page ADOPTS the document's body nodes (the same nodes, not a second rendering): one article, one title, nothing left behind,
//     the same text, links and anchors;
//  3. the paragraph the reader is on stays where it is (within 2 px), and so does a named anchor opened by a direct link;
//  4. a document article that is not exactly the page's article is replaced in place, once (never two);
//  5. leaving the address before the page adopted it removes it; internal navigation and back show the article once.
//  6. a kept document whose Post is no longer public (the page's live read finds no public Post) loses its article; a failed read keeps it.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/article-first-browser-2029.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startFixture, dist } from "./helpers/authBrowserFixture.mjs";
import { withArticleFirst2029, loadArticleFirstRenderer } from "../public-reading-deploy/api/article-first.js";
import { postArticleProofKey2029 } from "../src/lib/research/postArticlePipeline2029.js";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the article-first acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH;
const manifest = JSON.parse(readFileSync(join(dist, ".vite/manifest.json"), "utf8"));
const POST_CHUNK = "/" + manifest["src/pages/Post2029Page.jsx"].file;
const SLUG = "%d7%a1%d7%93%d7%a8-%d7%aa%d7%a4%d7%99%d7%9c%d7%94-%d7%9c%d7%a8%d7%a4%d7%95%d7%90%d7%94";
const PATH = "/" + SLUG;
const PARAGRAPH = n => `<p>פסקה ${n}: סדר לימוד קריאה ותפילה לפני ה' יתברך שתמשך רפואה שלמה עלינו ועל כל ישראל, בזכות הצדיקים ובזכות התורה, אמן נצח סלה ועד. ${"מילים נוספות לקריאה ארוכה. ".repeat(6)}</p>`;
const ROW = { id: 192, wp_id: 29289, slug: SLUG, source: "wordpress", link: `https://sod1820.co.il${PATH}/`, title: "סדר תפילה ל- רפואה שלמה: תפילה של הצה&quot;ק",
  excerpt: "סדר תפילה מלא לרפואה שלמה.", author: "מזכה הרבים", date: "2023-05-18T17:08:31+00:00", modified: "2023-05-18T17:22:00+00:00",
  tags: ["תפילה"], categories: ["התחזקות"], image_url: "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/fixture/poster.png",
  content: ['<p><img src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/fixture/poster.png" width="750" height="500" alt=""></p>',
    ...[1, 2, 3, 4, 5, 6].map(PARAGRAPH), '<h3 style="text-align: center"><a name="_Toc10337527"></a><span style="color: #e8c840"><strong>תפילה של רבי פנחס מקוריץ</strong></span></h3>',
    ...[7, 8, 9, 10, 11, 12].map(PARAGRAPH), '<p><a href="/2029/posts">לכל הפוסטים</a></p>'].join("\n") };
const PROVEN = { [String(ROW.id)]: postArticleProofKey2029(ROW) };
const PROFILES = { phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, desktop: { viewport: { width: 1280, height: 900 } } };
const sleep = ms => new Promise(done => setTimeout(done, ms));
// The faces the article uses, loaded (document.fonts.ready waits for every pending stylesheet, so it cannot be used while they are held).
const FACES = () => Promise.all(["400 16px 'Noto Sans Hebrew'", "700 16px 'Noto Sans Hebrew'", "400 16px Rubik", "700 16px Rubik"].map(font => document.fonts.load(font, "שלום 1820 Ab")));

await loadArticleFirstRenderer();

test("streamed article reserves its header before the article node arrives, then releases on adoption", { timeout: 60000 }, async () => {
  const template = readFileSync(new URL("../public-reading-deploy/.generated/2029.html", import.meta.url), "utf8");
  const result = withArticleFirst2029(template, { path: PATH, search: "", status: 200, post: ROW, proven: PROVEN });
  assert.equal(result.state, "served");
  // Pause parsing immediately before the server article. This deterministic
  // boundary reproduces the early paint a warm decorative image can expose.
  const start = result.html.search(/<div\b[^>]*\bid="sod29-ssr-article"/);
  assert.ok(start > 0);
  const staticHtml = html => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
  try {
    for (const [width, header] of [[320, 116], [390, 122], [1440, 132]]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.route("**/*", route => route.abort()); // pure document geometry, no app or remote media
      await page.setContent(staticHtml(result.html.slice(0, start)));
      // The app root of the document itself; the first menu carries a root of its own inside its shadow tree, which locators also enter.
      const height = () => page.locator("body > #root").evaluate(el => el.getBoundingClientRect().height);
      assert.equal(await page.locator("#sod29-ssr-article").count(), 0);
      assert.equal(await height(), header, `${width}: first streamed paint reserves only the header`);
      await page.setContent(staticHtml(result.html));
      await page.evaluate(() => document.documentElement.classList.remove("sod-af-first"));
      assert.equal(await height(), header, "full CSS handover keeps the reservation while the article exists");
      await page.locator("#sod29-ssr-article").evaluate(el => el.remove());
      await page.locator("body > #root").evaluate(el => { el.innerHTML = '<main style="height:1000px">Adopted article content</main>'; });
      assert.equal(await height(), 1000, "adoption releases the app root for its normal content height");
      await page.close();
    }
  } finally { await browser.close(); }
});

async function withPage(profile, { holdPostChunk = null, holdRead = null, initScript = null, row = ROW, holdCss = null, holdCssLate = null, facts = undefined, readAnswer = null, deviceScaleFactor = PROFILES[profile].deviceScaleFactor } = {}, run) {
  const proven = { [String(row.id)]: postArticleProofKey2029(row) };
  const fixture = await startFixture({
    documentFor: ({ path, template }) => {
      if (decodeURIComponent(path).toLowerCase() !== decodeURIComponent(PATH).toLowerCase()) return null;
      const out = withArticleFirst2029(template, { path, search: "", status: 200, post: row, proven, ...(facts ? { facts } : {}) });
      assert.equal(out.state, "served", "the real server function serves the article");
      return out.html;
    },
    asset: ({ path }) => path === POST_CHUNK && holdPostChunk ? holdPostChunk.then(() => null) : null,
    supabase: async ({ url }) => {
      if (!(url.pathname === "/rest/v1/posts" && /slug|wp_id|id=/.test(url.search) && !/order=|limit=(?:[2-9]|\d\d)/.test(url.search))) return null;
      if (holdRead) await holdRead;
      return readAnswer ? readAnswer() : { body: [row] };
    },
  });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try {
    const context = await browser.newContext({ ...PROFILES[profile], deviceScaleFactor, ignoreHTTPSErrors: true, locale: "he-IL", serviceWorkers: "allow" });
    if (initScript) await context.addInitScript(initScript);
    if (process.env.AF_DEBUG) await context.addInitScript(() => {
      window.__scrollLog = [];
      const wrap = (obj, name) => { const orig = obj[name]; obj[name] = function (...args) { window.__scrollLog.push({ t: Math.round(performance.now()), name, args: JSON.stringify(args).slice(0, 80), y0: Math.round(scrollY), stack: (new Error().stack || "").split("\n").slice(2, 5).join(" | ").slice(0, 300) }); return orig.apply(this, args); }; };
      wrap(window, "scrollTo"); wrap(window, "scrollBy"); wrap(Element.prototype, "scrollIntoView"); wrap(Element.prototype, "scrollTo");
      addEventListener("scroll", () => window.__scrollLog.push({ t: Math.round(performance.now()), name: "scroll-event", y0: Math.round(scrollY) }), { passive: true });
    });
    const page = await context.newPage();
    // held in the browser before the request is sent (a request held by the server would occupy one of the browser's connections)
    // the System Frame's and the Post page's big stylesheets can be held longer than the others (holdCssLate): the parser applies the full
    // stylesheets one by one, so the document passes through states with only the first of them applied
    if (holdCss) await page.route(/\/assets\/[^/?]+\.css(?:\?|$)/, async route => {
      await (holdCssLate && /\/assets\/(?:Sod2029Shell|postReadingStyles2029)-/.test(route.request().url()) ? holdCssLate : holdCss); await route.continue(); });
    const errors = []; page.on("pageerror", error => errors.push(String(error.message)));
    await run({ page, fixture, errors });
    await context.close();
  } finally { await browser.close(); await fixture.close(); }
}
const adopted = page => page.waitForFunction(() => window.__sodArticleFirst?.result, null, { timeout: 60000 }).then(() => page.evaluate(() => window.__sodArticleFirst));
const counts = page => page.evaluate(() => ({ articles: document.querySelectorAll("article.sod29-reading-post").length, h1: document.querySelectorAll("article h1").length,
  documentArticle: !!document.getElementById("sod29-ssr-article"), sources: document.querySelectorAll(".sod29-reading-source[data-public-post-id]").length }));
const bodyText = page => page.evaluate(() => (document.querySelector('#sod29-ssr-article [data-ssr-body="true"]') || document.querySelector(".sod29-reading-source[data-public-post-id]")).textContent.replace(/\s+/g, " ").trim());

for (const profile of Object.keys(PROFILES)) {
  test(`[${profile}] the article is in the first document; the page adopts the same nodes and the reader's paragraph does not move`, { timeout: 180000 }, async () => {
    await withPage(profile, {}, async ({ page, errors }) => {
      await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "commit" });
      await page.waitForSelector('#sod29-ssr-article h1', { timeout: 20000 });
      const early = await page.evaluate(() => ({ title: document.querySelector("#sod29-ssr-article h1").textContent, byline: document.querySelector("#sod29-ssr-article .sod29-reading-byline")?.textContent || "",
        appReady: !!document.querySelector(".sod29-reading-source[data-public-post-id]") }));
      assert.match(early.title, /סדר תפילה ל- רפואה שלמה/); assert.match(early.byline, /ייחוס במקור: מזכה הרבים/); assert.equal(early.appReady, false, "readable before the page exists");
      const textBefore = await bodyText(page);
      // the reader moves to paragraph 5 and reads it at the reading line, before the page has taken over
      const before = await page.evaluate(() => {
        window.__bodyNodes = [...document.querySelector('#sod29-ssr-article [data-ssr-body="true"]').children];
        const target = window.__bodyNodes.find(node => /^פסקה 5:/.test(node.textContent.trim()));
        window.__reading = target; window.scrollBy({ top: target.getBoundingClientRect().top - 160, left: 0, behavior: "instant" });
        return Math.round(target.getBoundingClientRect().top);
      });
      const result = await adopted(page);
      assert.equal(result.result, "adopted", JSON.stringify(result));
      const after = await page.evaluate(() => ({ top: Math.round(window.__reading.getBoundingClientRect().top),
        sameNodes: window.__bodyNodes.every(node => node.isConnected && node.closest(".sod29-reading-source[data-public-post-id]")) }));
      assert.equal(after.sameNodes, true, "the page shows the document's own nodes (adopted, not rendered again)");
      if (process.env.AF_DEBUG) { await sleep(2500); console.log(JSON.stringify({ result, before, after, log: await page.evaluate(() => window.__scrollLog.filter(e => e.t > (window.__sodArticleFirst?.at || 0) - 50)), top2: await page.evaluate(() => Math.round(window.__reading.getBoundingClientRect().top)) }, null, 1)); }
      assert.ok(Math.abs(after.top - before) <= 2, `the paragraph being read stayed (${before} -> ${after.top})`);
      assert.deepEqual(await counts(page), { articles: 1, h1: 1, documentArticle: false, sources: 1 });
      assert.equal(await bodyText(page), textBefore, "the same text");
      assert.equal(await page.locator('.sod29-reading-source a[name="_Toc10337527"]').count(), 1, "anchors kept");
      assert.equal(await page.locator('.sod29-reading-source a[href="/2029/posts"]').count(), 1, "links kept");
      await sleep(1500);
      assert.deepEqual(await counts(page), { articles: 1, h1: 1, documentArticle: false, sources: 1 }, "still one article later");
      assert.deepEqual(errors, []);
    });
  });
}

// The originals' real widths (16.11.2026): the document carries this Post's widths, and the page reads them from it, so it computes exactly the
// document's article (adopted, never replaced) and its cover offers exactly the same copies, none of them the original re-encoded.
test("[phone] with the originals' real widths: the page reads them from the document, adopts the same article, and its cover offers the same copies", { timeout: 180000 }, async () => {
  const POSTER = ROW.image_url;
  await withPage("phone", { facts: { [POSTER]: [750, 500, 120000] }, deviceScaleFactor: 2.75 }, async ({ page, errors }) => {
    await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "commit" });
    await page.waitForSelector('#sod29-ssr-article h1', { timeout: 20000 });
    const ssr = await page.evaluate(() => { const frame = document.getElementById("sod29-ssr-article"), cover = frame.querySelector("[data-ssr-cover] img");
      return { facts: frame.dataset.ssrImageFacts, cover: cover?.getAttribute("srcset"), sizes: cover?.sizes, body: frame.querySelector("[data-ssr-body] img")?.getAttribute("srcset") }; });
    assert.deepEqual(JSON.parse(ssr.facts), { [POSTER]: 750 }, "only this Post's originals, width only");
    const widths = set => String(set).split(", ").map(entry => entry.split(" ")[1]);
    assert.deepEqual(widths(ssr.cover), ["480w", "750w"], "one smaller copy, then the original itself");
    assert.equal(ssr.cover.split(", ").at(-1), `${POSTER} 750w`);
    assert.match(ssr.sizes, /^\(max-width: 760px\) min\(calc\(74vw - 32px\), \d+px\), \d+px$/, "the width of the royal gate");
    assert.deepEqual(widths(ssr.body), ["480w", "750w"]);
    const result = await adopted(page);
    assert.equal(result.result, "adopted", JSON.stringify(result));
    const after = await page.evaluate(() => ({ cover: document.querySelector(".sod29-reading-cover img")?.getAttribute("srcset"), body: document.querySelector(".sod29-reading-source img")?.getAttribute("srcset") }));
    assert.equal(after.cover, ssr.cover, "the page's cover offers the document's copies");
    const cover = page.locator(".sod29-reading-cover img");
    assert.equal(await cover.getAttribute("sizes"), ssr.sizes);
    await page.waitForFunction(() => document.querySelector(".sod29-reading-cover img")?.naturalWidth > 0);
    // the gate is 346px wide here: at 2.75 pixels each a phone asks for 0.74 of it, more than the 480px copy holds, so the browser takes the original (750px) itself, and nothing larger exists
    assert.equal(await cover.evaluate(image => image.currentSrc), POSTER);
    assert.equal(after.body, ssr.body);
    assert.deepEqual(await counts(page), { articles: 1, h1: 1, documentArticle: false, sources: 1 });
    assert.deepEqual(errors, []);
  });
});

test("[phone] a direct link to a named anchor: the browser opens at it and adoption keeps it there", { timeout: 180000 }, async () => {
  // The page's code is held until the document has loaded, so the browser's own jump to the fragment (which it repeats until load) is over
  // before the page takes over; then adoption must keep the anchor where it is.
  let release; const hold = new Promise(done => { release = done; });
  await withPage("phone", { holdPostChunk: hold }, async ({ page }) => {
    await page.goto("https://sod1820.co.il" + PATH + "#_Toc10337527", { waitUntil: "load" });
    await page.waitForSelector('#sod29-ssr-article a[name="_Toc10337527"]', { state: "attached", timeout: 20000 });
    await page.evaluate(FACES);
    // the browser's jump to a fragment is smooth here (html { scroll-behavior: smooth }): wait until it has come to rest
    await page.waitForFunction(() => { const y = scrollY; window.__still = window.__still?.y === y ? { y, n: window.__still.n + 1 } : { y, n: 0 }; return window.__still.n >= 6 && y > 0; }, null, { polling: 50, timeout: 10000 });
    const before = await page.evaluate(() => { window.__anchor = document.getElementsByName("_Toc10337527")[0]; return Math.round(window.__anchor.getBoundingClientRect().top); });
    assert.ok(before >= -2 && before < 300, `the browser opened at the anchor (${before})`);
    release();
    const result = await adopted(page);
    assert.equal(result.result, "adopted"); assert.equal(result.place, "target");
    await sleep(250);
    const first = await page.evaluate(() => Math.round(window.__anchor.getBoundingClientRect().top));
    await sleep(1500);
    const after = await page.evaluate(() => ({ top: Math.round(window.__anchor.getBoundingClientRect().top), count: document.getElementsByName("_Toc10337527").length }));
    assert.equal(after.count, 1);
    if (process.env.AF_DEBUG) console.log("ANCHOR", JSON.stringify({ before, first, af: await page.evaluate(() => window.__sodArticleFirst), log: await page.evaluate(() => window.__scrollLog.filter(e => e.t > (window.__sodArticleFirst?.at || 0) - 400)) }));
    assert.ok(Math.abs(first - before) <= 2, `adoption kept the anchor (${before} -> ${first})`);
    assert.ok(Math.abs(after.top - first) <= 2, `the anchor stayed after adoption (${first} -> ${after.top})`);
  });
});

test("[phone] a document article that is not exactly the page's article is replaced in place, once", { timeout: 180000 }, async () => {
  // something in the browser (an extension, a translation tool) changes the document article before the page takes over
  const initScript = () => document.addEventListener("DOMContentLoaded", () => document.querySelector('#sod29-ssr-article [data-ssr-body="true"] p:nth-of-type(2)')?.setAttribute("data-extension", "1"));
  await withPage("phone", { initScript }, async ({ page }) => {
    await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "domcontentloaded" });
    const result = await adopted(page);
    assert.equal(result.result, "replaced"); assert.equal(result.reason, "output-differs");
    assert.deepEqual(await counts(page), { articles: 1, h1: 1, documentArticle: false, sources: 1 });
    assert.equal(await page.locator("[data-extension]").count(), 0, "the page's own article, not the changed one");
  });
});

test("[phone] leaving before the page adopted it removes the document article; internal navigation and back show the article once", { timeout: 180000 }, async () => {
  // the frame is on screen and the page is still reading its source (the read is held): the reader leaves through a frame link
  let release; const held = new Promise(done => { release = done; });
  await withPage("phone", { holdRead: held }, async ({ page }) => {
    await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "domcontentloaded" });
    const link = await page.waitForFunction(() => {
      const current = location.pathname;
      return [...document.querySelectorAll("#root a[href^='/']")].find(a => a.offsetParent && a.getAttribute("href") !== current && !a.closest("#sod29-ssr-article") && !a.closest(".sod29-opening"))?.getAttribute("href") || null;
    }, null, { timeout: 60000 }).then(handle => handle.jsonValue());
    assert.equal(await page.evaluate(() => !!document.getElementById("sod29-ssr-article")), true, "still the document article while the page reads");
    await page.evaluate(href => [...document.querySelectorAll("#root a[href^='/']")].find(a => a.getAttribute("href") === href && a.offsetParent).click(), link);
    await page.waitForFunction(href => location.pathname + location.search === href || location.pathname === new URL(href, location.origin).pathname, link, { timeout: 20000 });
    await page.waitForFunction(() => !document.getElementById("sod29-ssr-article"), null, { timeout: 10000 });
    await sleep(800);
    const root = await page.evaluate(() => Math.round(document.getElementById("root").getBoundingClientRect().height));
    assert.ok(root > 300, `the next page is not held under the opening bar (${root})`);
    release();
    await page.goBack({ waitUntil: "domcontentloaded" });
    if (process.env.AF_DEBUG) { await sleep(8000); console.log("DEBUG " + JSON.stringify(await page.evaluate(() => ({ url: location.pathname, text: document.getElementById("root")?.innerText.replace(/\s+/g, " ").slice(0, 300), srcs: document.querySelectorAll(".sod29-reading-source").length, ps: document.querySelectorAll(".sod29-reading-source p").length, ssr: !!document.getElementById("sod29-ssr-article") })))); }
    await page.waitForSelector(".sod29-reading-source[data-public-post-id] p:not([data-duplicate-cover])", { timeout: 60000 });
    await sleep(1500);
    assert.deepEqual(await counts(page), { articles: 1, h1: 1, documentArticle: false, sources: 1 });
  });
});

// Post document freshness (ZURIEL 17.11.2026): a document the CDN kept can be older than a change to its Post. The page's own live read
// decides: a Post that is no longer public (hidden or deleted after the copy was made) loses the document's article, the reader sees the
// page's own state and never the old article; only a read that failed (the database could not be asked) keeps the article the server gave.
test("[phone] the live read says the Post is no longer public (hidden or deleted after the document was kept): the document's article is withdrawn", { timeout: 180000 }, async () => {
  let release; const held = new Promise(done => { release = done; });
  await withPage("phone", { holdRead: held, readAnswer: () => ({ body: [] }) }, async ({ page, errors }) => {
    await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "domcontentloaded" });
    assert.equal(await page.evaluate(() => /פסקה 1:/.test(document.getElementById("sod29-ssr-article")?.innerText || "")), true, "the kept document carries the old article");
    release();
    const result = await adopted(page);
    assert.equal(result.result, "replaced"); assert.equal(result.reason, "not-public");
    await page.waitForFunction(() => /הפוסט לא נמצא/.test(document.getElementById("root")?.innerText || ""), null, { timeout: 20000 });
    const seen = await page.evaluate(() => ({ documentArticle: !!document.getElementById("sod29-ssr-article"), articles: document.querySelectorAll("article.sod29-reading-post").length,
      oldText: /פסקה \d+:|סדר תפילה ל- רפואה שלמה/.test(document.body.innerText), rootHeld: document.getElementById("root").getBoundingClientRect().height < 140 }));
    assert.deepEqual(seen, { documentArticle: false, articles: 0, oldText: false, rootHeld: false });
    await page.waitForFunction(() => /הפוסט לא נמצא/.test(document.title), null, { timeout: 10000 });
    assert.match(await page.evaluate(() => document.querySelector('meta[name="robots"]')?.content || ""), /noindex/, "the old title is replaced and the page is not indexed");
    await sleep(800);
    assert.equal(await page.evaluate(() => /פסקה \d+:/.test(document.body.innerText)), false, "the old article never comes back");
    assert.deepEqual(errors, []);
  });
});

test("[phone] the page's own read fails (the database cannot be asked): the reader keeps the article the server gave, below the page's own state", { timeout: 180000 }, async () => {
  await withPage("phone", { readAnswer: () => ({ status: 503, body: { message: "unavailable" } }) }, async ({ page }) => {
    await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('#sod29-ssr-article[data-ssr-standalone="true"]', { state: "attached", timeout: 60000 });
    const seen = await page.evaluate(() => ({ report: window.__sodArticleFirst?.result || null, article: /פסקה 1:/.test(document.getElementById("sod29-ssr-article").innerText),
      state: /לא הצלחתי לפתוח את הפוסט/.test(document.getElementById("root").innerText), rootHeld: document.getElementById("root").getBoundingClientRect().height < 140 }));
    assert.deepEqual(seen, { report: null, article: true, state: true, rootHeld: false });
  });
});

// Codex review / ZURIEL 16.11.2026: the same design before and after adoption, no paragraph jump. The document article sits in the page's own
// frame (postArticleFrame2029.js) with the page's own header, so every block has the page's geometry, fonts and colours BEFORE the application
// runs, in every theme; and the frame's token style is the System Frame's own.
const SNAPSHOT = () => {
  const article = document.querySelector("#sod29-ssr-article article") || document.querySelector("article.sod29-reading-post");
  const blocks = [...article.children].filter(node => !node.matches(".sod29-post-research,[data-tool-on-approach],.sod29-post-next"));
  const pick = { h1: article.querySelector("h1"), byline: article.querySelector(".sod29-reading-byline"), chips: article.querySelector(".sod29-reading-hero-copy > .k29-cats"),
    details: article.querySelector(".sod29-post-details"), source: article.querySelector(".sod29-reading-source"),
    p5: [...article.querySelectorAll(".sod29-reading-source p")].find(node => /^פסקה 5:/.test(node.textContent.trim())), h3span: article.querySelector(".sod29-reading-source h3 span"),
    link: article.querySelector('.sod29-reading-source a[href="/2029/posts"]') };
  const box = node => { const r = node.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)].join(","); };
  const style = node => { const cs = getComputedStyle(node); return [cs.fontFamily, cs.fontSize, cs.lineHeight, cs.fontWeight, cs.color, cs.backgroundColor, cs.borderTopColor, cs.padding].join("|"); };
  return { blocks: blocks.map(node => `${node.tagName}.${node.className}@${box(node)}`), elements: Object.fromEntries(Object.entries(pick).map(([key, node]) => [key, node ? `${box(node)} ${style(node)}` : null])) };
};
const CHROME = () => {
  const article = document.querySelector("#sod29-ssr-article article") || document.querySelector("article.sod29-reading-post");
  const clone = article.cloneNode(true);
  clone.querySelectorAll(".sod29-reading-layout,.sod29-post-research,[data-tool-on-approach],.sod29-post-next").forEach(node => node.remove());
  clone.querySelectorAll("[aria-disabled],[aria-controls],[data-ssr-cover]").forEach(node => { node.removeAttribute("aria-disabled"); node.removeAttribute("aria-controls"); node.removeAttribute("data-ssr-cover"); });
  clone.querySelectorAll(".sod29-gate-player").forEach(node => node.removeAttribute("inert"));   // the page keeps the player out of the tab order until it is pressed; in a document without scripts it must stay reachable
  clone.querySelectorAll(".sod29-post-details-body").forEach(node => node.replaceChildren());   // closed: its tools load when opened
  clone.querySelectorAll(".sod29-post-actions-slot").forEach(node => node.replaceChildren());      // the one action row is client-only and lazy; its box is reserved (44px) and measured in the geometry check above
  return clone.innerHTML;
};
for (const [profile, theme] of [["phone", "dark"], ["desktop", "dark"], ["phone", "light"], ["desktop", "parchment"]]) {
  test(`[${profile} · ${theme}] before the application runs, the article has the page's geometry, fonts, colours and header`, { timeout: 180000 }, async () => {
    let release; const hold = new Promise(done => { release = done; });
    let releaseEarly; const holdEarly = new Promise(done => { releaseEarly = done; });
    const initScript = `try{localStorage.setItem("sod2029:theme-preset","${theme}");localStorage.setItem("sod2029:theme-preset-seeded","1")}catch(e){}`;
    // the full stylesheets are held too: "before" is the article on the first-paint stylesheet alone, as a slow connection first shows it; then
    // the small ones arrive while the System Frame's and the page's are still on their way (a state the page itself never shows)
    await withPage(profile, { holdPostChunk: hold, holdCss: holdEarly, holdCssLate: hold, initScript }, async ({ page, errors }) => {
      await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "commit" });
      await page.waitForFunction(() => document.readyState !== "loading" || document.querySelector("#sod29-ssr-article .sod29-reading-source p:last-of-type"), null, { timeout: 20000 });
      assert.equal(await page.evaluate(() => [...document.styleSheets].some(sheet => /\/assets\/Sod2029Shell-/.test(sheet.href || ""))), false, "the full stylesheets are still on their way");
      await page.waitForSelector("#sod29-ssr-article h1");
      await page.evaluate(FACES);
      await sleep(400);
      const frame = await page.evaluate(() => { const node = document.getElementById("sod29-ssr-article"); return { theme: document.documentElement.getAttribute("data-theme-2029"), preset: node.getAttribute("data-frame-theme-preset"), style: node.getAttribute("style") }; });
      assert.equal(frame.theme, theme, "the reader's theme before the first paint"); assert.equal(frame.preset, theme);
      const before = await page.evaluate(SNAPSHOT), chromeBefore = await page.evaluate(CHROME);
      const appBefore = await page.evaluate(() => Boolean(document.querySelector(".sod29-root:not(#sod29-ssr-article)")));
      assert.equal(appBefore, false, "the application waits for its stylesheets");
      releaseEarly();
      await page.waitForFunction(() => [...document.styleSheets].some(sheet => /\/assets\/2029-[^/]+\.css$/.test(sheet.href || "")), null, { timeout: 15000 });
      await sleep(300);
      const partial = await page.evaluate(SNAPSHOT);
      assert.deepEqual(partial, before, "nothing changes while only some of the full stylesheets have arrived");
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains("sod-af-first")), true, "the first-paint rules still lead");
      release();
      const result = await adopted(page);
      assert.equal(result.result, "adopted", JSON.stringify(result));
      await sleep(600);
      const after = await page.evaluate(SNAPSHOT), chromeAfter = await page.evaluate(CHROME);
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains("sod-af-first")), false, "after every full stylesheet, the page's own cascade alone");
      const root = await page.evaluate(() => document.querySelector(".sod29-root").getAttribute("style"));
      const tokens = style => Object.fromEntries(String(style).split(";").map(part => part.trim()).filter(Boolean).map(part => [part.slice(0, part.indexOf(":")).trim(), part.slice(part.indexOf(":") + 1).trim().replace(/\s+/g, " ").replace(/["']/g, "").replace(/,\s*/g, ",")]));   // a family list is serialized with either quote
      // the palace's three roles (light, ink and gold of this theme) come on the page from the palace shell's stylesheet, and on the document from the frame's own style: the same values
      const { "--bg": light, "--fg": ink, "--gold": gold, ...own } = tokens(frame.style);
      const palace = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector(".sod29-root")); return ["--bg", "--fg", "--gold"].map(name => cs.getPropertyValue(name).trim().replace(/,\s*/g, ",")); });
      assert.deepEqual([light, ink, gold], palace, "the document's royal light is the palace shell's own");
      assert.deepEqual(own, tokens(root), "the frame's token style is the System Frame's own");
      assert.deepEqual(after.blocks, before.blocks, "every block of the article keeps its place and size");
      assert.deepEqual(after.elements, before.elements, "title, credit, chips, details, body, paragraph, emphasis and link keep their geometry, fonts and colours");
      assert.equal(chromeAfter, chromeBefore, "the page's header is the document's header (its controls become active)");
      assert.deepEqual(errors, []);
    });
  });
}

// שער המלכות (ZURIEL 23.12.2026): a Post that opens with its video has the video in the gate of its opening. The document draws the page's own gate, nothing of the video
// is asked for before the reader presses, and a press before the application runs plays the very player the page then takes over.
const VIDEO_ROW = { ...ROW, content: `<p><iframe src="https://www.youtube.com/embed/lS5G_ILn6Pk" title="הסרטון"></iframe></p>${ROW.content}` };
const videoAsked = async page => { const asked = []; await page.route(/youtube(?:-nocookie)?\.com/, route => { asked.push(route.request().url()); return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>player</title>" }); }); return asked; };
test("[phone · light] a Post that opens with its video: the document's gate is the page's gate, and nothing of the video is asked for before a press", { timeout: 180000 }, async () => {
  let release; const hold = new Promise(done => { release = done; });
  const initScript = `try{localStorage.setItem("sod2029:theme-preset","light");localStorage.setItem("sod2029:theme-preset-seeded","1")}catch(e){}`;
  await withPage("phone", { row: VIDEO_ROW, holdPostChunk: hold, initScript }, async ({ page, errors }) => {
    const asked = await videoAsked(page);
    await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "commit" });
    await page.waitForSelector("#sod29-ssr-article .sod29-gate-play");
    await page.evaluate(FACES); await sleep(400);
    const before = await page.evaluate(SNAPSHOT), chromeBefore = await page.evaluate(CHROME);
    release();
    const result = await adopted(page); assert.equal(result.result, "adopted", JSON.stringify(result));
    await sleep(600);
    const after = await page.evaluate(SNAPSHOT);
    assert.deepEqual(after.blocks, before.blocks); assert.deepEqual(after.elements, before.elements);
    assert.equal(await page.evaluate(CHROME), chromeBefore, "the same gate, poster, play control and player");
    assert.equal(await page.locator(".sod29-reading-cover .sod29-gate-player iframe").count(), 1); assert.equal(await page.locator(".sod29-reading-source iframe").count(), 0, "the video is shown once, in the gate");
    assert.deepEqual(asked, []); assert.deepEqual(errors, []);
  });
});
test("[phone] the video pressed before the application runs plays at once, and the page takes over the same player, still playing", { timeout: 180000 }, async () => {
  let release; const hold = new Promise(done => { release = done; });
  await withPage("phone", { row: VIDEO_ROW, holdPostChunk: hold }, async ({ page, errors }) => {
    const asked = await videoAsked(page);
    await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "commit" });
    await page.waitForSelector("#sod29-ssr-article .sod29-gate-play"); await page.waitForFunction(() => document.querySelector("script[data-sod-article-first-gate]"));
    await page.locator("#sod29-ssr-article .sod29-gate-play").click();
    const seen = () => page.evaluate(() => { const gate = document.querySelector(".sod29-reading-cover"), player = gate.querySelector("iframe"), box = gate.getBoundingClientRect(); window.__player ??= player;
      return { playing: gate.dataset.playing, src: player.getAttribute("src"), inert: Boolean(player.closest("[inert]")), same: window.__player === player, players: document.querySelectorAll(".sod29-gate-player iframe").length, box: [Math.round(box.width), Math.round(box.height)] }; });
    const first = await seen();
    assert.deepEqual({ ...first, box: null }, { playing: "true", src: "https://www.youtube.com/embed/lS5G_ILn6Pk?autoplay=1", inert: false, same: true, players: 1, box: null });
    for (let tries = 0; tries < 200 && !asked.length; tries += 1) await sleep(25); // the browser sends the request a moment after the press
    assert.equal(asked.length, 1, "asked for once");
    release();
    const result = await adopted(page); assert.equal(result.result, "adopted", JSON.stringify(result));
    await sleep(600);
    assert.deepEqual(await seen(), first, "the same player in the page's gate, with the video's own shape");
    assert.equal(asked.length, 1, "and not again when the page takes the player over");
    assert.deepEqual(errors, []);
  });
});

// Historical colours (ZURIEL 16.11.2026): yellow and white from the old site, black panels, a yellow highlight, black text, a gold long heading,
// an old <font> colour, Hebrew with vowel marks and digits. In dark, light and parchment, before the application runs and after adoption: every
// authored colour reads on what is really behind it (4.5:1; 3:1 for large text), the colours are the same before and after, and yellow keeps a
// visible highlighter where its colour had to change.
const COLOR_ROW = { ...ROW, content: [
  '<p><span style="color: #ffff00;"><strong>הדגשה צהובה עם ניקוד: בְּרֵאשִׁית בָּרָא 1820</strong></span></p>',
  '<p><span style="color: #ffffff;">טקסט לבן מהאתר הישן</span> ו<a href="/2029/posts" style="color:#ffff00">קישור צהוב</a></p>',
  '<div style="background-color:#000000;padding:12px"><p>פסקה על רקע שחור משלה <span style="color:#ffff00">צהוב בפאנל</span> <a href="/world">קישור בפאנל</a></p></div>',
  '<p><span style="background-color:#ffff00">מרקר צהוב בלי צבע משלו</span></p>',
  '<p style="color:#000000">טקסט שחור מהאתר הישן</p>',
  '<h2 style="color:#e8c840">כותרת ארוכה מאוד בצבע זהב שעוברת שתי שורות לפחות בטלפון, עם המספר 5786</h2>',
  '<p><font color="#0000ff">כחול ישן</font> <span style="color:#ff0000">אדום</span></p>',
].join("\n") };
const COLOR_READOUT = () => {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1; const g = canvas.getContext("2d", { willReadFrequently: true });
  const rgba = value => { g.clearRect(0, 0, 1, 1); g.fillStyle = "#000"; g.fillStyle = value; g.fillRect(0, 0, 1, 1); const [r, gg, b, a] = g.getImageData(0, 0, 1, 1).data; return { r, g: gg, b, a: a / 255 }; };
  const over = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 });
  const lum = ({ r, g, b }) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const behind = node => { const layers = []; for (let el = node; el; el = el.parentElement) layers.push(rgba(getComputedStyle(el).backgroundColor)); return layers.reverse().reduce((acc, layer) => over(layer, acc), { r: 255, g: 255, b: 255, a: 1 }); };
  const body = document.querySelector('#sod29-ssr-article [data-ssr-body="true"]') || document.querySelector(".sod29-reading-source[data-public-post-id]");
  const items = [...body.querySelectorAll("span,strong,a,p,h2,font")].filter(node => [...node.childNodes].some(child => child.nodeType === 3 && child.nodeValue.trim()));
  return items.map(node => { const cs = getComputedStyle(node), size = parseFloat(cs.fontSize), large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
    return { text: [...node.childNodes].filter(child => child.nodeType === 3).map(child => child.nodeValue).join("").trim().slice(0, 24), color: cs.color, ratio: Math.round(ratio(rgba(cs.color), behind(node)) * 100) / 100,
      need: large ? 3 : 4.5, marker: /gradient/.test(cs.backgroundImage), tone: node.getAttribute("data-legacy-tone") }; });
};
for (const theme of ["dark", "light", "parchment"]) {
  test(`[phone · ${theme}] historical colours read before and after adoption, and keep their meaning`, { timeout: 180000 }, async () => {
    let release; const hold = new Promise(done => { release = done; });
    const initScript = `try{localStorage.setItem("sod2029:theme-preset","${theme}");localStorage.setItem("sod2029:theme-preset-seeded","1")}catch(e){}`;
    await withPage("phone", { holdPostChunk: hold, holdCss: hold, initScript, row: COLOR_ROW }, async ({ page }) => {
      await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "commit" });
      await page.waitForSelector("#sod29-ssr-article .sod29-reading-source p:last-of-type", { state: "attached" });
      await page.evaluate(FACES);
      const before = await page.evaluate(COLOR_READOUT);
      release();
      assert.equal((await adopted(page)).result, "adopted");
      await sleep(400);
      const after = await page.evaluate(COLOR_READOUT);
      assert.deepEqual(after.map(item => [item.text, item.color]), before.map(item => [item.text, item.color]), "the same colours before and after adoption");
      if (process.env.AF_DEBUG) console.log(theme, JSON.stringify(after));
      for (const item of after) assert.ok(item.ratio >= item.need, `${theme}: "${item.text}" ${item.color} reads ${item.ratio}:1 (needs ${item.need})`);
      const yellow = after.find(item => item.text.startsWith("הדגשה צהובה")) || after.find(item => item.tone === "yellow");
      if (theme !== "dark") assert.ok(after.some(item => item.tone === "yellow" && item.marker), "yellow keeps a visible highlighter where its colour changed");
      else assert.ok(yellow, "the yellow emphasis is there");
    });
  });
}

// Codex review (16.11.2026): reading without JavaScript, direction, headings and landmarks, keyboard. The document alone (no script runs) is a
// readable article in the page's frame: one main landmark with one article whose first heading is the Post's title, right-to-left, links that
// take the keyboard, nothing hidden behind the application's hold.
test("[phone] without JavaScript: the document alone is the readable article, right-to-left, one main, the title first, links by keyboard", { timeout: 180000 }, async () => {
  const fixture = await startFixture({
    documentFor: ({ path, template }) => decodeURIComponent(path).toLowerCase() === decodeURIComponent(PATH).toLowerCase()
      ? withArticleFirst2029(template, { path, search: "", status: 200, post: ROW, proven: { [String(ROW.id)]: postArticleProofKey2029(ROW) } }).html : null,
    supabase: async () => ({ body: [ROW] }),
  });
  const browser = await pw.chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv });
  try {
    const context = await browser.newContext({ ...PROFILES.phone, ignoreHTTPSErrors: true, locale: "he-IL", javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "load" });
    const state = await page.evaluate(() => {
      const article = document.querySelector("#sod29-ssr-article article"), h1 = article?.querySelector("h1");
      const visible = node => { const r = node.getBoundingClientRect(), cs = getComputedStyle(node); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; };
      return { mains: document.querySelectorAll("main").length, articles: document.querySelectorAll("article").length,
        firstHeading: document.querySelector("main h1, main h2, main h3")?.textContent || "", title: h1?.textContent || "", titleVisible: !!h1 && visible(h1),
        direction: getComputedStyle(article.querySelector(".sod29-reading-source p")).direction, bodyText: article.querySelector(".sod29-reading-source").textContent.length,
        paragraphsVisible: [...article.querySelectorAll(".sod29-reading-source p")].filter(visible).length, root: document.getElementById("root").getBoundingClientRect().height,
        theme: document.documentElement.getAttribute("data-theme-2029"), panel: getComputedStyle(article.querySelector(".sod29-reading-source")).backgroundColor };
    });
    assert.equal(state.mains, 1, "one main landmark"); assert.equal(state.articles, 1, "one article");
    assert.equal(state.firstHeading, state.title, "the first heading of the main landmark is the Post's title");
    assert.ok(state.titleVisible && state.paragraphsVisible >= 12, JSON.stringify(state));
    assert.equal(state.direction, "rtl");
    assert.ok(state.root <= 132, "the application's hold leaves only the opening bar above the article");
    assert.notEqual(state.panel, "rgba(0, 0, 0, 0)", "the reading surface has its own colour (the frame's default tokens)");
    // the keyboard reaches the article's own links in reading order
    let reached = false;
    for (let step = 0; step < 40 && !reached; step += 1) { await page.keyboard.press("Tab"); reached = await page.evaluate(() => document.activeElement?.getAttribute("href") === "/2029/posts"); }
    assert.ok(reached, "the article's link takes the keyboard");
    await context.close();
  } finally { await browser.close(); await fixture.close(); }
});

// Frame by frame (the lab showed one painted frame 48 px off when the correction was measured inside the adoption, before the System Frame had
// finished its own update): no frame around adoption shows the title, or the paragraph being read, anywhere else.
for (const scrolled of [false, true]) {
  test(`[phone] no frame around adoption shows the reader's place moved (${scrolled ? "reading paragraph 5" : "at the title"})`, { timeout: 180000 }, async () => {
    let release; const hold = new Promise(done => { release = done; });
    await withPage("phone", { holdPostChunk: hold }, async ({ page }) => {
      await page.goto("https://sod1820.co.il" + PATH, { waitUntil: "load" });
      await page.waitForSelector("#sod29-ssr-article h1"); await page.evaluate(FACES); await sleep(300);
      await page.evaluate(scrolled => {
        const pick = () => scrolled ? [...document.querySelectorAll(".sod29-reading-source p")].find(node => /^פסקה 5:/.test(node.textContent.trim())) : (document.querySelector("#sod29-ssr-article h1") || document.querySelector("article.sod29-reading-post h1"));
        if (scrolled) window.scrollBy({ top: pick().getBoundingClientRect().top - 160, left: 0, behavior: "instant" });
        window.__frames = []; const tick = () => { const node = pick(); window.__frames.push(node ? Math.round(node.getBoundingClientRect().top) : null); if (!window.__stopFrames) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      }, scrolled);
      await sleep(300);
      release();
      assert.equal((await adopted(page)).result, "adopted");
      await sleep(800);
      const frames = await page.evaluate(() => { window.__stopFrames = true; return window.__frames; });
      const first = frames[0];
      assert.ok(frames.length > 20, "frames were recorded");
      assert.ok(frames.every(top => top !== null && Math.abs(top - first) <= 2), `every frame keeps the place (${[...new Set(frames)].join(", ")})`);
    });
  });
}
