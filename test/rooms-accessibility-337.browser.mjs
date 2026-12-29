// Foundation 15 (ZURIEL, 28.12.2026): the accessibility rules of WCAG 2.1 AA, as axe can measure them, on every room of the palace, on the built site.
// The weekly and post-release review (scripts/review-site-2029.mjs) sees the live site; this one stops a new fault before it is merged. A green run is
// not a claim of conformity: axe measures part of the rules, and says "cannot tell" on words over pictures (the look in the review answers there).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { ROOM_OPENINGS } from '../public-reading-deploy/room-opening.js';

const require = createRequire(import.meta.url), { chromium } = require('playwright');
const axe = await readFile(process.env.AXE_PATH || require.resolve('axe-core/axe.min.js'), 'utf8');
// Faults that stood before this gate, each in a file another open package holds. A line leaves the list with its fix; no line is added to pass.
const KNOWN = [
  ['/world', 'aria-prohibited-attr', /^span\[aria-label=/], // the treasury letters: a label on a plain span (the World, Codex)
  ['/heichal', 'color-contrast', /^button\[aria-current="location"\]$/], // the room name in the thread, 3.8 by day and 4.4 on parchment (the top bar package)
  ['/number', 'color-contrast', /^(?:\.sod29-section > )?p$/], // the line under the empty number page, 3.9 on parchment (#1850); axe names it by its section once another p stands on the page
  ['/community/calculator', 'color-contrast', /^\.sod29-calcpro-word-daily > em$/], // the word of the day's number, 2.8 by night and 3.9 on parchment (#1850)
  ['/community/calculator', 'color-contrast', /^article:nth-child\(\d\) > p$/], // the answers, 4.1 on parchment (#1850)
];
const open = ['lock_books', 'lock_els', 'lock_heichal', 'lock_world', 'lock_number', 'lock_number_reading', 'lock_name_reading', 'lock_reality'];
const fixture = await startFixture({ supabase: ({ url }) => url.pathname === '/rest/v1/site_flags' ? { body: open.map(key => ({ key, enabled: false })) } : null });
const browser = await chromium.launch({ executablePath: [process.env.CHROMIUM_PATH, chromium.executablePath(), '/usr/bin/chromium'].find(path => path && existsSync(path)), args: fixture.chromiumArgs, env: fixture.browserEnv });
after(async () => { await browser.close(); await fixture.close(); });

async function faults(path, { width, theme, spoil }) {
  const context = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, isMobile: width < 700, hasTouch: width < 700, ignoreHTTPSErrors: true, reducedMotion: 'reduce', bypassCSP: true });
  try {
    await context.addInitScript(preset => { localStorage.setItem('sod2029:theme-preset', preset); localStorage.setItem('sod2029:theme-preset-seeded', '1'); }, theme);
    const page = await context.newPage();
    await page.goto(fixture.origin + path, { waitUntil: 'commit' });
    await page.waitForFunction(() => document.querySelector('#root .sod29-root h1'), null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1200);
    if (spoil) await page.evaluate(spoil);
    await page.addScriptTag({ content: axe });
    const found = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'], resultTypes: ['violations'] }));
    assert.ok(found.passes.length > 10, `${path}: axe measured the room`);
    return found.violations.flatMap(({ id, nodes }) => nodes.map(node => ({ path, id, target: node.target.join(' '), why: [...node.any, ...node.all, ...node.none][0]?.message?.slice(0, 160) })));
  } finally { await context.close(); }
}
const isKnown = one => KNOWN.some(([path, id, target]) => path === one.path && id === one.id && target.test(one.target));

for (const [width, theme] of [[390, 'dark'], [390, 'parchment'], [1440, 'light']]) test(`no room gains an accessibility fault (${width}, ${theme})`, { timeout: 240000 }, async () => {
  const found = [];
  for (let start = 0; start < ROOM_OPENINGS.length; start += 4)
    found.push(...(await Promise.all(ROOM_OPENINGS.slice(start, start + 4).map(room => faults(room.path, { width, theme })))).flat());
  assert.deepEqual(found.filter(one => !isKnown(one)).map(one => `${one.path} ${one.id} ${one.target} · ${one.why}`), []);
});

test('the gate sees a fault that is planted in a room', { timeout: 120000 }, async () => {
  const found = await faults(ROOM_OPENINGS[0].path, { width: 390, theme: 'dark', spoil: () => {
    const button = document.createElement('button'); button.id = 'planted'; button.innerHTML = '<svg width="20" height="20"></svg>'; document.querySelector('#root h1').after(button);
  } });
  assert.ok(found.some(one => one.id === 'button-name' && one.target === '#planted' && !isKnown(one)), JSON.stringify(found));
});
