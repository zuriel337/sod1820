// The scan of every book of the library opens: the file is known by its fingerprint, no page is above the limit at which it would stay white, and a
// large file is read by the bytes of the open page.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";
import { BLOCK, LARGEST_IMAGE, rangeSource, readByRange, WHOLE_FILE } from "../src/components/books2029/bookPdfRange.js";

// A file that stands on another site is not ours to fingerprint; its page offers the link to that site.
const scans = getAllBookReaderManifests().filter(book => new URL(book.pdfUrl).hostname.endsWith(".supabase.co")), root = new URL("../", import.meta.url);
test("the file of every book in the public store is known by its fingerprint and size, so that the page can open", () => {
  assert.ok(scans.length > 3);
  for (const book of scans) { assert.match(book.pdfSha256 || "", /^[0-9a-f]{64}$/, book.slug); assert.ok(Number.isSafeInteger(book.pdfBytes) && book.pdfBytes > 0, book.slug); }
});
test("no page of a book is above the limit at which pdf.js leaves it white", () => {
  for (const book of scans) { assert.ok(Number.isInteger(book.largestImage), `${book.slug}: the largest picture is not written`); assert.ok(book.largestImage < LARGEST_IMAGE, `${book.slug}: ${book.largestImage}`); }
  assert.match(readFileSync(new URL("src/components/books2029/BookPdfPage2029.jsx", root), "utf8"), /maxImageSize: LARGEST_IMAGE\b/);
});
test("a page list that travels apart belongs to the same file", () => {
  for (const book of scans.filter(item => item.pdfMapUrl)) { const file = new URL(`public${book.pdfMapUrl}`, root); assert.ok(existsSync(file), book.slug); const map = JSON.parse(readFileSync(file, "utf8"));
    assert.deepEqual([map.sha256, map.bytes], [book.pdfSha256, book.pdfBytes]); assert.ok(readByRange(book)); assert.ok(map.runs.every(([start, bytes]) => start + Buffer.from(bytes, "base64").length <= book.pdfBytes)); }
});

const total = WHOLE_FILE + 1000, file = Uint8Array.from({ length: total }, (_, i) => (i * 31) % 251), book = { pdfUrl: "https://example.org/a.pdf", pdfBytes: total };
const server = (asked, change = {}) => async (_, { headers }) => { const [, a, b] = headers.Range.match(/bytes=(\d+)-(\d+)/).map(Number); asked.push([a, b]);
  return { status: 206, headers: new Headers({ "content-range": `bytes ${a}-${b}/${total}` }), arrayBuffer: async () => file.slice(a, b + 1).buffer, ...change }; };
test("only the stretch that is needed is asked, and never twice", async () => {
  const asked = [], read = rangeSource(book, [], { get: server(asked) });
  assert.deepEqual(await read(BLOCK - 10, BLOCK + 10), file.slice(BLOCK - 10, BLOCK + 10)); assert.deepEqual(await read(100, 900), file.slice(100, 900));
  assert.deepEqual(asked, [[0, 2 * BLOCK - 1]]);
  assert.deepEqual(await read(total - 5, total), file.slice(total - 5)); assert.equal(asked.at(-1)[1], total - 1);
});
test("what the page list holds is not asked at all", async () => { const asked = [], read = rangeSource(book, [{ start: 512, bytes: file.slice(512, 1536) }], { get: server(asked) }); assert.deepEqual(await read(600, 700), file.slice(600, 700)); assert.equal(asked.length, 0); });
test("an answer of another size, or of a source that has no ranges, is refused, and a failed stretch can be asked again", async () => {
  await assert.rejects(rangeSource(book, [], { get: server([], { headers: new Headers({ "content-range": `bytes 0-${BLOCK - 1}/77` }) }) })(0, 512), /book_pdf_size/);
  await assert.rejects(rangeSource(book, [], { get: server([], { status: 200 }) })(0, 512), /book_pdf_no_range/);
  let down = true; const good = server([]), read = rangeSource(book, [], { get: (...a) => (down ? Promise.reject(new Error("offline")) : good(...a)) });
  await assert.rejects(read(0, 512), /offline/); down = false; assert.deepEqual(await read(0, 512), file.slice(0, 512));
});
