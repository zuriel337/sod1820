// One flag for each book opens and closes all of it: the reader, the server document, the sitemap, the shelf and the search. No book is known by its name.
// Here both books carry an approval: that of Daat Tevunot is simulated, and its real record is empty. Without one, see book-approval-337.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { recordApprovals } from "./helpers/bookApprovals337.mjs";

recordApprovals({ "daat-tevunot": true });
const { bookPart, bookPlace, pageDoor } = await import("../src/data/bookIntake.js");
const { getAllBookReaderManifests, getBookReaderManifest } = await import("../src/data/bookReader2029.js");
const { bookFlag } = await import("../src/data/bookRegistrations2029.js");
const { bookIsOpen2029, openBooks2029 } = await import("../src/lib/bookOpen2029.js");
const { liveLocks } = await import("../src/lib/liveLocks2029.js");
const { publicReadingPath } = await import("../src/lib/publicReadingRelease2029.js");
const { fetchPublicLibraryItem2029 } = await import("../src/lib/research/publicLibraryContinuity2029.js");
const { siteSearchBooks } = await import("../src/lib/research/siteSearch2029.js");
const { bookStates } = await import("./helpers/bookStates337.mjs");

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const AHAVAT = "ahavat-torah", DAAT = "daat-tevunot", BOTH = [AHAVAT, DAAT], SITE = "https://sod1820.co.il";
const STATES = [["both open", BOTH], ["only Ahavat Torah", [AHAVAT]], ["only Daat Tevunot", [DAAT]], ["both closed", []]];
const { row, flags, documentOf, sitemapOf } = bookStates(BOTH), WAITS = /^הספר בהכנה\./;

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

test("the reader of Ahavat Torah does not describe its public address, and in the control room it stays closed", () => {
  const source = read("src/pages/AhavatTorahSystem2029Page.jsx"), calls = source.match(/applySeo\(\{[^]*?\}\)/g);
  assert.equal(calls.length, 1); assert.match(source, /if \(publicReadOnly\) return;\s+applySeo\(/); assert.match(calls[0], /path: "\/2029\/control",\s+noindex: true/);
});
