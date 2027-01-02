// What the server and the reader answer about the books in one state of site_flags, for the tests of the opening. Imported after the approvals are set
// (bookApprovals337.mjs). No database and no network: the rows are made here, and every request for a file of a book is counted.
import { firstWordsHtml2029 } from "../../public-reading-deploy/first-words.js";
import og from "../../api/og.js";
import sitemap from "../../api/sitemap.js";
import { getBookReaderManifest } from "../../src/data/bookReader2029.js";
import { bookFlag } from "../../src/data/bookRegistrations2029.js";
import { PUBLIC_READING_PROFILE_ID } from "../../src/lib/publicReadingRelease2029.js";

/** `books` = the slugs that have a row in the tree and a row of flags. */
export function bookStates(books) {
  const row = slug => { const book = getBookReaderManifest(slug); return { id: `row-${slug}`, type: "book", label: book.title, description: book.introduction, identity_key: `book:${slug}`, is_active: true, created_at: "2026-09-10T00:00:00Z", book_slug: slug, source_ref_prefixes: [`book:${slug}`], identity_tiers: { digital_object: { mime: "application/pdf", url: book.pdfUrl } } }; };
  const flags = open => books.map(slug => ({ key: bookFlag(slug), enabled: !open.includes(slug), mode: "all" }));

  // The database and the files of the books, for the server's own readers. `answer: false` = the flags do not answer; `house` = the lock of all the books.
  async function served(open, run, { answer = true, house = null } = {}) {
    const real = globalThis.fetch, heads = [], files = [], table = [...(Array.isArray(open) ? flags(open) : []), ...(house === null ? [] : [{ key: "lock_books", enabled: house, mode: "all" }])];
    globalThis.fetch = async (raw, options = {}) => {
      const url = new URL(raw), of = field => url.searchParams.get(field);
      if (/\/gallery\/|\/book-data\//.test(url.pathname)) files.push(url.href);
      if (options.method === "HEAD") { heads.push(url.href); return new Response(null, { status: 200, headers: { "content-type": "application/pdf" } }); }
      if (url.pathname.endsWith("/site_flags")) { if (!answer) throw new Error("flags are down"); return Response.json(table.filter(item => !of("key")?.startsWith("eq.") || of("key") === `eq.${item.key}`)); }
      if (url.pathname.endsWith("/nodes")) return Response.json(books.map(row).filter(item => !of("metadata->>slug") || of("metadata->>slug") === `eq.${item.book_slug}`));
      return new Response("[]", { headers: { "content-range": "*/0" } });
    };
    try { return { ...await run(), heads, files }; } finally { globalThis.fetch = real; }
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
  return { row, flags, documentOf, sitemapOf };
}
