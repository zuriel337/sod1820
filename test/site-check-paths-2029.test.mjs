import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSiteCheckPaths, MAX_EXTRA_PATHS } from '../scripts/site-check-paths-2029.mjs';

test('empty input adds no pages', () => {
  assert.deepEqual(parseSiteCheckPaths(''), []);
  assert.deepEqual(parseSiteCheckPaths(undefined), []);
});

test('site paths, full site URLs and Hebrew paths are accepted', () => {
  assert.deepEqual(
    parseSiteCheckPaths('/post/noga-sod-hadin-dim5-20261129, https://sod1820.co.il/post/a-b\n/tag/מימד-חמש /post/a-b'),
    ['/post/noga-sod-hadin-dim5-20261129', '/post/a-b', '/tag/%D7%9E%D7%99%D7%9E%D7%93-%D7%97%D7%9E%D7%A9'],
  );
});

test('anything that is not a sod1820.co.il path is refused', () => {
  for (const bad of ['https://example.com/x', '//evil.example/x', 'post/x', '/a/../b', '/x;rm', '/x"y', 'javascript:alert(1)']) {
    assert.throws(() => parseSiteCheckPaths(bad), /SITE_CHECK_PATHS/, bad);
  }
});

test('at most ten pages', () => {
  const many = Array.from({ length: MAX_EXTRA_PATHS + 1 }, (_, i) => `/post/p${i}`).join(' ');
  assert.throws(() => parseSiteCheckPaths(many), /at most/);
});

test('the workflow passes the input through the environment, not the shell', () => {
  const workflow = readFileSync(new URL('../.github/workflows/site-check-2029.yml', import.meta.url), 'utf8');
  assert.match(workflow, /SITE_CHECK_PATHS: \$\{\{ inputs\.paths \}\}/);
  assert.match(workflow, /SITE_CHECK_MOBILE_ONLY: \$\{\{ inputs\.mobile_only \}\}/);
  assert.match(workflow, /SITE_CHECK_POST_SOURCES: \$\{\{ inputs\.post_sources \}\}/);
  const uses = workflow.split('\n').filter((line) => /\$\{\{\s*inputs\./.test(line));
  assert.deepEqual(uses.map((line) => line.trim().split(':')[0]), ['SITE_CHECK_PATHS', 'SITE_CHECK_MOBILE_ONLY', 'SITE_CHECK_POST_SOURCES']);
});
