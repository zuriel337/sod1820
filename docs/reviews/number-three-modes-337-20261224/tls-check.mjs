// Proves the capture browser verifies certificates: the real read endpoint works through the session proxy,
// and a throwaway self-signed server is rejected. No bypass flag anywhere. Run from the repo root:
//   node docs/reviews/number-three-modes-337-20261224/tls-check.mjs
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import https from 'https';
import { execFileSync } from 'child_process';
const require = createRequire(path.resolve('package.json'));
const { chromium } = require('playwright');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tls-check-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost',
  '-addext', 'subjectAltName=DNS:localhost', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem')], { stdio: 'ignore' });
const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (q, r) => r.end('ok'));
await new Promise(done => server.listen(0, done));

const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {});
const page = await browser.newPage();
const result = {};
try {
  await page.goto(`https://localhost:${server.address().port}/`, { timeout: 20000 });
  result.selfSigned = 'ACCEPTED (verification is off — FAIL)';
} catch (error) {
  result.selfSigned = /ERR_CERT/.test(error.message) ? 'rejected: ' + error.message.match(/ERR_CERT[A-Z_]+/)[0] : 'other error: ' + error.message.split('\n')[0];
}
try {
  // a new tab: the refused one is still settling on Chromium's error page
  const real = await browser.newPage();
  const response = await real.goto('https://linswmnnkjxvweumprav.supabase.co/rest/v1/', { timeout: 30000 });
  result.realEndpoint = 'TLS accepted, HTTP ' + response.status();
} catch (error) {
  result.realEndpoint = 'failed: ' + error.message.split('\n')[0];
}
await browser.close();
server.close();
fs.rmSync(dir, { recursive: true, force: true });
console.log(JSON.stringify(result, null, 2));
process.exit(result.selfSigned.startsWith('rejected') && result.realEndpoint.startsWith('TLS accepted') ? 0 : 1);
