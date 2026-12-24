// Guards the frozen engine reading against a copying mistake: node scripts/royal-number/forms/check.mjs
import assert from "node:assert/strict";
import { calcGem, GEM } from "../../../src/lib/gematriaCore.js";
import { ALEF, LETTERS, WORDS, base, letter } from "./data.js";

const sum = list => list.reduce((a, b) => a + b, 0);
for (const [c, [name, miluy, demiluy, atbash, albam]] of Object.entries(LETTERS)) {
  const i = ALEF.indexOf(c);
  assert.equal(calcGem(name), miluy, `miluy ${c}`);
  assert.equal(sum([...name].map(x => calcGem(letter(x)[0]))), demiluy, `demiluy ${c}`);
  assert.equal(GEM[ALEF[21 - i]], atbash, `atbash is the mirror ${c}`);
  assert.equal(GEM[ALEF[(i + 11) % 22]], albam, `albam is the half turn ${c}`);
}
for (const [w, d] of Object.entries(WORDS)) {
  const L = [...w];
  assert.equal(calcGem(w), d.ragil, `ragil ${w}`);
  for (const [k, col] of [["miluy", 1], ["demiluy", 2], ["atbash", 3], ["albam", 4]]) assert.equal(sum(L.map(c => letter(c)[col])), d[k], `${k} ${w}`);
  assert.deepEqual(L.slice(1).map((c, i) => Math.abs(GEM[c] - GEM[L[i]])), d.steps, `steps ${w}`);
  assert.equal(sum(d.steps), d.misratar, `misratar ${w}`);
  assert.ok(L.every(c => ALEF.includes(base(c))));
}
console.log(`engine reading consistent: ${Object.keys(WORDS).length} words, 22 letters`);
