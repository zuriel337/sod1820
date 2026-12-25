#!/usr/bin/env node
import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { parseSiteCheckPaths } from './site-check-paths-2029.mjs';
import { acceptPublishedPost, acceptPublishedPostSources, measurePostLineAlignment, parsePublishedPostSources, watchPostAudio } from './lib/published-post-acceptance-2029.mjs';
import { captureGuestEvidence } from '../tests/fixtures/check-site-visual-receipt.cjs';

const production = 'https://sod1820.co.il';
const core = [
  ['/'],
  ['/world', /העולם/],
  ['/post', /פוסטים/],
  ['/post/bennett-melach-631-78', /בנט והמלח/],
  ['/community/chat', /צ.אט הקהילה|הצ.אט החי/],
  ['/gematria', /מחשבון גימטריה מקצועי/],
  ['/code', /^הצופן התנ״כי$/],
  ['/number/631', /631/],
  ['/codes', /ספריית הצפנים/],
];
const otherPublic = [
  ['/archive', /ארכיון/],
  ['/gallery', /גלריות/],
  ['/timeline', /ציר הזמן/],
  ['/books', /ספרים ומקורות/],
  ['/beit-midrash', /לומדים לגלות/],
  ['/findings', /ממצאים שפורסמו/],
  ['/community/calculator', /מחשבון גימטריה לשמות/],
  ['/community/comments', /תגובות לפוסטים/],
  ['/community/researchers', /הכתבים והחוקרים/],
  ['/forum', /צ.אט הקהילה|הצ.אט החי/],
  ['/or-geula', /אור הגאולה/],
  ['/broadcasts', /מרכז השידורים/],
  ['/start', /כאן מתחילים/],
  ['/map', /מפת האתר/],
  ['/privacy', /מדיניות פרטיות/],
  ['/reality', /זרם המציאות/],
];
const sitemapFamilies = [
  '/post/', '/topic/', '/category/', '/tag/', '/number/', '/video/', '/book/',
  '/or-geula/video/', '/forum/', '/codes/', '/community/researcher/',
];
const timeout = 18_000;
let step = 'configuration';

async function goto(page, origin, path, status = 200) {
  const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout });
  if ([401, 403, 429].includes(response?.status())) {
    // Evidence for whoever decides: which layer refused (Vercel firewall, the site's own edge policy, or something else). No bodies, no cookies.
    const headers = response.headers();
    const facts = ['server', 'x-vercel-mitigated', 'x-sod-edge-policy', 'x-sod-edge-risk', 'x-sod-country-policy', 'x-robots-tag', 'content-type']
      .filter((name) => headers[name]).map((name) => `${name}=${headers[name]}`).join(' ');
    const text = (await response.text().catch(() => '')).slice(0, 40).replace(/\s+/g, ' ');
    const agent = await page.evaluate(() => navigator.userAgent).catch(() => '');
    console.log(`EDGE ${response.status()} ${path} ${facts} body="${text}" ua="${agent.slice(0, 90)}"`);
  }
  assert.equal(response?.status(), status);
  assert.equal(new URL(page.url()).origin, origin);
  return response;
}

async function publicPage(page, path, heading) {
  await goto(page, production, path);
  await page.getByRole('button', { name: 'התחברות לאזור האישי', exact: true }).first().waitFor({ timeout });
  if (path === '/') await page.getByRole('region', { name: /מפת המציאות/ }).first().waitFor({ timeout });
  else if (heading) await page.getByRole('heading', { name: heading }).first().waitFor({ timeout });
  else await page.getByRole('main').getByRole('heading', { level: 1 })
    .filter({ hasNotText: /טוען|לא נמצא|לא זמין|צריך להתחבר/ }).first().waitFor({ timeout });
  assert.equal(await page.getByRole('heading', { name: /העמוד לא נמצא|צריך להתחבר|העמוד לא נפתח/ }).count(), 0);
}

async function mobileGuest(browser, devices, paths) {
  assert.ok(paths.length > 0, 'Mobile measurement needs specific public paths');
  // Live spot checks use the existing external runner. Block analytics from
  // the test context so these visits do not become a field sample on our site.
  const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'he-IL' });
  try {
    // The public bootstrap needs its service worker. Context routing also
    // sees the worker's outgoing fetches, unlike routing a single page.
    let blockedAnalytics = 0;
    const blockAnalytics = visitContext => visitContext.route(/(?:\/rpc\/(?:ingest_event|track_visit|link_identity)|\/functions\/v1\/meta-capi)(?:\?|$)|https:\/\/(?:www\.)?(?:google-analytics\.com|googletagmanager\.com|connect\.facebook\.net|facebook\.com)\//, route => {
      blockedAnalytics++;
      return route.abort();
    });
    const measurePaint = visitContext => visitContext.addInitScript(() => {
      let lcp = null, shifts = [];
      let lcpElement = null;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          lcp = Math.round(entry.startTime);
          lcpElement = entry.element ? [entry.element.localName, ...entry.element.classList].join('.') : null;
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => {
        shifts = shifts.concat(list.getEntries().filter(entry => !entry.hadRecentInput));
      }).observe({ type: 'layout-shift', buffered: true });
      window.readSiteCheckMetrics = (home = false) => {
        let cls = 0, sum = 0, start = 0, previous = 0;
        for (const entry of shifts) {
          if (!sum || entry.startTime - previous >= 1000 || entry.startTime - start >= 5000) {
            start = entry.startTime;
            sum = 0;
          }
          previous = entry.startTime;
          sum += entry.value;
          cls = Math.max(cls, sum);
        }
        const resources = performance.getEntriesByType('resource');
        const navigation = performance.getEntriesByType('navigation')[0];
        const result = { lcp, cls, documentFirstByteMs: navigation ? Math.round(navigation.responseStart) : null,
          requests: resources.length, transferredBytes: resources.reduce((size, row) => size + row.transferSize, 0) };
        if (!home) return result;
        const firstPaint = performance.getEntriesByName('first-contentful-paint')[0];
        const reads = {};
        const resourcesByType = {};
        for (const row of resources) {
          const { pathname } = new URL(row.name);
          const type = pathname.startsWith('/rest/v1/') ? 'supabase' : row.initiatorType;
          const counters = resourcesByType[type] ??= { requests: 0, transferBytes: 0 };
          counters.requests++;
          counters.transferBytes += row.transferSize;
          if (type === 'supabase') {
            const endpoint = pathname.slice('/rest/v1/'.length);
            reads[endpoint] = (reads[endpoint] ?? 0) + 1;
          }
        }
        return { ...result, fcp: firstPaint ? Math.round(firstPaint.startTime) : null, lcpElement,
          controlledByWorker: Boolean(navigator.serviceWorker?.controller), resourcesByType, reads };
      };
    });
    await blockAnalytics(context);
    await measurePaint(context);
    let failed = false;
    for (const path of paths) {
      // Home uses a fresh profile and then revisits the same URL in that profile.
      // Playwright routing disables the HTTP cache; the worker and client storage stay active.
      const visitContext = path === '/' ? await browser.newContext({ ...devices['Pixel 7'], locale: 'he-IL' }) : context;
      if (path === '/') {
        await blockAnalytics(visitContext);
        await measurePaint(visitContext);
      }
      const page = await visitContext.newPage();
      const analyticsBefore = blockedAnalytics;
      try {
        for (const visit of path === '/' ? ['cold', 'return'] : [null]) {
          if (visit === 'return') await page.goto('about:blank');
          const blockedBeforeVisit = visit === 'return' ? blockedAnalytics : analyticsBefore;
          await publicPage(page, path, core.find(([name]) => name === path)?.[1]);
          const usefulMs = await page.evaluate(() => Math.round(performance.now()));
          await page.waitForTimeout(visit ? 4000 : 1000);
          const metrics = await page.evaluate(home => window.readSiteCheckMetrics(home), Boolean(visit));
          console.log('MOBILE ' + JSON.stringify({ path, resolvedPath: new URL(page.url()).pathname, ...(visit ? { visit } : {}), usefulMs, ...metrics,
            blockedAnalytics: blockedAnalytics - blockedBeforeVisit }));
        }
        console.log(`PASS Pixel 7 ${path}`);
      } catch (error) {
        console.log(`FAIL Pixel 7 ${path} (${error.actual ?? error.name})`);
        failed = true;
        if ([401, 403, 429].includes(error.actual)) break;
      } finally {
        await page.close();
        if (visitContext !== context) await visitContext.close();
      }
    }
    return failed;
  } finally {
    await context.close();
  }
}

async function publishedPostGuest(browser, devices, paths, sourceExpectations) {
  assert.ok(paths.length && paths.every(path => /^\/post\/[^/?]+(?:\?.*)?$/.test(path)),
    'Post acceptance requires explicit published /post/<slug> paths');
  const output = 'published-post-acceptance';
  let failed = false;
  for (const [profile, options] of [
    ['phone-390', devices['iPhone 13']],
    ['phone-320', { viewport: { width: 320, height: 780 }, isMobile: true, hasTouch: true }],
    ['desktop-1440', { viewport: { width: 1440, height: 900 } }],
  ]) {
    for (const theme of ['light', 'parchment', 'dark']) {
      const context = await browser.newContext({ ...options, locale: 'he-IL' });
      try {
        await context.addInitScript(preset => localStorage.setItem('sod2029:theme-preset', preset), theme);
        await context.route(/(?:\/rpc\/(?:ingest_event|track_visit|link_identity)|\/functions\/v1\/meta-capi)(?:\?|$)|https:\/\/(?:www\.)?(?:google-analytics\.com|googletagmanager\.com|connect\.facebook\.net|facebook\.com)\//,
          route => route.abort());
        for (const [index, path] of paths.entries()) {
          const page = await context.newPage();
          const audioRequests = watchPostAudio(page);
          const screenshot = async action => captureGuestEvidence(page, {
            file: `${profile}-${theme}-${index + 1}-${action}.png`,
            action, surface: decodeURIComponent(new URL(path, production).pathname),
            origin: production, dataSource: 'production-public-post',
          }, output);
          try {
            await publicPage(page, path);
            const expected = sourceExpectations.get(new URL(path, production).pathname);
            const visual = await acceptPublishedPost(page, { theme, screenshot, expected }).catch(error => error);
            const sources = await acceptPublishedPostSources(page, { expected, audioRequests });
            console.log(`SOURCES Post ${profile} ${theme} ${path} ${JSON.stringify(sources)}`);
            const alignment = await measurePostLineAlignment(page);
            console.log(`ALIGN Post ${profile} ${theme} ${path} ${JSON.stringify(alignment)}`);
            // What the reader actually sees (read-only): the h1 and the first words of the article body, to compare with the stored text of the Post.
            const shown = await page.evaluate(() => { const art = document.querySelector('article.sod29-reading-post'); const body = art?.querySelector('.sod29-reading-source, .research-reading, [data-reading-timeline]') ?? art; const text = (body?.innerText ?? '').replace(/\s+/g, ' ').trim(); return { h1: (art?.querySelector('h1')?.textContent ?? '').replace(/\s+/g, ' ').trim(), length: text.length, head: text.slice(0, 260) }; });
            console.log(`POSTTEXT Post ${profile} ${theme} ${path} ${JSON.stringify(shown)}`);
            assert.ok(!sources.issues.length && !(visual instanceof Error) && !alignment.issueCount,
              [...sources.issues, visual instanceof Error ? visual.message : '', ...alignment.issues].filter(Boolean).join(' · '));
            console.log(`PASS Post ${profile} ${theme} ${path} ${JSON.stringify(visual)}`);
          } catch (error) {
            failed = true;
            await screenshot('failure').catch(() => {});
            const details = String(error.message || error.name).split("\n")[0];
            console.log(`FAIL Post ${profile} ${theme} ${path} (${details})`);
            if ([401, 403, 429].includes(error.actual)) break;
          } finally {
            await page.close();
          }
        }
      } finally {
        await context.close();
      }
    }
  }
  return failed;
}

// The two home gates (ZURIEL 9.12.2026): "כאן מתחילים" and "שבילי שפה" open their pages through the router (no document reload), land on the right page
// with its own heading, and the way back to the home page shows the gates again. Read-only; opens public pages as a guest.
async function homeGatesGuest(browser, devices) {
  let failed = false;
  for (const [profile, options] of [
    ['phone-390', devices['iPhone 13']],
    ['desktop-1440', { viewport: { width: 1440, height: 900 } }],
  ]) {
    const context = await browser.newContext({ ...options, locale: 'he-IL' });
    const page = await context.newPage();
    try {
      await context.route(/(?:\/rpc\/(?:ingest_event|track_visit|link_identity)|\/functions\/v1\/meta-capi)(?:\?|$)|https:\/\/(?:www\.)?(?:google-analytics\.com|googletagmanager\.com|connect\.facebook\.net|facebook\.com)\//,
        route => route.abort());
      await publicPage(page, '/');
      const gates = page.locator('nav[data-home-gates="start-language"]');
      await gates.waitFor({ timeout });
      const links = await gates.locator('a').evaluateAll(items => items.map(item => ({ text: item.textContent.trim(), href: item.getAttribute('href'),
        width: Math.round(item.getBoundingClientRect().width), height: Math.round(item.getBoundingClientRect().height) })));
      const language = decodeURIComponent(links[1]?.href ?? ''); // the public address helper chooses the canonical form; it must still end at this slug
      assert.deepEqual(links.map(link => link.text), ['כאן מתחילים', 'שבילי שפה']);
      assert.equal(links[0].href, '/start');
      assert.ok(/^\/(?:post\/)?chibur-bein-hasafot-mafteach-lagan\/?$/.test(language), `language gate address ${language}`);
      assert.ok(links.every(link => link.height >= 44 && link.width > 0), 'gate touch targets');
      assert.equal(await page.locator('[data-home-gates]').count(), 1, 'one gate row on the home page');
      assert.equal(await page.getByText('מערכת ההדרכות טרם הוקמה').count(), 0);
      let reachable = [];
      for (const [index, [label, path, heading]] of [['כאן מתחילים', '/start', /כאן מתחילים/], ['שבילי שפה', language, /שבילי שפה/]].entries()) {
        await page.evaluate(() => { window.__siteCheckNoReload = true; });
        await gates.getByRole('link', { name: label, exact: true }).click();
        await page.waitForURL(url => decodeURIComponent(url.pathname) === path, { timeout });
        await page.getByRole('main').getByRole('heading', { level: 1 }).filter({ hasText: heading }).first().waitFor({ timeout });
        const sameDocument = await page.evaluate(() => window.__siteCheckNoReload === true);
        reachable.push({ label, path, sameDocument });
        assert.ok(sameDocument, `${label}: the gate reloaded the document instead of using the router`);
        await page.goBack({ waitUntil: 'domcontentloaded', timeout });
        await page.waitForURL(url => url.pathname === '/', { timeout });
        await gates.waitFor({ timeout });
        assert.equal(index >= 0, true);
      }
      console.log(`GATES ${profile} ${JSON.stringify({ links, reachable })}`);
      console.log(`PASS Home gates ${profile}`);
    } catch (error) {
      failed = true;
      console.log(`FAIL Home gates ${profile} (${String(error.message || error.name).split('\n')[0]})`);
    } finally {
      await context.close();
    }
  }
  return failed;
}

// The Hall (/heichal) as a guest. A locked Hall also shows a page with its own h1, so the generic page check cannot tell it from an open one: this check
// asks for the Hall's own heading, no lock screen, every open laboratory with real content in its frame, the closed book still closed, and the private
// laboratory documents absent. Read-only; runs only when the requested pages include a /heichal path.
const hallLabs = ['gematria', 'gatam', 'cross', 'math', 'cipher', 'tanakh', 'yetzirah', 'zvi'];
async function hallGuest(browser, devices) {
  let failed = false;
  for (const [profile, options] of [
    ['desktop-1440', { viewport: { width: 1440, height: 900 } }],
    ['Pixel 7', devices['Pixel 7']],
  ]) {
    const context = await browser.newContext({ ...options, locale: 'he-IL' });
    const check = async (name, run) => {
      const page = await context.newPage();
      try {
        await run(page);
        console.log(`PASS Hall ${profile} ${name}`);
      } catch (error) {
        failed = true;
        console.log(`FAIL Hall ${profile} ${name} (${String(error.message || error.name).split('\n')[0]})`);
      } finally {
        await mkdir('published-post-acceptance', { recursive: true });
        await page.screenshot({ path: `published-post-acceptance/hall-${profile.replaceAll(' ', '-')}-${name.replace(/[^a-z0-9]+/gi, '-')}.png` }).catch(() => {});
        await page.close();
      }
    };
    try {
      await check('gate', async page => {
        await goto(page, production, '/heichal');
        await page.getByRole('heading', { level: 1, name: 'היכל המחקר', exact: true }).waitFor({ timeout });
        assert.equal(await page.locator('.mlock').count(), 0, 'lock screen');
      });
      await check('home link', async page => {
        await goto(page, production, '/');
        await page.getByRole('region', { name: /מפת המציאות/ }).first().waitFor({ timeout });
        await page.locator('a[href="/heichal?lab=gematria"]').filter({ hasText: 'מעבדת האותיות' }).first().waitFor({ state: 'attached', timeout });
      });
      for (const lab of hallLabs) await check(`lab ${lab}`, async page => {
        await goto(page, production, `/heichal?lab=${lab}`);
        const frame = page.locator('section.hall-lab iframe');
        await frame.waitFor({ timeout });
        assert.match(await frame.getAttribute('src'), /^\/royal337\/heichal-lab\.html\?activity=/);
        await page.waitForFunction(() => document.querySelector('section.hall-lab iframe')?.getAttribute('aria-hidden') === 'false', null, { timeout });
        const body = page.frameLocator('section.hall-lab iframe').locator('body');
        await body.waitFor({ timeout });
        // The frame reports "ready" before its scene writes the text: wait for the words, up to the same limit as every page, and print how long it took.
        const from = Date.now();
        let words = 0;
        while ((words = (await body.innerText({ timeout })).trim().length) <= 80 && Date.now() - from < timeout) await page.waitForTimeout(100);
        assert.ok(words > 80, `the laboratory is almost empty (${words} characters)`);
        console.log(`LAB ${profile} ${lab} ${words} characters, ${Date.now() - from}ms after the frame was ready`);
      });
      await check('closed book', async page => {
        await goto(page, production, '/heichal?lab=ahavat');
        await page.getByRole('main').getByRole('heading', { level: 1 }).first().waitFor({ timeout });
        assert.equal(await page.locator('section.hall-lab').count(), 0, 'the book under review opened');
      });
      await check('private documents', async page => {
        for (const path of ['/royal337/heichal-v20.html', '/royal337/heichal-v14.html']) await goto(page, production, path, 404);
      });
    } finally {
      await context.close();
    }
  }
  return failed;
}

// TEST BRANCH ONLY, never merged (ZURIEL 24.12.2026: "הפעלה דרך הכפתור באתר"). One real press of the AI reading button per run, as a guest, on the live site.
// Free probe: the browser answers the analysis request itself, so no AI call is made. It shows which facts of the page change after it opens.
async function numberFactsProbe(browser, devices, path) {
  const context = await browser.newContext({ ...devices['iPhone 13'], locale: 'he-IL' }); const bodies = [], from = Date.now();
  await context.route(/\/functions\/v1\/ai-analyze/, async (route) => {
    if (route.request().method() !== 'POST') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    bodies.push({ at: Date.now() - from, request: route.request().postDataJSON()?.number_request });
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: 'truncated' }) });
  });
  const page = await context.newPage(); await goto(page, production, path); const header = page.locator('.rf-ai-header').first(); await header.waitFor({ timeout });
  if (await header.getAttribute('aria-expanded') !== 'true') await header.click();
  const button = page.locator('.sod29-number-ai-analysis').first().getByRole('button', { name: 'ניתוח', exact: true });
  for (const wait of [0, 400, 800, 1200, 2500, 4000, 6000]) { await page.waitForTimeout(wait); await button.click({ timeout: 15000 }).catch((e) => console.log(`PROBE press failed ${String(e.message).split('\n')[0]}`)); }
  let last = ''; for (const b of bodies) { const now = JSON.stringify(b.request); console.log(`PROBE ${b.at}ms ${now === last ? 'same' : now}`); last = now; }
  await context.close(); return false;
}

async function numberReadingGuest(browser, devices, path) {
  await mkdir('published-post-acceptance', { recursive: true });
  const open = async (page) => {
    await goto(page, production, path);
    const header = page.locator('.rf-ai-header').first();
    await header.waitFor({ timeout }); await header.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
    console.log(`PASS header at ${page.viewportSize().width}px, open by default: ${await header.getAttribute('aria-expanded')}`);
    if (await header.getAttribute('aria-expanded') !== 'true') await header.click();
    const card = page.locator('.sod29-number-ai-analysis').first();
    await card.waitFor({ timeout });
    return card;
  };
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'he-IL' });
  try {
    const page = await desktop.newPage(), card = await open(page);
    console.log(`PASS desktop card opens: ${(await card.innerText()).replace(/\s+/g, ' ').slice(0, 300)}`);
    await card.scrollIntoViewIfNeeded(); await page.screenshot({ path: 'published-post-acceptance/ai-desktop-before.png' });
  } finally { await desktop.close(); }
  const phone = await browser.newContext({ ...devices['iPhone 13'], locale: 'he-IL' });
  try {
    const page = await phone.newPage(), errors = [], answers = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', async (r) => { if (r.url().includes('/functions/v1/ai-analyze') && r.request().method() === 'POST') answers.push({ status: r.status(), body: await r.json().catch(() => null) }); });
    const card = await open(page);
    assert.equal(await card.getByRole('button', { name: 'ניתוח עמוק' }).count(), 0, 'the deep reading is for an account');
    const button = card.getByRole('button', { name: 'ניתוח', exact: true });
    const box = await button.boundingBox();
    await button.click();
    const started = Date.now();
    await card.getByRole('status').filter({ hasText: /קורא את הנתונים המאומתים/ }).waitFor({ timeout: 5000 });
    console.log('PASS progress line with seconds is shown');
    await page.screenshot({ path: 'published-post-acceptance/ai-phone-working.png' });
    // Diagnosis: what the card shows every 4 seconds, whether it is the same element, and when an answer arrives.
    await page.evaluate(() => { const c = document.querySelector('.sod29-number-ai-analysis'); c.dataset.first = '1'; window.__loads = (window.__loads || 0) + 1; });
    let told = 0; const watch = setInterval(async () => {
      const now = await page.evaluate(() => { const c = document.querySelector('.sod29-number-ai-analysis'); return { same: c?.dataset.first === '1', sameDocument: window.__loads === 1, busy: c?.getAttribute('aria-busy'), text: (c?.innerText || 'NO CARD').replace(/\s+/g, ' ').slice(75, 260) }; }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
      console.log(`WATCH ${Math.round((Date.now() - started) / 1000)}s ${JSON.stringify(now)}`);
      while (told < answers.length) { const a = answers[told++]; console.log(`ANSWER status=${a.status} engine=${a.body?.engine} error=${a.body?.error ?? null} contract=${a.body?.reading_contract} kind=${a.body?.reading_kind} chars=${a.body?.analysis?.length ?? null}`); }
    }, 4000);
    await Promise.race([card.locator('section p').first().waitFor({ timeout: 110000 }), card.locator('.sod29-number-ai-analysis-miss, section[role=note]').first().waitFor({ timeout: 110000 })]).finally(() => clearInterval(watch));
    const seconds = Math.round((Date.now() - started) / 1000);
    for (const a of answers) console.log(`ANSWER status=${a.status} engine=${a.body?.engine} model=${a.body?.model} error=${a.body?.error ?? null} quota=${JSON.stringify(a.body?.reading_quota ?? null)}`);
    const details = card.locator('details').first();
    const later = page.locator('.sod29-install-close');
    if (await later.count()) { console.log('PASS the install suggestion closes with one press'); await later.click(); }
    if (await details.count()) await details.locator('summary').click();
    await card.scrollIntoViewIfNeeded();
    const text = await card.innerText();
    console.log(`READING after ${seconds}s, button ${Math.round(box?.width || 0)}x${Math.round(box?.height || 0)}\n${text}\nEND`);
    await page.screenshot({ path: 'published-post-acceptance/ai-phone-answer.png', fullPage: false });
    await card.screenshot({ path: 'published-post-acceptance/ai-phone-card.png' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const problems = [];
    if (!answers.some((a) => a.status === 200 && typeof a.body?.analysis === 'string')) problems.push('no reading came back');
    if (/(^|\n)\s*#{1,6}\s/.test(text)) problems.push('raw heading marks');
    if (/[\u10A0-\u10FF\u0600-\u06FF]/u.test(text)) problems.push('letters of another alphabet');
    if (overflow > 1) problems.push(`sideways overflow ${overflow}`);
    if (errors.length) problems.push(`page errors: ${errors.slice(0, 3).join(' | ')}`);
    console.log(problems.length ? `FAIL ${problems.join('; ')}` : 'PASS the button gives a full reading');
    return problems.length > 0;
  } finally { await phone.close(); }
}

async function sitemapExamples(context) {
  const getLocations = async (url) => {
    const response = await context.request.get(url, { timeout, maxRedirects: 0 });
    assert.equal(response.status(), 200);
    const xml = await response.text();
    assert(/<(sitemapindex|urlset)\b/.test(xml));
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((entry) => new URL(entry[1].replaceAll('&amp;', '&')));
  };
  const parts = await getLocations(production + '/sitemap.xml');
  assert(parts.length > 0 && parts.length <= 40);
  const pages = new Set();
  assert(parts.every((part) => part.origin === production));
  for (let start = 0; start < parts.length; start += 3) {
    const lists = await Promise.all(parts.slice(start, start + 3).map((part) => getLocations(part.href)));
    for (const page of lists.flat()) {
      assert.equal(page.origin, production);
      pages.add(page.pathname + page.search);
    }
  }
  console.log(`PASS sitemap: ${parts.length} parts, ${pages.size} URLs listed`);
  return sitemapFamilies.map((prefix) => {
    const path = [...pages].find((item) => item.startsWith(prefix));
    assert(path, `No sitemap example for ${prefix}`);
    return [path];
  });
}

async function guest(browser, devices, extraPaths = []) {
  let failed = false;
  const extra = extraPaths.map((path) => [path]);   // requested pages (SITE_CHECK_PATHS): every profile opens them
  const blocked = [];   // profiles the edge refused (401/403/429): reported as open coverage, never bypassed
  for (const [profile, options] of [
    ['desktop-1440', { viewport: { width: 1440, height: 900 } }],
    ['phone-390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }],
    ['Pixel 7', devices['Pixel 7']],
  ]) {
    const context = await browser.newContext({ ...options, locale: 'he-IL' });
    try {
      const page = await context.newPage();
      let routes = [...core, ...extra];
      if (profile === 'desktop-1440') {
        try {
          routes = [...core, ...extra, ...otherPublic, ...await sitemapExamples(context)];
        } catch {
          console.log('FAIL sitemap');
          failed = true;
          routes = [...core, ...extra, ...otherPublic];
        }
      }
      let refused = false;
      for (const [path, heading] of routes) {
        try {
          await publicPage(page, path, heading);
          if (path === '/gematria') {
            await page.getByRole('textbox', { name: 'שם, מילה או ביטוי' }).fill('שלום', { timeout });
            await page.getByRole('button', { name: /רגיל 376/ }).waitFor({ timeout });
          }
          console.log(`PASS ${profile} ${path}`);
        } catch (error) {
          const networkError = error.message.match(/net::ERR_[A-Z_]+/)?.[0];
          console.log(`FAIL ${profile} ${path} (${error.actual ?? networkError ?? error.name})`);
          if ([401, 403, 429].includes(error.actual) || /^net::ERR_(CERT|PROXY|TUNNEL)/.test(networkError ?? '')) {
            blocked.push(`${profile} (${error.actual ?? networkError})`);
            refused = true;
            break;   // this profile is refused at the edge: stop it, keep testing the next profiles
          }
          failed = true;
        }
      }
      if (refused) continue;
      try {
        await goto(page, production, '/2029/me/messages');
        await page.getByRole('heading', { name: 'צריך להתחבר כדי לראות את האזור האישי' }).waitFor({ timeout });
        console.log(`PASS ${profile} guest cannot open the personal inbox`);
      } catch {
        console.log(`FAIL ${profile} guest inbox access gate`);
        failed = true;
      }
    } finally {
      await context.close();
    }
  }
  if (blocked.length) {
    console.log(`BLOCKED_AT_EDGE ${blocked.join(', ')}: coverage of these profiles is open; no protection was changed or bypassed`);
    return true;
  }
  return failed;
}

try {
  assert(process.argv.length === 2, 'The guest check takes no arguments; the login check is scripts/qa-site-2029.mjs');
  step = 'SITE_CHECK_PATHS';
  const extraPaths = parseSiteCheckPaths(process.env.SITE_CHECK_PATHS);
  const sourceExpectations = parsePublishedPostSources(process.env.SITE_CHECK_POST_SOURCES, extraPaths);
  assert.ok(!sourceExpectations.size || process.env.SITE_CHECK_MOBILE_ONLY !== 'true', 'Source acceptance requires the full published Post check');
  if (extraPaths.length) console.log(`Requested pages: ${extraPaths.join(' ')}`);
  step = 'Chromium startup';
  const { chromium, devices } = createRequire(import.meta.url)('playwright');
  const installedPath = '/opt/pw-browsers/chromium';
  const executablePath = process.env.CHROMIUM_PATH || await access(installedPath).then(() => installedPath, () => undefined);
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: process.env.NO_PROXY } : undefined;
  // SITE_CHECK_HEADED=1: a regular (headed) browser under a virtual display, so the User-Agent is the browser's own. Nothing is spoofed:
  // the site refuses the HeadlessChrome agent by design (middleware-core.js) and that rule is neither changed nor circumvented here.
  const headless = process.env.SITE_CHECK_HEADED !== '1';
  const browser = await chromium.launch({ executablePath, proxy, timeout, headless });
  try {
    const readingPath = extraPaths.find(path => /^\/number\/\d+$/.test(path));
    if (readingPath) { if (await (extraPaths.includes('/number/1820') ? numberFactsProbe : numberReadingGuest)(browser, devices, readingPath).catch((e) => { console.log(`FAIL ${String(e?.message).slice(0, 600)}`); return true; })) process.exitCode = 1; await browser.close(); process.exit(process.exitCode || 0); }
    const postPaths = extraPaths.filter(path => /^\/post\/[^/?]+(?:\?.*)?$/.test(path));
    if (process.env.SITE_CHECK_MOBILE_ONLY === 'true') {
      if (await mobileGuest(browser, devices, extraPaths)) process.exitCode = 1;
    } else {
      // A publication handoff supplies its exact paths, so it always runs the
      // visual gate even when nothing changed in the repository.
      if (postPaths.length && await publishedPostGuest(browser, devices, postPaths, sourceExpectations)) process.exitCode = 1;
      if (extraPaths.includes('/') && await homeGatesGuest(browser, devices)) process.exitCode = 1;
      if (extraPaths.some(path => /^\/heichal(?:\?|$)/.test(path)) && await hallGuest(browser, devices)) process.exitCode = 1;
      if (extraPaths.length !== postPaths.length || !postPaths.length) {
        if (await guest(browser, devices, extraPaths)) process.exitCode = 1;
      }
    }
  } finally {
    await browser.close();
  }
} catch (error) {
  console.error(`FAIL ${step} (${error.name})`);
  process.exitCode = 1;
}
