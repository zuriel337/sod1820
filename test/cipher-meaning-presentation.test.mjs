import test from "node:test";
import assert from "node:assert/strict";
import { projectCipherMeaning } from "../src/lib/research/cipherMeaningPresentation.js";

const definitions = [
  { value: 424, expression: "משיח בן דוד", method: "רגיל", verified: true },
  { value: 385, expression: "שכינה", method: "רגיל", verified: true },
  { value: 1820, expression: "מספר שמות יהוה בכל התורה", method: "רגיל", verified: true },
];
const temporal = { gregorian: { year: 2026 }, hebrew: { year: 5787 } };

test("a verified gematria definition appears only with a saved number on that record", () => {
  const cipher = { id: "saved", primary_number: 424, anchor_numbers: [12, 424], skip: 1820 };
  const result = projectCipherMeaning(cipher, { definitions, temporal });
  assert.deepEqual(result.links.map(link => [link.value, link.provenance]), [[424, "saved_anchor"]]);
  assert.deepEqual(result.dates, []);
  assert.deepEqual(projectCipherMeaning(cipher, { definitions: [{ ...definitions[0], verified: false }], temporal }).links, []);
});

test("a saved claim and a canonical reversal are both required for the attributed description link", () => {
  const cipher = { id: "saved", skip: 583, description: "דילוג 583 שזה בהיפוך 385 = שכינה" };
  const claim = { recordId: "saved", value: 385, input: 583, canonicalResult: 385,
    transform: "digit_reverse", excerpt: "583 שזה בהיפוך 385 = שכינה" };
  const display = relation => projectCipherMeaning(cipher, { definitions, temporal, sourceRelations: [relation] }).links;
  assert.deepEqual(display(claim).map(link => [link.value, link.provenance, link.input]), [[385, "description", 583]]);
  assert.deepEqual(display({ ...claim, recordId: "different" }), []);
  assert.deepEqual(display({ ...claim, canonicalResult: 583 }), []);
  assert.deepEqual(display({ ...claim, excerpt: "פירוש אחר" }), []);
  assert.deepEqual(projectCipherMeaning(cipher, { definitions, temporal }).links, []);
});

test("the frequency text requires a date from another year, not a save date or a master number", () => {
  const cipher = { id: "saved", primary_number: 1820, created_at: "2025-10-01", title: "צופן 1820" };
  const display = extra => projectCipherMeaning({ ...cipher, ...extra }, { definitions, temporal }).dates;
  assert.deepEqual(display(), []);
  assert.deepEqual(display({ title: "משיח טבת עשירי" }), []);
  assert.deepEqual(display({ description: "מראה מקום 12.7.2025" }), ["12.7.2025"]);
  assert.deepEqual(display({ description: "מראה מקום 12.7.2026" }), []);
  assert.deepEqual(display({ yearMentions: [
    { recordId: "saved", proof: "verified_saved_finding", year: 5776, label: "תשע״ו" },
    { recordId: "different", proof: "verified_saved_finding", year: 5786, label: "תשפ״ו" },
  ] }), ["תשע״ו"]);
});
