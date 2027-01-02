// One page of a large scan without its whole file: only the bytes that the open page needs are read from the public source, which stays exactly as it is.
// A small file is still read whole and checked by its fingerprint (bookPdfSource2029.js). Here the size that the source reports is checked on every answer,
// and the reader checks the number of pages. `pdfMapUrl` is for a file whose page list is scattered over all of it: the list alone, taken once from the
// checked file (scripts/build-book-pdf-map.mjs), so that finding a page asks nothing of the source.
import { fetchBookFile } from "../../lib/bookFile2029.js";
export const WHOLE_FILE = 3_000_000, STEP = 512, BLOCK = 65_536;
// Above this many points pdf.js leaves the picture of a page white, without an error. Every book names its largest one (`largestImage`).
export const LARGEST_IMAGE = 24_000_000;
export const readByRange = manifest => Number.isSafeInteger(manifest.pdfBytes) && manifest.pdfBytes > WHOLE_FILE;

const bytesOf = text => Uint8Array.from(atob(text), letter => letter.charCodeAt(0));
export async function readPdfMap(manifest, { signal } = {}) {
  if (!manifest.pdfMapUrl) return [];
  const answer = await fetchBookFile(manifest.pdfMapUrl, { signal }); if (!answer.ok) throw new Error("book_pdf_map");
  const map = await answer.json(); if (map.sha256 !== manifest.pdfSha256 || map.bytes !== manifest.pdfBytes) throw new Error("book_pdf_witness_mismatch");
  return map.runs.map(([start, text]) => ({ start, bytes: bytesOf(text) }));
}

/** Reads any stretch of the file; the same block is never asked twice while the book is open. */
export function rangeSource(manifest, runs = [], { signal, get = fetch } = {}) {
  const { pdfUrl: url, pdfBytes: total } = manifest, blocks = new Map();
  if (!/^https:\/\//.test(url) || !Number.isSafeInteger(total) || total < 1) throw new Error("book_pdf_manifest");
  const ask = async (first, last) => {
    const from = first * BLOCK, to = Math.min(total, (last + 1) * BLOCK), answer = await get(url, { credentials: "omit", signal, headers: { Range: `bytes=${from}-${to - 1}` } });
    if (answer.status !== 206) { await answer.body?.cancel().catch(() => {}); throw new Error(answer.status === 200 ? "book_pdf_no_range" : "book_pdf_response"); }
    const said = answer.headers.get("content-range"); if (said && said !== `bytes ${from}-${to - 1}/${total}`) throw new Error("book_pdf_size");
    const bytes = new Uint8Array(await answer.arrayBuffer()); if (bytes.length !== to - from) throw new Error("book_pdf_size");
    return bytes;
  };
  return async (begin, end) => {
    const run = runs.find(item => begin >= item.start && end <= item.start + item.bytes.length); if (run) return run.bytes.slice(begin - run.start, end - run.start);
    const first = Math.floor(begin / BLOCK), last = Math.floor((end - 1) / BLOCK);
    // Neighbouring blocks that are missing travel in one request.
    for (let k = first; k <= last; k++) if (!blocks.has(k)) { let to = k; while (to < last && !blocks.has(to + 1)) to++; const start = k, whole = ask(k, to);
      for (let i = start; i <= to; i++) { const part = whole.then(bytes => bytes.subarray((i - start) * BLOCK, (i - start + 1) * BLOCK)); part.catch(() => blocks.delete(i)); blocks.set(i, part); } k = to; }
    const out = new Uint8Array(end - begin);
    for (let k = first; k <= last; k++) { const block = await blocks.get(k), at = k * BLOCK, from = Math.max(begin, at), to = Math.min(end, at + block.length); out.set(block.subarray(from - at, to - at), from - begin); }
    return out;
  };
}
