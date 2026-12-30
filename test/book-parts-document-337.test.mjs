// Every book that is read by parts: its entrance and each of its parts at their public addresses, when the book has an approval (simulated here,
// bookApprovals337.mjs) and an open flag, and when its flag is closed.
import assert from "node:assert/strict";
import test from "node:test";
import { recordApprovals } from "./helpers/bookApprovals337.mjs";

recordApprovals(Object.fromEntries(["ahavat-torah", "daat-tevunot", "sefer-yetzirah"].map(slug => [slug, true])));
const { getAllBookReaderManifests } = await import("../src/data/bookReader2029.js");
const { bookFlag } = await import("../src/data/bookRegistrations2029.js");
const { PUBLIC_READING_PROFILE_ID, publicReadingPath } = await import("../src/lib/publicReadingRelease2029.js");

// One server document for each address, read through the real metadata owner with a stand-in for the database.
const BOOK_ROW = { id: "x", type: "book", label: "אהבת תורה", description: "ספר", identity_key: "k", is_active: true, book_slug: "ahavat-torah", source_ref_prefixes: [], identity_tiers: {} };
async function documentOf(path, { search = "", rows = [BOOK_ROW], flags = [], broken = false } = {}) {
  const { default: handler } = await import("../api/og.js"), { firstWordsHtml2029 } = await import("../public-reading-deploy/first-words.js"), real = globalThis.fetch; let status = 200, html = "", words = null;
  globalThis.fetch = async url => { if (broken) throw new Error("source down"); return { ok: true, status: 200, headers: new Headers(), json: async () => (String(url).includes("/site_flags") ? flags : String(url).includes("/nodes") ? rows : []) }; };
  try {
    await handler({ url: `/api/og?path=${path}`, headers: { host: "sod1820.co.il" }, query: { path, crawler: "search" }, publicFoundationPreview: true, publicReadingRelease: PUBLIC_READING_PROFILE_ID, publicReadingProductionArtifact: true, publicReadingSearch: search, publicRequestedPath: path, publicReadingFirstWords: facts => { words = facts; } },
      { setHeader() {}, status(code) { status = code; return this; }, send(value) { html = String(value); } });
  } finally { globalThis.fetch = real; }
  const get = pattern => html.match(pattern)?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, "&"); return { status, words: words ? firstWordsHtml2029(words) : "", title: get(/<title>([^<]*)/), description: get(/name="description" content="([^"]*)/), robots: get(/name="robots" content="([^"]*)/), canonical: get(/canonical" href="([^"]*)/), image: get(/og:image" content="([^"]*)/), ld: JSON.parse(get(/ld\+json">(.*?)<\/script>/) || "null") };
}

// The rows of the tree as they stand, only the fields that the server reads.
const partsRow = (slug, label, path, ref) => ({ id: slug, type: "book", label, description: null, identity_key: `book:${slug}`, is_active: true, book_slug: slug, source_ref_prefixes: [ref], identity_tiers: { digital_object: { mime: "application/pdf", path, bucket: "gallery" } } });
test("every book that is read by parts has a server document for its entrance and for each part, and is open to search only while it is open", async () => {
  const books = getAllBookReaderManifests().filter(item => item.intake.parts); assert.ok(books.length >= 2);
  for (const item of books) {
    const rows = [partsRow(item.slug, item.title, "x.pdf", item.intake.identity)], flags = [{ key: bookFlag(item.slug), enabled: false, mode: "all" }];
    for (const path of [`/book/${item.slug}`, ...item.chapters.map(part => `/book/${item.slug}/${part.id}`)]) {
      const page = await documentOf(path, { rows, flags }), part = item.chapters.find(one => path.endsWith(`/${one.id}`));
      assert.deepEqual([page.status, page.canonical], [200, `https://sod1820.co.il${path}`], path); assert.match(page.robots, /^index, follow/, path);
      assert.ok(page.title.includes(item.title) && (!part || page.title.includes(part.title)) && page.description.length > 40 && page.image, path); assert.match(page.words, /<h1>/); assert.equal(page.ld["@graph"][0]["@type"], part ? "Chapter" : "Book");
      const closed = await documentOf(path, { rows }); assert.match(closed.robots, /^noindex/, path); assert.match(closed.description, /הספר בהכנה/); assert.equal(closed.words, "", path);
    }
    assert.equal((await documentOf(`/book/${item.slug}/nope`, { rows, flags })).status, 404);
    assert.equal((await documentOf(`/book/${item.slug}`, { rows: [], flags })).status, 404, "a book that has no record in the tree has no public page");
    const at = item.chapters.at(-1), shared = await documentOf(`/book/${item.slug}`, { rows, flags, search: `page=${at.to}` }); assert.equal(shared.canonical, `https://sod1820.co.il/book/${item.slug}/${at.id}`, "a page that was shared belongs to its part");
    assert.match((await documentOf(`/book/${item.slug}`, { broken: true })).robots, /^noindex/, "a source that is down opens nothing");
    assert.ok(item.chapters.every(part => publicReadingPath(`/book/${item.slug}/${part.id}`) === "public"), "the release knows the address of a part of every book, not of one");
  }
  assert.equal((await documentOf("/book/maamar-esther/nope")).status, 404, "a book that is not read by parts has no address under it"); assert.equal(publicReadingPath("/book/sefer-habahir/gate/deeper"), "missing");
});
