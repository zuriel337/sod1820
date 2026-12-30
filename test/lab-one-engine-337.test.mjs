import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { METHODS, DEPTH_METHODS, methodLabel } from "../src/lib/gematria.js";
import { oneEngine, publicLabDocument, PUBLIC_LAB_PATH } from "../scripts/lib/royal-lab-document.mjs";

// Foundation י4: one word has one answer in the laboratories, in the calculator and on the number page. The document that ships is read here as it ships.
const plain = text => text.replace(/\\u([0-9A-Fa-f]{4})/g, (_, code) => String.fromCharCode(parseInt(code, 16))).replace(/\\xB7/g, "·");
const owner = readFileSync("public/royal337/heichal-v20.html", "utf8");
const shipped = plain(publicLabDocument(owner).get(PUBLIC_LAB_PATH).toString());
const ATBACH_KEY = "אטבח_רבנו_חנאל";
const active = METHODS.find(method => method.key === ATBACH_KEY);

test("the letters of the shipped laboratory count by the site's own table", () => {
  const rows = [...shipped.matchAll(/\{ch:"(.)",[^{}]*?atb:(\d+),dest:"(.)"\}/g)];
  assert.equal(rows.length, 27);
  for (const [, letter, value, to] of rows) {
    assert.equal(Number(value), active.map[letter], letter);
    assert.equal(METHODS[0].fn(to), active.map[letter], `${letter} turns into ${to}`);
  }
  assert.equal(active.fn("משיח"), 352);
  assert.equal(active.fn("נר"), 305);
});

test("the registry of the shipped laboratory: the active method by its own name and version, the retired one off", () => {
  const rows = [...shipped.matchAll(/\{k:"([^"]+)",l:"([^"]+)",a:(!0|!1),e:(?:!0|!1),s:(?:!0|!1),v:(\d+),[^{}]*?fn:(?:"(\w+)"|null)\}/g)];
  const on = rows.filter(row => row[3] === "!0").map(row => row[1]);
  const one = key => rows.filter(row => row[1] === key).map(([, , label, state, version, fn]) => [label, state, version, fn]);
  assert.deepEqual(one(ATBACH_KEY), [[methodLabel(ATBACH_KEY), "!0", "2", "fn_atbach_rabenu_hananel"]]);
  assert.deepEqual(one("אטבח").map(row => row[1]), ["!1"]);
  // Every method the site calculates in Hebrew is on in the laboratory under the same name.
  for (const { key, tag } of [...METHODS, ...DEPTH_METHODS]) if (tag !== "english") assert.ok(on.includes(key), key);
  assert.ok(!/fn_atbach(?!_)[^}]*?a:!0/.test(shipped));
});

test("the worked example adds up, and the old sum is nowhere", () => {
  const example = shipped.match(/\{input:"משיח",steps:\[[^\]]*\],result:352,/)?.[0];
  assert.ok(example);
  assert.deepEqual([...example.matchAll(/contribution:(\d+),running_subtotal:(\d+)/g)].map(row => row.slice(1).map(Number)), [[60, 60], [200, 260], [90, 350], [2, 352]]);
  assert.doesNotMatch(shipped, /(trace_value|canonical_value|result):202\b|אטבח:202/);
});

// A saved place names its method by where it stands in the registry (heichal/<word>/<method>/<style>/<cells>), so the order is what an old finding returns by.
test("a place that was kept before the change still opens the same method, and only the retired one opens as the active one", () => {
  const order = text => [...text.matchAll(/\{k:"([^"]+)",l:"[^"]+",a:!0,e:(?:!0|!1),s:(?:!0|!1),v:\d+,/g)].map(row => row[1]);
  const before = order(plain(owner)), after = order(shipped);
  assert.ok(before.length >= 31, String(before.length)); assert.equal(before.filter(key => key === "אטבח").length, 1);
  assert.deepEqual(after, before.map(key => key === "אטבח" ? ATBACH_KEY : key));
});

// The guest check opens one kept place on the live site. The number it names must stay the one the retired method had, or that check would prove another method.
test("the place that the live check opens is one of the retired method", () => {
  // The document numbers its first twelve methods itself and then adds every other active one, in the order of the registry.
  const all = text => { const first = JSON.parse(`[${text.match(/,ue=\[([^\]]+)\]/)[1]}]`); return first.concat([...text.matchAll(/\{k:"([^"]+)",l:"[^"]+",a:!0,/g)].map(row => row[1]).filter(key => !first.includes(key))); };
  const [, word, at] = readFileSync("scripts/check-site-2029.mjs", "utf8").match(/'heichal\/([^/]+)\/(\d+)\/0\/all'/);
  assert.equal(word, "משיח");
  assert.deepEqual([all(plain(owner))[at], all(shipped)[at]], ["אטבח", ATBACH_KEY]);
});

test("the owner's document is not changed, and a different document stops the build", () => {
  assert.match(owner, /fn_atbach"/);
  assert.throws(() => oneEngine(owner.replace("atb:9", "atb:9,x:1")), /royal_lab_engine_26_of_27/);
  assert.throws(() => oneEngine(oneEngine(owner)), /royal_lab_engine_/);
});

test("the sign of the method follows the name it is shown by", () => {
  const seals = readFileSync("src/components/heichal/methodSeals.js", "utf8");
  assert.ok(seals.includes(`"${methodLabel(ATBACH_KEY)}": "${ATBACH_KEY}"`));
});
