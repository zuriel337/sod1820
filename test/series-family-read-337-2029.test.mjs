import test from "node:test";
import assert from "node:assert/strict";
import { fetchContentSeriesFamilyMembers2029 } from "../src/lib/research/contentSeries2029Projection.js";

// 337, 2.12.2026 (Supabase request count): the families of the reality map are read in ONE request, not one per family; a family the shared window did not reach is read on its own,
// so each family still shows its own newest Post however old. The same admission filter and public boundary as before.
const row = (id, categories, date) => ({ id, slug: `p-${id}`, title: `פוסט ${id}`, excerpt: "", author: "כותב", categories, tags: ["מפת המציאות"], image_url: null, thumb_url: null, date, modified: date, home_hidden: false, source: "site", link: null, wp_id: null });
function client(rowsFor) {
  const calls = [];
  const make = () => { const call = { ops: [] }; calls.push(call); const b = {
    select(c) { call.ops.push(["select"]); return b; }, or(f) { call.ops.push(["or"]); return b; }, eq(a, v) { call.ops.push(["eq", a, v]); return b; },
    overlaps(a, v) { call.ops.push(["overlaps", a, v]); call.cats = v; return b; }, contains() { call.ops.push(["contains"]); return b; }, abortSignal() { return b; }, order() { return b; },
    limit(n) { call.limit = n; return Promise.resolve({ data: rowsFor(call.cats), error: null }); } }; return b; };
  return { calls, from: table => { assert.equal(table, "posts"); return make(); } };
}
const FAMILIES = ["סוד 1820", "הצופן בסרטים", "שבילי שפה"];

test("all families present in the shared window: one request", async () => {
  const c = client(() => [row(1, ["סוד 1820"], "2026-12-01"), row(2, ["הצופן בסרטים"], "2026-11-30"), row(3, ["שבילי שפה"], "2026-11-29")]);
  const items = await fetchContentSeriesFamilyMembers2029("reality-map", { client: c });
  assert.equal(c.calls.length, 1);
  assert.deepEqual(c.calls[0].cats, FAMILIES);
  assert.equal(c.calls[0].limit, 4 * 3 * 2, "bounded");
  assert.ok(c.calls[0].ops.some(op => op[0] === "eq" && op[1] === "home_hidden" && op[2] === false));
  assert.equal(c.calls[0].ops.filter(op => op[0] === "or").length, 2, "the series admission filter and the public boundary");
  assert.deepEqual(items.map(item => String(item.id)).sort(), ["1", "2", "3"]);
});

test("a family the shared window did not reach is read on its own, once", async () => {
  const c = client(cats => cats.length > 1 ? [row(1, ["סוד 1820"], "2026-12-01"), row(2, ["הצופן בסרטים"], "2026-11-30")] : [row(9, ["שבילי שפה"], "2026-03-01")]);
  const items = await fetchContentSeriesFamilyMembers2029("reality-map", { client: c });
  assert.equal(c.calls.length, 2);
  assert.deepEqual(c.calls[1].cats, ["שבילי שפה"]);
  assert.ok(items.some(item => String(item.id) === "9"), "an old family keeps its own newest Post");
});

test("unknown series and failed reads read nothing and never throw", async () => {
  assert.deepEqual(await fetchContentSeriesFamilyMembers2029("nope", { client: client(() => []) }), []);
  const failing = { from: () => { const b = { select: () => b, or: () => b, eq: () => b, overlaps: () => b, abortSignal: () => b, order: () => b, limit: () => Promise.reject(new Error("down")) }; return b; } };
  assert.deepEqual(await fetchContentSeriesFamilyMembers2029("reality-map", { client: failing }), []);
});
