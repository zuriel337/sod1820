import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SURPRISE_DESTINATIONS_2029, nextSurprise2029 } from '../src/lib/surprise2029.js';

test('the die never repeats the last place or the current page, and always lands on one of the listed places', () => {
  assert.equal(new Set(SURPRISE_DESTINATIONS_2029).size, SURPRISE_DESTINATIONS_2029.length);
  for (let i = 0; i < 400; i += 1) {
    const last = SURPRISE_DESTINATIONS_2029[i % 25], here = SURPRISE_DESTINATIONS_2029[(i * 7 + 3) % 25];
    const next = nextSurprise2029(SURPRISE_DESTINATIONS_2029, [last, here], () => (i % 100) / 100);
    assert.ok(SURPRISE_DESTINATIONS_2029.includes(next));
    assert.ok(next !== last && next !== here, `${last} ${here} -> ${next}`);
  }
  assert.equal(nextSurprise2029(['358'], ['358'], () => 0), '358', 'a list with one place still answers');
  assert.equal(nextSurprise2029(SURPRISE_DESTINATIONS_2029, [], () => 1), SURPRISE_DESTINATIONS_2029.at(-1), 'the edge of the range stays inside the list');
});

test('the die has a name, respects still motion and never keeps a timer after the page changes', () => {
  const bar = readFileSync(new URL('../src/components/experience2029/RoyalShellBar2029.jsx', import.meta.url), 'utf8');
  assert.match(bar, /className="rs-die"[^>]*aria-label="הפתיעו אותי"/);
  assert.match(bar, /prefers-reduced-motion: reduce/);
  assert.match(bar, /data-s29-motion/);
  assert.match(bar, /useEffect\(\(\) => \(\) => clearTimeout\(timer\.current\), \[\]\)/);
});
