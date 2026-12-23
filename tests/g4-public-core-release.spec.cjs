const { test, expect } = require('@playwright/test');
const { installStorageEgressGuard } = require('./playwright-storage-egress-guard.cjs');
const { expectCalculatorWindow, openNumberWindow, frameAction } = require('./fixtures/palace-number-window.cjs');

const BASE = 'http://127.0.0.1:4173';
const CLOSED_FLAGS = [
  'lock_world',
  'lock_heichal',
  'lock_raziel_site',
  'lock_life_journey',
  'lock_books',
  'lock_number',
].map((key) => ({ key, enabled: true, mode: 'all', message: `${key} בבנייה` }));
// Existing positive Number scenarios exercise its explicitly-open state;
// the launch-specific closed state is asserted separately below.
const OPEN_FLAGS = CLOSED_FLAGS.map((flag) => ['lock_world', 'lock_number'].includes(flag.key) ? { ...flag, enabled: false, message: '' } : flag);

test.setTimeout(45_000);

// The historical 888-yeshua row is no longer in the public projection. Keep the
// UI acceptance deterministic without publishing/restoring an absent live row.
const { installPublicTopicFixture } = require('./fixtures/public-topic-888.cjs');

test.beforeEach(async ({ context }) => {
  // Route scenarios represent a returning reader who dismissed the invitation.
  // The invitation itself is covered separately, without obscuring route controls.
  await context.addInitScript(() => localStorage.setItem('sod_legacy_newsletter_invite_until', String(Date.now() + 86400000)));
  // The preview reads public production data. Never send analytics or other
  // product mutations from this acceptance runner to the canonical project.
  await context.route('https://linswmnnkjxvweumprav.supabase.co/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const readRpc = url.pathname.startsWith('/rest/v1/rpc/') && new Set([
      'gematria_api', 'fn_method_value', 'fn_method_profile', 'gematria_method_trace',
      'fn_zero_scale', 'posts_by_number_strict', 'fn_number_lookup', 'fn_number_dossier',
      'fn_number_journey', 'fn_verses_by_gematria', 'lang_links_list', 'number_neighbors',
      'fn_all_methods', 'world_group_source_arrivals_v2', 'rd_is_admin', 'fn_list_family',
      'fn_name_protocol', 'fn_cross_research', 'community_feed_page', 'community_message_context',
    ]).has(url.pathname.split('/').pop());
    if (['GET', 'HEAD'].includes(request.method()) || (request.method() === 'POST' && readRpc)) {
      await route.continue();
    } else {
      await route.abort();
    }
  });
  await installStorageEgressGuard(context);
  await context.route('**/rest/v1/site_flags*', async (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([...OPEN_FLAGS, { key: 'lock_els', enabled: false, mode: 'all', message: '' }]),
  }));
});

test('2029 Preview Home keeps the adopted page without claiming a public opening', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/2029`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-experience-capability="home-composition"]')).toBeVisible();
  await expect(page.locator('[data-home-launch-notice="gradual-opening"]')).toHaveCount(0);
  await expect(page.locator('[data-home-world="open"]')).toHaveCount(0);
  // The palace Home is the short living Home (approved 22.12.2026). Every place the longer Home listed is still one step away: on the Home itself,
  // in the frame's footer, or behind the community gate of the menu. None of them is dropped from this check.
  const home = page.locator('[data-experience-capability="home-composition"]');
  await expect(home.locator('[data-experience-capability="home-living"]')).toBeVisible();
  await expect(home.locator('a[href="/community/chat"]')).toHaveCount(0);
  await expect(home.locator('a[href="/gematria"]').first()).toBeVisible();
  await expect(home.locator('a[href="/reality"]').first()).toBeVisible();
  const footer = page.getByRole('contentinfo', { name: 'תחתית האתר' });
  for (const [label, path] of [
    ['העולם', '/world'],
    ['דילוגי אותיות', '/code'],
    ['ספריית הצפנים', '/codes'],
    ['מחשבון גימטריה מקצועי', '/gematria'],
    ['פוסטים', '/post'],
    ['ארכיון', '/archive'],
  ]) await expect(footer.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', path);
  // The closed areas are not offered as a link anywhere on the page.
  await expect(page.locator('a[href="/heichal"], a[href="/2029/journey"]')).toHaveCount(0);
  await (await frameAction(page, 'menu.open')).click();
  const menu = page.getByRole('dialog', { name: 'ניווט SOD1820', exact: true });
  // ZURIEL 18.11.2026 "ארכיון ליעד פעיל": the posts door leads to the open post index.
  await expect(menu.locator('a[href="/2029/posts"]').first()).toBeVisible();
  await menu.getByRole('button', { name: 'שערי קהילה', exact: true }).click();
  await expect(menu.getByRole('link', { name: 'הכתבים', exact: true })).toHaveAttribute('href', '/community/researchers');
  await expect(menu.locator('a[href="/heichal"], a[href="/2029/journey"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await (await frameAction(page, 'personal.open')).click();
  await expect(page.locator('[data-workspace-section="account"]')).toBeVisible();
  await expect(page.locator('[data-workspace-card="life-journey"]')).toHaveAttribute('aria-disabled', 'true');
});

test('public navigation opens the same user area', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/2029`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'פתח ניווט' }).click();
  await page.getByRole('dialog', { name: 'ניווט SOD1820', exact: true })
    .getByRole('button', { name: 'האזור האישי שלי', exact: true }).click();
  await expect(page.locator('[data-workspace-section="account"]')).toBeVisible();
});

test('launch Number lock blocks direct entry before the Number engine mounts', async ({ page }) => {
  let numberReads = 0;
  await page.route('**/rest/v1/rpc/fn_number_lookup*', async (route) => { numberReads++; await route.abort(); });
  await page.route('**/rest/v1/site_flags*', async (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(CLOSED_FLAGS),
  }));
  await page.goto(`${BASE}/2029/number/1820`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.mlock')).toBeVisible();
  await expect(page.locator('[data-number-core-root]')).toHaveCount(0);
  expect(numberReads).toBe(0);
});

test('chat transition has one frame with the connected new chat above the retained old conversation', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('sod_research_context_v2:guest', JSON.stringify({
    subject: { id: 'previous-post', type: 'post', label: 'Previous post context', href: '/post/previous-post' },
    selection: { entityId: 'previous-post', entityType: 'post' },
    dimensions: {},
  })));
  await page.route('https://launcher.spot.im/**', (route) => route.fulfill({
    status: 200, contentType: 'application/javascript', body: 'window.__openwebLauncherLoads = (window.__openwebLauncherLoads || 0) + 1;',
  }));
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${BASE}/community/chat`, { waitUntil: 'domcontentloaded' });
    const oldChat = page.locator('[data-community-chat="legacy"]');
    const newChat = page.locator('#community-new-chat');
    await expect(newChat).toBeVisible();
    await expect(oldChat).toBeAttached();
    await expect(page.locator('.sod29-root')).toHaveCount(1);
    await expect(page.locator('.sod29-surface-context-rail')).toHaveCount(0);
    expect(await newChat.evaluate((element) => Boolean(element.compareDocumentPosition(document.querySelector('[data-community-chat="legacy"]')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    await oldChat.scrollIntoViewIfNeeded();
    // ZURIEL (8.11.2026): the old chat feels heavy on the page — closed by default now, one click to load it.
    await expect(oldChat).toHaveAttribute('data-openweb-loaded', 'false');
    await oldChat.getByRole('button', { name: 'הצגת הצ׳אט הישן' }).click();
    await expect(oldChat).toHaveAttribute('data-openweb-loaded', 'true');
    await expect(oldChat.locator('[data-spotim-module="conversation"]')).toHaveAttribute('data-post-id', 'POST_ID_GOES_HERE');
    await expect(oldChat.locator('[data-spotim-module="conversation"]')).toHaveAttribute('data-post-url', 'https://sod1820.co.il/community/chat');
    await expect(page.locator('#spotim-script')).toHaveCount(1);
    await expect(page.locator('.sod29-community-preview-notice, .sod29-community-feed-label')).toHaveCount(0);
    await oldChat.getByRole('heading', { name: 'הצ׳אט הישן', exact: true }).waitFor();
    await oldChat.getByRole('link', { name: 'בחזרה לשיחה ↑', exact: true }).click();
    await expect(newChat.getByRole('textbox', { name: 'מה תרצו לשתף?' })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://sod1820.co.il/community/chat');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  }
});

test('Number navigation requires an explicit value and opens its same full page on mobile and desktop', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${BASE}/2029`, { waitUntil: 'domcontentloaded' });
    if (width < 720) await page.getByRole('button', { name: 'פתח ניווט' }).click();
    await page.getByRole('button', { name: 'דף המספר', exact: true }).click();
    const search = page.getByRole('dialog', { name: 'מספר / ביטוי', exact: true });
    await expect(search).toBeVisible();
    await expect(search.getByRole('textbox', { name: 'חיפוש' })).toHaveValue('');
    await expect(page.locator('[data-number-core-root]')).toHaveCount(0);
    await search.getByRole('textbox', { name: 'חיפוש' }).fill('1820');
    await search.getByRole('button', { name: 'בדוק', exact: true }).click();
    // ZURIEL 22.12.2026: a number opens the one calculator window on its leading exact expression; the Number window is one press inside it.
    await expectCalculatorWindow(page, { value: 1820 });
    const drawer = await openNumberWindow(page);
    await expect(drawer.locator('[data-number-core-root="1820"]')).toBeVisible({ timeout: 30_000 });
    await drawer.getByRole('button', { name: 'פתח דף מלא ↗', exact: true }).click();
    await expect(page).toHaveURL(/\/2029\/number\/1820$/);
    await expect(page.locator('[data-number-core-root="1820"]')).toBeVisible({ timeout: 30_000 });
  }
});

test('site search stays separate and a phrase in the Number drawer opens its calculated full page, never a missing-value zero', async ({ page }) => {
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${BASE}/2029`, { waitUntil: 'domcontentloaded' });
    // ZURIEL 19.11.2026 (Design V2 §14.8): on phones search lives in "עוד" (the top bar shows the theme in Hebrew); desktop keeps it in the top bar.
    if (width <= 620) {
      await page.locator('.sod29-command-island').getByRole('button', { name: /^עוד/ }).click();
      await page.getByRole('dialog', { name: 'עוד', exact: true }).getByRole('button', { name: /^חיפוש/ }).click();
    } else await page.locator('.sod29-header-search').click();
    const siteSearch = page.getByRole('dialog', { name: 'חיפוש באתר', exact: true });
    await expect(siteSearch.getByRole('combobox', { name: 'מה מחפשים?' })).toBeVisible();
    await expect(siteSearch.locator('.sod29-number-drawer2029')).toHaveCount(0);
    await page.keyboard.press('Escape');
    if (width < 720) await page.getByRole('button', { name: 'פתח ניווט' }).click();
    await page.getByRole('button', { name: 'דף המספר', exact: true }).click();
    const search = page.getByRole('dialog', { name: 'מספר / ביטוי', exact: true });
    await search.getByRole('textbox', { name: 'חיפוש' }).fill('שלום');
    await search.getByRole('button', { name: 'בדוק' }).click();
    await expectCalculatorWindow(page, { value: 376, expression: 'שלום' });
    const drawer = await openNumberWindow(page);
    await expect(drawer.locator('.sod29-number-core2029-root b')).toHaveText('376', { timeout: 30_000 });
    await drawer.getByRole('button', { name: 'פתח דף מלא ↗' }).click();
    const focusedNumber = `${BASE}/2029/number/376?focus=${encodeURIComponent('שלום')}&method=${encodeURIComponent('רגיל')}`;
    await expect(page).toHaveURL(focusedNumber);
    await expect(page.locator('[data-number-core-root="376"]')).toBeVisible({ timeout: 30_000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(focusedNumber);
    await expect(page.locator('[data-number-core-root="376"]')).toBeVisible({ timeout: 30_000 });
    // The canonical core now paints before the independent regular-order read.
    // Typography still must pass on real loaded content at all original widths.
    const core = page.locator('.rf-number[data-number-core-root="376"]');
    await expect(core.locator('.rf-reel button[aria-pressed]').first()).toBeVisible({ timeout: 30_000 });
    await expect(core.locator('[data-experience-capability="number-method-glance"] button span').first()).toBeVisible({ timeout: 30_000 });
    const type = await core.evaluate((element) => ({
      regular: parseFloat(getComputedStyle(element.querySelector('.rf-reel button[aria-pressed]')).fontSize),
      method: parseFloat(getComputedStyle(element.querySelector('[data-experience-capability="number-method-glance"] button span')).fontSize),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    expect(type.regular).toBeGreaterThanOrEqual(12);
    expect(type.method).toBeGreaterThanOrEqual(12);
    expect(type.overflow).toBeLessThanOrEqual(1);
  }
});

test('a large signed-in profile image cannot squeeze the account text', async ({ page }) => {
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${BASE}/2029`, { waitUntil: 'domcontentloaded' });
    await (await frameAction(page, 'personal.open')).click();
    const sizes = await page.locator('[data-workspace-section="account"]').evaluate((account) => {
      const card = document.createElement('div');
      card.className = 'sod29-workspace-account-connected';
      card.innerHTML = `<span class="sod29-user-avatar is-normal"><img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='1200'%3E%3Crect width='1200' height='1200' fill='gold'/%3E%3C/svg%3E"></span><div><strong>משתמש לדוגמה</strong><small>member@example.com</small><p>זה החשבון שמחובר במכשיר הזה.</p></div><button class="sod29-action">התנתקות</button>`;
      account.append(card);
      const avatar = card.querySelector('.sod29-user-avatar').getBoundingClientRect();
      const text = card.querySelector('div'), copy = text.getBoundingClientRect();
      const bounds = card.getBoundingClientRect(), container = account.getBoundingClientRect();
      return { avatar: avatar.width, copy: copy.width, card: bounds.width,
        container: container.width, withinAccount: bounds.left >= container.left && bounds.right <= container.right,
        withinViewport: bounds.left >= 0 && bounds.right <= innerWidth,
        textFits: text.scrollWidth <= text.clientWidth + 1 };
    });
    expect(sizes.avatar).toBeLessThanOrEqual(46);
    expect(sizes.copy).toBeGreaterThanOrEqual(160);
    expect(sizes.card).toBeLessThanOrEqual(sizes.container);
    expect(sizes.withinAccount).toBe(true);
    expect(sizes.withinViewport).toBe(true);
    expect(sizes.textFits).toBe(true);
  }
});

test('posts, ELS, calculator and Number are reachable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/2029/posts`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-experience-surface="posts-index"]')).toBeVisible();
  await page.goto(`${BASE}/els`, { waitUntil: 'domcontentloaded' });
  // ZURIEL 6.11: ELS opens in Research for everyone. The existing local query is there at once and the story entry of
  // Guided does not appear by default; Guided stays reachable by explicit request, still with no invented result/matrix.
  await expect(page.getByRole('button', { name: 'מחקר', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#els29-query input').first()).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'הסיפור לגילוי מודרך', exact: true })).toHaveCount(0);
  // Guided discovery is hidden for everyone until the AI is connected: no switch entry and no direct URL.
  await expect(page.getByRole('button', { name: 'גילוי מודרך', exact: true })).toHaveCount(0);
  await page.goto(`${BASE}/els?mode=guided`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: 'מחקר', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('textbox', { name: 'הסיפור לגילוי מודרך', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'קלאסי', exact: true }).click();
  await expect(page.locator('[data-els-native-classic="v4"]')).toBeVisible();
  await expect(page.locator('#els29-query input').first()).toBeVisible();
  await expect(page.locator('[data-els-2029-surface="v1"]')).toBeVisible();
  await page.goto(`${BASE}/2029/gematria`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-experience-surface="calculator-pro-2029"]')).toBeVisible();
  await expect(page.getByText('צוריאל')).toHaveCount(0);
  await page.locator('#calculator-pro-input').fill('שלום');
  // The link that goes out: opened from the result itself, it carries the expression, the method and the value to the shared-result page.
  await page.locator('[data-experience-surface="calculator-pro-2029"] [data-share-current="true"]').click();
  const sharing = page.getByRole('dialog', { name: 'שיתוף השם והתוצאה', exact: true });
  const sent = new URL(await sharing.locator('a[href^="https://t.me/share/url"]').getAttribute('href')).searchParams.get('url');
  expect(sent).toMatch(/\/2029\/gematria\/viral\?/);
  expect(Object.fromEntries(['q', 'm', 'v'].map((key) => [key, new URL(sent).searchParams.get(key)]))).toEqual({ q: 'שלום', m: 'רגיל', v: '376' });
  await sharing.getByRole('button', { name: 'סגור', exact: true }).click();
  await expect(sharing).toHaveCount(0);
  await page.getByRole('button', { name: /גלה הכל על 376/ }).click();
  await expect(page).toHaveURL(/\/2029\/number\/376(?:\?|$)/);
  await expect(page.locator('[data-number-core-root="376"]')).toBeVisible({ timeout: 30_000 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-number-core-root="376"]')).toBeVisible({ timeout: 30_000 });
});

test('existing gematria share links still open the shared result', async ({ page }) => {
  await page.goto(`${BASE}/2029/gematria?q=${encodeURIComponent('שלום')}&m=${encodeURIComponent('רגיל')}&v=376&s=existing-share`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-experience-surface="calculator-2029"]')).toBeVisible();
  await expect(page.locator('[data-experience-surface="calculator-pro-2029"]')).toHaveCount(0);
  await expect(page.getByPlaceholder('שם, מילה או ביטוי')).toBeVisible();
});

test('World opens from Home and requests its grouped source reader', async ({ page }) => {
  await installPublicTopicFixture(page);
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/rest/v1/rpc/world_group_source_arrivals_v2', async (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify([{
      id: '00000000-0000-4000-8000-000000000001', body: 'הודעת מקור לבדיקה',
      created_at: new Date().toISOString(), contributor_slug: 'tzvi-opoc', contributor_name: 'צבי',
      group_proof: true, proof_basis: 'verified_phone_unique',
    }]),
  }));
  await page.goto(`${BASE}/2029`, { waitUntil: 'domcontentloaded' });
  const groupedRead = page.waitForResponse((response) => response.url().includes('/rpc/world_group_source_arrivals_v2'));
  // In the palace the way from Home to the World is the frame's footer.
  await page.getByRole('contentinfo', { name: 'תחתית האתר' }).getByRole('link', { name: 'העולם', exact: true }).click();
  await expect(page).toHaveURL(`${BASE}/world`);
  // The landing shows a featured finding with its number orbit. General
  // reading views are available from the orbit's "עוד דרכי עיון" drawer.
  const worldEntries = page.getByRole('navigation', { name: 'עיון בעולם' });
  await expect(worldEntries).toBeVisible({ timeout: 30_000 });
  await worldEntries.getByRole('button', { name: 'חיפוש ואינדקס בעולם', exact: true }).click();
  const furtherReading = worldEntries.locator('details').filter({
    has: page.locator('summary', { hasText: 'עוד דרכי עיון' }),
  });
  await furtherReading.locator('summary').click();
  await furtherReading.getByRole('button', { name: 'חדש בעולם', exact: true }).click();
  expect((await groupedRead).ok()).toBe(true);
  await expect(page).toHaveURL(new RegExp(`^${BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/world\\?view=live(?:#world-reading)?$`));
  // World now uses the approved public-activity projection. A fixed old date
  // ages out of its bounded recent window; use a current synthetic arrival and
  // its real source filter, without changing runtime ranking or server data.
  const arrivals = page.getByRole('region', { name: 'עדכונים ציבוריים אחרונים', exact: true });
  await arrivals.getByRole('button', { name: 'מקורות', exact: true }).click();
  const source = arrivals.locator('article').filter({ has: page.getByRole('heading', { name: 'הודעת מקור לבדיקה', exact: true }) });
  await expect(source).toBeVisible({ timeout: 30_000 });
  await expect(source.locator('.sod29-world-update-creator')).toHaveText('צבי');
  await worldEntries.getByRole('button', { name: /^נושאים וחיבורים/ }).click();
  await expect(page).toHaveURL(new RegExp(`^${BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/world\\?view=connections(?:#world-reading)?$`));
  const worldFilters = page.locator('#world-reading details').filter({
    has: page.locator('summary', { hasText: 'מסננים בתצוגה זו' }),
  });
  const catalogSearch = worldFilters.getByRole('textbox', { name: 'חיפוש בנושאים ובחיבורים' });
  await worldFilters.locator('summary').click();
  await catalogSearch.fill('888');
  await expect.poll(() => new URL(page.url()).searchParams.get('topicQuery')).toBe('888');
  const catalogReadingHref = page.url();
  await page.locator('#world-all-convergences a[href="/topic/888-yeshua"]').click();
  await expect(page.locator('article[data-entity-type="convergence"]')).toBeVisible({ timeout: 30_000 });
  const numberReadFailures = [];
  page.on('response', (response) => {
    if (!response.url().includes('linswmnnkjxvweumprav.supabase.co') || response.status() < 400) return;
    const url = new URL(response.url());
    numberReadFailures.push(`${response.status()} ${url.pathname}`);
  });
  page.on('requestfailed', (request) => {
    if (!request.url().includes('linswmnnkjxvweumprav.supabase.co')) return;
    numberReadFailures.push(`${request.failure()?.errorText || 'request failed'} ${new URL(request.url()).pathname}`);
  });
  await page.locator('article[data-entity-type="convergence"] a[href="/2029/number/888"]').first().click();
  // ZURIEL 22.12.2026: the number opens the calculator window over the Topic; its Number window leads to the same full page.
  await expectCalculatorWindow(page, { value: 888 });
  await (await openNumberWindow(page)).getByRole('button', { name: 'פתח דף מלא ↗', exact: true }).click();
  await expect(page).toHaveURL(`${BASE}/2029/number/888`);
  try {
    await expect(page.locator('[data-number-core-root="888"]')).toBeVisible({ timeout: 30_000 });
  } catch (error) {
    console.log(`Number 888 read failures: ${JSON.stringify(numberReadFailures)}`);
    throw error;
  }
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-number-core-root="888"]')).toBeVisible({ timeout: 30_000 });
  await page.goBack();
  await expect(page).toHaveURL(`${BASE}/topic/888-yeshua`);
  await expect(page.locator('article[data-entity-type="convergence"]')).toBeVisible({ timeout: 30_000 });
  await page.goBack();
  // Restore the same reading entry, including its query and reading anchor.
  await expect(page).toHaveURL(catalogReadingHref);
  await expect(page.getByRole('navigation', { name: 'עיון בעולם' })).toBeVisible({ timeout: 30_000 });
  if (await worldFilters.getAttribute('open') === null) await worldFilters.locator('summary').click();
  await expect(catalogSearch).toBeVisible();
  await expect(catalogSearch).toHaveValue('888');
  await expect(page.getByText('אין חומר זמין לנקודה הזאת')).toHaveCount(0);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `World horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
  }
});

test('Topic number remains tappable when external fonts are unavailable', async ({ page }) => {
  await installPublicTopicFixture(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort());
  await page.goto(`${BASE}/topic/888-yeshua`, { waitUntil: 'domcontentloaded' });
  const number = page.locator('article[data-entity-type="convergence"] a[href="/2029/number/888"]').first();
  await expect(number).toBeVisible({ timeout: 30_000 });
  const box = await number.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await number.click();
  // ZURIEL 22.12.2026: the tap opens the calculator window over the Topic, and the full number page is one press inside its Number window.
  await expectCalculatorWindow(page, { value: 888 });
  await expect(page).toHaveURL(`${BASE}/topic/888-yeshua`);
  await (await openNumberWindow(page)).getByRole('button', { name: 'פתח דף מלא ↗', exact: true }).click();
  await expect(page).toHaveURL(`${BASE}/2029/number/888`);
});

test('an absent public Topic never fabricates an 888 Number entry', async ({ page }) => {
  await installPublicTopicFixture(page, { available: false });
  await page.goto(`${BASE}/topic/888-yeshua`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('הציר לא נמצא', { exact: true })).toBeVisible();
  await expect(page.locator('article[data-entity-type="convergence"]')).toHaveCount(0);
  await expect(page.locator('a[href="/2029/number/888"]')).toHaveCount(0);
});

test('Heichal and the other unopened areas stay closed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Vercel rewrites /heichal to the 2029 shell. Vite preview instead serves
  // the old static dist/heichal.html, so mirror the production rewrite here.
  const shell = await page.context().request.get(`${BASE}/2029.html`);
  await page.route(`${BASE}/heichal`, async (route) => route.fulfill({
    status: 200, contentType: 'text/html', body: await shell.text(),
  }));
  const privateReads = [];
  page.on('request', request => { if (/\/rpc\/(?:fn_get_or_create_my_person|fn_list_family|private_research_item)/.test(request.url())) privateReads.push(new URL(request.url()).pathname); });
  for (const route of ['/books', '/book/daat-tevunot', '/heichal', '/2029/journey']) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
    if (route === '/2029/journey') {
      await expect(page.getByRole('status').filter({ hasText: /סגור · בבנייה/ })).toBeVisible();
      await expect(page.locator('.sod29-command-island')).toBeVisible();
    } else await expect(page.locator('.mlock'), route).toBeVisible();
  }
  // and no menu, bar or footer leads to the closed hall
  await page.goto(`${BASE}/2029`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('footer a[href]').first()).toBeAttached();
  await expect(page.locator('a[href="/heichal"], a[href="/היכל"]')).toHaveCount(0);
  expect(privateReads).toEqual([]);
});

test('the existing public World stays open when no lock flag has been installed', async ({ page }) => {
  await page.route('**/rest/v1/site_flags*', async (route) => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify(OPEN_FLAGS.filter((flag) => flag.key !== 'lock_world')),
  }));
  await page.goto(`${BASE}/world`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.mlock')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'עיון בעולם', exact: true })).toBeVisible();
});
