import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync('src/components/gematria2029/CalculatorCommunity337.jsx', 'utf8');
const css = fs.readFileSync('src/components/gematria2029/calculatorTools337.css', 'utf8');

test('the community line reads the site\'s own rhythm reader and loads it only when idle', () => {
  assert.match(src, /import\("\.\.\/\.\.\/lib\/research\/researchMetrics2029\.js"\)/);
  assert.match(src, /readCommunityRhythm\(/);
  assert.match(src, /requestIdleCallback/);
  assert.doesNotMatch(src, /supabase|\.rpc\(|fetch\(/);
});

test('it counts the shares that opened a conversation, shows nothing when there are none, and keeps its height', () => {
  assert.match(src, /rhythm\.threads\?\.\[/);
  assert.match(src, /return week \? /);
  assert.match(css, /p\.community337 \{ height: 44px;/);
});
