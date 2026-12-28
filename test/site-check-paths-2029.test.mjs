import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseSiteCheckPaths, MAX_EXTRA_PATHS } from '../scripts/site-check-paths-2029.mjs';
import { MEASUREMENT_REQUEST } from '../scripts/lib/site-check-context-2029.mjs';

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

// ZURIEL 26.12.2026: a visit of our own check must never be counted as a person. Until then two of its five visits opened an ordinary context.
test('every visit of the live check opens the one isolated context, and reports what it stopped', () => {
  const script = readFileSync(new URL('../scripts/check-site-2029.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /newContext\(|browser\.newPage\(/, 'an ordinary context counts the check as a visitor');
  const opened = script.match(/openSiteCheckContext\(/g).length;
  assert.ok(opened >= 6, `${opened} contexts`);
  assert.equal(script.match(/reportMeasurement\(/g).length, opened, 'each context prints and enforces its own result');
  const review = readFileSync(new URL('../scripts/review-site-2029.mjs', import.meta.url), 'utf8');   // the independent review visits the same way
  assert.doesNotMatch(review, /newContext\(|browser\.newPage\(/); assert.match(review, /if \(reportMeasurement\([^\n]*failed = true;/);
});

test('the isolation covers every recorder the site calls, and no read', () => {
  const base = 'https://linswmnnkjxvweumprav.supabase.co';
  const files = readdirSync(new URL('../src', import.meta.url), { recursive: true }).filter(name => /\.jsx?$/.test(name) && !/\.test\.js$/.test(name));
  const called = new Set(files.flatMap(name => [...readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8').matchAll(/(?:rpc\(\s*|rpc\/)['"]?([a-z0-9_]+)/g)].map(match => match[1])));
  const recorders = [...called].filter(name => /^(?:ingest_|track_|log_|fn_log_|increment_|link_(?:visitor_)?identity$|record_referral$)/.test(name));
  assert.ok(['ingest_event', 'track_visit', 'link_identity', 'log_search_2029'].every(name => recorders.includes(name)), recorders.join(' '));
  for (const name of recorders) assert.match(`${base}/rest/v1/rpc/${name}`, MEASUREMENT_REQUEST, name);
  for (const url of [`${base}/functions/v1/meta-capi`, 'https://www.googletagmanager.com/gtag/js?id=G-X', 'https://region1.google-analytics.com/g/collect?v=2', 'https://connect.facebook.net/en_US/fbevents.js']) assert.match(url, MEASUREMENT_REQUEST, url);
  for (const url of [`${base}/rest/v1/rpc/fn_number_lookup_2029_page`, `${base}/rest/v1/posts?select=id`, `${base}/functions/v1/ai-analyze`, 'https://sod1820.co.il/gematria?q=log_x', 'https://sod1820.co.il/assets/analytics-x.js']) assert.doesNotMatch(url, MEASUREMENT_REQUEST, url);
});

test('the isolation is proved in a browser before the live site is opened', () => {
  const workflow = readFileSync(new URL('../.github/workflows/site-check-2029.yml', import.meta.url), 'utf8');
  const proof = workflow.indexOf('node --test test/site-check-measurement-isolation-337.browser.mjs');
  assert.ok(proof > 0 && proof < workflow.indexOf('node scripts/check-site-2029.mjs 2>&1'));
});
