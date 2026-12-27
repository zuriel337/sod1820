// A documentation picture appears in its place and does not jump into it (live review, ZURIEL 27.12.2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const plain = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('a treasury picture is shown only once its size is known, and also when it fails', () => {
  assert.match(plain(read('src/components/research/realityTreasury2029.css')), /\.tr29-doc-open img\[data-wait\]\{visibility:hidden\}/);
  const rule = read('src/lib/research/realityTreasury2029.js');
  assert.match(rule, /onLoad: seen2029, onError: seen2029, ref:/);
  for (const file of ['RealityTreasury2029', 'RealityHall2029']) {
    const source = read(`src/components/research/${file}.jsx`);
    assert.equal(source.match(/\{\.\.\.treasuryPicture2029\}/g)?.length, 1, file);
  }
});
