// The World reader with reader-unit-locator.patch, on the very rows the SQL harness produces (reader-rows.json, compared there in check L18).
// The patch is applied to a temporary copy; the repository's reader is not touched. When the reader's writer has taken the patch, the copy is the reader itself.
// When the reader changed so that the patch no longer fits, these tests are skipped and say so: the reader has its own writer, and a skipped run proves nothing.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../..");
const READER = "src/lib/research/worldPublicFindingReader.js";
const cases = JSON.parse(readFileSync(join(here, "reader-rows.json"), "utf8"));
const current = readFileSync(join(root, READER), "utf8");
const LOCATOR = "src/lib/research/postUnitLocator2029.js";
const taken = current.includes("postUnitLocator2029");

const dir = mkdtempSync(join(tmpdir(), "reader-unit-locator-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const copy = join(dir, READER);
mkdirSync(dirname(copy), { recursive: true });
writeFileSync(join(dir, "package.json"), '{"type":"module"}');
writeFileSync(copy, current);
let stale = false;
if (!taken) {
  try { execFileSync("git", ["apply", join(here, "reader-unit-locator.patch")], { cwd: dir, stdio: "pipe", env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(dir) } }); }
  catch { stale = "the reader changed and reader-unit-locator.patch no longer fits it: renew the patch, nothing is proven for this version"; }
}
// the copy reads the repository's own modules, and the file the patch adds from beside itself
const module = path => existsSync(join(root, path)) ? join(root, path) : join(dir, path);
writeFileSync(copy, readFileSync(copy, "utf8").replace(/(from\s+|import\()"(\.{1,2}\/[^"]+)"/g, (_, lead, path) => `${lead}"${pathToFileURL(module(join(dirname(READER), path)))}"`));
const patchedReader = () => import(pathToFileURL(copy));
const patchedLocator = async () => (await import(pathToFileURL(module(LOCATOR)))).postUnitLocator2029;
const patched = { skip: stale };

function clientFor({ rows, post }) {
  const answer = table => ({ research_objects: rows, posts: post ? [post] : [], nodes: rows.map(row => ({ id: row.promoted_node_id })) })[table] || [];
  return { from(table) {
    const data = answer(table);
    const builder = {
      maybeSingle: () => Promise.resolve({ data: data.length > 1 ? data.find(row => row.id === builder.id) : data[0] || null, error: null }),
      then: (done, failed) => Promise.resolve({ data, error: null }).then(done, failed),
    };
    for (const name of ["select", "in", "contains", "like", "not", "or", "order", "limit"]) builder[name] = () => builder;
    builder.eq = (column, value) => { if (column === "id") builder.id = value; return builder; };
    return builder;
  } };
}

function browser(t) {
  const dom = new JSDOM(""), before = globalThis.document;
  globalThis.document = dom.window.document;
  t.after(() => { globalThis.document = before; dom.window.close(); });
}
const open = (reader, { row, post }) => reader.fetchWorldPublicFindingById(row.id, { publicClient: () => clientFor({ rows: [row], post }), cache: false });
const list = (reader, rows, post) => reader.fetchWorldPublicFindingsPage({ client: clientFor({ rows, post }), pageSize: 8, verifiedPostUnitsOnly: true });
const place = finding => [finding.sourceHref, finding.sourceLocatorMissing];

test("without the patch the adopted row of L1 opens the post and not its unit", { skip: taken && "the reader already has the patch" }, async t => {
  browser(t);
  assert.deepEqual(place(await open(await import(pathToFileURL(join(root, READER))), cases.l1)), ["/post/post-5130", true]);
});

test("the adopted row of L1 opens exactly its unit, and its stored address stays its identity", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const before = structuredClone(cases.l1.row);
  assert.equal(before.source_ref, "posts:5130#update:2026-12-29:כותרת");
  assert.deepEqual(place(await open(reader, cases.l1)), ["/post/post-5130?unit=l-unit#l-unit", false]);
  assert.deepEqual(cases.l1.row, before);
  const placed = { ...before, status: "canonical", promoted_node_id: "20000000-0000-0000-0000-000000000683" };
  const [listed] = (await list(reader, [placed], cases.l1.post)).rows;
  assert.deepEqual([listed.sourceHref, listed.sourceRoutePrecision, listed.sourceOccurrenceRef, listed.sourceRef],
    ["/post/post-5130?unit=l-unit#l-unit", "exact_post_unit", before.source_ref, "posts:5130"]);
});

test("two segments of one post that say the same each open their own unit", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const { first, second } = cases;
  assert.deepEqual(first.row.terms, second.row.terms);
  assert.deepEqual([place(await open(reader, first)), place(await open(reader, second))],
    [["/post/post-5132?unit=two-first#two-first", false], ["/post/post-5132?unit=two-second#two-second", false]]);
  const page = await list(reader, [first.row, second.row], first.post);
  assert.deepEqual(page.rows.map(row => [row.sourceOccurrenceRef, row.sourceHref]), [
    ["posts:5132#update:2026-12-28:ראשון", "/post/post-5132?unit=two-first#two-first"],
    ["posts:5132#two-second", "/post/post-5132?unit=two-second#two-second"]]);
});

test("a row an administrator named opens the unit of the answer, and another row of the same bare address does not", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const { row, post } = cases.decided;
  assert.deepEqual([row.source_ref, ...place(await open(reader, cases.decided))], ["posts:5134", "/post/post-5134?unit=q-unit#q-unit", false]);
  assert.deepEqual(place(await open(reader, { row: { ...row, meta: {} }, post })), ["/post/post-5134", false]);
});

test("a removed unit opens no place inside the post", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const { removed, l1 } = cases;
  assert.equal(removed.row.meta.ext.post_unit.closed.reason, "unit_removed");
  const postOnly = ["/post/post-5130", true];
  assert.deepEqual(place(await open(reader, removed)), postOnly);
  assert.deepEqual(place(await open(reader, { row: removed.row, post: l1.post })), postOnly, "closed, although an element with that id is there");
  assert.deepEqual(place(await open(reader, { row: l1.row, post: removed.post })), postOnly, "not yet closed, but the id is no longer in the post");
  assert.deepEqual((await list(reader, [removed.row], removed.post)).rows, []);
});

test("a post that is not public opens nothing", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const { row, post } = cases.private;
  await assert.rejects(open(reader, { row, post }), /public_finding_source_unavailable/);
  await assert.rejects(open(reader, { row, post: null }), /public_finding_source_unavailable/);
  await assert.rejects(open(reader, { row: cases.l1.row, post: { ...cases.l1.post, tags: post.tags } }), /public_finding_source_unavailable/, "also with an open mark");
  assert.deepEqual((await list(reader, [{ ...cases.first.row }], { ...cases.first.post, tags: post.tags })).rows, []);
});

// The function by itself: which unit a row opens at
const adopted = (ref, extra = {}) => ({ source_ref: ref, meta: { ext: { post_unit: {
  intake: "post_unit_intake_v1", unit_id: "l-unit", unit_ref: "posts:7#l-unit", adopted: true, basis: "segment_and_claims", row_ref: ref, ...extra } } } });

test("a row without a record of the intake opens at its own plain fragment only", patched, async () => {
  const locator = await patchedLocator();
  assert.equal(locator({ source_ref: "posts:7#some-unit" }), "some-unit");
  for (const ref of ["posts:7", "posts:7#", "posts:7#update:2026-12-29:כותרת", "posts:7#family:683", "posts:07#x", "posts:7,8#x", "channel_updates:7#x", null]) assert.equal(locator({ source_ref: ref }), null, String(ref));
  assert.equal(locator(null), null);
});

test("the intake's own row, a proven adoption and an administrator's answer open at the unit", patched, async () => {
  const locator = await patchedLocator();
  assert.equal(locator({ source_ref: "posts:7#l-unit", meta: { ext: { post_unit: { intake: "post_unit_intake_v1", unit_id: "l-unit", unit_ref: "posts:7#l-unit" } } } }), "l-unit");
  for (const ref of ["posts:7#update:2026-12-29:כותרת", "posts:7#l-unit-title", "posts:7#l-unit"]) assert.equal(locator(adopted(ref)), "l-unit", ref);
  assert.equal(locator(adopted("posts:7", { basis: "administrator_decision" })), "l-unit");
});

test("a closed record opens nothing, and a record that does not hold is not used", patched, async () => {
  const locator = await patchedLocator();
  assert.equal(locator(adopted("posts:7#update:2026-12-29:כותרת", { closed: { reason: "unit_removed" } })), null);
  assert.equal(locator(adopted("posts:7#l-unit", { closed: { reason: "claim_changed" } })), null);
  const ref = "posts:7#update:2026-12-29:כותרת";
  for (const [why, extra] of Object.entries({
    "no proof is named": { basis: undefined }, "an unknown proof": { basis: "same_words" }, "the row moved since": { row_ref: "posts:7#elsewhere" },
    "another post": { unit_ref: "posts:8#l-unit" }, "not a plain id": { unit_id: "a b", unit_ref: "posts:7#a b" }, "no id": { unit_id: undefined }, "another record": { intake: "other" },
    "not adopted and not its own address": { adopted: undefined },
  })) assert.equal(locator(adopted(ref, extra)), null, why);
  assert.equal(locator(adopted("posts:7#own-unit", { row_ref: "posts:7" })), "own-unit", "its own plain fragment stays");
});
