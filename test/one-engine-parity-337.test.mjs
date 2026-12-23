// One engine (package 11, ZURIEL 23.12.2026): the same expression and the same method give the same number in the browser and on the server.
// The fixture is a frozen, read-only copy of live fn_method_value answers. A new local method without server values fails here, on purpose.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

for (const method of local) test(`${method.key}: the browser equals the server on every expression`, () => {
  const at = methods.indexOf(method.key);
  for (const phrase of phrases) assert.equal(method.fn(phrase), values[phrase][at], `${method.key} · ${phrase}`);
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

test("Atbach spells the letters it counts, and carries no attribution", () => {
  assert.equal(methodLetters("אטבח", "משיח").word, "סןצב");
  assert.equal(METHODS.find(m => m.key === "אטבח").fn("משיח"), 202);
  const { sub, soul } = METHODS.find(m => m.key === "אטבח");
  assert.doesNotMatch(`${sub} ${soul}`, /מהרש|רש["״]י|חננ?אל/);
});
