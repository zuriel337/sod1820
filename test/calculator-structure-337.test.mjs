import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { hebrewWords, wordTriangle } from '../supabase/functions/_shared/wordTriangle.js';

test('a phrase of fifteen words stands as five rows, in order, and other counts make no triangle', () => {
  const words = hebrewWords('יְבָרֶכְךָ יְהוָה וְיִשְׁמְרֶךָ. יָאֵר יְהוָה פָּנָיו אֵלֶיךָ וִיחֻנֶּךָּ. יִשָּׂא יְהוָה פָּנָיו אֵלֶיךָ וְיָשֵׂם לְךָ שָׁלוֹם');
  assert.equal(words.length, 15);
  assert.deepEqual(wordTriangle(15).rows.map(row => row.length), [1, 2, 3, 4, 5]);
  assert.equal(wordTriangle(7), null);
  assert.equal(hebrewWords('משיח 358'), null);
});

test('the structure panel loads only when opened and asks for a reading only on a press', () => {
  const area = fs.readFileSync('src/components/gematria2029/CalculatorStructuresArea337.jsx', 'utf8');
  const panel = fs.readFileSync('src/components/gematria2029/CalculatorStructure2029.jsx', 'utf8');
  assert.match(area, /React\.lazy\(\(\) => import\("\.\/CalculatorStructure2029\.jsx"\)\)/);
  assert.doesNotMatch(area, /import CalculatorStructure2029 from/);
  assert.equal((panel.match(/analyze\(/g) || []).length, 1);
  assert.match(panel, /onClick=\{\(\) => run\("regular"\)\}/);
});

test('every verse offered at the foot of the calculator stands as a triangle', () => {
  const area = fs.readFileSync('src/components/gematria2029/CalculatorStructuresArea337.jsx', 'utf8');
  const verses = [...area.matchAll(/\["[^"]+", "([^"]+)"\]/g)].map(m => m[1]);
  assert.equal(verses.length, 3);
  for (const verse of verses) assert.ok(wordTriangle(hebrewWords(verse).length), verse);
});
