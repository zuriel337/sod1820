// Fixed identity for the pages' actions (package 15, second scope), on the built palace with synthetic rows.
// 1. On every page state below, each listed action is found by its id, open or closed as declared. No wording is used here.
// 2. Separately, on the same states: every control of the page area has an accessible name, and no two of them share one. What was already
//    there when the check was written is listed in test/fixtures/page-action-names-2029.json. The list may only shrink; anything more fails.
// The frame around the page has its own check, frame-action-identity-2029.browser.mjs.
//   node scripts/build-public-reading-production.mjs && node --test test/page-action-identity-2029.browser.mjs
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { CIPHER, GEULA, TOPIC, pageActionRows } from './helpers/pageActionFixture.mjs';
import { PAGE_ACTIONS, siteAction } from '../scripts/lib/pageActions2029.mjs';
import { beyondKnown, nameFindings } from '../scripts/lib/actionNames2029.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const KNOWN = JSON.parse(readFileSync(new URL('./fixtures/page-action-names-2029.json', import.meta.url), 'utf8')).findings;
const BY_ID = new Map(PAGE_ACTIONS.map((entry) => [entry.id, entry]));
const PERSON = 'page.actions@example.invalid', PASSWORD = 'fixture-only-password-1';
const SIZES = [['phone', 390, 844], ['desktop', 1440, 900]];

let fixture, browser;
before(async () => {
  fixture = await startFixture({ supabase: pageActionRows });
  fixture.auth.newUser(PERSON, true).password = PASSWORD;
  // computedName is the browser's own accessible name, the one a screen reader receives.
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: [...fixture.chromiumArgs, '--enable-blink-features=ComputedAccessibilityInfo'], env: fixture.browserEnv });
});
after(async () => { await browser?.close(); await fixture?.close(); });

const PAGE_AREA = 'main.sod29-content', WINDOW = '[role=dialog]';
const press = (id) => async (page) => { await siteAction(page, id).first().click(); };
const openWindow = (id) => async (page) => { await press(id)(page); await page.locator(WINDOW).filter({ visible: true }).first().waitFor(); };
const signIn = async (page) => {
  await siteAction(page, 'signin.switch').click();
  await siteAction(page, 'signin.email').fill(PERSON);
  await siteAction(page, 'signin.password').fill(PASSWORD);
  await siteAction(page, 'signin.submit').click();
  await page.waitForFunction(() => Object.keys(localStorage).some((key) => /auth-token$/.test(key)), null, { timeout: 15000 });
};
const signedInAt = (path) => async (page) => { await signIn(page); await page.goto(fixture.origin + path, { waitUntil: 'domcontentloaded' }); await page.locator(PAGE_AREA).waitFor(); };
const choosePassword = async (page) => {
  await press('signin.forgot')(page);
  await siteAction(page, 'signin.email').fill(PERSON);
  fixture.auth.forgetSendTimes();   // the two sizes ask for the same person, one after the other
  await siteAction(page, 'signin.submit').click();
  await siteAction(page, 'signin.resend').waitFor();
  await page.goto(fixture.auth.lastRecoveryLink(PERSON), { waitUntil: 'domcontentloaded' });
};
// The search button of the top bar is on the computer; the phone reaches the same window through "more".
const searchFor = (word) => async (page) => {
  if (page.viewportSize().width < 800) await openWindow('more.open')(page);
  await openWindow(page.viewportSize().width < 800 ? 'more.search' : 'search.open')(page);
  await siteAction(page, 'search.query').fill(word);
  await siteAction(page, 'search.result').first().waitFor();
};

// name, address, the actions that must be there, and (when needed) how the state is reached and which area is read
const ONLY = process.env.PAGE_ACTION_STATES?.split('|');   // a developer's shortcut: some states only
// The way back from a room stands on the golden thread of the frame, which takes the place of the Hall's own line (337).
const enterRoom = async (page) => { await press('hall.room')(page); await page.locator('.kg-thread a[href="/heichal?wing=labs"]').filter({ visible: true }).waitFor({ timeout: 15000 }); };
const STATES = [
  { state: 'codes', path: '/codes', ids: ['library.collection', 'library.search', 'library.sort', 'library.open', 'library.next'] },
  { state: 'codes, second page', path: '/codes', reach: press('library.next'), ids: ['library.previous', 'library.open'] },
  { state: 'cipher', path: `/codes/${CIPHER.slug}`, ids: ['library.back', 'cipher.matrix', 'cipher.anchor', 'cipher.source', 'cipher.research', 'cipher.gematria', 'cipher.number', 'cipher.comment', 'share.open'] },
  { state: 'cipher, share window', path: `/codes/${CIPHER.slug}`, reach: openWindow('share.open'), area: WINDOW, ids: ['share.copy', 'share.channel', 'share.community', 'share.qr'] },
  { state: 'or geula', path: '/or-geula', ids: ['geula.open', 'continuity.next'] },
  { state: 'or geula, second page', path: '/or-geula?page=2', ids: ['geula.open', 'continuity.previous'] },
  { state: 'or geula item', path: `/or-geula/video/${GEULA.id}`, ids: ['geula.back', 'geula.link', 'share.open'] },
  { state: 'writers', path: '/community/researchers', ids: ['people.search', 'people.open', 'continuity.next'] },
  { state: 'contact', path: '/contact', ids: ['contact.form', 'contact.email', 'contact.privacy'] },
  { state: 'accessibility statement', path: '/accessibility', ids: ['access.display', 'access.write'] },
  // /timeline opens on the axis of revelation; the dated list waits closed below it, and its actions are the same once it is opened.
  { state: 'timeline', path: '/timeline', reach: async (page) => { await page.locator('.rv29-list > summary').click(); }, ids: ['history.open', 'history.next'] },
  { state: 'timeline, second page', path: '/timeline?page=2', ids: ['history.open', 'history.previous'] },
  { state: 'broadcasts', path: '/broadcasts', ids: ['history.open'] },
  { state: 'archive', path: '/archive', ids: ['archive.year', 'archive.years', 'archive.images', 'archive.treasures', 'archive.gallery', 'archive.posts', 'archive.reality', 'archive.open', 'archive.next'] },
  { state: 'archive, one year', path: '/archive?year=2026', ids: ['archive.all', 'archive.year', 'archive.open'] },
  { state: 'findings', path: '/findings', ids: ['findings.books', 'findings.codes'] },
  { state: 'topic', path: `/topic/${TOPIC.slug}`, ids: ['topic.number', 'topic.raziel', 'topic.anchor', 'topic.equation', 'topic.value', 'topic.post', 'topic.related', 'topic.world', 'topic.lead', 'topic.step', 'share.open'] },
  { state: 'hall', path: '/heichal', ids: ['hall.search', 'hall.ask', 'hall.walk', 'hall.try', 'hall.tool', 'hall.tools', 'hall.wing', 'hall.journey', 'hall.home'] },
  { state: 'hall, a wing', path: '/heichal?wing=labs', ids: ['hall.search', 'hall.room', 'hall.all'] },
  { state: 'hall, a room', path: '/heichal?wing=labs', reach: enterRoom, ids: ['hall.enter'] },
  { state: 'hall, the research table', path: '/heichal?workspace=research', ids: ['hall.gates'] },
  // The cipher board under the work area loads when a reader comes near it. The state brings it, so its names are read in every run and not only when it happens to arrive in time.
  { state: 'saved cipher in the code page', path: `/code?record=${CIPHER.id}`, reach: async (page) => { await page.locator('[data-gauge-slot=ciphers]').scrollIntoViewIfNeeded(); await page.locator('.cl337 a[href="/codes"]').first().waitFor({ timeout: 20000 }); }, ids: ['els.new', 'els.context', 'els.mode'] },
  { state: 'search window', path: '/contact', reach: searchFor('בדיקה'), area: WINDOW,
    ids: ['search.query', 'search.clear', 'search.submit', 'search.filter', 'search.result', 'search.posts'] },
  { state: 'display window', path: '/contact', reach: async (page) => { await openWindow('display.open')(page); await siteAction(page, 'display.advanced').click(); }, area: WINDOW,
    ids: ['display.light', 'display.experience', 'display.choice', 'display.access', 'display.advanced', 'display.reset', 'display.contact'] },
  { state: 'sign in, code by mail', path: '/login', ids: ['signin.email', 'signin.submit', 'signin.havecode', 'signin.switch', 'signin.forgot', 'signin.provider', 'signin.leave'] },
  { state: 'sign in, enter the code', path: '/login', reach: async (page) => { await siteAction(page, 'signin.email').fill(PERSON); await press('signin.havecode')(page); }, ids: ['signin.code', 'signin.submit', 'signin.switch'] },
  { state: 'sign in, password', path: '/login', reach: press('signin.switch'), ids: ['signin.email', 'signin.password', 'signin.reveal', 'signin.submit', 'signin.switch', 'signin.forgot'] },
  { state: 'sign in, forgotten password', path: '/login', reach: press('signin.forgot'), ids: ['signin.email', 'signin.submit', 'signin.switch', 'signin.bycode'] },
  { state: 'choose a password', path: '/login', reach: choosePassword, ids: ['password.new', 'password.confirm', 'password.reveal', 'password.save'] },
  { state: 'personal window, guest', path: '/contact', reach: openWindow('personal.open'), area: WINDOW, ids: ['signin.email', 'signin.submit', 'personal.report', 'personal.guest'] },
  { state: 'signed in', path: '/login', reach: signedInAt('/login'), ids: ['account.personal', 'account.leave'] },
  { state: 'personal window, signed in', path: '/login', reach: async (page) => { await signedInAt('/contact')(page); await openWindow('personal.open')(page); await siteAction(page, 'personal.card').first().waitFor(); }, area: WINDOW,
    ids: ['personal.palace', 'personal.card', 'personal.section', 'personal.report', 'account.leave'] },
  { state: 'personal page', path: '/2029/me/profile', ids: ['personal.window', 'personal.module'] },
].filter((entry) => !ONLY || ONLY.includes(entry.state));

/** Every control of the area as the browser announces it, with its identity when it has one. The research row belongs to the frame's check. */
const controlsOf = (page, area) => page.locator(area).filter({ visible: true }).last().evaluate((root) => {
  const seen = (el) => el.checkVisibility({ visibilityProperty: true }) && el.getClientRects().length > 0 && !el.closest('.research337,[aria-hidden=true]');
  return [...root.querySelectorAll('button,a[href],summary,input:not([type=hidden]),select,textarea,[role=button],[role=tab]')].filter(seen).map((el) => ({
    id: el.dataset.actionId || null, tag: el.tagName.toLowerCase(), name: el.computedName, declared: typeof el.computedName === 'string',
  }));
});

const reached = new Set(), findings = new Map(), renamed = new Set();
const checkState = async ({ state, path, ids, reach, area = PAGE_AREA }, size) => {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: size, locale: 'he-IL', reducedMotion: 'reduce' });
  try {
    const page = await context.newPage(), errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(fixture.origin + path, { waitUntil: 'domcontentloaded' });
    await page.locator(PAGE_AREA).waitFor({ timeout: 15000 });
    if (reach) await reach(page);
    const problems = [];
    for (const id of ids) {
      const control = siteAction(page.locator(area).filter({ visible: true }).last(), id), entry = BY_ID.get(id);
      await control.first().waitFor({ timeout: 10000 }).catch(() => {});
      const count = await control.count();
      if (!count || (count > 1 && !entry.many)) { problems.push(`${id}: found ${count}`); continue; }
      reached.add(id);
      if (await control.first().isDisabled() !== Boolean(entry.closed)) problems.push(`${id}: ${entry.closed ? 'open, declared closed' : 'closed, declared open'}`);
    }
    await page.waitForTimeout(400);
    const controls = await controlsOf(page, area);
    return { problems, errors, controls };
  } finally { await context.close(); }
};

for (const [device, width, height] of SIZES) {
  // Three pages at a time in one browser: the states are independent, each in its own context.
  test(`${device}: every listed action is found by its identity, page by page`, { timeout: 240000, concurrency: 3 }, async (t) => {
    await Promise.all(STATES.map((entry) => t.test(entry.state, async () => {
      const { problems, errors, controls } = await checkState(entry, { width, height });
      findings.set(`${device}|${entry.state}`, { state: entry.state, controls });
      for (const control of controls) {
        const listed = BY_ID.get(control.id);
        if (listed && !/[{]/.test(listed.name) && control.name !== listed.name) renamed.add(`${control.id}: "${control.name}", listed "${listed.name}"`);
      }
      assert.deepEqual(problems, []);
      assert.deepEqual(errors, [], 'the page raised no error');
    })));
  });

  // The names are read in the walk above and judged here, so an accessibility failure and a navigation failure never hide one another.
  test(`${device}: every control has a name of its own, except what the frozen list already records`, () => {
    const read = [...findings].filter(([key]) => key.startsWith(`${device}|`)).map(([, value]) => value);
    assert.equal(read.length, STATES.length, 'every page state was read');
    const now = [];
    for (const { state, controls } of read) {
      assert.ok(controls.length > 0, `${state}: no controls`);
      assert.ok(controls.every((control) => control.declared), 'this browser reports accessible names');
      now.push(...nameFindings(state, controls));
    }
    if (process.env.PAGE_ACTION_NAMES) console.log(JSON.stringify(now, null, 1));
    assert.deepEqual(beyondKnown(now, KNOWN), []);
  });
}

test('what the walk covered', (t) => {
  t.diagnostic(`${reached.size} of ${PAGE_ACTIONS.length} listed actions were found on ${STATES.length} page states, at two sizes`);
  t.diagnostic(`not reached here: ${PAGE_ACTIONS.map((entry) => entry.id).filter((id) => !reached.has(id)).join(', ')}`);
  if (renamed.size) t.diagnostic(`the page words these differently from the list (not a failure): ${[...renamed].join(' · ')}`);
  assert.ok(reached.size > 0);
});
