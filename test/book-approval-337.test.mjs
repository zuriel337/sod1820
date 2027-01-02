// An open flag of a book that nobody approved opens nothing (ZURIEL 30.12.2026, work_log 980966ab, finding 5 of the review de0c05ee): the reader, the shelf,
// the server document, the sitemap, the search, the news and the reading of the source. Here every book is without an approval; the same surfaces
// with an approval, in both positions of the flag, are in book-opening-337.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { recordApprovals } from "./helpers/bookApprovals337.mjs";

const SLUGS = ["ahavat-torah", "sefer-yetzirah", "sefer-habahir", "sefer-raziel-hamalach", "sefer-hapliah", "daat-tevunot", "maamar-esther", "bentov-brief-tour-higher-consciousness"];
recordApprovals(Object.fromEntries(SLUGS.map(slug => [slug, false])));
const { getAllBookReaderManifests, getBookReaderManifest } = await import("../src/data/bookReader2029.js");
const { BOOK_REGISTRATIONS, ALL_PRODUCT_REGISTRATIONS, bookFlag, bookProductId } = await import("../src/data/bookRegistrations2029.js");
const { bookNews } = await import("../src/lib/bookNews2029.js");
const { bookIsOpen2029, openBooks2029 } = await import("../src/lib/bookOpen2029.js");
const { flagged, projectProducts } = await import("../src/lib/productLifecycle2029.js");
const { HALL_ROOMS } = await import("../src/data/hallRegistrations2029.js");
const { fetchPublicLibraryItem2029, publicLibraryMetadata2029 } = await import("../src/lib/research/publicLibraryContinuity2029.js");
const { siteSearchBooks } = await import("../src/lib/research/siteSearch2029.js");
const { bookStates } = await import("./helpers/bookStates337.mjs");
const { row, flags, documentOf, sitemapOf } = bookStates(SLUGS), OPEN = flags(SLUGS), live = Object.fromEntries(OPEN.map(({ key, ...state }) => [key, state]));

/** Lines that stand inside the book itself. None of them may reach a place that is not the open reader. */
const insideOf = slug => { const { pages } = JSON.parse(readFileSync(new URL(`../public/book-data/${slug}.page-text.json`, import.meta.url), "utf8")); return pages.slice(2).flatMap(page => page.text.split("\n")).map(line => line.trim()).filter(line => line.length > 30).slice(0, 4000); };

test("the simulation covers every book, and in it no book has an approval while every flag is open", () => {
  assert.deepEqual(getAllBookReaderManifests().map(book => book.slug).sort(), [...SLUGS].sort());
  assert.ok(BOOK_REGISTRATIONS.every(item => !item.product.approval)); assert.ok(OPEN.length === SLUGS.length && OPEN.every(item => item.enabled === false));
});

test("open flag without an approval: no book is open, on the shelf, in the guide, in the news or in the Hall", async () => {
  for (const slug of SLUGS) assert.equal(await bookIsOpen2029(slug, async () => OPEN), false, slug);
  assert.deepEqual(await openBooks2029(async () => OPEN), []); assert.deepEqual(bookNews(live), []); assert.equal(flagged(HALL_ROOMS.ahavat.availability, live).state, "closed");
  const site = projectProducts(ALL_PRODUCT_REGISTRATIONS, { flags: live }); for (const slug of SLUGS) {
    const id = bookProductId(slug), shelf = site.shelves["product:books"].find(item => item.id === id), guide = site.guide.find(item => item.id === `product:${id}`);
    assert.deepEqual([shelf.open, shelf.reachable, shelf.reading, guide.href, site.news.some(item => item.id === id), site.promo?.id === id], [false, false, "בהכנה", null, false, false], slug);
  }
});

test("open flag without an approval: the reader gets no source and no file, and its metadata says only that the book is prepared", async () => {
  for (const slug of SLUGS) {
    const item = await fetchPublicLibraryItem2029("books", slug, { readRows: async spec => (spec.table === "site_flags" ? OPEN.filter(one => one.key === bookFlag(slug)) : [row(slug)]), checkBookSource: async () => assert.fail(`the file of ${slug} was asked for`) });
    assert.deepEqual([item.readerState, item.manifest], ["preparation_closed", null], slug);
    const said = publicLibraryMetadata2029({ kind: "books", item, detail: true }); assert.deepEqual([said.noindex, /^הספר בהכנה\./.test(said.description)], [true, true], slug);
  }
});

test("open flag without an approval: the server document, the sitemap and the search carry nothing of the book", async () => {
  const map = await sitemapOf(SLUGS); assert.deepEqual([map.locs, map.heads, map.files], [[], [], []]);
  for (const slug of SLUGS) {
    const book = getBookReaderManifest(slug), inside = insideOf(slug); assert.ok(inside.length > 20, slug);
    for (const [path, search] of [[`/book/${slug}`, ""], [`/book/${slug}/${slug === "ahavat-torah" ? "bereshit" : book.chapters.at(-1).id}`, ""], [`/book/${slug}`, "page=5"]]) {
      const page = await documentOf(path, SLUGS, { search }), why = `${path}?${search}`;
      assert.deepEqual([page.status, page.robots, page.words, page.files], [200, "noindex, follow", "", []], why); assert.match(page.description, /^הספר בהכנה\./, why); assert.doesNotMatch(page.ld, /"@type":"(?:Book|Chapter)"/, why);
      assert.equal(inside.find(line => page.html.includes(line)), undefined, why);
    }
    for (const word of [book.title, book.author]) assert.deepEqual((await siteSearchBooks(word, () => openBooks2029(async () => OPEN))).filter(hit => hit.href.startsWith("/book/")), [], `${slug}: ${word}`);
  }
});
