// The words of a book by its parts (scripts/build-book-parts.mjs, BookPartPage): complete, in order, letter for letter as the map holds them.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { bookParts } from "../scripts/build-book-parts.mjs";
import { bookReadings, wordRuns } from "../scripts/lib/book-readings.mjs";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";

const read = path => JSON.parse(readFileSync(new URL(`../public${path}`, import.meta.url), "utf8")), letters = text => text.replace(/[^\u05d0-\u05ea]/g, "");
for (const book of getAllBookReaderManifests().filter(item => item.intake?.parts)) {
  const map = book.internalMapUrl ? read(book.internalMapUrl) : null, parts = bookParts(book, read(book.commentaryUrl), map, read(book.pageTextUrl)), blocks = parts.flatMap(part => part.blocks), items = blocks.flatMap(block => block.items);
  test(`${book.slug}: every page has its explanation once, in order`, () => assert.deepEqual(blocks.flatMap(block => block.glosses.map(gloss => gloss.page)), Array.from({ length: book.pdfPages }, (_, i) => i + 1)));
  test(`${book.slug}: every passage stands once, with the letters of the map`, () => {
    const units = (map?.units || []).filter(unit => unit.quote_status === "licensed_source_section"), said = items.filter(item => item.words);
    assert.equal(said.length, units.length); assert.equal(new Set(items.map(item => item.id)).size, items.length);
    assert.equal(said.map(item => letters(item.words)).join("|"), units.toSorted((a, b) => a.pdf_page - b.pdf_page || a.sequence_on_page - b.sequence_on_page).map(unit => letters(unit.source_quote)).join("|"));
  });
  test(`${book.slug}: the prepared files are those that the sources give, and name the licence of the words`, () => { for (const part of parts) { const file = `/book-data/${book.slug}/${part.part}.json`; assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file); assert.deepEqual(read(file), JSON.parse(JSON.stringify(part))); if (items.some(item => item.words)) assert.ok(part.credit.license && part.credit.url); } });
  test(`${book.slug}: every place where the edition differs is kept with both witnesses, and the words themselves stay as they are`, () => {
    const pages = new Map(read(book.pageTextUrl).pages.map(page => [Number(page.pdf_page), letters(page.text)]));
    for (const item of items) for (const change of item.readings || []) {
      assert.notEqual(letters(change.words), letters(change.other)); assert.ok(letters(item.words).includes(letters(change.words)), item.id);
      assert.ok((pages.get(change.page) + (pages.get(change.page + 1) || "")).includes(letters(change.other)), `${item.id}: page ${change.page}`);
      assert.equal(letters(item.words.split(/\s+/).slice(change.from, change.to).join("")).includes(letters(change.words)), true, `${item.id}: the mark covers the words`);
    }
    for (const id of Object.keys(book.intake.words?.said || {})) assert.ok(items.find(item => item.id === id)?.readings || map.source_witness_reconciliation.corrections.some(fix => fix.unit_id === map.units.find(unit => `s${unit.section_id}` === id)?.id), `${id}: a note stands beside a place that differs, or beside words that the map took out`);
    for (const part of parts) for (const { glosses } of part.blocks) for (const { say = "", points = [] } of glosses) assert.ok(!points.some(point => point.length > 28 && say.includes(point)), "a sentence of the explanation is not said again below it");
    if (items.some(item => item.words)) for (const key of ["site", "page", "revision", "date", "licenseUrl", "changed"]) assert.ok(parts[0].credit[key], `the credit names ${key}`);
  });
  test(`${book.slug}: no reader page names an address of the owner's desk`, () => assert.doesNotMatch(JSON.stringify(parts), /\/2029\/control/));
}

test("words are compared by letters only, and a word that was split or joined is not a difference", () => {
  assert.deepEqual(wordRuns(["א", "ב", "ג"], ["א", "ג"]), [[1, 2, 1, 1]]); assert.deepEqual(wordRuns(["אב", "ג"], ["א", "ב", "ג"]), []); assert.deepEqual(wordRuns(["א"], ["א"]), []);
  const map = { units: [["א", "השכל", 'טוב, מאד (תהלים א)'], ["ב", "הנשמה", "כן הוא"]].map(([section_marker, speaker, source_quote]) => ({ id: section_marker, section_marker, speaker, source_quote, quote_status: "licensed_source_section" })) };
  const found = bookReadings(map, { pages: [{ pdf_page: 1, text: "(א) אמר השכל\nטוב מ אד\n (תהלים ב)\n 1" }, { pdf_page: 2, text: "(ב) אמרה הנשמה\nכן הוא. סוף\n 2" }] });
  assert.deepEqual([...found].map(([id, runs]) => [id, runs.map(run => [run.page, run.words, run.other, Boolean(run.closing)])]), [["א", [[1, "א", "ב", false]]], ["ב", [[2, "", "סוף", true]]]]);
  assert.equal(bookReadings(null, null).size, 0);
});

test("a book that is read in its print shows every page in the reading, and keeps the place of the page before it comes", () => {
  const read = name => readFileSync(new URL(`../${name}`, import.meta.url), "utf8"), books = getAllBookReaderManifests().filter(book => book.intake?.parts);
  // The shape of the page is written for every book without set words, and for no other: the page asks for it and never for a name.
  for (const book of books) assert.equal(Boolean(book.intake.leaf), !book.intake.words, book.slug);
  for (const book of books.filter(item => item.intake.leaf)) assert.ok(book.intake.leaf > 0.5 && book.intake.leaf < 1, book.slug);
  const page = read("src/pages/BookPartPage.jsx"), leaf = read("src/components/books2029/royal/PrintLeaf.jsx"), renderer = read("src/components/books2029/BookPdfPage2029.jsx");
  assert.match(page, /leaf=\{book\.intake\.leaf && <PrintLeaf /); assert.doesNotMatch(page + leaf, /daat-tevunot|sefer-habahir|sefer-yetzirah/);
  assert.match(leaf, /lazy\(\(\) => import\("\.\.\/BookPdfPage2029\.jsx"\)\)/); assert.match(leaf, /IntersectionObserver/); assert.match(leaf, /aspectRatio: book\.intake\.leaf/);
  assert.equal(renderer.match(/getDocument\(/g).length, 1); assert.match(renderer, /return holdDocument\(manifest/, "the pages of one book share one open file");
});
