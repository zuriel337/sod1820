// One engine (package 11, ZURIEL 23.12.2026): the same expression and the same method give the same number in the browser and on the server.
// The fixture is a frozen, read-only copy of live fn_method_value answers. A new local method without server values fails here, on purpose.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "./methods-trace-scanner-337.test.mjs";
import { METHODS, DEPTH_METHODS, methodLabel, methodLetters } from "../src/lib/gematria.js";
import { buildMethodProduct } from "../src/lib/research/methodProductExpansion2029.js";
import { canonicalMethodPublicLabel } from "../src/lib/presentation/canonicalPresentation.js";

const { methods, values } = JSON.parse(readFileSync(new URL("./fixtures/one-engine-method-values-20261223.json", import.meta.url), "utf8"));
const local = [...METHODS, ...DEPTH_METHODS];
const phrases = Object.keys(values);
const ATBACH = "אטבח_רבנו_חנאל";

test("every local method has frozen server values, and nothing else is claimed", () => {
  assert.deepEqual(local.map(m => m.key).sort(), [...methods].sort());
  for (const phrase of phrases) {
    assert.equal(values[phrase].length, methods.length, phrase);
    assert.ok(values[phrase].every(Number.isSafeInteger), phrase);
  }
});

// Nothing is held: ZURIEL approved Rabenu Hananel as the site's Atbach (24.12.2026). The list may only shrink.
const HELD = [];
for (const method of local.filter(m => !HELD.includes(m.key))) test(`${method.key}: the browser equals the server on every expression`, () => {
  const at = methods.indexOf(method.key);
  for (const phrase of phrases) assert.equal(method.fn(phrase), values[phrase][at], `${method.key} · ${phrase}`);
});

test("the letter tables cover the whole alphabet, finals included", () => {
  const letters = [..."אבגדהוזחטיכלמנסעפצקרשתךםןףץ"];
  assert.ok(letters.every(c => phrases.some(p => p.includes(c))));
  for (const key of ["אתבש", "אלבם", ATBACH]) {
    const { segs } = methodLetters(key, letters.join(""));
    assert.equal(segs.length, letters.length);
    assert.ok(segs.every(s => s.to !== "?" && s.val > 0), key);
  }
});

test("a method that exchanges letters shows the exchanged letters, worth the server's value, and never the word it was given", () => {
  const word = "משיח", product = methodKey => buildMethodProduct({ methodKey, expression: word, value: local.find(m => m.key === methodKey).fn(word) });
  const shown = Object.fromEntries(["אתבש", "אלבם", ATBACH].map(key => [key, product(key)]));
  assert.deepEqual(Object.values(shown).map(p => p.phrase), ["יבמס", "בישק", "סרצב"]);
  for (const [key, p] of Object.entries(shown)) assert.ok(p.kind === "text" && p.transferable && p.copyText === p.phrase && p.ledger.length === 4, key);
});

test("Atbach is Rabenu Hananel under one public name; the historical table is no longer calculated in the browser", () => {
  const method = METHODS.find(m => m.key === ATBACH);
  assert.match(method.sub, /רבנו חננאל/);
  assert.deepEqual([methodLabel(ATBACH), canonicalMethodPublicLabel(ATBACH), canonicalMethodPublicLabel({ method_key: ATBACH, display_label: "x" })], ["אטב״ח", "אטב״ח", "אטב״ח"]);
  assert.equal(method.fn("משיח"), 352);
  assert.equal(METHODS.find(m => m.key === "אטבח"), undefined);
  assert.equal(methodLetters("אטבח", "משיח"), null);
});

test("what the source software printed: Rabenu Hananel and Rashi, and the browser's table is the first one, letter for letter", () => {
  const { tables, screenshots, posts } = JSON.parse(readFileSync(new URL("./fixtures/atbach-source-evidence-20261223.json", import.meta.url), "utf8"));
  const L = "אבגדהוזחטיכלמנסעפצקרשתךםןףץ", V = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700, 800, 900];
  const base = { "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" }, pairs = text => Object.fromEntries(text.split(" ").flatMap(([a, b]) => [[a, b], [b, a]]));
  const hananel = pairs(tables.hananel), [a, b, c] = tables.rashiCycle, rashi = { ...pairs(tables.rashi), [a]: b, [b]: c, [c]: a };
  const letters = phrase => [...phrase].filter(x => L.includes(x)), sum = list => list.reduce((n, x) => n + V[L.indexOf(x)], 0);
  const of = { hananel: p => sum(letters(p).map(x => hananel[base[x] || x])), rashi: p => sum(letters(p).map(x => rashi[x])) };
  assert.equal(Object.keys(rashi).length, 27);
  const local = METHODS.find(m => m.key === ATBACH).fn, seen = [];
  for (const s of screenshots) for (const method of ["hananel", "rashi"]) if (s[method]) seen.push([s.phrase, s[method] / (s.times || 1), method]);
  for (const p of posts) seen.push([p.phrase, p.value, p.method]);
  for (const [phrase, value, method] of seen) assert.equal(of[method](phrase), value, `${method} · ${phrase}`);
  assert.equal(seen.length, 24);
  const { map } = METHODS.find(m => m.key === ATBACH);
  assert.deepEqual([...L].filter(x => map[x] !== V[L.indexOf(hananel[base[x] || x])]), []);
  for (const [phrase, value, method] of seen.filter(row => row[2] === "hananel")) assert.equal(local(phrase), value, phrase);
  assert.equal(local("יהוה ומשיח ילחמו"), 776);
});
