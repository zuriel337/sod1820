// Prints SKIES of scripts/lib/royal-first-frame.mjs: the settled ground of each room, in each theme, as 12 by 20 points (WebP, base64).
// Run after a public build: node scripts/build-public-reading-production.mjs && node docs/reviews/royal-first-frame-337-20261223/bake-skies.mjs
import { createRequire } from 'node:module';
import { startFixture } from '../../../test/helpers/authBrowserFixture.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
// The browser adds a colour profile to its WebP; only the picture itself goes into the document.
const pictureOnly = base64 => { const file = Buffer.from(base64, 'base64'); let at = 12;
  while (file.toString('latin1', at, at + 4) !== 'VP8 ') at += 8 + file.readUInt32LE(at + 4) + (file.readUInt32LE(at + 4) & 1);
  const picture = file.subarray(at), head = Buffer.from('RIFF\0\0\0\0WEBP', 'latin1'); head.writeUInt32LE(4 + picture.length, 4); return Buffer.concat([head, picture]).toString('base64'); };
const flags = ['lock_heichal', 'lock_books', 'lock_world'].map(key => ({ key, enabled: false, mode: null, message: null }));
const fixture = await startFixture({ supabase: ({ url }) => url.pathname.endsWith('/site_flags') ? { body: flags } : null });
const browser = await chromium.launch({ headless: true, args: fixture.chromiumArgs, env: fixture.browserEnv }), skies = {};
for (const theme of ['dark', 'light', 'parchment']) skies[theme] = await Promise.all(['/start', '/heichal', '/books', '/world'].map(async path => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ignoreHTTPSErrors: true, reducedMotion: 'reduce' }), page = await context.newPage();
  await context.addInitScript(preset => localStorage.setItem('sod2029:theme-preset', preset), theme);
  await page.goto(fixture.origin + path); await page.locator('.wings .vista').waitFor({ state: 'attached' }); await page.waitForTimeout(3000);
  await page.addStyleTag({ content: '.sod29-root *:not(.wings):not(.wings *),.wings canvas{visibility:hidden!important}.wings,.wings :not(canvas){visibility:visible!important}' });
  const png = (await page.screenshot()).toString('base64');
  const webp = await page.evaluate(async source => { const image = new Image(); image.src = `data:image/png;base64,${source}`; await image.decode();
    let from = image, w = image.width, h = image.height;   // halving keeps every point an average of its area
    while (w > 24) { w = Math.round(w / 2); h = Math.round(h / 2); const half = Object.assign(document.createElement('canvas'), { width: w, height: h }); half.getContext('2d').drawImage(from, 0, 0, w, h); from = half; }
    const small = Object.assign(document.createElement('canvas'), { width: 12, height: 20 }); small.getContext('2d').drawImage(from, 0, 0, 12, 20); return small.toDataURL('image/webp', .6).split(',')[1]; }, png);
  await context.close(); return pictureOnly(webp);
}));
console.log(JSON.stringify(skies, null, 1)); await browser.close(); await fixture.close();
