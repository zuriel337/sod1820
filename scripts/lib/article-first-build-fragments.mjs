import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { ARTICLE_FRAGMENT_MAX_BYTES, articleFragmentFile2029 } from "../../public-reading-deploy/article-first-fragments.js";
import { loadArticleFirstRenderer } from "../../public-reading-deploy/api/article-first.js";
import { postArticleFirstProven2029 } from "../../src/lib/research/postArticleFirstPolicy2029.js";
import { publicPostOnlyFilter } from "../../src/lib/research/publicPostBoundary.js";
import { publicPostHref } from "../../src/lib/publicPostUrls.js";
import { POST_DOCUMENT_SELECT } from "../../src/lib/postReaderColumns.js";

const STORAGE_BUDGET = 16 * 1024 * 1024;
const PAGE = 100;

export async function* readPublicArticleRows2029({ origin, anon, fetchImpl = globalThis.fetch }) {
  let before = null;
  while (true) {
    const search = new URLSearchParams({ select: POST_DOCUMENT_SELECT, order: "id.desc", limit: PAGE,
      or: `(${publicPostOnlyFilter()})` });
    if (before !== null) search.set("id", `lt.${before}`);
    const response = await fetchImpl(`${origin}/rest/v1/posts?${search}`, {
      headers: { apikey: anon, Authorization: `Bearer ${anon}` }, signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`article_fragment_source_${response.status}`);
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length > PAGE) throw new Error("article_fragment_source_invalid");
    yield* rows;
    if (rows.length < PAGE) return;
    const last = Number(rows.at(-1)?.id);
    if (!Number.isSafeInteger(last) || last < 1 || (before !== null && last >= before)) throw new Error("article_fragment_cursor_invalid");
    before = last;
  }
}

// Build-internal output, using the existing first-document renderer including
// its sanitization, semantic markup, images and authorship. The request still
// needs the live anonymous row to name and use one of these files.
export async function buildArticleFragments2029({ directory, rows, proven }) {
  await mkdir(directory, { recursive: true });
  const renderer = await loadArticleFirstRenderer();
  let count = 0, bytes = 0;
  for await (const row of rows) {
    if (!postArticleFirstProven2029(row, proven)) continue;
    const path = publicPostHref(row);
    if (!path) continue;
    let html;
    try { html = renderer.render(row, path); } catch { continue; }
    if (Buffer.byteLength(html) > ARTICLE_FRAGMENT_MAX_BYTES) continue;
    const compressed = gzipSync(html);
    if (bytes + compressed.length > STORAGE_BUDGET) break;
    await writeFile(join(directory, articleFragmentFile2029(row, path)), compressed);
    bytes += compressed.length;
    count++;
  }
  return { count, bytes };
}
