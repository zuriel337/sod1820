const { test, expect } = require('@playwright/test');
const { installPublicTopicFixture, installSyntheticWorldCatalogFixture } = require('./fixtures/public-topic-888.cjs');
const { installStorageEgressGuard } = require('./playwright-storage-egress-guard.cjs');
const { installPublicReadOnlyEgress, disposePublicReadOnlyEgress, installSyntheticPublicLanguageFixture } = require('./fixtures/public-readonly-egress.cjs');
const { installSyntheticAdmin } = require('./fixtures/synthetic-admin-session.cjs');
const { expectCalculatorWindow, openNumberWindow } = require('./fixtures/palace-number-window.cjs');

const BASE = 'http://127.0.0.1:4173';
const WORLD = '/world';
const PRE_CUTOVER_FIXTURE = process.env.SOD_WORLD_PRE_CUTOVER_FIXTURE === '1';
const FUNCTIONAL_PREVIEW_FIXTURE = process.env.SOD_FUNCTIONAL_PREVIEW_FIXTURE === '1';
const POSITIVE_ACCEPTANCE_FLAGS = ['lock_world', 'lock_number'];
const CONTEXT_KEY = 'sod_research_context_session_v1';
const MOBILE_WIDTHS = [320, 360, 390];
const CLS_ROUTES = [
  '/2029',
  '/world',
  '/topic/888-yeshua',
  '/books',
  '/book/daat-tevunot',
  '/els',
  // /heichal is deliberately not a discoverable entrypoint (Legacy Research containment +
  // unopened Heichal entrypoint acceptance) and the isolated preview server, unlike production
  // Vercel routing, serves the legacy dist/heichal.html static artifact for this path instead of
  // the 2029 SPA shell — a preview-harness artifact unrelated to Web Vitals, so it is excluded here.
  '/2029/number/1237',
];

async function installClsObserver(page) {
  await page.addInitScript(() => {
    window.__sodCls = {
      windowStart: null,
      lastShiftAt: null,
      windowValue: 0,
      windowSources: [],
      maxValue: 0,
      maxSources: [],
    };
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue;
          const state = window.__sodCls;
          const startsNew =
            state.windowStart == null ||
            state.lastShiftAt == null ||
            entry.startTime - state.lastShiftAt >= 1000 ||
            entry.startTime - state.windowStart >= 5000;
          if (startsNew) {
            state.windowStart = entry.startTime;
            state.windowValue = 0;
            state.windowSources = [];
          }
          state.windowValue += entry.value;
          state.lastShiftAt = entry.startTime;
          for (const source of Array.from(entry.sources || [])) {
            const node = source?.node;
            if (!node || node.nodeType !== 1) continue;
            const id = node.id ? `#${node.id}` : '';
            const cls = typeof node.className === 'string'
              ? node.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).map((x) => `.${x}`).join('')
              : '';
            const prev = source?.previousRect || {};
            const next = source?.currentRect || {};
            const rect = `[${Math.round(Number(prev.y) || 0)}→${Math.round(Number(next.y) || 0)};h${Math.round(Number(prev.height) || 0)}→${Math.round(Number(next.height) || 0)}]`;
            const label = `${String(node.tagName || '').toLowerCase()}${id}${cls}${rect}`;
            if (label && !state.windowSources.includes(label)) state.windowSources.push(label);
            if (state.windowSources.length >= 8) break;
          }
          if (state.windowValue > state.maxValue) {
            state.maxValue = state.windowValue;
            state.maxSources = state.windowSources.slice(0, 8);
          }
        }
      });
      observer.observe({ type: 'layout-shift', buffered: true });
    } catch {}
  });
}

async function assertClsGood(page, route) {
  await page.waitForTimeout(4000);
  const metric = await page.evaluate(() => ({
    value: Number(window.__sodCls?.maxValue || 0),
    sources: window.__sodCls?.maxSources || [],
  }));
  expect(
    metric.value,
    `${route} CLS=${metric.value.toFixed(4)} exceeded 0.1; max-window sources: ${metric.sources.join(', ') || 'unknown'}`,
  ).toBeLessThanOrEqual(0.1);
}

test.setTimeout(60_000);
// Each test receives a fresh page/context. Report every independent regression
// even when an earlier route fails, while retaining the runner's worker limit.
test.describe.configure({ mode: 'default' });
test.beforeEach(async ({ context, page }) => {
  await installPublicTopicFixture(page,{onlyMatchingRequests:true});
  // Preserve real read-only engine/data requests while keeping browser acceptance
  // visits, metrics and identity events out of the canonical product database.
  await context.route(/https:\/\/linswmnnkjxvweumprav\.supabase\.co\/rest\/v1\/(?:rpc\/(?:track_visit|ingest_event|link_identity)|visitor_events|page_views|user_activity)(?:\?.*)?$/, async (route) => {
    if (['GET', 'HEAD'].includes(route.request().method())) return route.fallback();
    return route.fulfill({ status: 204, body: '' });
  });
  await installPublicReadOnlyEgress(context, { baseUrl: BASE });
  await installStorageEgressGuard(context);
  // The guest newsletter invite opens after 22 s or a scroll past 450 px and covered the page in unrelated scenarios, so clicks timed out.
  // Only its dismissal hints are set (same as the release-visual gate); no consent or subscription is simulated.
  await page.addInitScript(() => {
    try { sessionStorage.setItem('sod_guest_signup_popup_dismissed', '1'); } catch {}
    try { localStorage.setItem('sod_legacy_newsletter_invite_until', String(Date.now() + 86400000)); } catch {}
  });
  if (!PRE_CUTOVER_FIXTURE) return;

  // Exercise the positive World/Number capability contracts without changing live
  // availability. Number is closed for launch; its negative route/no-engine-mount
  // case remains covered separately in g4-public-core-release.spec.cjs.
  await context.route('**/rest/v1/site_flags*', async (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(POSITIVE_ACCEPTANCE_FLAGS
      .map((key) => ({ key, enabled: false, mode: 'all', message: '' }))),
  }));
  await context.route('**/rest/v1/rpc/world_group_source_arrivals_v2', async (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    headers: { 'x-sod-acceptance-fixture': 'pre-cutover' },
    body: JSON.stringify([{
      id: '00000000-0000-4000-8000-000000000001',
      body: 'הודעת מקור לבדיקה',
      created_at: '2026-10-12T12:00:00Z',
      contributor_slug: 'tzvi-opoc',
      contributor_name: 'צבי',
      group_proof: true,
      proof_basis: 'verified_phone_unique',
    }]),
  }));
});
test.afterEach(async ({ context }) => {
  // Close guarded pages before disposing their read-only proxy. A late read
  // must not outlive the context that owns it or bypass the egress guard.
  try {
    await context.close();
  } finally {
    await disposePublicReadOnlyEgress(context);
  }
});

async function openLaunchFlagForAcceptance(page, key) {
  await page.route('**/rest/v1/site_flags*', async (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([...new Set(PRE_CUTOVER_FIXTURE ? [...POSITIVE_ACCEPTANCE_FLAGS, key] : [key])]
      .map((flagKey) => ({ key: flagKey, enabled: false, mode: 'all', message: '' }))),
  }));
}

for (const route of CLS_ROUTES) {
  test(`Core Web Vitals CLS budget holds on ${route} at 390px`, async ({ page }) => {
    if (route === '/books' || route.startsWith('/book/')) await openLaunchFlagForAcceptance(page, 'lock_books');
    await installClsObserver(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.sod29-root')).toBeVisible({ timeout: 30_000 });
    await assertClsGood(page, route);
    await assertNoHorizontalOverflow(page);
  });
}

// A real, long-lived public post (the Flydubai FZ1073 master). Real readers receive a post only after the shell is on screen (field TTFB p75 ~1 s),
// so its reads are delayed: a footer or panel that is not reserved then shows up as a shift. This is how the field's worst offender reproduces in the lab
// (post pages measured 0.21-0.37 CLS before the footer reservation and ~0.001-0.009 after). If the post stops being public the test fails loudly on purpose.
const CLS_POST_ROUTE = '/post/flydubai-fz1073-363-14000-remzei-geula';
for (const width of [390, 1440]) {
  test(`Core Web Vitals CLS budget holds on a real post whose data arrives late at ${width}px`, async ({ page }) => {
    await page.route('**/rest/v1/posts?*', async (postRoute) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await postRoute.fallback();
    });
    await installClsObserver(page);
    await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
    await page.goto(`${BASE}${CLS_POST_ROUTE}`, { waitUntil: 'domcontentloaded' });
    await expect(
      page.locator('[data-experience-surface="post-reading"]'),
      `${CLS_POST_ROUTE} must render as a post; if it is no longer public, pick another long-lived public post for CLS_POST_ROUTE`,
    ).toBeVisible({ timeout: 30_000 });
    await assertClsGood(page, CLS_POST_ROUTE);
    await assertNoHorizontalOverflow(page);
  });
}

// Live finding after the 5.11 publish: /beit-midrash scrolled itself about 2300 px down a moment after opening (a strip called scrollIntoView on mount)
// and the methods list, loading above the strip, then shifted the sections in view: CLS 0.66 at 390, 0.07 at 1440, on a first visit only.
// The page must stay where the visitor opened it and a first visit must keep the same fixed CLS budget as every other route.
for (const width of [390, 1440]) {
  test(`Beit Midrash opens at the top and holds the CLS budget on a first visit at ${width}px`, async ({ page }) => {
    await installClsObserver(page);
    await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
    await page.goto(`${BASE}/beit-midrash`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-experience-surface="beit-midrash"]')).toBeVisible({ timeout: 30_000 });
    // The methods registry arrives after the first paint and lengthens the page below the fold: wait for it, then check nothing moved by itself.
    await expect(page.locator('#methods .bm-method-nav a').first()).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => Math.round(window.scrollY)), '/beit-midrash must not scroll itself').toBe(0);
    await assertClsGood(page, '/beit-midrash');
    await assertNoHorizontalOverflow(page);
  });
}

function researchContext(value) {
  const id = String(value);
  return {
    version: 1,
    subject: { id, type: 'number', label: id, href: WORLD },
    selection: { entityId: id, entityType: 'number' },
    lens: 'world',
    dimensions: {},
    journey: null,
    returnTo: null,
  };
}

async function seedWorldAnchor(page, value) {
  const context = researchContext(value);
  await page.addInitScript(({ key, value: seeded }) => {
    sessionStorage.setItem(key, JSON.stringify(seeded));
  }, { key: CONTEXT_KEY, value: context });
}

async function openWorldAnchor(page, value, width = 390) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
  await seedWorldAnchor(page, value);
  await page.goto(`${BASE}${WORLD}?focus=context`, { waitUntil: 'domcontentloaded' });
  const projection = page.locator('.sod29-world-native-projection');
  await expect(projection).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.sod29-world-anchor-intro h2')).toContainText(String(value));
  await expect(projection).toHaveAttribute('data-experience-surface', 'world');
  await expect(projection).toHaveAttribute('data-experience-question', 'מה מתחבר?');
  await expect(projection).toHaveAttribute('data-truth-safe', 'true');
  return projection;
}

async function layoutMetrics(page) {
  return page.evaluate(() => {
    const root = document.querySelector('.sod29-root');
    return {
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      direction: root ? getComputedStyle(root).direction : null,
      bodyText: document.body.innerText.trim().length,
    };
  });
}

async function assertNoHorizontalOverflow(page) {
  const metrics = await layoutMetrics(page);
  expect(metrics.bodyText).toBeGreaterThan(100);
  expect(metrics.direction).toBe('rtl');
  // Stable scrollbar space may remain unused; no horizontal overflow is allowed.
  expect(metrics.scrollWidth).toBeGreaterThan(0);
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
}

async function openNumberCapabilityFromIsland(page) {
  // ZURIEL 19.11.2026 (one expanding bar): gimatria is a direct tile in "עוד" (its bar slot became "שיתוף").
  await page.locator('.sod29-command-island').getByRole('button', { name: 'עוד · פעולות, כלים, חיפוש ואזור אישי', exact: true }).click();
  const number = page.getByRole('dialog', { name: 'עוד', exact: true }).getByRole('button', { name: /^גימטריה/ });
  await expect(number).toBeVisible();
  await number.click();
  // ZURIEL 22.12.2026: the calculator window opens first; the Number window is one press inside it.
  return openNumberWindow(page);
}

// The number page of the palace (the only build since package 1): one identity, the equal expressions, the methods, the opening of the letters,
// the crossings and the verses. The living world and the journey below it are the same components as before.
function palaceNumber(page, root) {
  return page.locator(`[data-experience-surface="number"] .rf-number[data-number-core-root="${root}"]`);
}
const palaceMethods = (core) => core.locator('[data-experience-capability="number-method-glance"] > button');
async function palaceMethod(core, name) {
  const tile = core.locator('.rf-tile').filter({ has: core.page().locator('span', { hasText: new RegExp(`^${name}$`) }) }).first();
  if (!await tile.count()) await core.locator('.rf-more').click();
  await expect(tile).toBeVisible({ timeout: 15_000 });
  return tile;
}

async function selectWorldLane(page, label) {
  const lane = page.locator('#world-anchor-orbit').getByRole('button', { name: new RegExp(`^${label}(?:\\s|$)`) });
  await expect(lane).toBeVisible();
  await lane.click();
  await expect(lane).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#world-anchor-lane-content')).toBeFocused();
}

// World/Tzvi release (337, 1.12.2026): the approved World offers its views as orbit choices in "עיון בעולם"; the
// journeys stay one step further, under the orbit menu's "עוד דרכי עיון". The views and their addresses are unchanged.
async function selectWorldLandingView(page, label) {
  const orbit = page.getByRole('navigation', { name: 'עיון בעולם' });
  await expect(orbit).toBeVisible({ timeout: 30_000 });
  const direct = orbit.locator('.sod29-research-orbit li button').filter({ hasText: new RegExp(`^${label}`) });
  if (await direct.count()) {
    await expect(direct.first()).toBeVisible();
    await direct.first().click();
    return;
  }
  const home = orbit.getByRole('button', { name: 'חיפוש ואינדקס בעולם' });
  if ((await home.getAttribute('aria-expanded')) !== 'true') await home.click();
  const more = page.locator('#world-orbit-menu details').filter({ has: page.locator('summary', { hasText: 'עוד דרכי עיון' }) });
  if (await more.getAttribute('open') === null) await more.locator('summary').click();
  const entry = more.getByRole('button', { name: new RegExp(`^${label}`) }).first();
  await expect(entry).toBeVisible();
  await entry.click();
}

// The updates section loads on approach; bring it into view before reading it.
async function openWorldUpdates(page) {
  await page.locator('#world-public-updates').scrollIntoViewIfNeeded({ timeout: 30_000 });
  const updates = page.getByRole('region', { name: 'עדכונים ציבוריים אחרונים' });
  await expect(updates).toBeVisible({ timeout: 30_000 });
  return updates;
}

async function openWorldViewFilters(page) {
  const filters = page.locator('#world-reading details').filter({
    has: page.locator('summary', { hasText: 'מסננים בתצוגה זו' }),
  });
  const summary = filters.locator('summary');
  await expect(summary).toBeVisible();
  if (await filters.getAttribute('open') === null) await summary.click();
  await expect(filters).toHaveAttribute('open', '');
  return filters;
}

test('direct /world opens public composed World with aircraft story, real arrivals and source navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}${WORLD}`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'העולם', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'עיון בעולם' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'סיפור המטוס', exact: true })).toBeVisible();
  const updates=await openWorldUpdates(page);
  await expect(updates.getByRole('heading',{name:'חדש בעולם'})).toBeVisible({timeout:30000});
  const sourceFilter=updates.getByRole('group',{name:'סינון העדכונים הציבוריים'}).getByRole('button',{name:'מקורות',exact:true});
  await sourceFilter.click();
  await expect(sourceFilter).toHaveAttribute('aria-pressed','true');
  await expect(updates.locator('article').first()).toBeVisible({timeout:30000});

  await selectWorldLandingView(page, 'נושאים וחיבורים');
  await expect(page).toHaveURL(new RegExp(`^${BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/world\\?view=connections(?:#world-reading)?$`));
  await expect(page.locator('#world-all-convergences')).toBeVisible({ timeout: 30_000 });
  // The approved landing keeps the complete story in its own reading section.
  await page.getByRole('link', { name: 'סיפור המטוס', exact: true }).click();
  await expect(page).toHaveURL(`${BASE}/world#world-plane-story`);
  await expect(page.getByRole('heading', { name: 'לאן סיפור המטוס מוביל?' })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-source-interpretation="zuriel-787"]')).toContainText('787');

  await selectWorldLandingView(page, 'חוקרים ומקורות');
  await expect(page).toHaveURL(new RegExp(`^${BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/world\\?view=sources(?:#world-reading)?$`));
  await expect(page.getByRole('region', { name: 'כל האנשים הציבוריים בעולם' })).toBeVisible({ timeout: 30_000 });

  await selectWorldLandingView(page, 'מסעות');
  await expect(page).toHaveURL(new RegExp(`^${BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/world\\?view=journey(?:#world-reading)?$`));
  await expect(page.locator('#world-journey-entry')).toBeVisible({ timeout: 30_000 });
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/world-landing-390.png', fullPage: true });
});

test('public World catalog remains searchable and paginated inside the new composed presentation', async ({ page }) => {
  await installSyntheticWorldCatalogFixture(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}${WORLD}`, { waitUntil: 'domcontentloaded' });
  await selectWorldLandingView(page, 'נושאים וחיבורים');
  await expect(page).toHaveURL(new RegExp(`^${BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/world\\?view=connections(?:#world-reading)?$`));
  const catalog = page.locator('#world-all-convergences');
  await expect(catalog).toBeVisible({ timeout: 30_000 });
  await expect(catalog.getByRole('heading', { name: 'נושאים וחיבורים', exact: true })).toBeVisible();
  await expect(catalog.getByText(/כרטיסים ציבוריים/)).toBeVisible({ timeout: 30_000 });
  // Each topic is a gate; the link that carries the topic identity is what is counted.
  const cards = catalog.locator('a[data-world-topic]');
  expect(await cards.count()).toBeGreaterThan(0);
  const filters = await openWorldViewFilters(page);
  const search = filters.getByRole('textbox', { name: 'חיפוש בנושאים ובחיבורים' });
  await search.fill('888');
  await expect(catalog.locator('a[href="/topic/888-yeshua"]')).toBeVisible({ timeout: 30_000 });
  await search.fill('');
  await expect.poll(()=>cards.count()).toBe(8);
  const expand = catalog.getByRole('button', { name: 'עוד נושאים וחיבורים' });
  await expect(expand).toBeVisible();
  await expand.click();
  await expect(catalog.getByRole('button',{name:'הצג פחות',exact:true})).toHaveAttribute('aria-expanded', 'true');
  // The accepted composed catalog fetches 24 per page (8 while collapsed).
  await expect.poll(()=>cards.count()).toBe(24);
  const more=catalog.getByRole('button',{name:'טען עוד',exact:true});
  await expect(more).toBeVisible();
  await more.click();
  await expect.poll(()=>cards.count()).toBe(45);
  await expect(catalog.getByRole('button',{name:'טען עוד',exact:true})).toHaveCount(0);
  await assertNoHorizontalOverflow(page);
});

test('native canonical Topic 2029 renders 888 with semantic links and SEO identity', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/topic/888-yeshua`, { waitUntil: 'domcontentloaded' });

  const article = page.locator('article[data-entity-type="convergence"]');
  await expect(article).toBeVisible({ timeout: 30_000 });
  const heroNumber = article.locator('a[href="/2029/number/888"]').first();
  await expect(heroNumber).toBeVisible({ timeout: 20_000 });
  await expect(heroNumber).toHaveText('888');
  await expect(article.locator('h1')).toHaveText('ציר בדיקה');
  // The royal topic page states what connects the topic right under its name, without a question above the answer.
  await expect(article.locator('#topic-essential p').first()).toHaveText('מקור ציבורי מדומה לבדיקת ניווט בלבד');
  await expect(article).toHaveAttribute('data-topic-density','sparse');
  await expect(article).toContainText('יש כאן כרגע מעט חומר ישיר');
  await expect(article.getByText('בין שוויון מספרי לבין הרמז')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://sod1820.co.il/topic/888-yeshua');
  await expect(page.locator('script#sod-convergence-ld[type="application/ld+json"]')).toHaveCount(1);
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/topic-2029-888-390.png', fullPage: true });
});

test('Topic expression focus opens Number 2029 and survives World + Heichal transitions', async ({ page }) => {
  await openLaunchFlagForAcceptance(page, 'lock_heichal');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/topic/98-ikuv-geula`, { waitUntil: 'domcontentloaded' });

  const topic = page.locator('article[data-entity-type="convergence"]');
  await expect(topic).toBeVisible({ timeout: 30_000 });
  await expect(topic).toContainText('בין שוויון מספרי לבין הרמז');
  const chinam = topic.getByRole('button', { name: /חנם/ }).first();
  await expect(chinam).toBeVisible({ timeout: 20_000 });
  await chinam.click();

  // Approved behavior opens the contextual Number tool in place. Full-page
  // navigation is a separate deliberate action, with the same expression/method.
  await expect(page).toHaveURL(`${BASE}/topic/98-ikuv-geula`);
  // ZURIEL 22.12.2026: the tool that opens in place is the calculator window, on the clicked expression; its Number window keeps the focus.
  await expectCalculatorWindow(page, { value: 98, expression: 'חנם' });
  const drawer = await openNumberWindow(page);
  await expect(drawer).toBeVisible({timeout:30000});
  await expect(drawer.getByRole('group',{name:'מיקוד הביטוי הנבחר',exact:true})).toContainText('חנם');
  await expect(drawer.getByRole('group',{name:'מיקוד הביטוי הנבחר',exact:true})).toContainText('98');
  await expect(page.locator('[data-contextual-number-surface="v1"]')).toHaveCount(1);
  await drawer.getByRole('button',{name:/פתח דף מלא/}).click();
  await expect(page).toHaveURL(/\/2029\/number\/98\?focus=.*method=/, { timeout: 30_000 });
  const numberPage = page.locator('[data-experience-surface="number"]');
  await expect(numberPage).toBeVisible({ timeout: 30_000 });
  const focusRibbon = numberPage.locator('[data-expression-focus="true"]');
  await expect(focusRibbon).toBeVisible();
  // The palace states the expression once, in the identity of the number; the ribbon under it carries the method and the value.
  await expect(palaceNumber(page, 98).locator('.rf-bio-link strong')).toHaveText('חנם');
  await expect(focusRibbon).toContainText('98');

  const worldButton = numberPage.getByRole('button', { name: /עולם/ }).first();
  await expect(worldButton).toBeVisible();
  await worldButton.click();
  await expect(page).toHaveURL(`${BASE}/world?focus=context`, { timeout: 20_000 });
  const worldFocus = page.locator('.sod29-world-focus-ribbon');
  await expect(worldFocus).toBeVisible({ timeout: 30_000 });
  await expect(worldFocus).toContainText('חנם');
  await expect(worldFocus).toContainText('98');

  await worldFocus.getByRole('button', { name: 'חזרה לחישוב' }).click();
  await expect(page).toHaveURL(/\/2029\/number\/98\?focus=.*method=/, { timeout: 20_000 });
  await expect(numberPage.locator('[data-expression-focus="true"]')).toContainText('98');
  await expect(palaceNumber(page, 98).locator('.rf-bio-link strong')).toHaveText('חנם');

  const heichalAction = numberPage.locator('[data-experience-capability="number-deep-research-gate"]').getByRole('button', { name: 'פתח בהיכל', exact: true });
  await expect(heichalAction).toBeVisible();
  await expect(heichalAction).toBeEnabled();
  const heichalLinks = 'a[href="/heichal"], a[href="/היכל"]';
  // The hall is open here, so the footer names it once, beside the menu's own entry, which on a phone waits inside the menu.
  // The top bar has no Hall button until the Hall is finished (ZURIEL 23.12.2026).
  // A closed hall has no link anywhere (g4-public-core-release.spec.cjs).
  await expect(page.locator('footer').locator(heichalLinks)).toHaveCount(1);
  await expect(page.locator('.sod29-nav-link').and(page.locator(heichalLinks))).toHaveCount(1);
  await expect(page.locator('.sod29-header').locator(heichalLinks)).toHaveCount(0);
  await expect(page.locator(heichalLinks)).toHaveCount(2);
  await expect(page.locator(heichalLinks).filter({ visible: true })).toHaveCount(1);
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/expression-focus-chinam-98-390.png', fullPage: true });
  await heichalAction.click();
  await expect(page).toHaveURL(`${BASE}/heichal`, { timeout: 20_000 });
});

test('Number 2029 preview opens 1237 with all available methods visible in one wrapped research stage', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/2029/number/1237`, { waitUntil: 'domcontentloaded' });

  const numberPage = page.locator('[data-experience-surface="number"]');
  await expect(numberPage).toBeVisible({ timeout: 30_000 });
  await expect(numberPage).toHaveAttribute('data-number-root', '1237');
  const core = palaceNumber(page, 1237);
  await expect(core.getByRole('heading', { level: 1 })).toHaveText('1237');
  await expect(core).toHaveAttribute('data-fusion-value', '1237');
  // Canonical primary content is usable before the existing material reader.
  // Keep every material assertion, but wait for its explicit ready boundary.
  await expect(numberPage).toHaveAttribute('data-material-state', 'ready', { timeout: 30_000 });
  // The pulse of the number holds the layers count and the door to the life of the number.
  const pulse = core.getByRole('button', { name: /^דופק 1237 · / });
  await pulse.click();
  await expect(core.getByRole('button', { name: /שכבות · חיי המספר/ })).toBeVisible();
  await pulse.click();

  await expect(palaceMethods(core)).toHaveCount(6, { timeout: 15_000 });
  const everyMethod = core.getByRole('button', { name: /^כל \d+ השיטות$/ });
  await everyMethod.click();
  await expect(core.getByRole('button', { name: 'שש שיטות ראשיות', exact: true })).toBeVisible();
  expect(await core.locator('.rf-tile').count()).toBeGreaterThan(6);
  await expect(core.locator('.rf-tile').filter({ hasText: 'משולש' }).first()).toBeVisible();
  await expect(core.locator('.rf-tile').filter({ hasText: 'קדמי · משולש' })).toHaveCount(0);

  const firstMethod = palaceMethods(core).first();
  await firstMethod.click();
  await expect(firstMethod).toHaveAttribute('aria-pressed', 'true');
  await expect(core.locator('#rf-parts')).toBeVisible();

  await core.getByRole('button', { name: /איך חישבנו/ }).click();
  const inspector = core.locator('.sod29-number-method-inspector');
  await expect(inspector).toBeVisible();
  await expect(inspector.getByRole('tab', { name: 'חישוב' })).toBeVisible();
  await expect(inspector.getByRole('tab', { name: 'למד' })).toBeVisible();
  await expect(inspector.getByRole('tab', { name: 'רזיאל' })).toBeVisible();
  await expect(inspector.getByRole('tab', { name: 'עולמות' })).toBeVisible();

  // Replaceable presentation is accepted through stable semantic capability markers,
  // not local CSS geometry. This prevents intentional UI evolution from producing false-red CI.
  const researchContext = numberPage.locator('[data-experience-capability="number-research-context"]');
  await expect(researchContext).toBeVisible();
  await expect(researchContext.locator('[data-experience-capability="number-research-state"]')).toBeVisible();
  const worldSnapshot = researchContext.locator('[data-experience-capability="number-world-snapshot"]');
  await expect(worldSnapshot).toBeVisible();
  await expect(worldSnapshot.getByRole('button', { name: /פתח את העולם סביב 1237/ })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/number-2029-preview-1237-390.png', fullPage: true });
});

test('Number 2029 596 keeps six methods visible and finds Jerusalem↔Shomrim as a live hidden crossing', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/2029/number/596`, { waitUntil: 'domcontentloaded' });

  const numberPage = page.locator('[data-experience-surface="number"]');
  await expect(numberPage).toBeVisible({ timeout: 30_000 });
  const core = palaceNumber(page, 596);
  await expect(core).toBeVisible();

  await expect(palaceMethods(core)).toHaveCount(6, { timeout: 15_000 });
  await expect(core.locator('.rf-more')).toContainText(/עוד \d+ שיטות/);

  const jerusalem = core.locator('.rf-reel button').filter({ hasText: 'ירושלים' }).first();
  await expect(jerusalem).toBeVisible({ timeout: 15_000 });
  await jerusalem.click();
  const expression = core.locator('.rf-bio-link strong');
  await expect(expression).toHaveText('ירושלים');

  const crossing = core.locator('#rf-cross');
  await expect(crossing).toContainText('הצלבות נסתרות');
  const shomrim = crossing.locator('.rf-peer').filter({ hasText: 'שומרים' }).first();
  await expect(shomrim).toBeVisible({ timeout: 20_000 });
  const jerusalemHref = page.url();

  // The pair is examined in place, then the partner becomes the focus of the same page. The way back is one press and returns the whole station.
  await shomrim.locator('button').first().click();
  await expect(numberPage.getByRole('region', { name: 'מיקוד ביטוי פעיל' })).toContainText('ירושלים ↔ שומרים');
  await crossing.getByRole('button', { name: /^חקירת שומרים/ }).click();
  await expect(expression).toHaveText('שומרים');
  await expect(numberPage).toHaveAttribute('data-number-root', '596');
  await expect.poll(() => page.evaluate(() => {
    const selection = JSON.parse(sessionStorage.getItem('sod_research_context_v2:guest') || 'null')?.selection;
    return [selection?.expression, selection?.method, Number(selection?.resultValue)];
  })).toEqual(['שומרים', 'רגיל', 596]);
  await expect(numberPage).toHaveAttribute('data-material-state', 'ready', { timeout: 30_000 });
  const back = crossing.locator('.rf-peer').filter({ hasText: 'ירושלים' }).first();
  await expect(back).toBeVisible({ timeout: 20_000 });
  for (const value of ['596', '2,650', '1,156', '3,210']) await expect(back).toContainText(value);
  await core.getByRole('button', { name: /חזרה אל ירושלים · רגיל/ }).first().click();
  await expect(page).toHaveURL(jerusalemHref);
  await expect(expression).toHaveText('ירושלים');
  await expect(core).toHaveAttribute('data-fusion-method', 'רגיל');
  await expect(numberPage).toHaveAttribute('data-number-root', '596');
  await expect(numberPage).toHaveAttribute('data-material-state', 'ready', { timeout: 30_000 });
  await expect(shomrim).toContainText('596');
  await expect(shomrim).toContainText('2,650');

  // Preserve the original internal-focus/reset contract on its actual owner:
  // the compact Number Drawer. Page navigation above must remain unchanged.
  await openNumberCapabilityFromIsland(page);
  const drawer = page.locator('.sod29-number-drawer2029');
  await expect(drawer).toBeVisible({ timeout: 30_000 });
  await drawer.getByLabel('חפש מילה ביטוי או מספר').fill('ירושלים');
  await drawer.getByRole('button', { name: 'חפש ✦' }).click();
  await expect(drawer.locator('.sod29-number-v10-expression > div > :is(h1,strong)')).toHaveText('ירושלים', { timeout: 20_000 });
  const drawerCrossing = drawer.locator('[data-experience-capability="number-hidden-crossing"]');
  await expect(drawerCrossing).toContainText('שומרים', { timeout: 20_000 });
  await drawerCrossing.locator('[data-experience-action="crossing-focus"], [data-experience-action="crossing-focus-secondary"]').filter({ hasText: 'שומרים' }).first().click();
  const focusedStage = drawer.locator('[data-experience-state="crossing-focus"]');
  await expect(focusedStage).toContainText('ירושלים');
  await expect(focusedStage).toContainText('שומרים');
  await expect(focusedStage).toContainText('Root 596 נשאר העוגן');
  await focusedStage.locator('[data-experience-action="crossing-focus-reset"]').click();
  await expect(drawer.locator('[data-experience-state="number-result"]')).toBeVisible();
  expect(page.url()).toBe(jerusalemHref);
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);

  // 596 has no whole-verse gematria hits in the canonical verse-value engine.
  // The palace keeps the place of the verses and says so plainly, with no verse invented.
  const noVerses = numberPage.locator('[data-experience-capability="number-verses"]');
  await expect(noVerses).toContainText('אין פסוק שלם בערך זה בגימטריה רגילה.');
  await expect(noVerses.locator('.rf-ref')).toHaveCount(0);

  await assertNoHorizontalOverflow(page);
});

test('Number 2029 1118 uses canonical Hebrew verse refs and appends the gematria value after the verse', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/2029/number/1118`, { waitUntil: 'domcontentloaded' });

  const numberPage = page.locator('[data-experience-surface="number"]');
  await expect(numberPage).toBeVisible({ timeout: 30_000 });
  const verses = numberPage.locator('[data-experience-capability="number-verses"]');
  await expect(verses).toBeVisible({ timeout: 20_000 });
  await expect(verses.getByRole('heading', { name: 'פסוקים בגימטריה', exact: true })).toBeVisible();
  await expect(verses).toContainText('1,118');
  await expect(verses).toContainText('דברים ו׳, ד׳');
  await expect(verses).toContainText('שמע ישראל יהוה אלהינו יהוה אחד');
  await expect(verses).toContainText(/=\s*1,?118/);

  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/number-2029-1118-canonical-verses-390.png', fullPage: true });
});

test('Number 2029 global drawer reuses the same method-first Core and carries Raziel context', async ({ page }) => {
  // Raziel is an admin-only capability until Zuriel opens it to the public (the dock keeps it locked for visitors), so this scenario needs an admin viewer.
  await installSyntheticAdmin(page);
  await openLaunchFlagForAcceptance(page, 'lock_raziel_site');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/2029/number/1237`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-experience-surface="number"]')).toBeVisible({ timeout: 30_000 });

  await openNumberCapabilityFromIsland(page);

  const drawer = page.locator('.sod29-number-drawer2029');
  await expect(drawer).toBeVisible({ timeout: 30_000 });
  await expect(drawer).toHaveAttribute('data-contextual-number-mode', 'number');
  await expect(page.locator('[data-experience-capability="contextual-sidecar"]')).toHaveCount(1);
  await expect(drawer.locator('.sod29-number-core2029-root b')).toHaveText('1237');
  await expect(drawer.locator('.sod29-number-v10-method-switcher')).toBeVisible();
  await expect(drawer.locator('.sod29-number-v10-stage')).toBeVisible();

  await expect.poll(
    () => drawer.locator('[data-experience-capability="number-method-glance"] > button').count(),
    { timeout: 20_000 },
  ).toBe(6);
  const miluy = drawer.locator('[data-experience-capability="number-method-glance"] > button').filter({ hasText: 'מילוי' }).first();
  await expect(miluy).toBeVisible({ timeout: 20_000 });
  const activeExpression = String(await drawer.locator('.sod29-number-v10-expression strong').textContent()).trim();
  const miluyValue = Number(String(await miluy.locator('strong').textContent()).replace(/[^0-9-]/g, ''));
  expect(Number.isSafeInteger(miluyValue)).toBe(true);
  await miluy.click();
  await expect(miluy).toHaveAttribute('aria-pressed', 'true');
  await expect(drawer).toHaveAttribute('data-contextual-number-mode', 'focus');
  await expect.poll(async () => page.evaluate(() => {
    const key = Object.keys(sessionStorage).find((name) => name.startsWith('sod_research_context_v2:'));
    if (!key) return '';
    const stored = JSON.parse(sessionStorage.getItem(key) || 'null');
    const selection = stored?.selection || {};
    return JSON.stringify([selection.expression || null, selection.method || null, Number(selection.resultValue)]);
  }), { timeout: 5_000 }).toBe(JSON.stringify([activeExpression, 'מילוי', miluyValue]));

  const resultPreview = drawer.locator('[data-experience-action="number-result-preview"]');
  await expect(resultPreview).toBeVisible();
  await resultPreview.click();
  await expect(drawer).toHaveAttribute('data-contextual-number-mode', 'number');
  await expect(page.locator('[data-experience-capability="contextual-sidecar"]')).toHaveCount(1);
  const backToFocus = drawer.locator('[data-experience-action="contextual-number-back"]');
  await expect(backToFocus).toBeVisible();
  await backToFocus.click();
  await expect(drawer).toHaveAttribute('data-contextual-number-mode', 'focus');
  await expect(drawer.locator('[data-experience-capability="number-method-glance"] > button').filter({ hasText: 'מילוי' }).first()).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });

  await drawer.getByRole('button', { name: /איך חישבנו/ }).click();
  const inspector = drawer.locator('.sod29-number-method-inspector');
  await expect(inspector).toBeVisible();
  await inspector.getByRole('tab', { name: 'רזיאל' }).click();
  await expect(inspector).toContainText('RAZIEL MICRO');
  await inspector.getByRole('button', { name: 'השווה שיטות' }).click();

  const razielPanel = page.getByRole('dialog', { name: 'רזיאל' });
  await expect(razielPanel).toBeVisible();
  await expect(razielPanel).toContainText('השווה שיטות');
  await expect(razielPanel).toContainText('1237');
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/number-2029-drawer-1237-390.png', fullPage: false });
});

test('Contextual Number Surface stays one desktop sidecar through focus → preview → back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(`${BASE}/2029/number/1237`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-experience-surface="number"]')).toBeVisible({ timeout: 30_000 });

  await openNumberCapabilityFromIsland(page);
  const sidecar = page.locator('[data-experience-capability="contextual-sidecar"]');
  const drawer = sidecar.locator('.sod29-number-drawer2029');
  await expect(sidecar).toBeVisible({ timeout: 30_000 });
  await expect(sidecar).toHaveAttribute('data-desktop-projection', 'left-context-sidecar');
  await expect(sidecar).toHaveAttribute('data-mobile-projection', 'bottom-context-sheet');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(drawer).toHaveAttribute('data-contextual-number-mode', 'number');

  await expect.poll(
    () => drawer.locator('[data-experience-capability="number-method-glance"] > button').count(),
    { timeout: 20_000 },
  ).toBe(6);
  const method = drawer.locator('[data-experience-capability="number-method-glance"] > button').filter({ hasText: 'מילוי' }).first();
  await method.click();
  await expect(drawer).toHaveAttribute('data-contextual-number-mode', 'focus');
  await drawer.locator('[data-experience-action="number-result-preview"]').click();
  await expect(drawer).toHaveAttribute('data-contextual-number-mode', 'number');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await drawer.locator('[data-experience-action="contextual-number-back"]').click();
  await expect(drawer).toHaveAttribute('data-contextual-number-mode', 'focus');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await assertNoHorizontalOverflow(page);
});


test('Number 2029 Miluy switches the whole stage to 878 with language bridges and in-place explain', async ({ page }) => {
  // Language rendering is fixture evidence; the live volatile/visitor RPC is
  // denied by the independent guard, never forwarded with rewritten arguments.
  const languageFixture = await installSyntheticPublicLanguageFixture(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/2029/number/358`, { waitUntil: 'domcontentloaded' });

  const start = palaceNumber(page, 358);
  await expect(start).toBeVisible({ timeout: 30_000 });
  await start.getByRole('textbox', { name: 'חיפוש מספר או ביטוי', exact: true }).fill('משיח');
  await start.getByRole('button', { name: 'חפש', exact: true }).click();
  await expect(start.locator('.rf-bio-link strong')).toHaveText('משיח', { timeout: 15_000 });

  const miluy = await palaceMethod(start, 'מילוי');
  await expect(miluy).toContainText('878', { timeout: 15_000 });
  await expect(miluy).toBeEnabled();
  await miluy.click();
  // The method changes the result in place (the anchor stays 358); the page of the result is one deliberate press.
  await expect(start).toHaveAttribute('data-fusion-method', 'מילוי');
  await expect(start).toHaveAttribute('data-fusion-value', '878');
  await start.getByRole('button', { name: 'פתח דף מספר 878', exact: true }).click();

  const numberPage = page.locator('[data-experience-surface="number"]');
  await expect.poll(() => page.evaluate(() => {
    const number = document.querySelector('[data-experience-surface="number"]');
    const stage = number?.querySelector('.rf-number');
    const url = new URL(location.href);
    return { root: number?.getAttribute('data-number-root'), expression: stage?.querySelector('.rf-bio-link strong')?.textContent?.trim(),
      method: url.searchParams.get('method'), focus: url.searchParams.get('focus'), pathname: url.pathname,
      selected: stage?.dataset.fusionMethod, value: stage?.dataset.fusionValue,
      drawers: document.querySelectorAll('.sod29-number-drawer2029').length };
  }), { timeout: 10_000 }).toEqual({ root: '878', expression: 'משיח', method: 'מילוי', focus: 'משיח',
    pathname: '/2029/number/878', selected: 'מילוי', value: '878', drawers: 0 });
  await expect(numberPage).toHaveAttribute('data-material-state', 'ready', { timeout: 30_000 });
  const stage = palaceNumber(page, 878);
  await expect(stage.getByRole('button', { name: /איך חישבנו/ })).toContainText('878');

  const language = stage.locator('.sod29-number-v10-languages');
  await expect(language).toBeVisible({ timeout: 15_000 });
  await expect(language).toContainText('Messiah');
  await expect(language).toContainText('мессия');
  expect(languageFixture.served, 'language content is explicitly synthetic public-only fixture evidence').toBeGreaterThan(0);

  await stage.getByRole('button', { name: /איך חישבנו/ }).click();
  const explain = stage.locator('[data-experience-capability="spatial-method-stage"][data-method-key="מילוי"]');
  await expect(explain).toBeVisible({ timeout: 15_000 });
  await expect(explain).toContainText('878');
  await expect(explain).toContainText('אות → שם האות → ערך → סכום');
  const heichal = explain.getByRole('button', { name: /פתח בהיכל/ });
  await expect(heichal).toBeVisible();
  await expect(heichal).toBeEnabled();

  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/number-2029-v10-miluy-358-390.png', fullPage: true });
});

test('Number 2029 878 follows the approved release profile and preserves its journey identity', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/2029/number/878`, { waitUntil: 'domcontentloaded' });

  const numberPage = page.locator('[data-experience-surface="number"]');
  await expect(numberPage).toBeVisible({ timeout: 30_000 });
  await expect(palaceNumber(page, 878).getByRole('heading', { level: 1 })).toHaveText('878');
  await expect(numberPage).toHaveAttribute('data-material-state', 'ready', { timeout: 30_000 });
  const journeyGate = numberPage.locator('[data-experience-capability="number-journey-gate"]');
  await expect(journeyGate).toBeVisible();
  await expect(journeyGate).toContainText('878');
  if (FUNCTIONAL_PREVIEW_FIXTURE) {
    await expect(journeyGate.getByRole('button', { name: /צא למסע בעולם של 878/ })).toBeEnabled();
    await journeyGate.getByRole('button', { name: /צא למסע בעולם של 878/ }).click();
    await expect(page).toHaveURL(`${BASE}/world?focus=context`, {timeout:30_000});
    await expect(page.locator('.sod29-world-journey-rail')).toBeVisible({timeout:30_000});
    await expect.poll(()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('sod_research_context_v2:guest')||'null')?.dimensions?.journeySemanticId)).toBe('golden:878:v1');
    await assertNoHorizontalOverflow(page);
    return;
  }
  const generalPath = journeyGate.getByRole('button', { name: /צא למסע בעולם של 878/ });
  await expect(generalPath).toBeVisible();
  await expect(page.getByRole('button', { name: /צא למסע 878/ })).toHaveCount(0);
  await generalPath.click();
  await page.waitForTimeout(1_000);
  expect(new URL(page.url()).pathname).toBe('/2029/number/878');
  const journeyDimensions = await page.evaluate(() => {
    const raw = sessionStorage.getItem('sod_research_context_v2:guest');
    return raw ? JSON.parse(raw)?.dimensions || {} : {};
  });
  expect(journeyDimensions.journeySemanticId || null).toBeNull();
  await assertNoHorizontalOverflow(page);
});

test('Number 2029 golden visual calibration covers 878, 358 and the 1326 visual target in Page and Drawer', async ({ page }) => {
  for (const root of [878, 358, 1326]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/2029/number/${root}`, { waitUntil: 'domcontentloaded' });

    const numberPage = page.locator('[data-experience-surface="number"]');
    await expect(numberPage).toBeVisible({ timeout: 30_000 });
    await expect(palaceNumber(page, root).getByRole('heading', { level: 1 })).toHaveText(String(root));
    await expect(palaceMethods(palaceNumber(page, root))).toHaveCount(6, { timeout: 15_000 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: `test-results/release-visual/number-2029-preview-${root}-390.png`, fullPage: true });

    await openNumberCapabilityFromIsland(page);

    const drawer = page.locator('.sod29-number-drawer2029');
    await expect(drawer).toBeVisible({ timeout: 30_000 });
    await expect(drawer.locator('.sod29-number-core2029-root b')).toHaveText(String(root));
    await expect(drawer.locator('.sod29-number-v10-method-switcher')).toBeVisible();
    await expect.poll(
      () => drawer.locator('.sod29-number-v10-method-card').count(),
      { timeout: 15_000 },
    ).toBeGreaterThan(3);
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: `test-results/release-visual/number-2029-drawer-${root}-390.png`, fullPage: false });
  }
});

test('Golden World 878 release profile preserves public Number, whole images and explicit journey entry', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}${WORLD}`, { waitUntil: 'domcontentloaded' });
  await selectWorldLandingView(page, 'מסעות');
  const locked = page.locator('[data-world-journey-locked="878"]');
  if (FUNCTIONAL_PREVIEW_FIXTURE) {
    await expect(locked).toHaveCount(0);
    await page.getByRole('button',{name:'פתח 878 והתחל מסע',exact:true}).click({timeout:30_000});
    await expect(page).toHaveURL(`${BASE}/world?focus=context`,{timeout:30_000});
    await expect(page.locator('.sod29-world-journey-rail')).toBeVisible({timeout:30_000});
  } else {
  await expect(locked).toBeVisible({ timeout: 30_000 });
  await expect(locked).toContainText('מסע 878 · נעול');
  await expect(page.getByRole('button', { name: 'פתח 878 והתחל מסע' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'המשך את מסע 878' })).toHaveCount(0);
  await expect(page.locator('.sod29-world-journey-path-preview')).toHaveCount(0);
  }

  // The landing visit already wrote this tab's scoped research context; start the anchored
  // read from a clean tab session so the seeded 878 subject is the one that is restored.
  await page.evaluate(() => sessionStorage.clear());
  await openWorldAnchor(page, 878, 390);
  await expect(page.locator('.sod29-world-journey-rail')).toHaveCount(FUNCTIONAL_PREVIEW_FIXTURE ? 1 : 0);
  await expect(page.getByRole('heading', { name: 'הידע סביב 878' })).toBeVisible();
  const attached = page.locator('.sod29-world-primary-item.has-media .sod29-world-primary-media').first();
  await expect(attached).toBeVisible({ timeout: 30_000 });
  await attached.scrollIntoViewIfNeeded();
  await expect(attached.locator('img')).toHaveAttribute('data-media-fit', 'preserve-whole-image');
  await expect.poll(() => attached.locator('img').evaluate((img) => img.complete && img.naturalWidth > 0), { timeout: 20_000 }).toBe(true);
  const rendering = await attached.locator('img').evaluate((img) => ({
    fit: getComputedStyle(img).objectFit,
    visible: img.getBoundingClientRect().width > 0 && img.getBoundingClientRect().height > 0,
    actual: img.naturalWidth > 0,
  }));
  expect(rendering.fit).toBe('contain');
  expect(rendering.visible).toBe(true);
  expect(rendering.actual).toBe(true);
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/world-878-public-media-locked-390.png', fullPage: true });
});


for (const width of MOBILE_WIDTHS) {
  test(`Public World story and source entry remain usable and overflow-free at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${BASE}${WORLD}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('navigation', { name: 'עיון בעולם' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'סיפור המטוס', exact: true })).toBeVisible();
    await openWorldUpdates(page);
    await selectWorldLandingView(page, 'נושאים וחיבורים');
    await expect(page.locator('#world-all-convergences')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: `test-results/release-visual/world-core-${width}.png`, fullPage: true });
  });
}

for (const width of [...MOBILE_WIDTHS, 1440]) {
  test(`RICH live World 1820 is truthful and overflow-free at ${width}px`, async ({ page }) => {
    const projection = await openWorldAnchor(page, 1820, width);
    await expect(projection).toHaveAttribute('data-world-density', 'rich');
    await expect(page.getByRole('region', { name: 'עיון סביב 1820', exact: true })).toBeVisible();
    await selectWorldLane(page, 'מקורות');
    await expect(page.getByText('מאיפה החומר מגיע')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: `test-results/release-visual/world-rich-1820-${width}.png`, fullPage: true });
  });
}

test('RICH 1820 presents one anchor header before the approved orbit and profile', async ({ page }) => {
  await openWorldAnchor(page, 1820, 390);

  await expect(page.locator('.sod29-world-anchor-intro h2')).toHaveText('1820');
  await expect(page.locator('.sod29-world-anchor-intro')).toContainText('החומר סביב העוגן מסודר לפי שכבות');
  await expect(page.getByText('מרכז העולם', { exact: true })).toHaveCount(0);
  await expect(page.locator('.sod29-world-stage')).toHaveCount(0);
  await expect(page.locator('.sod29-anchor-core')).toHaveCount(0);
  await expect(page.locator('.sod29-orbit-metrics')).toHaveCount(0);

  const hierarchy = await page.locator('.sod29-world-anchor-intro, .sod29-world-anchor-profile, .sod29-world-orientation')
    .evaluateAll((nodes) => nodes.map((node) => {
      if (node.classList.contains('sod29-world-anchor-intro')) return 'anchor';
      if (node.classList.contains('sod29-world-anchor-profile')) return 'profile';
      return 'orientation';
    }));
  expect(hierarchy).toEqual(['anchor', 'orientation', 'profile']);
  await assertNoHorizontalOverflow(page);
});

test('RICH 1820 opens human-first before raw research detail', async ({ page }) => {
  await openWorldAnchor(page, 1820, 390);

  await expect(page.getByRole('heading', { name: 'מה חשוב לדעת על 1820' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'לדף המספר ←' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'הידע סביב 1820' })).toBeVisible();
  const primaryItems = page.locator('.sod29-world-primary-item');
  const primaryCount = await primaryItems.count();
  expect(primaryCount).toBeGreaterThan(0);
  // The complete World view keeps every admitted identity. The bounded
  // default of seven is verified separately in world-access-337.test.mjs.
  await expect(page.locator('.sod29-world-primary-count')).toHaveText(String(primaryCount));
  const primaryIds = await primaryItems.evaluateAll(rows => rows.map(row => row.id));
  expect(primaryIds.every(id => id.startsWith('world-item-') && id.length > 11)).toBe(true);
  expect(new Set(primaryIds).size).toBe(primaryCount);
  await expect(primaryItems.last()).toBeVisible();

  await selectWorldLane(page, 'גימטריה');
  await expect(page.getByRole('heading', { name: 'כל רשימת הגימטריות של 1820' })).toBeVisible();
  await expect(page.getByLabel('סינון גימטריה לפי שיטה')).toBeVisible();
  await expect(page.getByLabel('סינון גימטריה לפי סוג')).toBeVisible();
  const gematriaRows = page.locator('.sod29-world-gematria-row');
  const fullGematriaCount = await gematriaRows.count();
  expect(fullGematriaCount).toBeGreaterThan(10);
  await expect(gematriaRows.first()).toContainText('1820');

  await page.getByLabel('סינון גימטריה לפי שיטה').selectOption({ index: 1 });
  const filteredGematriaCount = await gematriaRows.count();
  expect(filteredGematriaCount).toBeGreaterThan(0);
  expect(filteredGematriaCount).toBeLessThan(fullGematriaCount);
  await page.getByLabel('סינון גימטריה לפי שיטה').selectOption('all');

  await selectWorldLane(page, 'מקורות');
  await expect(page.getByRole('heading', { name: 'מאיפה החומר מגיע' })).toBeVisible();
  const publicSourceText = await page.locator('.sod29-world-source-row').allTextContents();
  expect(publicSourceText.join(' ')).not.toMatch(/(?:channel_updates|wa_bot_log|work_log|gallery_images|posts?):/i);
  expect(await page.locator('.sod29-world-native-projection').innerText()).not.toContain('traffic_intelligence');

  await selectWorldLane(page, 'זמן');
  await expect(page.getByRole('heading', { name: 'נוסף למחקר' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ציר הזמן' })).toHaveCount(0);
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/world-human-projection-1820-390.png', fullPage: true });
});


test('RICH 1820 projects real published media without legacy gallery UI', async ({ page }) => {
  await openWorldAnchor(page, 1820, 390);
  await selectWorldLane(page, 'תמונות');
  await expect(page.getByRole('heading', { name: 'החומר החזותי שמחובר ל־1820' })).toBeVisible();
  const mediaCards = page.locator('.sod29-world-media-card');
  expect(await mediaCards.count()).toBeGreaterThan(0);
  const firstImage = mediaCards.first().locator('img');
  await expect(firstImage).toBeVisible();
  const src = await firstImage.getAttribute('src');
  expect(src).toMatch(/linswmnnkjxvweumprav\.supabase\.co\/storage\/v1\/object\/public\/media\//);
  const alt = await firstImage.getAttribute('alt');
  expect(String(alt || '').trim().length).toBeGreaterThan(3);
  await expect(page.locator('.sod29-world-native-projection')).not.toContainText(/\.(?:jpe?g|png|webp|gif|svg|avif)\b/i);
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/world-media-1820-390.png', fullPage: true });
});

test('RICH 1820 remains useful when research rows are access-filtered', async ({ page }) => {
  const projection = await openWorldAnchor(page, 1820, 390);
  await expect(projection).toHaveAttribute('data-world-density', 'rich');
  // Anonymous readers cannot SELECT internal research rows; that is not a public-content
  // restriction, so the public World must not present a global permission warning.
  await expect(page.getByText('חלק מהחומר אינו זמין בהרשאה הנוכחית')).toHaveCount(0);
  await expect(page.getByText('גישה למחקר הפנימי אינה זמינה')).toHaveCount(0);
  await expect(page.locator('.sod29-world-primary-item').first()).toBeVisible();
  await selectWorldLane(page, 'קשרים');
  await expect(page.getByText('מה מחובר לכאן')).toBeVisible();
  await selectWorldLane(page, 'מקורות');
  await expect(page.getByText('מאיפה החומר מגיע')).toBeVisible();
  await page.screenshot({ path: 'test-results/release-visual/world-partial-access-1820-390.png', fullPage: true });
});

test('automatic filters, sorting and explain-why work without exposing admin research controls', async ({ page }) => {
  await openWorldAnchor(page, 1820, 390);
  await expect(page.locator('.sod29-world-research-control')).toHaveCount(0);
  await selectWorldLane(page, 'קשרים');
  await expect(page.getByLabel('מיון קשרים')).toBeVisible();
  const numberFilter = page.getByRole('button', { name: /מספרים ·/ }).first();
  await expect(numberFilter).toBeVisible();
  await numberFilter.click();
  await expect(numberFilter).toHaveAttribute('aria-pressed', 'true');
  const why = page.getByRole('button', { name: 'פרטי הקשר' }).first();
  await expect(why).toBeVisible();
  await why.click();
  await expect(page.getByText(/אינו דירוג אמת, אימות או קנוניות/).first()).toBeVisible();
  await page.getByLabel('מיון קשרים').selectOption('number_asc');
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/world-rich-1820-filters-390.png', fullPage: true });
});

test('MEDIUM live World 314 remains medium instead of being visually inflated', async ({ page }) => {
  const projection = await openWorldAnchor(page, 314, 390);
  await expect(projection).toHaveAttribute('data-world-density', 'medium');
  await selectWorldLane(page, 'קשרים');
  await expect(page.getByText('מה מחובר לכאן')).toBeVisible();
  await expect(page.getByText('דברים שנמצאו סביב הנקודה הזאת')).toHaveCount(0);
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/world-medium-314-390.png', fullPage: true });
});

test('SPARSE live World 122 stays honestly sparse with no fabricated research', async ({ page }) => {
  const projection = await openWorldAnchor(page, 122, 390);
  await expect(projection).toHaveAttribute('data-world-density', 'sparse');
  await expect(page.getByText('הנקודה קיימת, אבל סביבה מעט חומר כרגע')).toBeVisible();
  await expect(page.getByText('דברים שנמצאו סביב הנקודה הזאת')).toHaveCount(0);
  await expect(page.getByText('מאיפה החומר מגיע')).toHaveCount(0);
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/world-sparse-122-390.png', fullPage: true });
});

test('World uses the shared Command, Inspect, Share and exact-return seams', async ({ page }) => {
  await openWorldAnchor(page, 1820, 390);

  // ZURIEL 19.11.2026 (Design V2 §14.8): at phone width search lives in "עוד"; the top bar shows the theme in Hebrew.
  await expect(page.locator('.sod29-header').getByRole('button', { name: 'חיפוש באתר', exact: true })).toBeHidden();
  await page.locator('.sod29-command-island').getByRole('button', { name: /^עוד/ }).click();
  const command = page.getByRole('dialog', { name: 'עוד', exact: true }).getByRole('button', { name: /^חיפוש/ });
  await expect(command).toBeVisible();
  await command.click();
  await expect(page.getByRole('dialog', { name: 'חיפוש' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'חיפוש' })).toHaveCount(0);

  // Source rows now open the precise reader directly. Published media still
  // enters the shared generic Inspect; number/phrase targets have their own drawer.
  await selectWorldLane(page, 'תמונות');
  await expect(page.locator('.sod29-world-media-card').getByRole('button', { name: 'לתמונה בגלריה', exact: true }).first()).toBeVisible();
  const inspect = page.locator('.sod29-world-media-card').getByRole('button', { name: 'בדיקה ושיתוף', exact: true }).first();
  await expect(inspect).toBeVisible();
  await inspect.focus();
  await page.keyboard.press('Enter');
  const inspectDialog = page.locator('.sod29-frame-panel[role="dialog"]');
  await expect(inspectDialog).toBeVisible();
  expect(await inspectDialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  // Canonical share owner: the compact projection must keep an accessible name even
  // when its visible text collapses to an icon. Copy is deterministic in Playwright.
  const shareSeam = inspectDialog.locator('.sod29-canonical-share[data-share-owner="ShareActions"]');
  await expect(shareSeam).toBeVisible();
  const copyShare = shareSeam.getByRole('button', { name: 'העתק קישור' });
  await expect(copyShare).toBeVisible();
  await expect(copyShare).toBeEnabled();
  await page.keyboard.press('Escape');

  await page.locator('.sod29-mobile-menu-trigger').click();
  let mobileNav = page.locator('#sod29-mobile-navigation');
  await expect(mobileNav).toBeVisible();
  let exactReturn = mobileNav.getByRole('button', { name: 'חזרה לתחנה הקודמת', exact: true });
  await expect(exactReturn).toBeDisabled();
  await mobileNav.getByRole('button', { name: 'סגור ניווט', exact: true }).click();

  await selectWorldLane(page, 'קשרים');
  await expect(page.locator('[data-open-edge]').first()).toBeVisible();
  const deepen = page.locator('.sod29-world-native-projection button').filter({ hasText: 'העמק' }).first();
  await expect(deepen).toBeVisible();
  await deepen.focus();
  await page.keyboard.press('Enter');

  await page.locator('.sod29-mobile-menu-trigger').click();
  mobileNav = page.locator('#sod29-mobile-navigation');
  await expect(mobileNav).toBeVisible();
  exactReturn = mobileNav.getByRole('button', { name: 'חזרה לתחנה הקודמת', exact: true });
  await expect(exactReturn).toBeEnabled({ timeout: 30_000 });
  await exactReturn.click();
  await expect(page).toHaveURL(`${BASE}/world?focus=context`);
  await expect(page.locator('.sod29-world-anchor-intro h2')).toHaveText('1820', { timeout: 30_000 });
});

test('loading and error states are honest and native', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedWorldAnchor(page, 1820);

  let delayed = false;
  await page.route('**/rest/v1/nodes*', async (route) => {
    if (!delayed) {
      delayed = true;
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    await route.continue();
  });
  await page.goto(`${BASE}${WORLD}?focus=context`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('אוסף את מה שמתחבר לכאן')).toBeVisible({ timeout: 1000 });
  await page.screenshot({ path: 'test-results/release-visual/world-loading-390.png', fullPage: true });
  await expect(page.locator('.sod29-world-native-projection')).toBeVisible({ timeout: 30_000 });

  await page.unroute('**/rest/v1/nodes*');
  await page.route('**/rest/v1/nodes*', (route) => route.abort('failed'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByText('לא הצלחנו לפתוח את הנקודה כרגע')).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: 'test-results/release-visual/world-error-390.png', fullPage: true });
});

test('unavailable identity is not silently replaced by another anchor', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedWorldAnchor(page, 999999999);
  await page.goto(`${BASE}${WORLD}?focus=context`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('אין חומר זמין לנקודה הזאת')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('heading', { name: '999999999', exact: true })).toBeVisible();
  await expect(page.locator('.sod29-world-native-projection')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/release-visual/world-unavailable-390.png', fullPage: true });
});

test('reduced motion preserves the same World meaning and controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const projection = await openWorldAnchor(page, 1820, 390);
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await expect(projection).toHaveAttribute('data-experience-question', 'מה מתחבר?');
  await selectWorldLane(page, 'קשרים');
  await expect(page.getByText('מה מחובר לכאן')).toBeVisible();
  await expect(page.locator('.sod29-world-native-projection button').filter({ hasText: 'העמק' }).first()).toBeVisible();
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/world-rich-1820-reduced-motion-390.png', fullPage: true });
});

test('320px RTL World survives 200% text zoom without horizontal overflow', async ({ page }) => {
  await openWorldAnchor(page, 1820, 320);
  await page.addStyleTag({ content: 'html{font-size:200%!important}' });
  await assertNoHorizontalOverflow(page);
  const firstAction = page.locator('.sod29-world-native-projection button').first();
  await expect(firstAction).toBeVisible();
  await firstAction.focus();
  await expect(firstAction).toBeFocused();
  await page.screenshot({ path: 'test-results/release-visual/world-rich-1820-320-zoom200.png', fullPage: true });
});


test('private researcher corpus stays gated for non-admin 2029 sessions', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/researcher/tzvi-opoc`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'קורפוס חוקר', exact: true })).toBeVisible();
  await expect(page.getByText('מסך מנהל בלבד')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('297 ממצאים')).toHaveCount(0);
  await expect(page.getByText('צבי (OPOC)', { exact: true })).toHaveCount(0);
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/release-visual/researcher-corpus-gated-390.png', fullPage: true });
});

for (const preset of ['light', 'parchment', 'dark']) {
  for (const width of [390, 1440]) {
    test(`source projector ${preset} ${width}: source-first writer and full Hashmal reading`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((value) => localStorage.setItem('sod2029:theme-preset', value), preset);
      const groupResponse = page.waitForResponse((response) => response.url().includes('/rpc/world_group_source_arrivals_v2'), { timeout: 30_000 });
      await page.goto(`${BASE}${WORLD}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('html')).toHaveAttribute('data-theme-2029', preset);
      await openWorldUpdates(page);
      const response = await groupResponse;
      expect(response.ok(), 'sanitized group reader is reachable').toBe(true);
      expect(response.headers()['x-sod-acceptance-fixture'] || null).toBe(PRE_CUTOVER_FIXTURE ? 'pre-cutover' : null);
      const groupRows = await response.json();
      expect(Array.isArray(groupRows)).toBe(true);
      for (const row of groupRows) {
        expect(row.group_proof).toBe(true);
        expect(row.proof_basis).toBe('verified_phone_unique');
        expect(Object.keys(row).sort()).toEqual(['body', 'contributor_name', 'contributor_slug', 'created_at', 'group_proof', 'id', 'proof_basis']);
      }
      await selectWorldLandingView(page, 'חוקרים ומקורות');
      const people = page.getByRole('region', { name: 'כל האנשים הציבוריים בעולם' });
      await expect(people).toBeVisible({ timeout: 30_000 });
      // The approved unified search owns q for both content and the existing
      // people/source index. The former second local textbox is not a renderer.
      const filters = await openWorldViewFilters(page);
      const unifiedSearch = filters.getByRole('searchbox', { name: 'חיפוש לפי נושא, מקור או מספר', exact: true });
      await expect(unifiedSearch).toBeVisible();
      await unifiedSearch.fill('יניב לוי');
      await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe('יניב לוי');
      const writerArticle = people.locator('article').filter({ hasText: 'יניב לוי' });
      const writer = writerArticle.getByRole('button', { name: 'החומר בעולם' });
      await expect(writer).toBeVisible({ timeout: 30_000 });
      const writerHref = await writerArticle.getByRole('link').getAttribute('href');
      expect(writerHref).toMatch(/^\/community\/researcher\//);
      await writer.click();
      await expect.poll(() => {
        const url = new URL(page.url());
        return { view: url.searchParams.get('view'), query: url.searchParams.get('q'), source: !!url.searchParams.get('source'), hash: url.hash };
      }).toEqual({ view: 'sources', query: 'יניב לוי', source: true, hash: '#world-source-selection' });
      await expect(writer).toHaveAttribute('aria-pressed', 'true');
      const lens = page.getByRole('region', { name: 'החומר הציבורי של יניב לוי' });
      await expect(lens.getByRole('heading', { name: 'יניב לוי' })).toBeVisible({ timeout: 20_000 });
      await expect(lens).not.toContainText(/private|candidate|CONTRIBUTOR FINDINGS/i);
      await assertNoHorizontalOverflow(page);
      await lens.screenshot({ path: `test-results/release-visual/writer-projector-${preset}-${width}.png` });
      // A whole-library read must not inherit the previous writer query.
      await unifiedSearch.fill('');
      await expect.poll(() => new URL(page.url()).searchParams.has('q')).toBe(false);
      await page.getByRole('region', { name: 'ספריות ומקורות בולטים' }).getByRole('button', { name: /סוד החשמל/ }).click();
      await expect.poll(() => new URL(page.url()).searchParams.get('source')).toBe('sod-hashmal');
      const corpus = page.locator('[data-experience-capability="world-source-corpus"]');
      await expect(corpus.getByRole('combobox')).toBeVisible();
      await expect(corpus.locator('[data-experience-capability="corpus-full-source"]')).toBeVisible({ timeout: 20_000 });
      await expect(corpus.locator('[data-experience-capability="corpus-full-source"]')).not.toBeEmpty();
      await assertNoHorizontalOverflow(page);
      await corpus.screenshot({ path: `test-results/release-visual/hashmal-projector-${preset}-${width}.png` });
      await selectWorldLandingView(page, 'חדש בעולם');
      const updates=page.getByRole('region',{name:'עדכונים ציבוריים אחרונים'});
      const sourceFilter=updates.getByRole('group',{name:'סינון העדכונים הציבוריים'}).getByRole('button',{name:'מקורות',exact:true});
      await sourceFilter.click();
      await expect(sourceFilter).toHaveAttribute('aria-pressed','true');
      // Group-source proof above remains verified at its boundary. The approved
      // UI combines it with the existing public activity feed, not another feed.
      await expect(updates).not.toContainText(/private|candidate|verified_phone_unique/i);
      await expect(updates.getByText('העדכונים הציבוריים נטענים')).toHaveCount(0,{timeout:20000});
      if(groupRows.length) await expect(updates.locator('article').first()).toBeVisible({timeout:20000});
      await expect(page.getByText(/עדכוני תורת הרמז והגילוי היומי טרם חוברו/)).toHaveCount(0);
    });
  }
}
