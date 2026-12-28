// "One language, five rooms" in the owner's library (ZURIEL 337, 23.12.2026): true values, public data, every piece with a verdict, no stones.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { METHODS } from "../src/lib/gematria.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), HOME = "src/components/foundation2029/", DOCS = "docs/reviews/royal-foundation-library-337-20261223/";
const data = JSON.parse(read(`${DOCS}language-data.json`)), verdicts = JSON.parse(read(`${DOCS}language-verdicts.json`)), fn = Object.fromEntries(METHODS.map(item => [item.key, item.fn]));
const value = (phrase, method) => fn[method === "משולש" ? "קדמי" : method](phrase), PAGE = read(`${HOME}RoyalLanguage2029.jsx`), PIECES = read(`${HOME}RoyalPieces2029.jsx`), CSS = read(`${HOME}royalLanguage2029.css`);
const CODE = [PAGE, PIECES, CSS, read(`${HOME}royalLanguageKit2029.js`), read(`${HOME}royalLanguageArt2029.js`)].join("\n");

test("every expression really has the value it is shown with, by the site's own engine", () => {
  for (const [n, item] of Object.entries(data.numbers)) for (const [method, row] of Object.entries(item.by)) {
    assert.ok(row.count >= row.phrases.length, `${n} ${method}`);
    for (const phrase of row.phrases) assert.equal(value(phrase, method), Number(n), `${phrase} ${method}`);
  }
  for (const [n, method] of data.series.steps) assert.equal(value(data.series.phrase, method), n, method);
  assert.equal(value(data.verse.text, "רגיל"), data.verse.value ?? 878); assert.equal(data.tower.reduce((sum, [, n]) => sum + n, 0), 1820);
  for (const word of ["משיח", "חשים", "שם חי"]) { assert.equal(value(word, "רגיל"), 358, word); assert.equal(value(word, "מילוי"), 878, word); }
  for (const [word, method] of [["משיח", "רגיל"], ["נחש", "רגיל"], ["סולם", "ריבוע"], ["צינור", "מסתתר"], ["טבעת", "אתבש"]]) { assert.equal(value(word, method), 358, word); assert.ok(PAGE.includes(`["${word}", "${method}"`), word); }
  assert.equal(value("סולם יעקב", "גדול"), 878);
  // Atbach differs between the browser and the server until the owner decides (package 11): no example may lean on it.
  assert.ok(!JSON.stringify(data).includes("אטבח"));
});

test("five rooms, one behaviour: the pieces are written once and the rooms use them", () => {
  for (const id of ["home", "number", "calculator", "books", "world"]) assert.match(PAGE, new RegExp(`<Scene id="${id}"`));
  for (const name of ["NumberRings", "NumberPulse", "LetterSpheres", "ValueWheel", "Ladder", "Bridge", "Medal", "Station"]) { assert.equal(PIECES.split(`function ${name}(`).length, 2, name); assert.match(PAGE, new RegExp(`<${name}\\b|${name}\\(`), name); }
  assert.equal(PAGE.match(/<Station /g).length, 5); assert.match(CSS, /prefers-reduced-motion/); assert.match(CSS, /:not\(\[data-royal\]\)/);
});

test("every piece has one verdict, a reason, a credit and an owner to carry it", () => {
  assert.equal(new Set(verdicts.map(row => row.name)).size, verdicts.length); assert.ok(verdicts.length >= 14);
  for (const row of verdicts) { assert.ok(["משותף", "נשאר של החדר", "בצד כרגע"].includes(row.verdict), row.name); for (const key of ["why", "by", "owner"]) assert.ok(row[key], `${row.name} ${key}`); }
});

test("no stones, no heavy library, no forbidden font, no outside address and no private source", () => {
  assert.doesNotMatch(PAGE + PIECES, /אבן|אבני|ספיר|יהלום|אודם|ברקת/); assert.doesNotMatch(CODE, /from "three|from "d3|serif|Georgia|Courier|Frank Ruhl/);
  assert.doesNotMatch(CODE + JSON.stringify(data) + JSON.stringify(verdicts), /https?:|@[\w-]+\.\w|manager\.json|community\.json|artifact\//);
});

test("the census keeps every stone and marks it as aside", () => {
  const census = JSON.parse(read(`${DOCS}census.json`)), stones = census.flatMap(item => item.alts.filter(alt => /(^|\s)(אבן|אבני)(\s|$)/.test(alt.name)).map(alt => [item, alt]));
  assert.ok(stones.length >= 7); for (const [item, alt] of stones) assert.equal(alt.aside, true, `${item.id}: ${alt.name}`);
  assert.equal(census.find(item => item.id === "method-stones").aside, "all");
  // Nothing about a stone is shown until the owner presses the one button: neither an alternative, nor a recommendation that leans on one.
  for (const item of census.filter(entry => entry.aside !== "all")) assert.doesNotMatch([item.name, item.now || item.advice, item.keeps, ...item.alts.filter(alt => !alt.aside).map(alt => alt.name)].join(" ").replace("היכל האבן והאור", ""), /(^|[^א-ת])[ובלמה]{0,2}(אבן|אבני|אבנים)([^א-ת]|$)/, item.id);
});
