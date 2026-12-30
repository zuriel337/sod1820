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
  '/sound': `${head}<main class="room" data-experience-surface="sound"><h1>חדר תקין</h1><button data-sound-ticker>פעולה</button><i data-retired-ticker hidden></i></main>`,
  // Lawful colours in the styles, and still hard to read: the words stand on a picture. The foreign colour and the bare placeholder are planted too.
  '/scenery': `${head}<style>body{margin:0;background:#0f1a33;color:#fff}.pic{background:repeating-linear-gradient(90deg,#0f1a33 0 14px,#dfe9f5 14px 30px);padding:40px}.pic p{font-size:18px}.odd{background:#7a4a1e;height:200px}.fine{background:#0f1a33;padding:40px}input::placeholder{color:#4b5670}input{background:#0f1a33;border:1px solid #16213c;color:#fff}</style><h1>חדר על תמונה</h1><div class="pic"><p class="lost">מילים על תמונה בהירה</p></div><div class="fine"><p class="kept">מילים על רקע שקט</p><input placeholder="רמז חיוור"></div><div class="odd"></div>`,
  '/faulty': `${head}<h1>חדר פגום</h1><div style="width:3000px">רחב</div><button style="min-width:0;min-height:0;width:12px;height:12px;padding:0;outline:none"></button><img src="/missing.png" alt="x"><script>setTimeout(() => { document.querySelector('h1').style.marginTop = '300px'; }, 200); setTimeout(() => { throw new Error('planted'); }, 10);</script>`,
};

test('the evidence names what is wrong with a page, and nothing about a sound one', async () => {
  const commit = 'a1'.repeat(20);
  const server = http.createServer((request, response) => {
    const body = request.url === '/sw.js' ? `const CONFIG = {"sourceSha":"${commit}"};` : PAGES[request.url];
    response.writeHead(body ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }); response.end(body ?? 'no such page');
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const output = await mkdtemp(join(tmpdir(), 'site-review-'));
  const executablePath = process.env.CHROMIUM_PATH || await access('/opt/pw-browsers/chromium').then(() => '/opt/pw-browsers/chromium', () => undefined);
  const browser = await chromium.launch({ ...LOCAL_ONLY, executablePath });
  try {
    const said = [], { rows, failed } = await reviewSite({ browser, devices, origin: `http://127.0.0.1:${server.address().port}`, paths: ['/sound', '/faulty', '/scenery', '/closed'], output, settle: 600, print: line => said.push(line) });
    const of = (path, profile = 'desktop') => rows.find(row => row.path === path && row.profile === profile);
    const sound = of('/sound'), faulty = of('/faulty');
    assert.deepEqual([sound.h1, sound.sideways, sound.small, sound.unnamed, sound.brokenImages, sound.errors, sound.focus, sound.cls], [['חדר תקין'], 0, [], [], [], [], [], 0]);
    // What is live is read from the page: the commit that was served, the surface that was mounted, and the marks that stand in it. A hidden part is not one of them.
    assert.deepEqual(sound.served, { commit, main: ['main.room[data-experience-surface="sound"]'], marks: ['data-experience-surface', 'data-sound-ticker'] });
    assert.ok(said.includes(`PASS review phone /sound · commit ${commit} · main.room[data-experience-surface="sound"]`)); assert.ok(said.includes(`PASS review desktop /faulty · commit ${commit} · no main surface`));
    assert.ok(faulty.sideways > 1000 && faulty.wide.length, 'wider than the screen');
    assert.equal(faulty.unnamed.length, 1); assert.equal(faulty.small.length, 1); assert.equal(faulty.brokenImages.length, 1);
    assert.deepEqual(faulty.errors, ['planted']); assert.ok(faulty.refused.some(line => line.startsWith('404 /missing.png')));
    assert.ok(faulty.shifts.length && faulty.cls > 0, 'the page moved'); assert.ok(faulty.focus.length, 'a stop without a mark');
    // The look: what only the pixels know. The same page is weak, busy, brown and faint exactly where it was planted, and the sound page is clean.
    for (const theme of ['dark', 'light', 'parchment']) for (const profile of ['phone', 'desktop']) {
      const seen = of('/scenery', profile).look[theme], clean = of('/sound', profile).look[theme];
      assert.deepEqual(seen.weakest.map(line => line.of + (line.kind ? ':' + line.kind : '')).sort(), ['div.fine>input:placeholder', 'p.lost'], JSON.stringify(seen.weakest));
      assert.ok(seen.weakest.find(line => line.of === 'p.lost').ratio < 1.5 && seen.onPicture >= 1);
      assert.deepEqual(seen.foreign.map(one => one.why), ['brown surface']); assert.equal(seen.faintFields.length, 1);
      assert.deepEqual([clean.weak, clean.foreign, clean.faintFields], [0, [], []]);
    }
    assert.equal(of('/closed').failure, 'HTTP 404'); assert.equal(failed, true);
    assert.ok(said.some(line => line.startsWith('NOT JUDGED:')), 'a measurement is not an opinion');
    const pictures = (await readdir(output)).filter(name => name.startsWith('sound--phone'));
    assert.deepEqual(pictures, ['sound--phone-1-first.jpg', 'sound--phone-2-settled.jpg', 'sound--phone-3-light.jpg', 'sound--phone-3-parchment.jpg', 'sound--phone-4-whole.jpg']);
    const all = await readdir(output);
    for (const name of ['scenery--phone-5-weak-dark.jpg', 'scenery--desktop-5-weak-parchment.jpg', '0-all-phone-light.jpg', '0-all-desktop-dark.jpg']) assert.ok(all.includes(name), name);
    assert.ok(!all.some(name => name.startsWith('sound--') && name.includes('5-weak')), 'nothing is cut out of a sound page');
  } finally {
    await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); await rm(output, { recursive: true });
  }
});
