import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { richFromRows2029, readRichNumbers2029 } from "../src/lib/richNumbers2029.js";

test("ranks values by how many words hold them; ties go to the smaller value; bad rows are ignored", () => {
  const rows = [{ ragil: 776 }, { ragil: 358 }, { ragil: 776 }, { ragil: 12 }, { ragil: 0 }, { ragil: null }, {}];
  assert.deepEqual(richFromRows2029(rows, 2), [{ n: 776, words: 2 }, { n: 12, words: 1 }]);
});

// A tiny in-memory table that honours the same filters the reader sends.
function fakeClient(rows, calls, fail = false) {
  return { from() {
    const q = { filters: [], max: Infinity, select(cols) { q.cols = cols; return q; }, eq(k, v) { q.filters.push(["eq", k, v]); return q; },
      gt(k, v) { q.filters.push(["gt", k, v]); return q; }, gte(k, v) { q.filters.push(["gte", k, v]); return q; }, lt(k, v) { q.filters.push(["lt", k, v]); return q; },
      order() { return q; }, limit(n) { q.max = n; return q; },
      then(res, rej) {
        calls.push(q);
        const data = rows.filter(row => q.filters.every(([op, k, v]) => op === "eq" ? (row[k] ?? true) === v : op === "gt" ? row[k] > v : op === "gte" ? row[k] >= v : row[k] < v))
          .sort((a, b) => a.id < b.id ? -1 : 1).slice(0, q.max);
        return Promise.resolve(fail ? { data: null, error: new Error("down") } : { data, error: null }).then(res, rej);
      } };
    return q;
  } };
}

test("reads only published, verified rows by key, every row once, and never shows a partial ranking", async () => {
  const calls = [];
  await assert.rejects(readRichNumbers2029(fakeClient([], calls, true)), /down/);
  const id = (digit, i) => digit + String(i).padStart(7, "0") + "-0000-0000-0000-000000000000";
  const rows = [...Array.from({ length: 1001 }, (_, i) => ({ id: id("a", i), ragil: 358 })), { id: id("0", 0), ragil: 776 }, { id: id("f", 9), ragil: 776 }];
  calls.length = 0;
  assert.deepEqual(await readRichNumbers2029(fakeClient(rows, calls)), [{ n: 358, words: 1001 }, { n: 776, words: 2 }]);
  assert.equal(calls.length, 17, "sixteen slices, one of them in two pages");
  assert.ok(calls.every(q => q.cols === "id,ragil" && q.filters.some(f => f[1] === "is_published") && q.filters.some(f => f[1] === "is_verified")));
  const before = calls.length;
  await readRichNumbers2029(fakeClient(rows, calls));
  assert.equal(calls.length, before, "a second press reads nothing");
});

test("nothing of the reader or the database loads before the press", () => {
  const src = fs.readFileSync("src/components/gematria2029/RichNumbers337.jsx", "utf8");
  assert.doesNotMatch(src, /^import .*(richNumbers2029|lib\/supabase)/m);
  assert.match(src, /import\("\.\.\/\.\.\/lib\/richNumbers2029\.js"\)/);
});
