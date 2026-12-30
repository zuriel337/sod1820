// The files of a book leave with the site only when the book was approved (ZURIEL 30.12.2026, work_log 1bd5af3b). The approval is the record that is already
// there; the build, the server and the page ask the same function. The approvals of the test are simulated, so it stays true when a real one is recorded.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { recordApprovals } from "./helpers/bookApprovals337.mjs";

recordApprovals({ "ahavat-torah": true, "daat-tevunot": true, "sefer-yetzirah": false, "sefer-habahir": false });
const { getAllBookReaderManifests } = await import("../src/data/bookReader2029.js");
const { bookOfFile, isPublicBookFile } = await import("../src/data/bookFiles2029.js");
const { allowedBookFileQuery, closeBookFiles, createBookFileHandler } = await import("../public-reading-deploy/book-files.js");
const { publicReadingAdminApi } = await import("../public-reading-deploy/read-only-api.js");
const { verifyReadingAdmin } = await import("../public-reading-deploy/admin-request.js");
const { fetchBookFile } = await import("../src/lib/bookFile2029.js");
const { supabase } = await import("../src/lib/supabase.js");

const root = fileURLToPath(new URL("../", import.meta.url)), files = readdirSync(`${root}public/book-data`, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name).slice(`${root}public/book-data/`.length));
const open = ["ahavat-torah", "daat-tevunot"];

test("every file of the library belongs to a known book or to the library itself, and a file of nothing known is refused", () => {
  const books = new Set(files.map(bookOfFile)); assert.deepEqual([...books].filter(Boolean).sort(), getAllBookReaderManifests().map(book => book.slug).sort(), "every registered book has files, and no other book does"); assert.ok(books.has(null), "the shared files");
  for (const name of ["unknown-book.page-text.json", "daat-tevunotx.json", "../secret.json"]) assert.throws(() => bookOfFile(name), /book_file_without_a_book/, name);
  for (const name of files) { const slug = bookOfFile(name); assert.equal(isPublicBookFile(name), !slug || open.includes(slug), name); }
});

const dir = mkdtempSync(join(tmpdir(), "books-")), output = join(dir, "dist"), closed = join(dir, "closed-books");
for (const name of files) { const to = join(output, "book-data", name); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, readFileSync(`${root}public/book-data/${name}`)); }
const kept = await closeBookFiles(output, closed);

test("the build takes the files of every book without an approval out of the public output, and leaves every other file as it is", () => {
  assert.ok(kept.length > 20); for (const slug of ["sefer-yetzirah", "sefer-habahir", "sefer-raziel-hamalach", "sefer-hapliah", "maamar-esther", "bentov-brief-tour-higher-consciousness"]) assert.ok(kept.includes(`${slug}.page-text.json`), slug);
  for (const name of files) {
    const out = existsSync(join(output, "book-data", name)), hidden = existsSync(join(closed, name)); assert.equal(out, isPublicBookFile(name), name); assert.equal(hidden, !out, name);
    assert.deepEqual(readFileSync(out ? join(output, "book-data", name) : join(closed, name)), readFileSync(`${root}public/book-data/${name}`), name);
  }
});

const user = { id: "11111111-1111-4111-8111-111111111111", is_anonymous: false }, jwt = `${"a".repeat(12)}.${btoa(JSON.stringify({ role: "authenticated", sub: user.id })).replace(/=/g, "")}.${"b".repeat(12)}`;
const door = role => publicReadingAdminApi(createBookFileHandler(pathToFileURL(`${closed}/`)), { authorized: () => true, originOf: () => "https://sod1820.co.il", allowQuery: allowedBookFileQuery,
  verify: input => verifyReadingAdmin({ ...input, fetchImpl: async url => Response.json(url.includes("/auth/v1/user") ? user : [{ id: user.id, role }]) }) });
async function ask(name, { role = "admin", token = jwt, method = "GET", query = `name=${encodeURIComponent(name)}` } = {}) {
  const res = { headers: {}, setHeader(key, value) { this.headers[key.toLowerCase()] = value; }, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; }, send(body) { this.body = body; return this; } };
  await door(role)({ url: `/api/book-file?${query}`, method, headers: token ? { authorization: `Bearer ${token}` } : {} }, res); return res;
}

test("only a verified admin is given a file of a closed book: not a guest, not a member, and not a token that was not signed in", async () => {
  const name = "sefer-habahir.page-text.json", given = await ask(name);
  assert.equal(given.code, 200); assert.deepEqual(given.body, readFileSync(`${root}public/book-data/${name}`)); assert.match(given.headers["cache-control"], /private, no-store/); assert.match(given.headers["x-robots-tag"], /noindex/);
  for (const how of [{ token: null }, { role: "user" }, { token: "not-a-token-of-anyone-at-all" }]) { const refused = await ask(name, how); assert.equal(refused.code, 403); assert.deepEqual(refused.body, { state: "admin_required" }); }
  assert.equal((await ask(name, { method: "POST" })).code, 405);
});

test("a request leads to a file of a closed book and to nothing else", async () => {
  for (const name of ["ahavat-torah.page-text.json", "sefer-habahir.nothing.json", "files.json"]) assert.equal((await ask(name)).code, 404, name);
  for (const query of ["name=../article-first-guard.json", "name=%2Fetc%2Fpasswd", "name=a..b", "", "name=files.json&name=files.json", "name=files.json&more=1"]) assert.equal((await ask("", { query })).code, 400, query);
});

test("the page asks for an approved book at its public address, and for a closed one only with the sign-in of the admin", async () => {
  const real = globalThis.fetch, session = supabase.auth.getSession, asked = []; globalThis.fetch = async (url, options = {}) => { asked.push([url, options.headers?.Authorization || null]); return Response.json({}); };
  try {
    supabase.auth.getSession = async () => ({ data: { session: null } });
    await fetchBookFile("/book-data/daat-tevunot.page-text.json", { released: true }); await assert.rejects(fetchBookFile("/book-data/sefer-habahir.commentary.json", { released: true }), /book_file_closed/);
    supabase.auth.getSession = async () => ({ data: { session: { access_token: jwt } } }); await fetchBookFile("/book-data/sefer-habahir.commentary.json", { released: true }); await fetchBookFile("/book-data/sefer-habahir.commentary.json");
    assert.deepEqual(asked, [["/book-data/daat-tevunot.page-text.json", null], ["/api/book-file?name=sefer-habahir.commentary.json", `Bearer ${jwt}`], ["/book-data/sefer-habahir.commentary.json", null]], "the last one is a build that is not the site");
  } finally { globalThis.fetch = real; supabase.auth.getSession = session; }
});

test("the release build closes the files, the function carries them, and no page reads a file of a book on a way of its own", () => {
  const read = path => readFileSync(`${root}${path}`, "utf8"), build = read("scripts/build-public-reading-production.mjs");
  assert.ok(build.indexOf("await closeBookFiles(output") > build.indexOf("await build({") && build.indexOf("await closeBookFiles(output") < build.indexOf("await inventory(output)"));
  assert.equal(JSON.parse(read("public-reading-deploy/vercel.json")).functions["api/book-file.js"].includeFiles, ".generated/closed-books/**");
  for (const path of ["src/components/books2029/BookSourceReader2029.jsx", "src/components/books2029/MaamarEstherInternalMap2029.jsx"]) { assert.match(read(path), /await fetchBookFile\(url/); assert.doesNotMatch(read(path), /await fetch\(url/); }
});
