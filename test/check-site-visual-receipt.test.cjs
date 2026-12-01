'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, readFile, readdir, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { captureGuestEvidence } = require('../tests/fixtures/check-site-visual-receipt.cjs');

for (const mode of ['local', 'external-before', 'external-during']) {
  test('visual handoff: ' + mode, async (t) => {
    const dir = await mkdtemp(path.join(tmpdir(), 'check-site-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    let external = mode === 'external-before';
    const page = {
      url: () => 'http://127.0.0.1:4173/code?ignored=secret',
      locator: () => ({ getAttribute: async () => 'parchment' }),
      viewportSize: () => ({ width: 390, height: 844 }),
      screenshot: async () => {
        assert.notEqual(mode, 'external-before');
        external = mode === 'external-during';
        return Buffer.from('deterministic bytes');
      },
    };
    await captureGuestEvidence(page, { usedExternalContent: () => external },
      { file: 'cipher-opened.png', surface: '/code', action: 'open' }, dir);
    const receipt = await readFile(path.join(dir, 'cipher-opened.json'), 'utf8');
    assert.doesNotMatch(receipt, /secret|ignored/);
    const saved = JSON.parse(receipt);
    assert.equal(saved.status, mode === 'local' ? 'captured' : 'withheld-external-content');
    assert.equal((await readdir(dir)).includes('cipher-opened.png'), mode === 'local');
    if (mode === 'local') assert.match(saved.sha256, /^[a-f0-9]{64}$/);
  });
}
