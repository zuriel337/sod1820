'use strict';

const { createHash } = require('node:crypto');
const { mkdir, writeFile } = require('node:fs/promises');
const path = require('node:path');

// Only the existing anonymous public scenarios call this helper. Never put page text,
// query strings, browser storage, user IDs or response bodies into the shared index.
async function captureGuestEvidence(page, guard, { file, surface, action, synthetic = false, fullPage = false }, directory) {
  if (!/^[a-z][a-z0-9-]*\.png$/.test(file)) throw new Error('Invalid visual evidence filename');
  const url = new URL(page.url());
  if (url.origin !== 'http://127.0.0.1:4173' || decodeURIComponent(url.pathname) !== surface) {
    throw new Error('Unexpected capture surface');
  }
  const theme = await page.locator('html').getAttribute('data-theme-2029');
  const row = {
    surface, action, role: 'guest', dataSource: synthetic ? 'synthetic-public-fixture' : 'local-public-ui',
    viewport: page.viewportSize(),
    theme: ['dark', 'light', 'parchment'].includes(theme) ? theme : null,
    capturedAt: new Date().toISOString(),
    status: 'withheld-external-content',
  };
  await mkdir(directory, { recursive: true });
  if (!guard.usedExternalContent()) {
    const png = await page.screenshot({ fullPage });
    // An external read may have started while Chromium was taking the screenshot.
    if (!guard.usedExternalContent()) {
      await writeFile(path.join(directory, file), png);
      Object.assign(row, { status: 'captured', file, sha256: createHash('sha256').update(png).digest('hex') });
    }
  }
  await writeFile(path.join(directory, file.replace(/\.png$/, '.json')), JSON.stringify(row, null, 2) + '\n');
}

module.exports = { captureGuestEvidence };
