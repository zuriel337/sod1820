// One flag for each book opens and closes all of it: the reader, the server document, the sitemap, the shelf and the search. No book is known by its name.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import sitemap from "../api/sitemap.js";
import og from "../api/og.js";
import { firstWordsHtml2029 } from "../public-reading-deploy/first-words.js";
import { bookPart, bookPlace, pageDoor } from "../src/data/bookIntake.js";
import { getAllBookReaderManifests, getBookReaderManifest } from "../src/data/bookReader2029.js";
import { bookFlag } from "../src/data/bookRegistrations2029.js";
import { bookIsOpen2029, openBooks2029 } from "../src/lib/bookOpen2029.js";
import { liveLocks } from "../src/lib/liveLocks2029.js";
import { PUBLIC_READING_PROFILE_ID, publicReadingPath } from "../src/lib/publicReadingRelease2029.js";
import { fetchPublicLibraryItem2029 } from "../src/lib/research/publicLibraryContinuity2029.js";
import { siteSearchBooks } from "../src/lib/research/siteSearch2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const AHAVAT = "ahavat-torah", DAAT = "daat-tevunot", BOTH = [AHAVAT, DAAT], SITE = "https://sod1820.co.il";
const row = slug => { const book = getBookReaderManifest(slug); return { id: `row-${slug}`, type: "book", label: book.title, description: book.introduction, identity_key: `book:${slug}`, is_active: true, created_at: "2026-09-10T00:00:00Z", book_slug: slug, source_ref_prefixes: [`book:${slug}`], identity_tiers: { digital_object: { mime: "application/pdf", url: book.pdfUrl } } }; };
const flags = open => BOTH.map(slug => ({ key: bookFlag(slug), enabled: !open.includes(slug), mode: "all" }));
const STATES = [["both open", BOTH], ["only Ahavat Torah", [AHAVAT]], ["only Daat Tevunot", [DAAT]], ["both closed", []]];

// The database and the files of the books, for the server's own readers. `answer: false` = the flags do not answer.
async function served(open, run, { answer = true } = {}) {
  const real = globalThis.fetch, heads = [], table = Array.isArray(open) ? flags(open) : [];
  globalThis.fetch = async (raw, options = {}) => {
    const url = new URL(raw), of = field => url.searchParams.get(field);
    if (options.method === "HEAD") { heads.push(url.href); return new Response(null, { status: 200, headers: { "content-type": "application/pdf" } }); }
    if (url.pathname.endsWith("/site_flags")) { if (!answer) throw new Error("flags are down"); return Response.json(table.filter(item => !of("key")?.startsWith("eq.") || of("key") === `eq.${item.key}`)); }
    if (url.pathname.endsWith("/nodes")) return Response.json(BOTH.map(row).filter(item => !of("metadata->>slug") || of("metadata->>slug") === `eq.${item.book_slug}`));
    return new Response("[]", { headers: { "content-range": "*/0" } });
  };
  try { return { ...await run(), heads }; } finally { globalThis.fetch = real; }
}
const release = { publicFoundationPreview: true, publicReadingRelease: PUBLIC_READING_PROFILE_ID, publicReadingProductionArtifact: true };
const documentOf = (path, open, { search = "", ...how } = {}) => served(open, async () => {
  let status = 200, html = "", words = null;
  await og({ ...release, url: `/api/og?path=${path}`, headers: { host: "sod1820.co.il" }, query: { path, crawler: "search" }, publicReadingSearch: search, publicRequestedPath: path, publicReadingFirstWords: facts => { words = facts; } },
    { setHeader() {}, status(code) { status = code; return this; }, send(value) { html = String(value); } });
  const get = pattern => html.match(pattern)?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  return { status, html, words: words ? firstWordsHtml2029(words) : "", title: get(/<title>([^<]*)/), description: get(/name="description" content="([^"]*)/), robots: get(/name="robots" content="([^"]*)/), canonical: get(/canonical" href="([^"]*)/), image: get(/og:image" content="([^"]*)/), ld: get(/ld\+json">(.*?)<\/script>/) || "" };
}, how);
const sitemapOf = (open, how) => served(open, async () => { const res = { setHeader() {}, status() { return this; }, send(body) { this.body = body; return this; } }; await sitemap(release, res); return { locs: [...res.body.matchAll(/<loc>https:\/\/sod1820\.co\.il(\/book\/[^<]*)<\/loc>/g)].map(match => match[1]) }; }, how);
const WAITS = /^הספר בהכנה\./;

for (const [name, open] of STATES) test(`${name}: the reader, the document, the sitemap and the search give one answer`, async () => {
  const map = await sitemapOf(open), rows = flags(open);
  assert.deepEqual((await openBooks2029(async () => rows)).map(book => book.slug), getAllBookReaderManifests().map(book => book.slug).filter(slug => open.includes(slug)));
  for (const slug of BOTH) {
    const book = getBookReaderManifest(slug), is = open.includes(slug), part = slug === AHAVAT ? "bereshit" : book.chapters[2].id; let probes = 0;
    const item = await fetchPublicLibraryItem2029("books", slug, { readRows: async spec => (spec.table === "site_flags" ? rows : [row(slug)]), checkBookSource: async () => { probes += 1; return true; } });
    assert.deepEqual([item.readerState, Boolean(item.manifest), probes], is ? ["ready", true, 1] : ["preparation_closed", false, 0], slug);
    assert.equal(map.locs.includes(`/book/${slug}`), is, slug); assert.equal(map.heads.includes(book.pdfUrl), is, "the file of a closed book is not even asked for"); assert.equal(map.locs.some(path => path.startsWith(`/book/${slug}/`)), is && (slug === AHAVAT || Boolean(book.intake.parts)), "only a part that is a page of its own is listed");
    for (const path of [`/book/${slug}`, `/book/${slug}/${part}`]) {
      const page = await documentOf(path, open); assert.equal(page.status, 200, path); assert.ok(page.title.includes(book.title), page.title); assert.match(page.image, /^https:\/\/sod1820\.co\.il\//, path);
      assert.match(page.robots, is ? /^index, follow/ : /^noindex, follow/, path); assert.equal(WAITS.test(page.description), !is, path);
      if (is) { assert.match(page.words, /<h1>/, path); assert.match(page.ld, /"@type":"Book"/, path); } else assert.deepEqual([page.words, /"@type":"(?:Book|Chapter)"/.test(page.ld)], ["", false], path);
    }
    const inside = await documentOf(`/book/${slug}`, open, { search: "page=5" }); assert.match(inside.robots, is ? /^index/ : /^noindex/, `${slug}?page=5`);
    const found = (await siteSearchBooks(book.title, () => openBooks2029(async () => rows))).map(hit => hit.href); assert.deepEqual(found, is ? [`/book/${slug}`] : [], slug);
  }
});

test("a flag that does not answer leaves the registered state, and no book opens by a guess", async () => {
  const down = { answer: false }, map = await sitemapOf(null, down); assert.ok(map.locs.includes(`/book/${AHAVAT}`)); assert.ok(!map.locs.includes(`/book/${DAAT}`));
  assert.match((await documentOf(`/book/${AHAVAT}`, null, down)).robots, /^index/); assert.match((await documentOf(`/book/${DAAT}`, null, down)).robots, /^noindex/);
  for (const answer of [async () => { throw new Error("down"); }, async () => null, async () => [], async () => [{ key: "lock_book_other", enabled: false }]]) assert.deepEqual([await bookIsOpen2029(AHAVAT, answer), await bookIsOpen2029(DAAT, answer)], [true, false]);
  const item = await fetchPublicLibraryItem2029("books", DAAT, { readRows: async spec => { if (spec.table === "site_flags") throw new Error("down"); return [row(DAAT)]; }, checkBookSource: async () => assert.fail("a closed book was asked for") }); assert.equal(item.readerState, "preparation_closed");
});

test("a page reads the one live copy of the locks, and never a table of its own", async () => {
  const before = liveLocks.flags; const page = slug => fetchPublicLibraryItem2029("books", slug, { readRows: async () => [row(slug)], readFlags: undefined, checkBookSource: async () => true });
  try {
    liveLocks.flags = Object.fromEntries(flags([DAAT]).map(({ key, ...state }) => [key, state]));
    assert.deepEqual([await bookIsOpen2029(AHAVAT), await bookIsOpen2029(DAAT)], [false, true]);
    assert.equal((await page(DAAT)).readerState, "preparation_closed", "a caller that brings its own rows brings its own flags");
  } finally { liveLocks.flags = before; }
  assert.doesNotMatch(read("src/lib/bookOpen2029.js"), /\.from\(|fetch\(/);
});

test("no opening depends on the name of a book", () => {
  const entry = /function BooksEntry2029\(\) \{[\s\S]*?\n\}/.exec(read("src/App2029.jsx"))[0]; for (const book of getAllBookReaderManifests()) assert.ok(!entry.includes(book.slug), book.slug);
  for (const file of ["src/lib/bookOpen2029.js", "src/lib/research/publicLibraryContinuity2029.js", "src/lib/publicReadingRelease2029.js", "src/pages/BookReader2029Page.jsx", "src/components/books2029/royal/BookGate2029.jsx", "src/components/books2029/royal/BookDesk.jsx"]) for (const book of getAllBookReaderManifests()) assert.ok(!read(file).includes(book.slug), `${file}: ${book.slug}`);
  // The one name in the public page is which component reads the book, after its state has already answered.
  const page = read("src/pages/PublicLibraryContinuity2029Page.jsx"); assert.equal(page.split("ahavat-torah").length, 2); assert.match(page, /const OWN_READER = \{ "ahavat-torah": \{ Page: lazy\(/); assert.match(page, /if \(own && item\.readerState === "ready" && item\.manifest &&/); assert.match(page, /readingHref=\{item\.open && item\.readerState === "source_bound" && item\.manifest \?/);
});

test("every part of every book has an address, and it leads into the book at that part", async () => {
  for (const book of getAllBookReaderManifests()) for (const part of book.chapters) { assert.equal(publicReadingPath(`/book/${book.slug}/${part.id}`), "public"); assert.equal(bookPlace(book, bookPart(book, part.id).from).href, `/book/${book.slug}?page=${part.from}`); }
  assert.equal(bookPart(getBookReaderManifest(DAAT), "no-such-part"), null); assert.equal(publicReadingPath("/book/daat-tevunot/a/b"), "missing");
  const book = getBookReaderManifest(DAAT), [, , part] = book.chapters, page = await documentOf(`/book/${DAAT}/${part.id}`, BOTH);
  assert.deepEqual([page.title, page.description, page.canonical], [`${part.title} · ${book.title} · סוד 1820`, part.guide, `${SITE}/book/${DAAT}${book.intake.parts ? `/${part.id}` : ""}`]); assert.match(page.ld, new RegExp(`"url":"${SITE}/book/${DAAT}/${part.id}"`));
  for (const open of [BOTH, []]) { const unknown = await documentOf(`/book/${DAAT}/no-such-part`, open); assert.deepEqual([unknown.status, /^noindex/.test(unknown.robots), unknown.words], [404, true, ""]); }
});

test("a typed edition is said to be typed, and its file is known by its fingerprint", () => {
  const daat = getBookReaderManifest(DAAT), ahavat = getBookReaderManifest(AHAVAT);
  assert.deepEqual([daat.pdfSha256, daat.pdfBytes], ["3c0520d819875f62ace6bf5b55b5074cabbe62a5a9331ca64a1e58d2ac73935c", 344322]);
  assert.match(bookPlace(daat, 4).label, /עמוד 4 במהדורה/); assert.match(bookPlace(ahavat, 4).label, /עמוד 4 בסריקה/); assert.deepEqual([pageDoor(daat), pageDoor(ahavat)], ["לעמודי המהדורה", "לראות את הדפוס"]);
  for (const file of ["src/pages/BookEntrancePage.jsx", "src/pages/RoyalLibrary2029Page.jsx"]) assert.match(read(file), /page(?:Door|Witness)\(/, file);
  assert.match(read("src/components/books2029/royal/RoyalSource2029.jsx"), /edition\.typed \? <h2 [^\n]*במהדורה\{inPrint\}<\/h2>\s*: <h2 [^\n]*בסריקה\{inPrint\}<\/h2>/);
});
