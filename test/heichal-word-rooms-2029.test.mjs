// The hall of words, a proposal in the review (scripts/royal-books/words): the logic of the three rooms on a small dictionary, and that none of it reaches the product.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as W from "../scripts/royal-books/words/model.js";
import { HALL_REGISTRATIONS } from "../src/data/hallRegistrations2029.js";

// entry: [pointed, head, how sure, meaning, kind, times, the Hebrew an Aramaic word answers, sound]
const L = W.openLexicon({
  lex: { 1: ["שָׁלֵם", 1, 1, "be complete", 1, 10, 0, "shalem"], 2: ["שָׁלוֹם", 1, 1, "peace", 0, 200, 0, "shalom"], 3: ["שְׁלֹמֹה", 1, 1, "Solomon", 2, 290, 0, ""], 4: ["שְׁלָם", 1, 1, "peace", 3, 4, 2, ""],
    5: ["יָרָה", 5, 1, "shoot", 1, 80, 0, ""], 6: ["תּוֹרָה", 5, 1, "instruction", 0, 219, 0, "torah"], 7: ["צֶמַח", 7, 1, "branch", 0, 12, 0, ""], 8: ["חָמֵץ", 8, 1, "leaven", 0, 11, 0, ""], 9: ["מֹחַץ", 9, 0, "", 0, 1, 0, ""] },
  forms: { "שלום": [2, 160, 3, 2], "בשלום": [2, 40], "שלם": [1, 10, 4, 4], "תורה": [6, 40], "צמח": [7, 12], "חמץ": [8, 11], "מחץ": [9, 1] },
});

test("a written word leads to its entries, the common one first, and to one family", () => {
  assert.deepEqual(W.entriesOf(L, "שלום").map(e => e.id), [2, 3]);
  const family = W.familyOf(L, L.entry(2)); assert.equal(family.head.word, "שלם"); assert.equal(family.sure, 1);
  assert.deepEqual(family.words.map(x => [x.word, x.side]), [["שלום", 0], ["שלם", 0], ["שלם", 1], ["שלמה", 2]]);
  assert.deepEqual([...W.formsFor(L, [2])], ["שלום", "בשלום"]); assert.deepEqual(W.entriesOf(L, "גלידה"), []);
});
test("a letter of the root stands under its own, and a letter that changed or fell is said", () => {
  const show = (w, r) => { const p = W.pillars(w, r); return p.gaps.map((g, i) => g + (p.cells[i] ? `[${p.cells[i].letter}${{ stands: "", changed: "~", fell: "-" }[p.cells[i].state]}]` : "")).join(""); };
  assert.equal(show("שלום", "שלם"), "[ש][ל]ו[ם]"); assert.equal(show("ממלכה", "מלך"), "מ[מ][ל][כ]ה"); assert.equal(show("תורה", "ירה"), "ת[ו~][ר][ה]"); assert.equal(show("סוד", "יסד"), "[י-][ס]ו[ד]");
  for (const [w, r] of [["שלום", "שלם"], ["תורה", "ירה"], ["משיח", "משח"]]) { const p = W.pillars(w, r); assert.equal(p.gaps.map((g, i) => g + (p.cells[i] && p.cells[i].state !== "fell" ? p.cells[i].letter : "")).join(""), w, "no letter of the word is lost"); }
});
test("the mirrors use the site's own methods and keep a word as it is written", () => {
  const turn = W.reflect(L, "צמח", "turn"); assert.equal(turn.back, "חמץ"); assert.deepEqual(turn.found, ["חמץ"]); assert.equal(turn.value, turn.other);
  assert.equal(W.reflect(L, "ששך", "atbash").back, "בבל"); assert.equal(W.reflect(L, "אב", "albam").back, "למ".replace(/מ$/, "ם")); assert.deepEqual(W.reflect(L, "שלום", "atbash").found, []);
  assert.deepEqual(W.ordersOf(L, "צמח").map(o => o.word), ["חמץ", "מחץ"]); assert.equal(W.usual(L, "צמח", "orders").of, 4);
});
test("a ray says what kind of link it is, and a value never passes from one language to another", () => {
  const bridges = JSON.parse(readFileSync(new URL("../scripts/royal-books/words/bridges.json", import.meta.url), "utf8")), rays = W.raysOf(L, "שלום", L.entry(2), bridges.rows);
  assert.deepEqual(rays.map(r => [r.id, r.kind]), [["aramaic", "מקבילה במילון"], ["english", "תרגום מן המילון"], ["sound", "תעתיק, לא תרגום"]]); assert.deepEqual(rays[2].values, []);
  assert.equal(W.englishValue("secret"), W.valueOf("סוד")); assert.deepEqual(W.fromEnglish(L, "Peace").map(e => e.word), ["שלום"]);
  for (const b of bridges.rows.filter(b => b.value)) assert.equal(W.englishValue(b.foreign, W.ENGLISH.find(m => m[1] === b.method)[0]), b.value, b.foreign);
  assert.ok(bridges.chance.equal / bridges.chance.byChance < 1.5 && bridges.chance.asMany > .05, "the room says that equality alone is at the level of chance");
});
test("it is a proposal only: the room stays closed on the site and the dictionary is not in the repository", () => {
  assert.equal(HALL_REGISTRATIONS.find(r => r.surfaceId === "product:hall:mirrors").availability.state, "BUILDING");
  for (const file of ["src/components/heichal/royal20/Hall.jsx", "src/components/heichal/methods/spaces.js", "src/lib/research/hallFocus2029.js"]) assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), /royal-books|lab=words/);
  const text = readFileSync(new URL("../scripts/royal-books/words/Words.jsx", import.meta.url), "utf8"); assert.doesNotMatch(text, /בעלים|לאישורך/); assert.match(text, /לפי מילון סטרונג, ולא הכרעה של האתר/);
});
