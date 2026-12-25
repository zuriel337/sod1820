// The calculator's word-structure reading: the server computes the shape and every value itself; the round-5 sentences the filter used to drop stay.
import test from "node:test";
import assert from "node:assert/strict";
import { hebrewWords, wordTriangle } from "../supabase/functions/_shared/wordTriangle.js";
import { findStructureVerses, structureReadingMaterial } from "../supabase/functions/_shared/structureReading.js";
import { NUMBER_READING_CONTRACT, filterNumberReading, numberReadingMaxTokens, numberReadingModelOptions, parseNumberReadingRequest } from "../supabase/functions/_shared/numberReading.js";
import { CLIENT_GEMATRIA_METHODS } from "../src/lib/research/gematriaCalculationContract.js";

const ragil = CLIENT_GEMATRIA_METHODS.find((m) => m.key === "רגיל").fn;
const VERSES = [
  { book: "במדבר", chapter: 6, verse: 24, text: "יברכך יהוה וישמרך" },
  { book: "במדבר", chapter: 6, verse: 25, text: "יאר יהוה פניו אליך ויחנך" },
  { book: "במדבר", chapter: 6, verse: 26, text: "ישא יהוה פניו אליך וישם לך שלום ס" },
];
const PHRASE = VERSES.map((v) => v.text.replace(/ ס$/, "")).join(" ");
const read = async (path, init) => {
  if (path === "rpc/ragil_calc") return ragil(JSON.parse(init.body).t);
  return path.includes("text=like.") ? [VERSES[0]] : VERSES;
};
const body = (over = {}) => ({ kind: "number", again: false, contract: NUMBER_READING_CONTRACT, subject: PHRASE, surface: "calculator:structure-reading",
  mode: "regular", structure_request: { phrase: PHRASE }, ...over });

test("a triangle takes its two slanted sides apart from the rest", () => {
  assert.deepEqual(hebrewWords("יְבָרֶכְךָ יְהוָה, וְיִשְׁמְרֶךָ׃"), ["יברכך", "יהוה", "וישמרך"]);
  assert.equal(hebrewWords("שלום abc"), null);
  const shape = wordTriangle(15);
  assert.equal(shape.rows.length, 5);
  assert.deepEqual([shape.sides.length, shape.inner.length], [9, 6]);
  assert.equal(wordTriangle(14), null);
});

test("the request carries only the phrase; anything else is refused", () => {
  const ok = parseNumberReadingRequest(body());
  assert.equal(ok.ok, true);
  assert.equal(ok.request.structure.words.length, 15);
  assert.equal(numberReadingMaxTokens(ok.request), 2200);
  assert.equal(numberReadingModelOptions(ok.request).model, "claude-sonnet-5-6");
  assert.equal(parseNumberReadingRequest(body({ facts: "1820" })).ok, false);
  assert.equal(parseNumberReadingRequest(body({ structure_request: { phrase: PHRASE, values: [1] } })).ok, false);
  assert.equal(parseNumberReadingRequest(body({ structure_request: { phrase: "שלום לכם" } })).ok, false);
  assert.equal(parseNumberReadingRequest(body({ mode: "gemini" })).ok, false);
});

test("the server computes the values and copies the verses", async () => {
  const { request } = parseNumberReadingRequest(body());
  const material = await structureReadingMaterial(request, read);
  assert.match(material.facts, /בשתי הצלעות המשופעות \(9\): .*ערכן 1820\. 1820 = 70 × 26/);
  assert.match(material.facts, /המילים האחרות \(6\): .*ערכן 898\./);
  assert.match(material.facts, /ביחד 2718\./);
  assert.match(material.facts, /3 פסוקים רצופים/);
  assert.match(material.facts, /7 מילים ו־25 אותיות, וערכו 1326/);
  assert.deepEqual(material.verses.map((v) => v.ref), ["במדבר ו, כד", "במדבר ו, כה", "במדבר ו, כו"]);
  assert.equal(await structureReadingMaterial(request, async () => null), null);
  assert.deepEqual(await findStructureVerses(["שלום", "על", "ישראל"], async () => []), []);
});

test("sentences the filter dropped in round 5 stay; widening claims still go", async () => {
  const { request } = parseNumberReadingRequest(body());
  const { facts, verses } = await structureReadingMaterial(request, read);
  const keep = [
    "בשתי הצלעות המשופעות יושבות 9 מילים, וערכן 1820.",
    "המסגרת, שהשם כתוב בה פעמיים, מתחלקת בערכו של השם.",
    "כל פסוק ארוך מקודמו, והברכה הולכת ומתרחבת.",
    "ברכת כהנים, שלושת הפסוקים שבספר במדבר, עולה לערך 2718.",
    "הפסוק הראשון הוא {א}.",
  ];
  const drop = ["כל פסוק בתורה מסתיים בברכה.", "כך כתוב בזוהר."];
  const out = filterNumberReading([...keep, ...drop].join(" "), { supplied: facts, verses, context: "" }).text;
  for (const s of keep.slice(0, 4)) assert.ok(out.includes(s), s);
  for (const s of drop) assert.ok(!out.includes(s), s);
});

// Round 6 (25.12.2026): true sentences of the live answers that the filter removed.
test("words written in the phrase are not a claim about a source", async () => {
  const { unsupportedSourceClaim } = await import("../supabase/functions/_shared/readingGuard.js");
  const verses = [{ mark: "א", ref: "במדבר ו, כה", text: "יאר יהוה פניו אליך ויחנך" }];
  assert.equal(unsupportedSourceClaim("השם, הכתוב בביטוי 3 פעמים, נמצא גם בצלעות.", verses), false);
  assert.equal(unsupportedSourceClaim("אפשר לקרוא בזה רמז לכך שהשם, הכתוב בתוך הברכה, גם מקיף אותה.", verses), false);
  assert.equal(unsupportedSourceClaim("הכתוב אומר שהשם שומר.", verses), true);
  const across = "אחר כך ״אליך ויחנך ישא יהוה״.";
  assert.equal(unsupportedSourceClaim(across, verses), true); // words that are in no supplied verse
  assert.equal(unsupportedSourceClaim(across, verses, "יאר יהוה פניו אליך ויחנך ישא יהוה פניו"), false); // the reader's own phrase may be quoted
});
