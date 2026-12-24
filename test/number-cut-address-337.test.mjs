// Package 12.3: the chosen letters of a number page live in its address and come back from it.
import test from "node:test";
import assert from "node:assert/strict";
import { numberCutCode as code, numberCutIds as ids, readNumberCut, withNumberCut } from "../src/lib/research/numberCutAddress2029.js";
import { canonicalCut, cutOrdinals } from "../src/lib/research/gematriaFindingIdentity.js";

const cells = rows => rows.flatMap((length, r) => Array.from({ length }, (_, c) => ({ id: `${r}-${c}` })));
const line = cells([9]), square = cells([3, 3, 3]);

test("a cut is written once, whatever the order of the clicks, and reads back exactly", () => {
  assert.equal(code(["0-5", "0-2", "0-3", "0-2"], line), "9.2-3.5");
  assert.deepEqual(ids("9.2-3.5", line), ["0-2", "0-3", "0-5"]);
  assert.deepEqual(cutOrdinals(ids("9.2-3.5", line), [9]), [2, 3, 5], "the ordinals of the finding identity");
});

test("the same letters in a square have the same address", () => {
  assert.equal(code(["0-2", "1-0", "1-2"], square), "9.2-3.5");
  assert.deepEqual(ids("9.2-3.5", square), ["0-2", "1-0", "1-2"]);
});

test("no cut, all the letters and an unknown cell write nothing", () => {
  assert.equal(code([], line), null);
  assert.equal(code(line.map(cell => cell.id), line), null);
  assert.equal(code(["4-4"], line), null);
  assert.equal(code(null, line), null);
  const long = cells([700]);
  assert.equal(code(long.filter((_, i) => i % 2).map(cell => cell.id), long), null, "too long for an address: not written, never shortened");
});

test("a cut that does not fit is refused and never approximated", () => {
  for (const bad of ["8.2-3", "9.9", "9.5-2", "9.0-8", "9", "9.", "9.a", "9.1--2", "", null, "9.1&x=1", "99999.1"]) assert.equal(ids(bad, line), null, String(bad));
  assert.equal(ids("9.1", null), null);
});

test("only the cut changes in an address", () => {
  const base = "/number/424?focus=%D7%9E%D7%A9%D7%99%D7%97%20%D7%91%D7%9F&method=x&utm=a+b#rf-parts";
  const cut = withNumberCut(base, "9.2-3.5");
  assert.equal(cut, base.replace("#", "&cut=9.2-3.5#"));
  assert.equal(readNumberCut(new URL(cut, "https://x.invalid").search), "9.2-3.5");
  assert.equal(withNumberCut(cut, "9.1"), base.replace("#", "&cut=9.1#"));
  assert.equal(withNumberCut(cut, null), base);
  assert.equal(withNumberCut("/number/424", "9.1"), "/number/424?cut=9.1");
  assert.equal(withNumberCut("/number/424?cut=9.1", null), "/number/424");
  assert.equal(withNumberCut("/number/424?cutting=1", null), "/number/424?cutting=1");
  assert.equal(withNumberCut("/number/424?focus=" + "a".repeat(1190), "9.1").includes("cut="), false, "a saved step keeps an address it can open");
});

test("an address with something else in the cut is ignored", () => {
  for (const bad of ["?cut=", "?cut=<b>", "?cut=1.2.x", "", null, "?cut=" + "1.".repeat(400)]) assert.equal(readNumberCut(bad), null);
  assert.deepEqual(canonicalCut([1], 9), { ok: true, cut: [1] });
});
