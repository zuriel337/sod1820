// Faults found by the independent live review (ZURIEL 27.12.2026): the sign-in form on a phone and links told apart only by colour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const plain = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('the sign-in page on a phone puts the form before the long texts and keeps every text', () => {
  const css = plain(read('src/pages/auth2029.css')), page = read('src/pages/Auth2029Page.jsx'), entry = read('src/components/auth2029/AccountEntry2029.jsx');
  const phone = css.slice(css.indexOf('.sod29-auth:has(>.sod29-auth-card)'));
  assert.match(phone, /\.sod29-auth-intro>p\{order:1/);
  assert.match(phone, /\.sod29-auth-method-note,\.sod29-auth-alternatives\)\{order:1\}/);
  assert.match(css, /\[data-auth-state="guest"\]\)\{min-block-size:700px\}/, 'the place of the form is kept while the ways to sign in load');
  assert.doesNotMatch(phone, /display:none/, 'nothing is removed from the page');
  assert.match(page, /signin\.leave/); assert.match(entry, /data-signup-updates-policy/);
});

test('a link inside a sentence is told apart by a line and not by colour alone', () => {
  assert.match(plain(read('src/pages/community2029.css')), /\.sod29-community-body>a:not\(\[class\]\)\{text-decoration:underline/);
  assert.match(plain(read('src/pages/post2029-reading.css')), /p\[data-sod-role="prose"\]>a:not\(\[class\]\)\{text-decoration-line:underline/);
});
