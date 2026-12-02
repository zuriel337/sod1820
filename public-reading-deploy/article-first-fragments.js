import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { POST_DOCUMENT_COLUMNS } from "../src/lib/postReaderColumns.js";

export const ARTICLE_FRAGMENT_MAX_BYTES = 192 * 1024;
const uncompress = promisify(gunzip);

// The same anonymous row used for metadata, admission and rendering. An edited
// field, a different address or a missing row cannot reuse a build fragment.
export function articleFragmentFile2029(post, path) {
  const key = JSON.stringify([decodeURIComponent(path).toLowerCase(), ...POST_DOCUMENT_COLUMNS.map(column => post[column] ?? null)]);
  return createHash("sha256").update(key).digest("hex") + ".html.gz";
}

export async function readArticleFragment2029(file, directory = new URL("./.generated/article-first/", import.meta.url)) {
  try {
    return (await uncompress(await readFile(new URL(file, directory)), { maxOutputLength: ARTICLE_FRAGMENT_MAX_BYTES })).toString("utf8");
  } catch { return null; }
}
