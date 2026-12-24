// node scripts/royal-number/takeapart/check.mjs  (guards the frozen reading against a copying mistake)
import assert from "node:assert/strict";
import "../forms/check.mjs";
import { calcGem, GEM } from "../../../src/lib/gematriaCore.js";
import { ALEF, KADMI, MORE, WORDS, base } from "./data.js";

const sum = list => list.reduce((a, b) => a + b, 0), SOFIT = { ך: 500, ם: 600, ן: 700, ף: 800, ץ: 900 };
[...ALEF].forEach((c, i) => assert.equal(sum([...ALEF.slice(0, i + 1)].map(x => GEM[x])), KADMI[c], `kadmi ${c}`));
for (const [w, d] of Object.entries(MORE)) {
  const L = [...w], v = L.map(c => GEM[c]), prefix = v.map((_, i) => sum(v.slice(0, i + 1)));
  assert.equal(sum(L.map(c => KADMI[base(c)])), d.kadmi, `kadmi ${w}`);
  assert.deepEqual(prefix, d.rows, `rows ${w}`);
  assert.equal(sum(prefix), d.ribua, `ribua ${w}`);
  assert.equal(sum(v.map((x, i) => x * (i + 1))), d.stair, `stair ${w}`);
  assert.equal(sum(L.map(c => SOFIT[c] ?? GEM[c])), d.gadol, `gadol ${w}`);
  assert.equal(sum(L.map(c => (SOFIT[c] ? ALEF.indexOf(base(c)) : ALEF.indexOf(c)) + 1)), d.siduri, `siduri ${w}`);
  assert.equal(WORDS[w].miluy - calcGem(w), d.hidden, `hidden ${w}`);
}
console.log("further methods consistent");
