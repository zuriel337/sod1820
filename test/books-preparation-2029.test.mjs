import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { BOOK_ACCEPTANCE } from "../src/data/bookAcceptance2029.js";
import { bookPreparation } from "../src/data/bookPreparation2029.js";
import { buildBookPreparation } from "../scripts/build-book-preparation-2029.mjs";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";
const bundle = JSON.parse(readFileSync(new URL("../public/book-data/books.preparation.json", import.meta.url)));

test("preparation projection is reproducible from the current assets, including their exact hashes", () => {
  assert.deepEqual(bundle, buildBookPreparation());
  assert.deepEqual(Object.keys(bundle.books).sort(), getAllBookReaderManifests().map(b => b.slug).sort());
});
test("the review of the pages and the acceptance checks are counted from their records; a book without records keeps both open, never a measured zero", () => {
  for (const [slug, entry] of Object.entries(bundle.books)) {
    const status = bookPreparation(entry), editorial = entry.steps.find(s => s.id === "editorial"), reader = entry.steps.find(s => s.id === "reader"), review = new URL(`../docs/research-library/${slug}/page-review.json`, import.meta.url);
    assert.ok(Number.isInteger(status.percent));
    assert.equal(editorial.completed, existsSync(review) ? JSON.parse(readFileSync(review)).pages.filter(page => page.closed).length : null, slug);
    assert.equal(reader.completed, Object.keys(BOOK_ACCEPTANCE[slug]?.acceptance || {}).length || null, slug);
    assert.equal(status.ready, entry.steps.every(step => step.completed === step.total), slug);
    for (const [id, record] of Object.entries(BOOK_ACCEPTANCE[slug]?.acceptance || {})) {
      const [file, anchor] = record.evidence.split("#"); assert.equal(anchor, id);
      assert.ok(readFileSync(new URL(`../${file}`, import.meta.url), "utf8").includes(`<a id="${id}"></a>`), `${slug}: ${id} has no evidence`);
    }
    if (slug !== "ahavat-torah") { assert.deepEqual([editorial.completed, reader.completed], [null, null]); assert.ok(status.percent < 100); }
    assert.ok(entry.inputs.length >= 1);
  }
});
test("a book is announced as opened only with its acceptance, its admission and the record of the live check", () => {
  for (const [slug, record] of Object.entries(BOOK_ACCEPTANCE)) if (record.opened) {
    assert.ok(record.open && record.approval && record.opened.on >= record.approval.on, slug);
    const [file, anchor] = record.opened.evidence.split("#");
    assert.ok(readFileSync(new URL(`../${file}`, import.meta.url), "utf8").includes(`<a id="${anchor}"></a>`), slug);
  }
});
test("unknown, incomplete and corrupt preparation evidence fails closed without inventing a zero", () => {
  for (const entry of [null, {}, { steps: [] }, { steps: [null, null, null, null, null] }]) assert.deepEqual(bookPreparation(entry), { percent: null, ready: false, steps: [] });
  const entry = structuredClone(bundle.books["ahavat-torah"]);
  entry.steps[1].completed = 100;
  assert.equal(bookPreparation(entry).percent, null);
});
test("100 percent requires all five identified preparation steps, never an active DB flag or engine label", () => {
  const entry = structuredClone(bundle.books["ahavat-torah"]);
  entry.steps[4].completed = entry.steps[4].total - 1; entry.is_active = true; entry.engine = "verified";
  assert.equal(bookPreparation(entry).ready, false);
  entry.steps.forEach(s => { s.completed = s.total; });
  assert.deepEqual({ percent: bookPreparation(entry).percent, ready: bookPreparation(entry).ready }, { percent: 100, ready: true });
  entry.steps[4].id = "source";
  assert.equal(bookPreparation(entry).ready, false);
});
