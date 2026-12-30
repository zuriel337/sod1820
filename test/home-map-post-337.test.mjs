// The reality map under the updates of the Home (ZURIEL 29.12.2026, journal 68543bf7): the newest "תיעוד אירועים" Post of the series "מפת המציאות" that the
// updates no longer show. By itself, without repeating and without a choice by hand.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAP_CATEGORY, mapPost337 } from "../src/lib/homeSince.js";
import { fetchContentSeriesFamilyMembers2029 } from "../src/lib/research/contentSeries2029Projection.js";

const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const post = (id, day, categories = [MAP_CATEGORY]) => ({ id: String(id), href: `/post-${id}`, title: `פוסט ${id}`, publishedAt: `2026-12-${day}T10:00:00Z`, categories });
const row = (id, more = {}) => ({ id: `post:${id}`, href: `/post-${id}#unit`, item: { postHref: `/post-${id}` }, ...more });
const LIST = [post(1, "02"), post(3, "20"), post(2, "12"), post(4, "22", ["שבילי שפה"])];

test("the newest event Post stands, and one that is still in the updates gives its place to the one before it", () => {
  assert.equal(mapPost337(LIST, []).id, "3", "the newest of the category, in whatever order they came");
  assert.equal(mapPost337(LIST, [row(9), row(3)]).id, "2");
  assert.equal(mapPost337(LIST, [row(3), row(2)]).id, "1");
  assert.equal(mapPost337(LIST, [row(9)]).id, "3", "a Post that left the updates comes down here by itself");
});
test("the same Post under another row is the same Post: a unit of it, or a cipher that leads to it", () => {
  assert.equal(mapPost337(LIST, [{ id: "cipher:7", href: "/codes/7", item: { postHref: "/post-3?from=x" } }]).id, "2");
  assert.equal(mapPost337(LIST, [{ id: "other", href: "/post-3#unit", item: {} }]).id, "2");
});
test("not known is not the same as none", () => {
  assert.equal(mapPost337(undefined, []), undefined); assert.equal(mapPost337(LIST, null), undefined);
  assert.equal(mapPost337([], []), null); assert.equal(mapPost337(LIST, [row(1), row(2), row(3)]), null);
});
test("one read, of the one category inside the series, with the public boundary of every series read", async () => {
  const asked = [];
  const client = { from: () => { const q = { calls: [] }; asked.push(q); for (const name of ["select", "or", "eq", "overlaps", "order", "abortSignal"]) q[name] = (...args) => { q.calls.push([name, ...args]); return q; };
    q.limit = async n => { q.calls.push(["limit", n]); return { data: [], error: null }; }; return q; } };
  assert.deepEqual(await fetchContentSeriesFamilyMembers2029("reality-map", { client, category: MAP_CATEGORY, perFamily: 8 }), []);
  assert.equal(asked.length, 1, "an empty answer is not asked again");
  const calls = asked[0].calls;
  assert.deepEqual(calls.find(call => call[0] === "overlaps"), ["overlaps", "categories", [MAP_CATEGORY]]);
  assert.deepEqual(calls.find(call => call[0] === "eq"), ["eq", "home_hidden", false]);
  assert.ok(calls.some(call => call[0] === "or" && /tags\.cs\..*מפת המציאות/.test(call[1])), "the exact tag of the series");
  assert.deepEqual(calls.at(-1), ["limit", 16]);
});
test("the unit stands once, right under the updates and before the word from the system, and the open list does not repeat its Post", () => {
  const since = read("components/experience2029/HomeSince.jsx"), living = read("components/experience2029/HomeLiving2029.jsx"), unit = read("components/experience2029/HomeMapPost337.jsx");
  assert.match(since, /<\/section><HomeMapPost337 post=\{map\} \/><\/>;/);
  assert.match(since, /const told = new Set\([^\n]*map \? `post:\$\{map\.id\}` : \[\]\)/);
  assert.match(living, /afterUpdates=many\(L\.Fragment,\{children:\[updates,h\('div',\{className:'notice337'/);
  assert.doesNotMatch(living, /pick337|data-home-flagship/, "there is no second one");
  assert.match(unit, /aria-label=\{MAP\.label\} data-home-flagship="true"/);
});
