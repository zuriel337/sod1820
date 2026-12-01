import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { acceptPublishedPostSources, comparePublishedPostFloor, parsePublishedPostSources, watchPostAudio } from '../scripts/lib/published-post-acceptance-2029.mjs';

const path = '/post/source-fixture';
const asset = '/storage/v1/object/public/media/fixture/tone.wav';
const url = 'https://linswmnnkjxvweumprav.supabase.co' + asset;
const at = '2026-11-17T08:34:38+02:00';
const hash = value => createHash('sha256').update(value).digest('hex');
const manifest = {
  sources: [{ anchor: 'transcript', at, hash: hash(JSON.stringify([['00:01', 'מקור']])), cues: 1 }],
  players: [{ anchor: 'transcript', asset, start: 0, end: 3, full: true }],
};

test('publishing gate accepts only reviewed manifests bound to a checked Post', () => {
  assert.deepEqual(parsePublishedPostSources(JSON.stringify({ [path]: manifest }), [path]).get(path), manifest);
  assert.throws(() => parsePublishedPostSources(JSON.stringify({ [path]: manifest }), ['/post/elsewhere']), /requested Post/);
  assert.throws(() => parsePublishedPostSources(JSON.stringify({ [path]: {
    ...manifest, sources: [...manifest.sources, ...manifest.sources],
  } }), [path]), /Duplicate source anchor/);
});

test('the accepted visual reference preserves existing rich details and permits new units', () => {
  const reference = { reference: 'accepted-unit', cover: true, units: [{ anchor: 'first', letters: 4, coins: ['180'] }] };
  const candidate = { anchor: 'first', titleCentered: true, hasOrnament: true, ornamentClear: true, disclosure: true,
    art: { letters: 5, beforeText: true }, coins: [{ value: '180', royal: true, url: '/number/180' }] };
  assert.deepEqual(comparePublishedPostFloor({ cover: {}, inventory: [candidate, { anchor: 'new' }] }, reference), []);
  assert.match(comparePublishedPostFloor({ cover: null, inventory: [{ ...candidate, art: null, coins: [] }] }, reference).join(' '), /cover.*illustration.*number/);
  const input = { ...manifest, visual: reference, connections: { findings: ['09ca71ca-c862-4381-81d8-788d6eac200d'], numbers: ['180'] } };
  assert.deepEqual(parsePublishedPostSources(JSON.stringify({ [path]: input }), [path]).get(path), input);
  assert.throws(() => parsePublishedPostSources(JSON.stringify({ [path]: { ...input, connections: { findings: ['fake'], numbers: [] } } }), [path]), /Invalid public graph projections/);
});

function wav() {
  const bytes = Buffer.alloc(44 + 3 * 8000, 128);
  bytes.write('RIFF', 0);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(8000, 24);
  bytes.writeUInt32LE(8000, 28);
  bytes.writeUInt16LE(1, 32);
  bytes.writeUInt16LE(8, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(bytes.length - 44, 40);
  return bytes;
}

test('published source gate compares visible source time and exact transcript, then plays the actual control', async () => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const hebrewFont = readFileSync(new URL('../public/fonts/NotoSansHebrew-Regular.woff2', import.meta.url)).toString('base64');
  try {
    for (const broken of [false, true]) {
      const page = await browser.newPage();
      try {
        const audioRequests = watchPostAudio(page);
        await page.route(url, async route => {
          if (broken) return route.fulfill({ status: 404 });
          await route.fulfill({ body: wav(), contentType: 'audio/wav' });
        });
        await page.setContent(`<style>@font-face{font-family:fixtureHebrew;src:url(data:font/woff2;base64,${hebrewFont})}body{font-family:fixtureHebrew,sans-serif}</style><article class="sod29-reading-post">
          <div class="sod29-reading-source" data-public-post-id="1">
            <details><summary>הרחבה</summary>
              <details id="transcript" class="research-transcript">
                <summary>הקלטה</summary>
                ${broken ? '' : `<time datetime="${at}">08:34</time>`}
                <audio controls preload="none" src="${url}"></audio>
                <ol><li><bdi>00:01</bdi><span>${broken ? 'שינוי' : 'מקור'}</span></li></ol>
              </details>
            </details>
          </div>
        </article>`);
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const result = await acceptPublishedPostSources(page, { expected: manifest, audioRequests });
        if (broken) {
          assert.deepEqual(result.issues, [
            'transcript: source timestamp missing or differs',
            'transcript: reviewed quote or transcript differs',
            'transcript: playback failed',
          ]);
          assert.equal(result.playback[0].network[0].status, 404);
        } else {
          assert.deepEqual(result.issues, []);
          assert.equal(result.playback[0].played, true);
          assert.equal(result.playback[0].duration, 3);
        }
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
});
