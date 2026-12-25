// The passages of the book as sources (for journeys, a number, a search), the exact address of one row of the author's tables, and the way back to a
// station. Everything here is read from the generated public files; nothing is written.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { buildAhavatPassages, buildAhavatParts } from "../scripts/build-ahavat-parts-2029.mjs";
import { PASSAGE_KINDS, bookPassageItems, readBookPassages2029 } from "../src/lib/bookPassages2029.js";
import { cellId, tableId, tableOfHash } from "../src/lib/ahavatTables2029.js";

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const index = read("public/book-data/ahavat-torah.passages.json"), part = id => read(`public/book-data/ahavat-torah/${id}.json`);
const of = (value, limit = 1e4) => bookPassageItems(index, { value, limit });
const every = Object.keys(index.numbers).flatMap(value => of(Number(value)).items);

test("the index is the current build of the book", () => assert.ok(readFileSync(new URL("../public/book-data/ahavat-torah.passages.json", import.meta.url), "utf8") === buildAhavatPassages(buildAhavatParts()), "run node scripts/build-ahavat-parts-2029.mjs"));

test("a number leads to the exact row of the author's table", () => {
  assert.equal(of(358).items.find(item => item.kind === PASSAGE_KINDS.r[0]).href, "/book/ahavat-torah/otiot#p38-mem-13");
  assert.equal(of(776).items.find(item => item.kind === PASSAGE_KINDS.r[0]).href, "/book/ahavat-torah/megillot#p42-yod-eicha");
});

test("a reviewed finding comes first, and a number that the book does not hold returns nothing", () => {
  assert.equal(of(1820).items[0].kind, "finding");
  for (const value of [1237, 1268, 0, -5, 3.5, NaN]) assert.deepEqual(of(value), { items: [], total: 0 });
});

test("every address opens a passage, a page or a row that exists", () => {
  const known = new Map(), parts = new Set(every.filter(item => item.href.includes("#")).map(item => item.href.split(/[/#]/)[3]));
  for (const id of parts) { const data = part(id), ids = new Set();
    for (const item of data.items || []) ids.add(item.id);
    for (const page of data.pages || []) { ids.add(`p${page.page}`); for (const table of page.tables || []) { ids.add(table.id); data.columns.flatMap(group => group.rows).forEach(([key]) => ids.add(`${table.id}-${key}`)); } }
    known.set(id, ids); }
  assert.ok(every.length > 2000);
  for (const item of every) {
    assert.match(item.ref, /^book:hebrewbooks:5635#/); assert.ok(item.ref.length <= 240 && item.title && item.credit);
    if (item.kind === "finding") { assert.equal(item.href, "/book/ahavat-torah/museum"); assert.ok(item.locator.length <= 240); continue; }
    const [, id, anchor] = /^\/book\/ahavat-torah\/([a-z0-9][a-z0-9-]{0,39})#(p[0-9]{1,3}(?:-[A-Za-z0-9_-]{1,40})?)$/.exec(item.href) || [];
    assert.ok(known.get(id)?.has(anchor), item.href);
  }
});

test("the row that a number names holds that number, and a row whose print the sums correct is not offered", () => {
  const tables = Object.fromEntries(["otiot", "megillot"].map(id => { const data = part(id), keys = data.columns.flatMap(group => group.rows.map(([key]) => key)); return [id, new Map(data.pages.flatMap(page => (page.tables || []).flatMap(table => table.rows.map((row, i) => [`${table.id}-${keys[i]}`, row]))))]; }));
  let rows = 0;
  for (const value of Object.keys(index.numbers).map(Number)) for (const item of of(value).items.filter(one => one.kind === PASSAGE_KINDS.r[0])) { const [, id, anchor] = /torah\/(\w+)#(.+)$/.exec(item.href), row = tables[id].get(anchor); assert.equal(row[0], value, item.href); assert.equal(row.length, 1, item.href); rows++; }
  assert.ok(rows > 1000);
});

test("only names, numbers and addresses leave the book: no passage of its text is in the index", () => {
  const text = ["noach", "otiot"].flatMap(id => { const data = part(id); return [...(data.items || []), ...(data.pages || [])].flatMap(item => JSON.stringify(item).match(/[א-ת״׳ ]{60,}/g) || []); });
  const raw = JSON.stringify(index); assert.ok(text.length > 0); for (const run of text) assert.ok(!raw.includes(run.slice(0, 60)));
});

test("the file is read once, only when asked, and a failed read is asked again", async () => {
  let calls = 0; const fails = async () => { calls++; throw new Error("offline"); }, works = async url => { calls++; assert.equal(url, "/book-data/ahavat-torah.passages.json"); return index; };
  await assert.rejects(readBookPassages2029({ value: 358, fetchJson: fails })); const first = await readBookPassages2029({ value: 358, limit: 1, fetchJson: works });
  await readBookPassages2029({ query: "משה", fetchJson: works }); assert.equal(calls, 2); assert.equal(first.items.length, 1);
});

test("a final letter opens its own table", () => {
  const tables = [{ id: tableId(38, "מ") }, { id: tableId(38, "ם") }];
  assert.equal(tableOfHash(cellId(38, "ם", "13"), tables).id, "p38-mem-sofit"); assert.equal(tableOfHash("p38-mem-13", tables).id, "p38-mem"); assert.equal(tableOfHash("p38", tables), null);
});

test("the way back opens public journeys only", async () => {
  const { outputFiles } = await build({ entryPoints: [new URL("../src/components/books2029/royal/JourneyReturn2029.jsx", import.meta.url).pathname], bundle: true, write: false, format: "esm", platform: "node", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(process.cwd() + "/");' }, logLevel: "silent" });
  const { journeyBehind } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
  assert.deepEqual(journeyBehind({ returnTo: "/journeys/1237-demo#station-st-4", worldReturnIndex: 3, journeyReturnLabel: " \u202Eהתגלות " }), { returnTo: "/journeys/1237-demo#station-st-4", journeyReturnLabel: "התגלות", worldReturnIndex: 3 });
  assert.equal(journeyBehind({ returnTo: "/journeys/studios-of-light" }).returnTo, "/journeys/studios-of-light");
  for (const returnTo of ["/2029/me/journey", "/journeys/studio", "/journeys/studio/abc", "/journeys/studio#station-1", "https://evil.test/journeys/x", "//evil.test/journeys/x", "/journeys/../2029/me", "/journeys/%2e%2e%2fme", "/journeys/a\\b", "/journeys/x?next=1", "javascript:alert(1)", 5, undefined]) assert.equal(journeyBehind({ returnTo }), null, String(returnTo));
  assert.equal(journeyBehind(null), null);
});
