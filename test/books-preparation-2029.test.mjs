import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { BOOK_ACCEPTANCE } from "../src/data/bookAcceptance2029.js";
import { bookPreparation } from "../src/data/bookPreparation2029.js";
import { buildBookPreparation } from "../scripts/build-book-preparation-2029.mjs";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";
const bundle = JSON.parse(readFileSync(new URL("../public/book-data/books.preparation.json", import.meta.url)));

// The ledger is the evidence for editorial work. Only the acceptance registry
// can supply reader checks, even for a fully reviewed book.
function editorialCount(rows, total, guides) {
  if (rows === null) return null;
  assert.equal(rows.length, total);
  let count = 0;
  for (const [i, row] of rows.entries()) {
    assert.equal(row.page, i + 1);
    assert.equal(typeof row.closed, "boolean");
    if (!row.closed) continue;
    if (guides) {
      const guide = guides[i];
      assert.equal(guide.pdf_page, row.page);
      assert.equal(guide.source_anchor, row.anchor);
      assert.ok(row.observed?.trim() && row.location?.trim());
      assert.equal(row.guide_sha256, createHash("sha256").update(JSON.stringify(guide)).digest("hex"));
    }
    count++;
  }
  return count;
}

test("preparation projection is reproducible from the current assets, including their exact hashes", () => {
  assert.deepEqual(bundle, buildBookPreparation());
  assert.deepEqual(Object.keys(bundle.books).sort(), getAllBookReaderManifests().map(b => b.slug).sort());
});
test("the review of the pages and the acceptance checks are counted from their records; a book without records keeps both open, never a measured zero", () => {
  for (const [slug, entry] of Object.entries(bundle.books)) {
    const status = bookPreparation(entry), editorial = entry.steps.find(s => s.id === "editorial"), reader = entry.steps.find(s => s.id === "reader"), review = new URL(`../docs/research-library/${slug}/page-review.json`, import.meta.url);
    assert.ok(Number.isInteger(status.percent));
    const rows = existsSync(review) ? JSON.parse(readFileSync(review)).pages : null;
    // The older Ahavat Torah ledger predates page-level guide hashes.
    const guides = rows && slug !== "ahavat-torah"
      ? JSON.parse(readFileSync(new URL(`../public/book-data/${slug}.commentary.json`, import.meta.url))).pages
      : null;
    assert.equal(editorial.total, entry.pdfPages, slug);
    assert.equal(editorial.completed, editorialCount(rows, entry.pdfPages, guides), slug);
    assert.equal(reader.completed, Object.keys(BOOK_ACCEPTANCE[slug]?.acceptance || {}).length || null, slug);
    assert.equal(status.ready, entry.steps.every(step => step.completed === step.total), slug);
    for (const [id, record] of Object.entries(BOOK_ACCEPTANCE[slug]?.acceptance || {})) {
      const [file, anchor] = record.evidence.split("#"); assert.equal(anchor, id);
      assert.ok(readFileSync(new URL(`../${file}`, import.meta.url), "utf8").includes(`<a id="${id}"></a>`), `${slug}: ${id} has no evidence`);
    }
    if (reader.completed === null) {
      assert.equal(status.ready, false, slug);
      assert.ok(status.percent <= 80, slug);
    }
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

// The acceptance of the owner, book by book: the row of the journal that holds his words.
const APPROVED = { "daat-tevunot": "96670eb1-e2f5-406f-9b1e-f4d1f094b226", "sefer-yetzirah": "175eedf5-dbdf-439e-bfcf-66d657e9ca42" };
test("the acceptance step is the number of recorded checks, and a prepared book is not an approved or an open one", () => {
  const complete = [], full = [];
  for (const [slug, entry] of Object.entries(bundle.books)) {
    if (slug === "ahavat-torah") continue;
    const { steps, ready, percent } = bookPreparation(entry), record = BOOK_ACCEPTANCE[slug], count = Object.keys(record?.acceptance || {}).length;
    assert.equal(steps[4].completed, count || null, slug);
    assert.deepEqual([record?.open, record?.promo, record?.approval?.decision, record?.opened], [undefined, undefined, APPROVED[slug], undefined], `${slug} is not open, and only an accepted book says that it was accepted`);
    if (steps.slice(0, 4).every(s => s.completed === s.total)) complete.push(slug);
    assert.equal(ready, complete.includes(slug) && count === 10, slug); if (ready) { assert.equal(percent, 100, slug); full.push(slug); }
  }
  assert.deepEqual(complete.sort(), ["daat-tevunot", "sefer-yetzirah"]); assert.deepEqual(full.sort(), complete);
  assert.deepEqual(Object.keys(BOOK_ACCEPTANCE).sort(), ["ahavat-torah", ...complete].sort());
});

test("missing review, zero closed rows and invalid closure evidence are distinct", () => {
  assert.equal(editorialCount(null, 1), null);
  assert.equal(editorialCount([{ page: 1, closed: false }], 1), 0);
  assert.throws(() => editorialCount([{ page: 1, closed: false }, { page: 1, closed: true }], 2));
  assert.throws(() => editorialCount([{ page: 1, closed: true, location: "x", observed: "y", anchor: "#1" }],
    1, [{ pdf_page: 1, source_anchor: "#1" }]));
});
