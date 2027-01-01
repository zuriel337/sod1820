import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { transformSync } from "esbuild";
import { JSDOM } from "jsdom";
import * as seo from "../src/lib/seo.js";
import { SITE_BRAND, SITE_NAME, PUBLIC_HOME_SEO, composeSeoTitle } from "../src/lib/seo.js";
import { COMMUNITY_CHAT_SEO_DESCRIPTION, COMMUNITY_CHAT_SEO_TITLE } from "../src/lib/research/communityChatSeo2029.js";
import { communityCalculatorJsonLd } from "../src/lib/research/communityCalculatorSeo2029.js";
import { royalBookDocument2029 } from "../src/lib/royalBookDocument2029.js";
import { cardThumb } from "../src/lib/thumbResolve.js";
import { SYSTEM_BYLINE } from "../src/lib/publicIdentity.js";
import { creditFor, SYSTEM_SLUGS } from "../src/lib/community/communityHub2029.js";
import { resolveExperienceContext } from "../src/lib/experienceContext.js";
import og from "../api/og.js";

// ZURIEL 28.12.2026 (journal 4af9eb65): the full official name is "סוד 1820 כי לה׳ המלוכה", the same everywhere the site names itself.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const FULL = "סוד 1820 כי לה׳ המלוכה";

test("one full name, one short name, and the page title ends with the short one", () => {
  assert.equal(SITE_BRAND, FULL);
  assert.ok(SITE_BRAND.startsWith(SITE_NAME));
  assert.equal(composeSeoTitle("העולם"), `העולם · ${SITE_NAME}`);
  assert.ok(PUBLIC_HOME_SEO.fullTitle.startsWith(FULL));
  assert.ok(COMMUNITY_CHAT_SEO_TITLE.endsWith(FULL));
});

test("the browser, the server document and the installed app take the same name", () => {
  const seo = read("src/lib/seo.js"), og = read("api/og.js"), app = JSON.parse(read("public/site.webmanifest"));
  assert.match(seo, /"og:site_name", SITE_BRAND/);
  assert.match(og, /import \{[^}]*SITE_BRAND[^}]*SITE_NAME[^}]*\} from "\.\.\/src\/lib\/seo\.js"/, "the server has no name of its own");
  assert.match(og, /og:site_name" content="\$\{SITE_BRAND\}"/);
  assert.ok(read("src/lib/share.js").includes(`const SITE_NAME = "${SITE_NAME}";`), "sharing says the same name without importing seo.js into the first load");
  assert.equal(app.name, FULL);
  assert.equal(app.short_name, SITE_NAME);
  assert.ok(read("src/components/experience2029/Footer2029.jsx").includes(FULL));
});

test("a stored or composed title never carries the name twice, whichever way the name was written", () => {
  for (const [given, shown] of [
    ["העולם · SOD1820", "העולם · סוד 1820"],
    ["העולם · SOD1820 · סוד 1820", "העולם · סוד 1820"],
    ["שיר — סוד1820", "שיר · סוד 1820"],
    ["שיר | סוד 1820 כי לה׳ המלוכה", "שיר · סוד 1820"],
    ["שיר - סוד 1820 כי לה' המלוכה", "שיר · סוד 1820"],
    ["SOD1820", "סוד 1820"],
    ["מה חסר ב-SOD1820", "מה חסר ב-SOD1820 · סוד 1820"],
    ["הסוד של סוד 1820", "הסוד של סוד 1820 · סוד 1820"],
    ["פרק 1820", "פרק 1820 · סוד 1820"],
  ]) assert.equal(composeSeoTitle(given), shown, given);
  assert.equal(composeSeoTitle(PUBLIC_HOME_SEO.fullTitle), PUBLIC_HOME_SEO.fullTitle, "the home title opens with the name and gets no suffix");
  // The World page composes its title from the Latin identity (its own file); what the reader gets is the one short name.
  const world = resolveExperienceContext({ surface: "world" });
  assert.equal(composeSeoTitle(`העולם · ${world.brand.canonicalLatinIdentity}`), "העולם · סוד 1820");
});

function inPage(run) {
  const dom = new JSDOM("<!doctype html><html><head><title>x</title></head><body></body></html>", { url: "https://sod1820.co.il/" });
  const keep = { document: globalThis.document, window: globalThis.window };
  globalThis.document = dom.window.document; globalThis.window = dom.window;
  try { return run(dom.window.document); } finally { globalThis.document = keep.document; globalThis.window = keep.window; }
}

test("in the browser: the full titles stay whole, and structured data names the site in full", () => inPage((doc) => {
  seo.applySeo(PUBLIC_HOME_SEO); assert.equal(doc.title, PUBLIC_HOME_SEO.fullTitle);
  seo.applySeo({ fullTitle: COMMUNITY_CHAT_SEO_TITLE, title: "צ'אט הקהילה" }); assert.equal(doc.title, COMMUNITY_CHAT_SEO_TITLE);
  assert.equal(doc.querySelector('meta[property="og:site_name"]').content, FULL);
  seo.applySeo({ title: "פוסט", type: "article", path: "/post/x" });
  seo.setConvergenceJsonLd({ title: "התכנסות", path: "/topic/x" });
  seo.setEntityJsonLd({ term: "אחד", value: 13, path: "/number/13" });
  seo.setForumThreadJsonLd({ thread: { title: "דיון", body: "טקסט" }, path: "/forum/1" });
  seo.setUnifiedVideoJsonLd({ media_url: "https://x.test/v.mp4", title: "סרטון" }, "/video/1");
  seo.setResearcherJsonLd({ name: "חוקר", path: "/community/researcher/x" });
  const graphs = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((el) => JSON.parse(el.textContent));
  const found = { publisher: 0, isPartOf: 0 };
  const visit = (node, key) => {
    if (!node || typeof node !== "object") return;
    if (key === "publisher" || key === "isPartOf") { found[key]++; assert.equal(node.name, FULL, key); }
    for (const [k, v] of Object.entries(node)) visit(v, k);
  };
  graphs.forEach((graph) => visit(graph));
  assert.ok(found.publisher >= 2 && found.isPartOf >= 2, JSON.stringify(found));
  assert.doesNotMatch(JSON.stringify(graphs), /SOD1820|סוד1820/);
  assert.match(decodeURIComponent(doc.getElementById("sod-unified-video-ld").textContent), /סוד 1820 · וידאו/, "the fallback image of a video without a picture");
}));

test("other structured data and fallback cards: one name", async () => {
  const app = communityCalculatorJsonLd()["@graph"][0];
  assert.equal(app.publisher.name, FULL); assert.ok(app.name.endsWith(`· ${SITE_NAME}`));
  for (const path of ["/books", "/book/ahavat-torah"]) {
    const crumbs = (await royalBookDocument2029(path, "", "https://sod1820.co.il")).ld.find((node) => node["@type"] === "BreadcrumbList");
    assert.equal(crumbs.itemListElement[0].name, SITE_NAME, path);
  }
  const card = new URL(cardThumb("")).searchParams;
  assert.equal(card.get("w"), SITE_NAME); assert.equal(card.get("sub"), `${SITE_NAME} · סרטון`);
  assert.equal(creditFor(SYSTEM_SLUGS[0], "sod1820"), SYSTEM_BYLINE, "the site's own messages carry the one public credit");
});

// The server documents that need no data source: every fixed address, its words and its card. The network is closed.
async function documentOf(path) {
  const keep = globalThis.fetch; globalThis.fetch = async () => { throw new Error("offline"); };
  let body = "";
  try {
    const res = { status() { return this; }, setHeader() {}, send(value) { body = value; return this; }, end() { return this; } };
    await og({ query: { path }, headers: { "user-agent": "facebookexternalhit/1.1" }, method: "GET", url: path }, res);
  } finally { globalThis.fetch = keep; }
  return body;
}
test("server documents: Hebrew name in the title, the description and the card, once", async () => {
  const fixed = [...read("api/og.js").split("const STATIC = {")[1].split("\n};")[0].matchAll(/^  '(\/[^']*)': \{/gm)].map((match) => match[1]);
  assert.ok(fixed.length > 25);
  for (const path of [...fixed, "/2029/gematria", "/community/calculator?q=א&m=רגיל&v=1", "/researcher/x", "/stats", "/post/no-such-post"]) {
    const html = await documentOf(path);
    const meta = (name) => (html.match(new RegExp(`(?:name|property)="${name}" content="([^"]*)"`)) || [])[1] || "";
    assert.equal(meta("og:site_name"), FULL, path);
    const title = meta("og:title"), card = decodeURIComponent(meta("og:image").replace(/\+/g, " "));
    for (const text of [title, meta("description"), card]) assert.doesNotMatch(text, /SOD ?1820|סוד1820/, `${path}: ${text}`);
    assert.ok((title.match(/סוד 1820/g) || []).length <= 1, `${path}: ${title}`);
  }
  const home = await documentOf("/"), chat = await documentOf("/community/chat"), old = await documentOf("/2029");
  assert.ok(home.includes(`<title>${PUBLIC_HOME_SEO.fullTitle}</title>`)); assert.ok(chat.includes(`<title>${COMMUNITY_CHAT_SEO_TITLE}</title>`));
  assert.ok(chat.includes(COMMUNITY_CHAT_SEO_DESCRIPTION));
  assert.match(home, /google-site-verification/); assert.doesNotMatch(old, /google-site-verification/, "the home-only proofs stay on the home address");
  const client = read("src/pages/World2029Page.jsx").match(/description: "(העולם של [^"]*)"/)[1];
  assert.ok((await documentOf("/world")).includes(`<meta name="description" content="${client}"/>`), "the server and the browser describe the World with the same words");
});

test("places that cannot import the name write exactly the canonical one", () => {
  const frame = read("src/components/experience2029/SystemFrame2029.jsx");
  const home = `aria-label="${SITE_BRAND} · בית"`;
  for (const path of ["2029.html", "src/components/experience2029/Opening2029.jsx", "src/components/experience2029/SystemFrame2029.jsx"]) assert.ok(read(path).includes(home), path);
  assert.ok(read("scripts/lib/frameActions2029.mjs").includes(`'${SITE_BRAND} · בית'`));
  assert.equal(frame.split('aria-label="ניווט באתר"').length - 1, 2, "the side rail and the phone menu name the action; the crown names the site");
  assert.ok(frame.includes(`context?.subject?.label || "${SITE_NAME}"`));
  assert.ok(frame.includes("<span>{experience.brand.identity}</span><i>/</i>"), "the top bar's place line");
  assert.equal(resolveExperienceContext({ surface: "world" }).brand.identity, SITE_NAME);
  assert.equal(resolveExperienceContext({ surface: "world", locale: "en" }).brand.identity, "SOD1820", "the Latin identity belongs to the English context");
  for (const path of ["src/lib/thumbResolve.js", "src/lib/entryLearn2029.js", "src/components/experience2029/HomeFrame2029.jsx", "src/components/experience2029/CurationMark2029.jsx", "src/components/experience2029/DiscoveryCenter2029.jsx", "middleware-core.js"]) assert.ok(read(path).includes(SITE_NAME), path);
});

// The census: every place in shipped code that still writes the Latin or the glued name, how many times, and why. Comments are not counted.
// A new one fails here; so does a line that is no longer needed.
const KEPT = {
  "api/cardcom-start.js": [3, "payment provider: product and customer text of a charge; changed only with the payment owner"],
  "api/og.js": [3, "alternateName: the Latin name, for search engines"],
  "api/sitemap-public.js": [1, "User-Agent of an internal request"],
  "src/components/ContactGateway.jsx": [2, "stored subject of a message: the database groups ideas by this exact subject"],
  "src/lib/admin2029/decisionCentre2029.js": [2, "recognises the stored subjects above; not shown"],
  "src/components/experience2029/media/river16/Family.jsx": [1, "the English reading"],
  "src/data/daatTevunotSections2029.js": [1, "attribution of a named edition, generated from its source"],
  "src/lib/analytics.js": [4, "measurement fallback; not shown"],
  "src/lib/marketing.js": [1, "measurement fallback; not shown"],
  "src/lib/community/communityArchive.js": [1, "the name of an account, as published"],
  "src/lib/experienceCapabilities.js": [1, "developer error"],
  "src/lib/experienceContext.js": [3, "the Latin identity of the English context, and a developer error"],
  "src/lib/realtimeLazy2029.js": [1, "developer error"],
  "src/lib/storageLazy2029.js": [1, "developer error"],
  "src/lib/systemSelfModel2029.js": [1, "developer error"],
  "src/lib/tracking.js": [1, "console message"],
  "src/lib/research/discoveryCenter2029.js": [1, "key: a stored source name; the reader sees the Hebrew name"],
  "src/lib/research/timeline2029.js": [1, "key: internal source names that are not shown"],
  "src/lib/research/researchObjectPresentation.js": [2, "keys: stored source names translated for the reader"],
  "src/lib/research/gematriaCorpusCrossingW2Executor.js": [4, "runs inside a server function; changes only with its release"],
  "src/lib/research/razielGroundedSourceComposer.js": [7, "runs inside a server function; changes only with its release"],
  "src/lib/research/worldDiscoveryStream.js": [3, "the World's own reader (another writer): two query values and one creator label"],
  "src/pages/World2029Page.jsx": [1, "the World page (another writer): the automatic agent's label"],
};
const walk = (dir) => readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true }).flatMap((entry) => entry.isDirectory()
  ? /^(?:node_modules|dist|fixtures|\.generated)$/.test(entry.name) ? [] : walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]);
test("census: the Latin and the glued name remain only where there is a reason", () => {
  const OLD = /\b(?:SOD ?1820(?![_\w])|Sod1820(?!\.))|סוד1820/g;
  const code = [...walk("src"), ...walk("api"), ...walk("public-reading-deploy"), "middleware.js", "middleware-core.js"].filter((file) => /\.(?:jsx?|mjs)$/.test(file) && !/\.test\./.test(file));
  assert.ok(code.length > 1000, `${code.length} files read`);
  const seen = {};
  for (const file of code) {
    const source = read(file);
    if (source.search(OLD) < 0) continue;
    let text = transformSync(source, { loader: "jsx", jsx: "preserve", charset: "utf8", legalComments: "none", minifyWhitespace: true }).code;
    text = text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
    const count = (text.match(OLD) || []).length;
    if (count) seen[file] = count;
  }
  assert.deepEqual(seen, Object.fromEntries(Object.entries(KEPT).map(([file, [count]]) => [file, count])));
  for (const [file, [, reason]] of Object.entries(KEPT)) assert.ok(reason.length > 10, file);
  for (const file of ["2029.html", "public/site.webmanifest"]) assert.equal(read(file).replace(/<!--[\s\S]*?-->/g, "").search(OLD), -1, file);
});

test("one order of the name everywhere: never the old reversed form", () => {
  for (const path of ["src/lib/seo.js", "api/og.js", "public/site.webmanifest", "src/lib/research/communityChatSeo2029.js", "src/lib/research/communityCalculatorSeo2029.js", "src/components/NameMultiSearch.jsx"]) {
    assert.doesNotMatch(read(path).replace(/^\s*\/\/.*$/gm, ""), /כי לה['׳] המלוכה — סוד 1820|· SOD1820/, path);
  }
});
