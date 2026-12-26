// The priestly blessing as the living example of a crossing (ZURIEL 25.12.2026): the words are those of the Torah, the numbers are the engine's, and one component serves the Hall and Post 5084.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BIRKAT_ROWS, BIRKAT_SPATIAL_ID, BIRKAT_STONES, FRAME, HEART, MEETS, printed, sumOf } from "../src/lib/research/birkatKohanim2029.js";
import { METHODS } from "../src/lib/gematria.js";
import { crossExample } from "../src/components/heichal/royal20/live.js";
const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8"), regular = METHODS.find(m => m.key === "רגיל").fn;

test("the fifteen words are Numbers 6:24-26 of the canonical text, letter by letter", () => {
  const plain = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" }, letters = BIRKAT_ROWS.flat().join("").replace(/[ךםןףץ]/g, c => plain[c]);   // that file writes no final forms
  assert.equal(BIRKAT_STONES.length, 15); assert.ok(read("tools/els/data/tk-letters.txt").includes(letters));
});
test("the numbers are the engine's own: 1,820 outside, 898 inside, and the expression it meets", () => {
  const words = stones => stones.map(s => s.word).join(" ");
  assert.deepEqual([FRAME.length, sumOf(FRAME), regular(words(FRAME))], [9, 1820, 1820]); assert.deepEqual([HEART.length, sumOf(HEART), regular(words(HEART))], [6, 898, 898]);
  assert.equal(sumOf(BIRKAT_STONES), 2718); assert.equal(MEETS.value, 898); assert.equal(regular(MEETS.phrase), 898); assert.equal(printed("יהוה"), "ידו״ד");
  // The page of the Hall holds the opening line without loading the structure, so the line is held here to the engine and to the structure.
  assert.deepEqual({ ...crossExample }, { expression: MEETS.phrase, method: MEETS.method, resultValue: MEETS.value }); assert.equal(crossExample.resultValue, regular(crossExample.expression));
});
test("one component, loaded when it is needed, in the room of the crossings and in the reserved place of the Post", () => {
  const post = read("src/pages/Post2029Page.jsx"), hall = read("src/pages/Heichal2029Page.jsx"), part = read("src/components/heichal/birkat/BirkatCrossing2029.jsx");
  assert.ok(post.includes(`data-spatial-reveal="${BIRKAT_SPATIAL_ID}"`) && read("src/pages/post2029-reading.css").includes(`data-spatial-reveal="${BIRKAT_SPATIAL_ID}"`));
  for (const page of [post, hall]) { assert.match(page, /import\("\.\.\/components\/heichal\/birkat\/BirkatCrossing2029\.jsx"\)/); assert.doesNotMatch(page, /import BirkatCrossing|birkatKohanim2029/); }
  assert.match(part, /התאמה, לא הוכחה/); assert.doesNotMatch(part, /בעל(י|ים)? האתר|הבעלים/);
});
