'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { mkdtemp, readFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { captureGuestEvidence } = require('../tests/fixtures/check-site-visual-receipt.cjs');

test('the public guest capture masks account fields and omits URL parameters', async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'check-site-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const page = {
    url: () => 'http://127.0.0.1:4173/code?ignored=secret',
    locator: (selector) => selector === 'html' ? { getAttribute: async () => 'parchment' } : selector,
    viewportSize: () => ({ width: 390, height: 844 }),
    screenshot: async ({ mask }) => {
      assert.match(mask[0], /one-time-code/);
      assert.match(mask[0], /current-password/);
      assert.match(mask[0], /data-signed-in="true"/);
      return Buffer.from('public response from the guest scenario');
    },
  };
  await captureGuestEvidence(page, { file: 'cipher-opened.png', surface: '/code', action: 'open' }, dir);
  const receipt = await readFile(path.join(dir, 'cipher-opened.json'), 'utf8');
  assert.doesNotMatch(receipt, /secret|ignored/);
  const png = await readFile(path.join(dir, 'cipher-opened.png'));
  assert.equal(JSON.parse(receipt).sha256, createHash('sha256').update(png).digest('hex'));
});

test('a live Post receipt is limited to the admitted origin and exact public path', async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'check-site-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const page = {
    url: () => 'https://sod1820.co.il/post/example?unit=one',
    locator: () => ({ getAttribute: async () => 'light' }),
    viewportSize: () => ({ width: 390, height: 844 }),
    screenshot: async () => Buffer.from('public Post view'),
  };
  const context = { file: 'post-details.png', surface: '/post/example', action: 'details',
    origin: 'https://sod1820.co.il', dataSource: 'production-public-post' };
  await captureGuestEvidence(page, context, dir);
  const receipt = JSON.parse(await readFile(path.join(dir, 'post-details.json'), 'utf8'));
  assert.equal(receipt.surface, '/post/example');
  assert.equal(receipt.dataSource, 'production-public-post');
  await assert.rejects(captureGuestEvidence(page, { ...context, origin: 'https://another.example' }, dir), /Unexpected capture surface/);
});
