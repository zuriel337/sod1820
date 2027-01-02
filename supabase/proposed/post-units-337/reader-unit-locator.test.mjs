// The World reader with reader-unit-locator.patch, on the very rows the SQL harness produces (reader-rows.json, compared there in check L18).
// The database is postgrest-stand-in.mjs: the product's own client, and an answer that applies every filter the reader asks for, so that a list and a direct
// opening are proven on the rows the database would really return. POST_UNITS_READER_PATCH runs the same tests with another version of the patch, and
// POST_UNITS_READER_ROOT with the reader files (src/) of another tree.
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
import { clientFor as database } from "./postgrest-stand-in.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(process.env.POST_UNITS_READER_ROOT || join(here, "../../.."));
const PATCH = resolve(process.env.POST_UNITS_READER_PATCH || join(here, "reader-unit-locator.patch"));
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
  try { execFileSync("git", ["apply", PATCH], { cwd: dir, stdio: "pipe", env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(dir) } }); }
  catch { stale = "the reader changed and reader-unit-locator.patch no longer fits it: renew the patch, nothing is proven for this version"; }
}
// the copy reads the repository's own modules, and the file the patch adds from beside itself
const module = path => existsSync(join(root, path)) ? join(root, path) : join(dir, path);
writeFileSync(copy, readFileSync(copy, "utf8").replace(/(from\s+|import\()"(\.{1,2}\/[^"]+)"/g, (_, lead, path) => `${lead}"${pathToFileURL(module(join(dirname(READER), path)))}"`));
const patchedReader = () => import(pathToFileURL(copy));
const patchedLocator = async () => (await import(pathToFileURL(module(LOCATOR)))).postUnitLocator2029;
const patched = { skip: stale };

// the columns the reader may ask for, as they are named in the database
const FINDING = "id,created_at,kind,statement,terms,value,relates,source,source_ref,contributor,confidence,engine_verified,engine_detail,evidence,status,privacy_scope,promoted_node_id,parent_id,meta".split(",");
const POST = "id,slug,title,excerpt,content,tags,source,link,wp_id,home_hidden,author,authors,date,modified".split(",");
const NUMBER = "20000000-0000-0000-0000-000000000683";
const clientFor = ({ rows, posts = [], nodes = rows.map(row => row.promoted_node_id).filter(Boolean).map(id => ({ id, is_active: true })) }) => database({
  research_objects: { columns: FINDING, rows: rows.map(row => Object.fromEntries(FINDING.map(name => [name, row[name]]))) }, posts: { columns: POST, rows: posts.filter(Boolean) },
  nodes: { columns: ["id", "is_active"], rows: nodes }, topic_cards_public: { columns: TOPIC, rows: [] } });
const TOPIC = "id,created_at,approved_at,slug,title,subtitle,image_ids,numbers,highlight_numbers,status,quality,meter_score,created_by,node_id".split(",");
// no request of the reader was refused, also one whose error it would have swallowed
const known = async (client, reading) => { try { return await reading; } finally { assert.deepEqual(client.refused, []); } };

function browser(t) {
  const dom = new JSDOM(""), before = globalThis.document;
  globalThis.document = dom.window.document;
  t.after(() => { globalThis.document = before; dom.window.close(); });
}
const open = (reader, { row, post }) => {
  const client = clientFor({ rows: [row], posts: [post] });
  return known(client, reader.fetchWorldPublicFindingById(row.id, { publicClient: () => client, cache: false }));
};
const list = (reader, rows, posts, { nodes, ...options } = {}) => {
  const client = clientFor({ rows, posts: [posts].flat(), ...(nodes ? { nodes } : {}) });
  return known(client, reader.fetchWorldPublicFindingsPage({ client, pageSize: 8, verifiedPostUnitsOnly: true, ...options }));
};
const placed = (row, extra = {}) => ({ ...row, status: "canonical", promoted_node_id: NUMBER, ...extra });   // as after publishing with a place on its number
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
  const [listed] = (await list(reader, [placed(before)], cases.l1.post)).rows;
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
    ["posts:5132#two-second", "/post/post-5132?unit=two-second#two-second"],
    ["posts:5132#update:2026-12-28:ראשון", "/post/post-5132?unit=two-first#two-first"]], "the newest first, and of one moment by id");
});

test("a row an administrator named opens the unit of the answer, and another row of the same bare address does not", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const { row, post } = cases.decided;
  assert.deepEqual([row.source_ref, ...place(await open(reader, cases.decided))], ["posts:5134", "/post/post-5134?unit=q-unit#q-unit", false]);
  assert.deepEqual(place(await open(reader, { row: { ...row, meta: {} }, post })), ["/post/post-5134", false]);
});

test("the list holds the same decided row as the direct opening, and a row of the bare address without an answer is in no list of units", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const { row, post } = cases.decided, { l1, first } = cases;
  const decided = placed(row);
  const other = (n, extra) => placed(row, { id: `10000000-0000-4000-8000-00000051340${n}`, ...extra });
  const mark = extra => ({ ext: { post_unit: { ...row.meta.ext.post_unit, ...extra } } });
  assert.equal(decided.source_ref, "posts:5134");
  assert.deepEqual(place(await open(reader, { row: decided, post })), ["/post/post-5134?unit=q-unit#q-unit", false]);
  const units = async (rows, options) => (await list(reader, rows, [post, l1.post, first.post], options)).rows.map(found => [found.id, found.sourceOccurrenceRef, found.sourceHref]);
  const expected = [decided.id, "posts:5134", "/post/post-5134?unit=q-unit#q-unit"];
  assert.deepEqual(await units([decided]), [expected]);
  assert.deepEqual(await units([decided, other(1, { meta: {} }), other(2, { meta: mark({ basis: "segment_and_claims", row_ref: "posts:5134#q-unit" }) }), other(3, { meta: mark({ closed: { reason: "unit_removed" } }) }),
    other(4, { meta: mark({ row_ref: "posts:5135" }) }), other(5, { meta: mark({ unit_id: "elsewhere", unit_ref: "posts:5134#elsewhere" }) }), other(6, { meta: mark({ intake: "other" }) })]), [expected],
  "no answer, another proof, a closed record, a row that moved, a unit that is not in the post, another record");
  for (const [why, extra] of Object.entries({ "not public": { privacy_scope: "private" }, "a candidate": { status: "candidate" }, "withdrawn": { status: "rejected" }, "not verified": { engine_verified: false },
    "no place": { promoted_node_id: null }, "of one person": { meta: { ext: { ...row.meta.ext, personal_scope: { scope: "person_only" } } } } }))
    assert.deepEqual(await units([other(7, extra)]), [], why);
  assert.deepEqual(await units([decided], { nodes: [{ id: NUMBER, is_active: false }] }), [], "its number is not active");
  // together with dated rows, one at a time, in the one order of the list
  const dated = [placed(l1.row, { created_at: "2026-12-30T11:00:00+00:00" }), first.row];
  const walked = [];
  let cursor = null;
  do {
    const page = await list(reader, [...dated, decided, other(8, { meta: {} })], [post, l1.post, first.post], { pageSize: 1, cursor });
    walked.push(...page.rows.map(found => found.sourceHref));
    cursor = page.nextCursor;
  } while (cursor);
  assert.deepEqual(walked, ["/post/post-5130?unit=l-unit#l-unit", "/post/post-5134?unit=q-unit#q-unit", "/post/post-5132?unit=two-first#two-first"]);
});

test("the list asks the database once for its rows, with the limits it had", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const client = clientFor({ rows: [placed(cases.decided.row)], posts: [cases.decided.post] });
  await reader.fetchWorldPublicFindingsPage({ client, pageSize: 4, verifiedPostUnitsOnly: true });
  const asked = client.requests.filter(request => request.includes("/research_objects?"));
  assert.equal(asked.length, 1);
  for (const limit of ["privacy_scope=eq.public", "status=in.(approved,canonical)", "engine_verified=eq.true", "promoted_node_id=not.is.null", "order=created_at.desc,id.desc", "limit=5"]) assert.ok(asked[0].includes(limit), limit);
});

test("when the heading moved to another unit the finding opens there, as in a first reading, and with two such units it opens the post alone", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const { moved, moved_first, twice } = cases;
  assert.deepEqual([moved, moved_first, twice].map(({ row }) => row.source_ref), ["posts:5180#update:2026-12-29:כותרת", "posts:5181#update:2026-12-29:כותרת", "posts:5180#update:2026-12-29:כותרת"]);
  for (const [{ row, post }, href] of [[moved, "/post/post-5180?unit=moved-unit#moved-unit"], [moved_first, "/post/post-5181?unit=moved-unit#moved-unit"]]) {
    assert.deepEqual(place(await open(reader, { row, post })), [href, false]);
    assert.deepEqual((await list(reader, [placed(row)], post)).rows.map(found => found.sourceHref), [href]);
  }
  assert.deepEqual(place(await open(reader, twice)), ["/post/post-5180", true]);
  assert.deepEqual((await list(reader, [placed(twice.row)], twice.post)).rows, []);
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
  for (const [row, post] of [[removed.row, removed.post], [removed.row, l1.post], [l1.row, removed.post]]) assert.deepEqual((await list(reader, [placed(row)], post)).rows, []);
  assert.equal((await list(reader, [placed(l1.row)], l1.post)).rows.length, 1);
});

test("a post that is not public opens nothing", patched, async t => {
  browser(t);
  const reader = await patchedReader();
  const { row, post } = cases.private;
  await assert.rejects(open(reader, { row, post }), /public_finding_source_unavailable/);
  await assert.rejects(open(reader, { row, post: null }), /public_finding_source_unavailable/);
  await assert.rejects(open(reader, { row: cases.l1.row, post: { ...cases.l1.post, tags: post.tags } }), /public_finding_source_unavailable/, "also with an open mark");
  assert.deepEqual((await list(reader, [cases.first.row], { ...cases.first.post, tags: post.tags })).rows, []);
  assert.deepEqual((await list(reader, [placed(cases.decided.row)], { ...cases.decided.post, tags: post.tags })).rows, []);
});

test("the stand-in answers as PostgREST does and refuses what it does not know", async () => {
  const rows = [{ id: "a", ref: "posts:7", n: 10, ok: true, meta: { ext: { basis: "x,y", v: 5 } } }, { id: "b", ref: "posts:7#u", n: 9, ok: null, meta: null }, { id: "c", ref: "posts_7#u", n: null, ok: false, meta: { ext: {} } }];
  const client = database({ t: { columns: ["id", "ref", "n", "ok", "meta"], rows } });
  const ids = async ask => { const { data, error } = await ask(client.from("t").select("id")); return error ? error.message : data.map(row => row.id).join(""); };
  for (const [expected, ask] of [
    ["abc", q => q], ["b", q => q.like("ref", "posts:%#%")], ["bc", q => q.like("ref", "%#%")], ["c", q => q.like("ref", "posts\\_7%")], ["bc", q => q.like("ref", "posts_7#*")], ["", q => q.like("ref", "POSTS%")], ["ab", q => q.ilike("ref", "POSTS:%")],
    ["a", q => q.eq("n", 10)], ["b", q => q.neq("n", 10)], ["b", q => q.lt("n", 10)], ["a", q => q.gt("n", 9)], ["ab", q => q.in("n", [9, 10])], ["c", q => q.is("n", null)], ["ab", q => q.not("n", "is", null)], ["b", q => q.not("n", "in", "(10)")],
    ["a", q => q.is("ok", true)], ["c", q => q.eq("ok", false)], ["a", q => q.eq("meta->ext->>basis", "x,y")], ["a", q => q.or('meta->ext->>basis.eq."x,y"')], ["a", q => q.eq("meta->ext->>v", "5")], ["", q => q.neq("meta->ext->>basis", "x,y")],
    ["ab", q => q.or("ref.like.posts:%#%,meta->ext->>v.eq.5")], ["b", q => q.or("and(n.lt.10,ref.like.posts:%),n.gt.10")], ["c", q => q.or("not.and(ref.like.posts:%),n.gt.10")], ["", q => q.or("n.eq.10").or("n.eq.9")],
    ["cba", q => q.order("id", { ascending: false })], ["ba", q => q.order("id", { ascending: false }).not("n", "is", null)], ["ca", q => q.order("n", { ascending: false }).limit(2)], ["ba", q => q.order("n").limit(2)],
    ["unknown operator: ref.fts", q => q.textSearch("ref", "x")], ["unknown operator: n.gte", q => q.gte("n", 1)], ["unknown operator: meta.cs", q => q.contains("meta", {})], ["unknown filter: offset", q => q.range(1, 2)], ["column nowhere does not exist", q => q.eq("nowhere", 1)],
    ["column nowhere does not exist", q => q.order("nowhere")], ["unknown filter: x", q => q.or("x")], ["unknown value of is: 5", q => q.filter("ok", "is", 5)],
  ]) assert.equal(await ids(ask), expected, ask.toString());
  assert.equal((await client.from("elsewhere").select("id")).error.message, "unknown table: elsewhere");
  assert.equal((await client.from("t").insert({ id: "d" })).error.message, "unknown request: POST /rest/v1/t");
  assert.equal(client.refused.length, 10);
  assert.deepEqual([(await client.from("t").select("id,n").eq("id", "a").maybeSingle()).data, (await client.from("t").select("id").eq("id", "z").maybeSingle()).data, (await client.from("t").select("id").maybeSingle()).error.code], [{ id: "a", n: 10 }, null, "PGRST116"]);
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
