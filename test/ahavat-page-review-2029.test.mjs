import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AHAVAT_PARTS, AHAVAT_PART_GROUPS, ahavatPart, ahavatPartMetadata, isAhavatEntrance } from "../src/data/ahavatParts2029.js";
import { staleAhavatParts } from "../scripts/build-ahavat-parts-2029.mjs";

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const review = json("../docs/research-library/ahavat-torah/page-review.json"), commentary = json("../public/book-data/ahavat-torah.commentary.json");
const at = (page, field) => { const [, list, index, key] = /^(\w+)(?:\[(\d+)\])?(?:\.(\w+))?$/.exec(field); const value = index == null ? page[list] : page[list][index]; return key ? value[key] : value; };

test("every page of the scan was read again, and what the site says is what the review closed on", () => {
  assert.equal(review.source_pdf_sha256, commentary.source_pdf_sha256);
  assert.deepEqual(review.pages.map(page => page.page), commentary.pages.map(page => page.pdf_page));
  for (const row of review.pages) {
    const page = commentary.pages[row.page - 1];
    assert.equal(row.closed, true, `page ${row.page} is open`);
    for (const fix of row.corrections) { assert.equal(at(page, fix.field), fix.after, `page ${row.page} ${fix.field}`); assert.ok(fix.why && fix.before !== fix.after, `page ${row.page} ${fix.field} keeps its reason`); }
  }
  assert.deepEqual(review.pages.filter(page => page.blank).map(page => page.page), [45]);
});

test("the explanations speak of the book, not of the site that shows it", () => {
  const spoken = commentary.pages.flatMap(page => [page.title, page.companion_explanation, ...(page.companion_units || []).flatMap(unit => [unit.title, unit.question, unit.explanation])]).join("\n");
  assert.doesNotMatch(spoken, /קורפוס|OCR|PDF|מאגר|לצד ההסבר|יחידות הקריאה/);
});

test("the parts cover the book in order, each with one address, and their files are the current build", () => {
  assert.equal(new Set(AHAVAT_PARTS.map(part => part.id)).size, AHAVAT_PARTS.length);
  assert.equal(AHAVAT_PARTS[0].from, 1); assert.equal(AHAVAT_PARTS.at(-1).to, 99);
  AHAVAT_PARTS.slice(1).forEach((part, i) => { const before = AHAVAT_PARTS[i]; assert.ok(part.from === before.to || part.from === before.to + 1 || (before.to === 43 && part.from === 46), `${before.id} to ${part.id}`); });
  for (const part of AHAVAT_PARTS) { assert.match(part.id, /^[a-z]+(?:-[a-z]+)*$/); assert.ok(AHAVAT_PART_GROUPS.some(group => group.id === part.group)); assert.equal(ahavatPart(part.id), part); assert.ok(ahavatPartMetadata(part).description.length > 30); }
  assert.equal(ahavatPart("museum"), null); assert.equal(ahavatPart("constructor"), null);
  assert.deepEqual(staleAhavatParts(), []);
});

test("a bare address opens the entrance; every address that names a place keeps opening the reader", () => {
  for (const search of ["", "?utm_source=whatsapp", "?fbclid=x&utm_medium=social"]) assert.equal(isAhavatEntrance(search), true, search);
  for (const search of ["?page=7", "?reader=visual&page=6", "?finding=x", "?dataset=roots", "?study=1", "?readerUnit=a&utm_source=x"]) assert.equal(isAhavatEntrance(search), false, search);
  assert.equal(isAhavatEntrance("", "#page=7"), false);
});
