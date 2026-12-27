// The review of the live site, proven on two small pages of this computer: what is wrong with a page is in the evidence, a sound page is clean, and the
// pictures are there. Loopback only.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { access, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { reviewSite } from '../scripts/review-site-2029.mjs';
import { LOCAL_ONLY } from './helpers/localNetworkOnly.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const head = '<!doctype html><html lang="he" dir="rtl" data-theme-2029="dark"><meta name="viewport" content="width=device-width"><title>חדר</title><style>:focus-visible{outline:2px solid}button{min-height:44px;min-width:44px}</style>';
const PAGES = {
  '/sound': `${head}<h1>חדר תקין</h1><button>פעולה</button>`,
  '/faulty': `${head}<h1>חדר פגום</h1><div style="width:3000px">רחב</div><button style="min-width:0;min-height:0;width:12px;height:12px;padding:0;outline:none"></button><img src="/missing.png" alt="x"><script>setTimeout(() => { document.querySelector('h1').style.marginTop = '300px'; }, 200); setTimeout(() => { throw new Error('planted'); }, 10);</script>`,
};

test('the evidence names what is wrong with a page, and nothing about a sound one', async () => {
  const server = http.createServer((request, response) => {
    const body = PAGES[request.url];
    response.writeHead(body ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }); response.end(body ?? 'no such page');
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const output = await mkdtemp(join(tmpdir(), 'site-review-'));
  const executablePath = process.env.CHROMIUM_PATH || await access('/opt/pw-browsers/chromium').then(() => '/opt/pw-browsers/chromium', () => undefined);
  const browser = await chromium.launch({ ...LOCAL_ONLY, executablePath });
  try {
    const { rows, failed } = await reviewSite({ browser, devices, origin: `http://127.0.0.1:${server.address().port}`, paths: ['/sound', '/faulty', '/closed'], output, settle: 600, print: () => {} });
    const of = (path, profile = 'desktop') => rows.find(row => row.path === path && row.profile === profile);
    const sound = of('/sound'), faulty = of('/faulty');
    assert.deepEqual([sound.h1, sound.sideways, sound.small, sound.unnamed, sound.brokenImages, sound.errors, sound.focus, sound.cls], [['חדר תקין'], 0, [], [], [], [], [], 0]);
    assert.ok(faulty.sideways > 1000 && faulty.wide.length, 'wider than the screen');
    assert.equal(faulty.unnamed.length, 1); assert.equal(faulty.small.length, 1); assert.equal(faulty.brokenImages.length, 1);
    assert.deepEqual(faulty.errors, ['planted']); assert.ok(faulty.refused.some(line => line.startsWith('404 /missing.png')));
    assert.ok(faulty.shifts.length && faulty.cls > 0, 'the page moved'); assert.ok(faulty.focus.length, 'a stop without a mark');
    assert.equal(of('/closed').failure, 'HTTP 404'); assert.equal(failed, true);
    const pictures = (await readdir(output)).filter(name => name.startsWith('sound--phone'));
    assert.deepEqual(pictures, ['sound--phone-1-first.jpg', 'sound--phone-2-settled.jpg', 'sound--phone-3-light.jpg', 'sound--phone-3-parchment.jpg', 'sound--phone-4-whole.jpg']);
  } finally {
    await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); await rm(output, { recursive: true });
  }
});
