#!/usr/bin/env node
// The independent review of the LIVE site (ZURIEL 27.12.2026, journal f7330a7e): what check-site-2029.mjs cannot say. That check answers "does it open";
// this one brings the evidence a reviewer judges by: a picture of every public room at the first moment and when it is settled, on a phone and on a
// computer, in the three themes, with the measurements beside it: speed, order, axe, and how every word stands on the picture behind it (measureLook, lib/legibility2029.mjs).
// It judges nothing itself: only a room that did not open is a failure. A green run is therefore no opinion about beauty; the pictures are opened and judged (docs/site-check-2029.md).
// Guest, reading only, one page at a time, not counted as a visit. docs/site-check-2029.md is the procedure.
import { createRequire } from 'node:module';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { openSiteCheckContext, reportMeasurement } from './lib/site-check-context-2029.mjs';
import { parseSiteCheckPaths } from './site-check-paths-2029.mjs';
import { apart, contactSheet, hexToRgb, measureLook } from './lib/legibility2029.mjs';
import { SEEN } from './lib/foundationAdoption2029.mjs';
import { servedSourceSha } from './post-deploy-canary.mjs';
import { DESIGN_V2_PALETTES, resolve2029Palette } from '../src/lib/paletteTokens2029.js';

export const ROOMS = ['/', '/world', '/heichal', '/gematria', '/number/631', '/code', '/codes', '/books', '/book/ahavat-torah', '/post', '/post/bennett-melach-631-78',
  '/findings', '/timeline', '/reality', '/gallery', '/or-geula', '/community/chat', '/community/researchers', '/stats', '/start', '/map', '/login'];
const THEMES = ['light', 'parchment', 'dark'];
// Every colour the palace owns in a theme, for the search after foreign ones. A room adds its own by name (--room-…, --art-…); the page is asked for those.
const CANONICAL = Object.fromEntries(Object.keys(DESIGN_V2_PALETTES).map(theme => [theme, [null, 'research_lab'].flatMap(place => JSON.stringify(resolve2029Palette(theme, place)).match(/#[\da-f]{6}\b/gi)).map(hexToRgb)]));

// Runs in the page, before its own code.
function watch() {
  const seen = window.__review = { lcp: null, shifts: [], long: 0 };
  const name = node => node?.nodeType === 1 ? [node.localName, ...[...node.classList].slice(0, 2)].join('.') : '';
  new PerformanceObserver(list => { for (const row of list.getEntries()) seen.lcp = { ms: Math.round(row.startTime), of: name(row.element) }; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver(list => { for (const row of list.getEntries()) if (!row.hadRecentInput) seen.shifts.push({ at: Math.round(row.startTime), by: +row.value.toFixed(3), of: row.sources?.slice(0, 2).map(source => name(source.node)).join(' ') }); }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver(list => { for (const row of list.getEntries()) seen.long += Math.round(row.duration - 50); }).observe({ type: 'longtask', buffered: true });
}

// Runs in the page, when it is settled.
function measure() {
  const shown = node => { const box = node.getBoundingClientRect(), style = getComputedStyle(node); return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && +style.opacity > 0; };
  const label = node => (node.getAttribute('aria-label') || node.innerText || node.title || node.className || node.localName).toString().trim().replace(/\s+/g, ' ').slice(0, 40);
  const actions = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button]')].filter(shown);
  // A link inside a sentence is as tall as its line (WCAG 2.5.8 exempts it).
  const small = actions.filter(node => { const box = node.getBoundingClientRect(); return (box.width < 24 || box.height < 24) && getComputedStyle(node).display !== 'inline'; });
  const wide = [...document.body.querySelectorAll('*')].filter(node => { const box = node.getBoundingClientRect(); return shown(node) && (box.left < -2 || box.right > innerWidth + 2); });
  const cls = window.__review.shifts.reduce((all, row) => { // the session window of web.dev/cls
    if (row.at - all.last >= 1000 || row.at - all.from >= 5000) { all.from = row.at; all.sum = 0; }
    all.last = row.at; all.sum += row.by; all.max = Math.max(all.max, all.sum); return all;
  }, { from: -1e9, last: -1e9, sum: 0, max: 0 }).max;
  const resources = performance.getEntriesByType('resource');
  return {
    title: document.title, h1: [...document.querySelectorAll('h1')].filter(shown).map(label),
    theme: document.documentElement.getAttribute('data-theme-2029'),
    ttfb: Math.round(performance.getEntriesByType('navigation')[0]?.responseStart ?? 0), fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0),
    lcp: window.__review.lcp, cls: +cls.toFixed(3), shifts: window.__review.shifts.filter(row => row.by >= .01).slice(0, 6), blockedMs: window.__review.long,
    requests: resources.length, kb: Math.round(resources.reduce((sum, row) => sum + row.transferSize, 0) / 1024),
    heavy: resources.filter(row => row.transferSize > 200 * 1024).map(row => `${Math.round(row.transferSize / 1024)}KB ${new URL(row.name).pathname.slice(-60)}`).slice(0, 6),
    sideways: document.documentElement.scrollWidth - innerWidth, wide: document.documentElement.scrollWidth > innerWidth + 1 ? wide.slice(0, 4).map(label) : [],
    late: [...document.images].filter(image => shown(image) && image.getBoundingClientRect().top < innerHeight && !image.getAttribute('height') && getComputedStyle(image).aspectRatio === 'auto').slice(0, 4).map(image => `${image.className || image.alt || ''} ${image.currentSrc.slice(-70)}`),
    actions: actions.length, small: small.slice(0, 8).map(label),
    unnamed: actions.filter(node => !node.getAttribute('aria-label') && !node.getAttribute('aria-labelledby') && !node.textContent?.trim() && !node.title && !node.labels?.length && !node.placeholder && !node.querySelector('img[alt]:not([alt=""]),svg title')).slice(0, 5).map(node => node.outerHTML.slice(0, 120)),
    brokenImages: [...document.images].filter(image => image.complete && !image.naturalWidth && image.currentSrc).slice(0, 5).map(image => image.currentSrc.slice(0, 120)),
    height: document.documentElement.scrollHeight,
  };
}

// Runs in the page: what is really mounted here, by the page's own marks (docs/site-check-2029.md#live-first). `main` is the surface itself, `marks` every
// data-* name that stands in the page: a component whose mark is missing from the list is not on this page, whatever its file says.
function mounted() {
  const shown = [...document.querySelectorAll('body *')].filter(node => node.getClientRects().length);
  const surface = node => node.localName + [...node.classList].slice(0, 2).map(name => `.${name}`).join('') + ['data-experience-surface', 'data-experience-capability'].filter(name => node.hasAttribute(name)).map(name => `[${name}="${node.getAttribute(name).slice(0, 60)}"]`).join('');
  return { main: shown.filter(node => node.matches('main,[data-experience-surface]')).slice(0, 4).map(surface), marks: [...new Set(shown.flatMap(node => node.getAttributeNames()).filter(name => name.startsWith('data-')))].sort() };
}

async function keyboard(page) {
  const stops = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    stops.push(await page.evaluate(() => {
      const node = document.activeElement; if (!node || node === document.body) return null;
      const style = getComputedStyle(node), box = node.getBoundingClientRect();
      return { of: (node.getAttribute('aria-label') || node.innerText || node.localName).trim().replace(/\s+/g, ' ').slice(0, 30), marked: node.matches(':focus-visible') && ((style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== 'none'), onScreen: box.bottom > 0 && box.top < innerHeight && box.width > 0 };
    }));
  }
  return stops.filter(stop => stop && (!stop.marked || !stop.onScreen));
}

export async function reviewSite({ browser, devices, origin = 'https://sod1820.co.il', paths = ROOMS, output = 'site-review', axe = null, look = true, settle = 3500, print = console.log }) {
  await mkdir(output, { recursive: true });
  const rows = []; let failed = false;
  const file = (path, name) => `${output}/${(path.replace(/^\/|\/$/g, '') || 'home').replace(/[^a-z0-9]+/gi, '-')}--${name}.jpg`;
  for (const [profile, options] of [['phone', devices['Pixel 7']], ['desktop', { viewport: { width: 1440, height: 900 } }]]) {
    for (const path of paths) {
      // A clean browser for every room: the entrance a reader has from a search result.
      const { context, measurement } = await openSiteCheckContext(browser, { ...options, locale: 'he-IL' });
      await context.addInitScript(watch);
      const page = await context.newPage(), errors = [], refused = [];
      page.on('pageerror', error => errors.push(error.message.slice(0, 160)));
      page.on('response', response => { if (response.status() >= 400) refused.push(`${response.status()} ${new URL(response.url()).pathname.slice(0, 80)}`); });
      const shoot = (name, extra) => page.screenshot({ path: file(path, `${profile}-${name}`), type: 'jpeg', quality: 72, scale: 'css', timeout: 20_000, ...extra });
      const row = { path, profile };
      try {
        const response = await page.goto(origin + path, { waitUntil: 'commit', timeout: 20_000 });
        row.status = response?.status() ?? 0;
        if (row.status !== 200) throw new Error(`HTTP ${row.status}`);
        await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0, null, { timeout: 15_000 });
        await shoot('1-first'); row.firstAt = await page.evaluate(() => Math.round(performance.now()));
        await page.waitForLoadState('load', { timeout: 20_000 });
        await page.waitForTimeout(settle);
        Object.assign(row, await page.evaluate(measure), { errors: errors.slice(0, 5), refused: [...new Set(refused)].slice(0, 6) });
        await shoot('2-settled');
        if (profile === 'desktop') row.focus = await keyboard(page);
        await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
        // The whole page, after walking down it as a reader does, so that what loads on approach is in the picture.
        for (let y = 0; y < Math.min(row.height, 9000); y += 700) { await page.evaluate(top => window.scrollTo(0, top), y); await page.waitForTimeout(180); }
        // Which shared parts really stand in this room (lib/foundationAdoption2029.mjs): only a visible one counts.
        row.parts = await page.evaluate(seen => Object.fromEntries(Object.entries(seen).map(([id, css]) => [id, [...document.querySelectorAll(css)].filter(node => node.getClientRects().length).length]).filter(([, n]) => n)), SEEN);
        // The version this page came from, as the site itself says it (the worker carries its source commit), and the component that was mounted.
        row.served = { commit: servedSourceSha(await page.evaluate(() => fetch('/sw.js', { cache: 'no-store' }).then(answer => answer.text()).catch(() => ''))), ...await page.evaluate(mounted) };
        await page.evaluate(() => window.scrollTo(0, 0));
        await shoot('4-whole', { fullPage: row.height <= 9000 });
        row.afterWalk = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, shifts: window.__review.shifts.filter(shift => shift.by >= .02).length }));
        // The room a new visitor gets first, then the same room opened by a reader who chose another theme (a real load: many rooms choose colours in code).
        for (const theme of [row.theme, ...THEMES.filter(name => name !== row.theme)]) {
          if (theme !== row.theme) {
            await page.evaluate(value => localStorage.setItem('sod2029:theme-preset', value), theme);
            await page.reload({ waitUntil: 'load', timeout: 20_000 });
            await page.waitForTimeout(Math.min(settle, 2000));
          }
          if (axe) {
            await page.evaluate(axe);
            const found = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] }));
            // On a picture or a gradient axe says "cannot tell". The look below answers there, on the pixels.
            (row.axe ??= {})[theme] = found.violations.map(item => ({ rule: item.id, impact: item.impact, count: item.nodes.length, first: item.nodes.slice(0, 3).map(node => `${node.target.join(' ')} · ${(node.any[0]?.message ?? '').slice(0, 130)}`) }));
          }
          if (theme !== row.theme) await shoot(`3-${theme}`);
          if (look) {   // people's own words in the community are not copied into a public log
            const seen = await measureLook(page, { canonical: CANONICAL[theme] ?? [], words: !path.startsWith('/community') });
            (row.look ??= {})[theme] = seen.look;
            if (seen.sheet) await writeFile(file(path, `${profile}-5-weak-${theme}`), seen.sheet);
          }
        }
        print(`PASS review ${profile} ${path} · commit ${row.served.commit ?? 'not read'} · ${row.served.main.join(' ') || 'no main surface'}`);
      } catch (error) {
        failed = true; row.failure = String(error.message).split('\n')[0].slice(0, 200);
        print(`FAIL review ${profile} ${path} (${row.failure})`);
      }
      rows.push(row); print('REVIEW ' + JSON.stringify(row));
      await context.close();
      if (reportMeasurement(`review ${profile} ${path}`, measurement, line => { if (line.startsWith('FAIL')) print(line); })) failed = true;
      if ([401, 403, 429].includes(row.status)) { print(`BLOCKED_AT_EDGE ${profile}: the review stopped here; no protection was changed or bypassed`); break; }
    }
  }
  if (look) for (const profile of ['phone', 'desktop']) for (const theme of THEMES) {
    const rooms = rows.filter(row => row.profile === profile && row.look?.[theme]);
    if (!rooms.length) continue;
    const size = profile === 'phone' ? { columns: 8, width: 230, height: 470 } : { columns: 4, width: 460, height: 288 };
    await writeFile(`${output}/0-all-${profile}-${theme}.jpg`, await contactSheet(rooms.map(row => ({ label: row.path, file: file(row.path, `${profile}-${theme === row.theme ? '2-settled' : `3-${theme}`}`) })), size));
    print(`LOOK ${profile} ${theme} ` + JSON.stringify({ rooms: rooms.length, weakWords: rooms.reduce((sum, row) => sum + row.look[theme].weak, 0), worst: rooms.map(row => [row.path, row.look[theme].weakest[0]?.ratio ?? null, row.look[theme].weak]).filter(([, ratio]) => ratio).sort((a, b) => a[1] - b[1]).slice(0, 6), foreign: rooms.filter(row => row.look[theme].foreign.length).map(row => row.path), apart: rooms.length > 4 ? apart(rooms.map(row => ({ path: row.path, light: row.look[theme].light }))) : [] }));
  }
  if (look) print(`NOT JUDGED: ${rows.filter(row => row.look).length} rooms were measured. The pictures in this folder are to be opened and judged; until then the design is "not checked".`);
  await writeFile(`${output}/review.json`, JSON.stringify(rows, null, 1));
  return { rows, failed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const require = createRequire(import.meta.url), { chromium, devices } = require('playwright');
  const axe = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8').catch(() => null);
  const executablePath = process.env.CHROMIUM_PATH || await access('/opt/pw-browsers/chromium').then(() => '/opt/pw-browsers/chromium', () => undefined);
  const browser = await chromium.launch({ executablePath, headless: process.env.SITE_CHECK_HEADED !== '1' });
  const paths = parseSiteCheckPaths(process.env.SITE_CHECK_PATHS);
  const { failed } = await reviewSite({ browser, devices, axe, paths: paths.length ? paths : ROOMS });
  await browser.close();
  process.exitCode = failed ? 1 : 0;
}
