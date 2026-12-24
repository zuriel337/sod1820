// One engine (package 11, ZURIEL 23.12.2026): the same expression and the same method give the same number in the browser and on the server.
// The fixture is a frozen, read-only copy of live fn_method_value answers. A new local method without server values fails here, on purpose.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "./methods-trace-scanner-337.test.mjs";
import { METHODS, DEPTH_METHODS, methodLetters } from "../src/lib/gematria.js";

const { methods, values } = JSON.parse(readFileSync(new URL("./fixtures/one-engine-method-values-20261223.json", import.meta.url), "utf8"));
const local = [...METHODS, ...DEPTH_METHODS];
const phrases = Object.keys(values);

test("every local method has frozen server values, and nothing else is claimed", () => {
  assert.deepEqual(local.map(m => m.key).sort(), [...methods].sort());
  for (const phrase of phrases) {
    assert.equal(values[phrase].length, methods.length, phrase);
    assert.ok(values[phrase].every(Number.isSafeInteger), phrase);
  }
});

// Held for the owner: the browser and the server hold two different Atbach tables, and the source agrees with neither in full (the last test).
// ZURIEL 23.12.2026: no value changes just to make the two equal. The list may only shrink.
const HELD = ["אטבח"];
for (const method of local.filter(m => !HELD.includes(m.key))) test(`${method.key}: the browser equals the server on every expression`, () => {
  const at = methods.indexOf(method.key);
  for (const phrase of phrases) assert.equal(method.fn(phrase), values[phrase][at], `${method.key} · ${phrase}`);
});

test("a held method is still different; once it is equal it leaves the list", () => {
  for (const key of HELD) assert.ok(phrases.some(phrase => local.find(m => m.key === key).fn(phrase) !== values[phrase][methods.indexOf(key)]), key);
});

test("the letter tables cover the whole alphabet, finals included", () => {
  const letters = [..."אבגדהוזחטיכלמנסעפצקרשתךםןףץ"];
  assert.ok(letters.every(c => phrases.some(p => p.includes(c))));
  for (const key of ["אתבש", "אלבם", "אטבח"]) {
    const { segs } = methodLetters(key, letters.join(""));
    assert.equal(segs.length, letters.length);
    assert.ok(segs.every(s => s.to !== "?" && s.val > 0), key);
  }
});

test("Atbach carries no attribution while its method is undecided", () => {
  const { sub, soul } = METHODS.find(m => m.key === "אטבח");
  assert.doesNotMatch(`${sub} ${soul}`, /מהרש|רש["״\u0027]י|חננ?אל/);
});

test("what the source software printed: Rabenu Hananel and Rashi, and the browser's table is the first one with two slips (ה↔נ, and a final ך)", () => {
  const { tables, screenshots, posts } = JSON.parse(readFileSync(new URL("./fixtures/atbach-source-evidence-20261223.json", import.meta.url), "utf8"));
  const L = "אבגדהוזחטיכלמנסעפצקרשתךםןףץ", V = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700, 800, 900];
  const base = { "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" }, pairs = text => Object.fromEntries(text.split(" ").flatMap(([a, b]) => [[a, b], [b, a]]));
  const hananel = pairs(tables.hananel), [a, b, c] = tables.rashiCycle, rashi = { ...pairs(tables.rashi), [a]: b, [b]: c, [c]: a };
  const letters = phrase => [...phrase].filter(x => L.includes(x)), sum = list => list.reduce((n, x) => n + V[L.indexOf(x)], 0);
  const of = { hananel: p => sum(letters(p).map(x => hananel[base[x] || x])), rashi: p => sum(letters(p).map(x => rashi[x])) };
  assert.equal(Object.keys(rashi).length, 27);
  const local = METHODS.find(m => m.key === "אטבח").fn, seen = [];
  for (const s of screenshots) for (const method of ["hananel", "rashi"]) if (s[method]) seen.push([s.phrase, s[method] / (s.times || 1), method]);
  for (const p of posts) seen.push([p.phrase, p.value, p.method]);
  for (const [phrase, value, method] of seen) assert.equal(of[method](phrase), value, `${method} · ${phrase}`);
  assert.equal(seen.length, 24);
  const { map } = METHODS.find(m => m.key === "אטבח");
  assert.deepEqual([...L].filter(x => map[x] !== V[L.indexOf(hananel[base[x] || x])]), ["ה", "נ", "ך", "ן"]);
  assert.notEqual(local("יהוה ומשיח ילחמו"), 776);
});
