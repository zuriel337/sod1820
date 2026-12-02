import test from "node:test";
import assert from "node:assert/strict";
import { CONTENT_SERIES_2029, contentSeriesByKey, contentSubSeriesByKey, contentSubSeriesFollowReady } from "../src/lib/research/contentSeries2029Identity.js";
import { fetchContentSubSeriesMembers2029 } from "../src/lib/research/contentSeries2029Projection.js";
import { readFileSync } from "node:fs";

// ZURIEL 2.12.2026: "מעבר לכוכבים" is prepared as a sub-series of "מימד חמש" inside the existing series mechanism, with NO database change: it is not a seventh series, its
// membership is the parent's admission plus the exact tag, and following it stays "בבנייה" until the resolver (canonical_follow_subject) is extended by an approved migration.
test("it is a sub-series of מימד חמש, not a seventh series", () => {
  const sub = contentSubSeriesByKey("beyond-the-stars");
  assert.equal(sub.label, "מעבר לכוכבים"); assert.equal(sub.parent, "dimension-five");
  assert.deepEqual(sub.membership, [{ field: "tags", value: "מעבר לכוכבים" }], "exact tag only");
  assert.equal(CONTENT_SERIES_2029.length, 5, "the list every consumer reads keeps its five series");
  assert.equal(contentSeriesByKey("beyond-the-stars"), null, "never answered as a series");
  assert.equal(CONTENT_SERIES_2029.filter(spec => spec.subSeries?.length).map(spec => spec.key).join(), "dimension-five");
  assert.equal(contentSubSeriesByKey("dimension-five"), null);
});

test("following it is closed until the database knows it", () => {
  assert.equal(contentSubSeriesFollowReady("beyond-the-stars"), false);
  assert.equal(contentSubSeriesByKey("beyond-the-stars").followState, "pending-db");
  const bell = readFileSync(new URL("../src/components/experience2029/SeriesBell2029.jsx", import.meta.url), "utf8");
  assert.match(bell, /const locked = postFollowLocked\(isAdmin\) \|\| Boolean\(sub && sub\.followState !== "ready"\);/, "the bell of a not-ready sub-series is the existing building state");
});

test("its members: the parent's admission and public boundary, plus the exact tag; one bounded read", async () => {
  const calls = [];
  const builder = { select(c) { calls.push(["select", c]); return this; }, or(f) { calls.push(["or", f]); return this; }, eq(a, b) { calls.push(["eq", a, b]); return this; },
    contains(a, b) { calls.push(["contains", a, b]); return this; }, abortSignal() { return this; }, order(a) { calls.push(["order", a]); return this; }, limit(n) { calls.push(["limit", n]); return Promise.resolve({ data: [], error: null }); } };
  const client = { from: table => { calls.push(["from", table]); return builder; } };
  assert.deepEqual(await fetchContentSubSeriesMembers2029("beyond-the-stars", { client, limit: 99 }), []);
  assert.deepEqual(calls.find(c => c[0] === "contains"), ["contains", "tags", ["מעבר לכוכבים"]]);
  assert.deepEqual(calls.find(c => c[0] === "from"), ["from", "posts"]);
  assert.deepEqual(calls.find(c => c[0] === "limit"), ["limit", 24], "bounded");
  assert.deepEqual(calls.find(c => c[0] === "eq"), ["eq", "home_hidden", false]);
  assert.equal(calls.filter(c => c[0] === "or").length, 2, "the parent's admission filter and the public boundary");
  assert.deepEqual(await fetchContentSubSeriesMembers2029("nope", { client }), [], "an unknown key reads nothing");
});
