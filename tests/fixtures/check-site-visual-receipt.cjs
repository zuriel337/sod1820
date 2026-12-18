'use strict';

const { createHash } = require('node:crypto');
const { mkdir, writeFile } = require('node:fs/promises');
const path = require('node:path');

// Only the existing anonymous public scenarios call this helper. Never put page text,
// query strings, browser storage, user IDs or response bodies into the shared index.
async function captureGuestEvidence(page, { file, surface, action, dataSource = 'public-guest-ui', fullPage = false, mask = [],
  origin = 'http://127.0.0.1:4173' }, directory) {
  if (!/^[a-z][a-z0-9-]*\.png$/.test(file)) throw new Error('Invalid visual evidence filename');
  const url = new URL(page.url());
  if (url.origin !== origin || !['http://127.0.0.1:4173', 'https://sod1820.co.il'].includes(origin)
    || decodeURIComponent(url.pathname) !== surface) {
    throw new Error('Unexpected capture surface');
  }
  const theme = await page.locator('html').getAttribute('data-theme-2029');
  // Existing guest contexts have no account credentials. Mask sensitive UI even
  // when a public page opens an account form. Keep queries out of the receipt.
  const privateFields = page.locator([
    '[data-personal-area][data-signed-in="true"]', '[data-auth-state="signed-in"]',
    'a[href^="mailto:"]', 'a[href^="tel:"]',
    'input[type="password"]', 'input[type="email"]', 'input[type="tel"]',
    '[autocomplete~="current-password"]', '[autocomplete~="new-password"]',
    '[autocomplete~="username"]', '[autocomplete~="one-time-code"]',
  ].join(', '));
  const capture = () => page.screenshot({ fullPage, mask: [privateFields, ...mask] });
  let png, attempts = 1;
  try {
    png = await capture();
  } catch (error) {
    // Chromium occasionally has no composited surface on the first mobile frame.
    // Never replay interactions, change scale, drop masks or accept missing evidence.
    if (!error.message?.includes('Protocol error (Page.captureScreenshot): Unable to capture screenshot')) throw error;
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    if (page.url() !== url.href || await page.locator('html').getAttribute('data-theme-2029') !== theme) throw error;
    attempts++;
    png = await capture();
  }
  if (!png?.length || page.url() !== url.href) throw new Error('Missing or stale visual evidence');
  const row = {
    surface, action, role: 'guest', dataSource,
    viewport: page.viewportSize(),
    theme: ['dark', 'light', 'parchment'].includes(theme) ? theme : null,
    ...(attempts > 1 ? { attempts } : {}),
    capturedAt: new Date().toISOString(),
    status: 'captured', file, sha256: createHash('sha256').update(png).digest('hex'),
  };
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, file), png);
  await writeFile(path.join(directory, file.replace(/\.png$/, '.json')), JSON.stringify(row, null, 2) + '\n');
}

module.exports = { captureGuestEvidence };
