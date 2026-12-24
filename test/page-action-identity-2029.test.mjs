// The list behind the pages' fixed identities (package 15, second scope), and the judge of accessible names. No browser.
// The controls themselves are checked on the built palace in page-action-identity-2029.browser.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FRAME_ACTIONS } from '../scripts/lib/frameActions2029.mjs';
import { PAGE_ACTIONS, siteAction } from '../scripts/lib/pageActions2029.mjs';
import { beyondKnown, nameFindings } from '../scripts/lib/actionNames2029.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const RECORDED = JSON.parse(read('test/fixtures/page-action-names-2029.json')).findings;
/** The recorded list may only shrink. Lower this number when an entry leaves it; it is never raised. */
const RECORDED_AT_MOST = 5;

test('every page action has the same five fields as the frame, each its own', () => {
  const ids = new Set(FRAME_ACTIONS.map((entry) => entry.id)), keys = new Set(FRAME_ACTIONS.map((entry) => entry.textKey));
  for (const entry of PAGE_ACTIONS) {
    assert.match(entry.id, /^[a-z]+\.[a-z]+$/, 'an id is constant and never carries wording');
    for (const field of ['shown', 'name', 'textKey', 'owner', 'hook']) assert.equal(typeof entry[field], 'string', `${entry.id}: ${field}`);
    assert.ok(entry.name.trim(), `${entry.id}: an accessible name`);
    assert.equal(entry.textKey, `action.${entry.id}`);
    assert.equal(entry.hook, `[data-action-id="${entry.id}"]`, `${entry.id}: found by its identity alone`);
    assert.ok(!ids.has(entry.id) && !keys.has(entry.textKey), `${entry.id}: listed twice`);
    ids.add(entry.id); keys.add(entry.textKey);
  }
});

test('a window named in the list is opened by a listed action', () => {
  const ids = new Set([...FRAME_ACTIONS, ...PAGE_ACTIONS].map((entry) => entry.id));
  assert.deepEqual(PAGE_ACTIONS.filter((entry) => entry.inside && !ids.has(entry.inside)).map((entry) => entry.id), []);
});

test('the list and the components agree: every identity is drawn by its owner, and nothing draws an identity that is not listed', () => {
  const drawn = [];
  for (const file of readdirSync(join(root, 'src'), { recursive: true }).map(String)) {
    if (!/\.jsx?$/.test(file) || /\.test\.jsx?$/.test(file)) continue;
    for (const [, id] of read(join('src', file)).matchAll(/data-action-id["']?\s*[=:]\s*\{?["']([^"']+)["']/g)) drawn.push(`${id} in src/${file.replaceAll('\\', '/')}`);
  }
  const listed = PAGE_ACTIONS.map((entry) => `${entry.id} in ${entry.owner}`);
  assert.deepEqual([...new Set(drawn)].sort(), listed.sort());
});

test('the one action map carries both lists', () => {
  const map = JSON.parse(read('docs/site-action-map-2029.json'));
  assert.deepEqual(map.page_actions, JSON.parse(JSON.stringify(PAGE_ACTIONS)));
  assert.deepEqual(map.frame_actions, JSON.parse(JSON.stringify(FRAME_ACTIONS)));
});

test('one lookup answers for the frame and for the pages, and refuses an unknown id', () => {
  const page = { locator: (hook) => ({ filter: (options) => ({ hook, options }) }) };
  assert.equal(siteAction(page, 'library.search').hook, '[data-action-id="library.search"]');
  assert.equal(siteAction(page, 'more.open').hook, FRAME_ACTIONS.find((entry) => entry.id === 'more.open').hook);
  assert.throws(() => siteAction(page, 'no.such'), /Unknown site action/);
});

test('names are judged apart from identities: a missing or repeated name is a finding, a rewording is not', () => {
  const named = (id, name) => ({ id, name });
  assert.deepEqual(nameFindings('s', [named('a.one', 'שמירה'), named('a.two', 'שיתוף'), named(null, 'סגירה')]), []);
  assert.deepEqual(nameFindings('s', [named('a.one', ''), named(null, ' × ')]), [{ state: 's', kind: 'missing', controls: { 'a.one': 1, unlisted: 1 } }]);
  const repeated = nameFindings('s', [named('a.one', 'שמירה'), named('a.two', ' שמירה ')]);
  assert.deepEqual(repeated, [{ state: 's', kind: 'repeated', controls: { 'a.one': 1, 'a.two': 1 }, name: 'שמירה' }]);
  const known = [{ state: 's', kind: 'repeated', controls: { 'a.one': 1, 'a.two': 1 } }];
  assert.deepEqual(beyondKnown(repeated, known), [], 'recorded');
  assert.deepEqual(beyondKnown(nameFindings('s', [named('a.one', 'שמור'), named('a.two', 'שמור')]), known), [], 'reworded, still the recorded one');
  assert.deepEqual(beyondKnown([], known), [], 'fixed: a shorter list is never a failure');
  assert.equal(beyondKnown(nameFindings('other', [named('a.one', 'x'), named('a.two', 'x')]), known).length, 1, 'another page state');
  assert.equal(beyondKnown(nameFindings('s', [named('a.one', 'x'), named('a.two', 'x'), named('a.two', 'x')]), known).length, 1, 'grown');
  assert.equal(beyondKnown([...repeated, ...repeated], known).length, 1, 'one entry covers one finding');
});

test('the recorded names list only shrinks, and speaks in identities', () => {
  assert.ok(RECORDED.length <= RECORDED_AT_MOST, `${RECORDED.length} recorded, at most ${RECORDED_AT_MOST}`);
  const ids = new Set([...PAGE_ACTIONS.map((entry) => entry.id), 'unlisted']);
  for (const entry of RECORDED) {
    assert.ok(['missing', 'repeated'].includes(entry.kind) && entry.state && entry.why, JSON.stringify(entry));
    assert.deepEqual(Object.keys(entry.controls).filter((id) => !ids.has(id)), []);
  }
});
