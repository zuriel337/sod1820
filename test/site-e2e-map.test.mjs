// Keeps the end-to-end map honest (ZURIEL 26.11.2026): the generated action map is current, every scenario result in the families file
// is a line that scripts/qa-site-2029.mjs can actually print, ids are unique, and the report never calls a scenario PASS without a result.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { postPanelFollowAllowed } from '../src/lib/research/postFollowOpenStore2029.js';
import { CONTENT_SERIES_2029 } from '../src/lib/research/contentSeries2029Identity.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const { families, content_action_coverage: contentActions } = JSON.parse(read('qa/site-e2e-families.json'));

test('the generated site action map is current', () => {
  const run = spawnSync('node', ['scripts/map-site-actions-2029.mjs', '--check'], { cwd: root.pathname, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});

test('every 2029 route has an explicit Follow, Save and Share acceptance disposition', () => {
  const paths = JSON.parse(read('docs/site-action-map-2029.json')).routes.map(route => route.path);
  const covered = contentActions.flatMap(group => group.paths);
  assert.equal(new Set(covered).size, covered.length);
  assert.deepEqual([...covered].sort(), [...new Set(paths)].sort(), 'classify added and changed routes in the existing QA map');
  for (const group of contentActions) {
    assert.ok(['verified_flow','producer_only','unverified','not_applicable','gated','management'].includes(group.follow));
    assert.ok(['context','domain','after_open','gated','none'].includes(group.save));
    assert.ok(['frame','gated'].includes(group.share));
    assert.ok(group.basis.trim());
  }
});

test('a catalog uses the canonical Follow for eligible, resolved categories and series only', () => {
  const catalog = read('src/pages/Posts2029Page.jsx');
  const box = read('src/components/PostFollowBox.jsx');
  const home = read('src/components/experience2029/HomeComposition2029.jsx');
  const bell = read('src/components/experience2029/SeriesBell2029.jsx');
  assert.match(catalog, /state\.total > 0 && \["category", "series"\]\.includes\(scope\.kind\) \? <PostFollowBox variant="2029" scope=\{scope\}/);
  assert.match(box, /item\.state === "ready" \? <WatchButton/);
  assert.match(home, /<SeriesBell2029 seriesKey=\{series\.key\} label=\{series\.label\}/);
  assert.match(bell, /fetchPostFollowTargets2029\([\s\S]*view\.kind === "live"[\s\S]*<WatchButton/);
  assert.equal(postPanelFollowAllowed('posts_category_footer_2029', 'cat:בחירות'), true);
  assert.equal(postPanelFollowAllowed('posts_category_footer_2029', 'series:reality-map'), false);
  assert.equal(postPanelFollowAllowed('posts_series_footer_2029', 'cat:בחירות'), false);
  assert.equal(postPanelFollowAllowed('posts_search_2029', 'author:צבי'), false);
  assert.equal(postPanelFollowAllowed('posts_search_2029', 'topic:importance'), false);
  for (const { key } of CONTENT_SERIES_2029) assert.equal(postPanelFollowAllowed('posts_series_footer_2029', `series:${key}`), true);
  const publisher = spawnSync(process.execPath, ['scripts/generate-follow-content-series-only.mjs', '--check'], { cwd: root.pathname, encoding: 'utf8' });
  assert.equal(publisher.status, 0, publisher.stderr);
});

test('World research can still save and share when an unverified topic cannot send notifications', () => {
  const actions = read('src/components/research/WorldReaderActions2029.jsx');
  assert.doesNotMatch(actions + read('src/pages/World2029Page.jsx'), /world:linked_topic|data-world-reader-topic/);
  assert.match(actions, /research\.saveItem/);
  assert.match(actions, /openBarShare/);
});

test('scenario ids are unique and every result prefix is printed by the QA runner', () => {
  const runner = ['scripts/qa-site-2029.mjs', 'scripts/qa-scenarios-p1.mjs'].map(read).join('\n');
  const ids = families.flatMap((f) => f.scenarios.map((s) => s.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const sc of families.flatMap((f) => f.scenarios))
    for (const prefix of sc.results) {
      // the runner builds some names from a template such as `${profile}: login ...`: compare the part after the template
      const tail = prefix.replace(/^(desktop-1440|Pixel 7|tiers|isolation|messages|notifications|counters): /, '');
      assert.ok(runner.includes(tail), `${sc.id}: the runner never prints "${tail}"`);
    }
});

test('the report: no results means NOT_RUN, a failing line means FAIL, matching passes mean PASS, nothing is invented', () => {
  const report = (lines) => {
    const file = join(mkdtempSync(join(tmpdir(), 'e2e-report-')), 'qa.log');
    writeFileSync(file, lines);
    const run = spawnSync('node', ['scripts/site-e2e-report-2029.mjs', '--json', file], { cwd: root.pathname, encoding: 'utf8' });
    return JSON.parse(run.stdout);
  };
  const empty = report('');
  assert.equal(empty.totals.PASS, 0);
  const all = families.flatMap((f) => f.scenarios).filter((s) => s.results.length);
  // raw GitHub job logs prefix every line with a timestamp
  const pass = report(all.flatMap((s) => s.results).map((r) => `2026-11-26T22:52:14.8412527Z PASS ${r}`).join('\n'));
  assert.equal(pass.totals.PASS, all.length);
  assert.equal(pass.totals.FAIL, 0);
  const one = all[0], failing = report([`FAIL ${one.results[0]} (x)`, ...all.slice(1).flatMap((s) => s.results).map((r) => `PASS ${r}`)].join('\n'));
  assert.equal(failing.rows.find((r) => r.id === one.id).status, 'FAIL');
  assert.ok(failing.totals.NOT_TESTED > 0 && failing.totals.NOT_TESTED === pass.totals.NOT_TESTED, 'untested scenarios stay untested whatever the QA lines say');
});
