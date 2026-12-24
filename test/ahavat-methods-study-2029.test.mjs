// The study that opens the author's methods: each must still give his numbers on the Torah text, through the reading room's own counting.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { openTorah } from "../src/components/books2029/royal/torahRoom2029.js";
import * as M from "../scripts/royal-books/methods/model.js";

const read = name => readFileSync(new URL(`../public/book-data/${name}`, import.meta.url), "utf8");
const room = openTorah(read("ahavat-torah.torah-words.txt"), JSON.parse(read("ahavat-torah.census.json"))), torah = M.scopeOf(room);

test("the sieve keeps the author's number and says what was removed", () => {
  assert.equal(M.sieve(room, "יהוה", "prefixed", torah).total, 1820);
  const all = M.sieve(room, "משה", "prefixed", torah);
  assert.equal(all.total, 649);
  // The two words written משה and read otherwise (Exodus 12:4, Deuteronomy 15:2).
  const out = all.hits.filter(h => ["1.12.4", "4.15.2"].includes(room.refs[h.verse].join("."))).map(all.keyOf);
  assert.equal(M.sieve(room, "משה", "prefixed", torah, out).total, 647);
});
test("the longest silence of the Name is 17,120 letters and is far beyond a random spread", () => {
  const found = M.silence(room, "יהוה", "prefixed", torah);
  assert.equal(found.letters, 17120);
  assert.ok(found.letters > found.top * 5);
  assert.deepEqual(M.silence(room, "יהוה", "prefixed", torah), found);
});
test("the middle of the doubled words is דרש דרש by the author's rule, and moves without it", () => {
  const ruled = M.centre(room, "doubles", torah), bare = M.centre(room, "doubles", torah, false);
  assert.equal(ruled.total, 89);
  assert.deepEqual(ruled.middles.map(m => [m.order, m.text]), [[45, "דרש דרש"]]);
  assert.equal(bare.total, 91);
  assert.notEqual(bare.middles[0].text, "דרש דרש");
});
test("layers, buildings and columns count from the same room", () => {
  assert.deepEqual(M.layers(room, "יהוה", "prefixed", torah, 26), { total: 1820, size: 26, full: 70, rest: 0 });
  assert.equal(M.building(room, ["b0", "b1", "b2", "b3", "b4"], "names").sum, 1820);
  assert.equal(M.column(room, "יהוה", "prefixed").total, 1820);
  assert.equal(M.column(room, "ף", "exact").total, M.column(room, "ף", "exact").values.reduce((a, b) => a + b, 0));
});
