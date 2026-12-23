import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FRAME_ACTIONS, frameAction } from '../scripts/lib/frameActions2029.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('every frame action keeps its five separate fields, and an identity is used once', () => {
  for (const entry of FRAME_ACTIONS) {
    assert.match(entry.id, /^[a-z]+\.[a-z]+$/, entry.id);
    assert.equal(typeof entry.shown, 'string', entry.id);
    assert.ok(entry.name, `${entry.id}: accessible name`);
    assert.equal(entry.textKey, `action.${entry.id}`);
    assert.ok(read(entry.owner), `${entry.id}: owner`);
  }
  for (const field of ['id', 'textKey', 'hook']) assert.equal(new Set(FRAME_ACTIONS.map((entry) => entry[field])).size, FRAME_ACTIONS.length, field);
});

test('a control is found by a mark of the component, never by its wording', () => {
  for (const entry of FRAME_ACTIONS) {
    assert.doesNotMatch(entry.hook, /[\u0590-\u05ff]|aria-label|title=|has-text|text=/, entry.id);
  }
  assert.throws(() => frameAction({ locator() {} }, 'gematria.unknown'), /Unknown frame action/);
});

test('the one action map carries the same identities, and the opened panels name an existing action', () => {
  const map = JSON.parse(read('docs/site-action-map-2029.json'));
  assert.deepEqual(map.frame_actions, JSON.parse(JSON.stringify(FRAME_ACTIONS)));
  const ids = new Set(FRAME_ACTIONS.map((entry) => entry.id));
  for (const entry of FRAME_ACTIONS) if (entry.inside) assert.ok(ids.has(entry.inside), entry.id);
});
