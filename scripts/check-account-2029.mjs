#!/usr/bin/env node
// "בדוק את האתר" with the acceptance account, on the LIVE site (ZURIEL 27.12.2026, foundation 7). docs/site-check-2029.md is the procedure.
// It runs in the site's own GitHub Actions after a release. The account and its password live only in the GitHub environment "live-acceptance"
// (main branch only); without them nothing is opened. What the account may send is decided in lib/account-acceptance-context-2029.mjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { METHODS, normalizeForCalc } from '../src/lib/gematria.js';
import { requireProductionRun } from './lib/productionApproval.mjs';
import { reportMeasurement } from './lib/site-check-context-2029.mjs';
import { DISPLAY_LIGHTS, SAVED_FINDING, SAVED_POST, accountDoor, openAccountContext } from './lib/account-acceptance-context-2029.mjs';

const DATA = 'https://linswmnnkjxvweumprav.supabase.co';
const SESSION = 'sb-linswmnnkjxvweumprav-auth-token';
// An address that can receive no mail. It can never be a person's account, and nobody can ask for its password by mail.
export const ACCOUNT_ADDRESS = /^[a-z0-9.-]+@acceptance\.sod1820\.invalid$/;
const JOURNEY = { path: '/number/631', label: /631/ };
const CIPHER_WORD = 'אליהו';
const OTHER_METHOD = 'מסתתר';
const POINTED_WORD = '\u05d0\u05b5\u05dc\u05b4\u05d9\u05bc\u05b8\u05d4\u05d5\u05bc';   // the saved word, written with vowel points

// `source`: the exact commit that was released, when it is known. `send`: how a question reaches the server without the site in between.
export async function runAccountAcceptance({ browser, devices, account, source = '', origin = 'https://sod1820.co.il', contextOptions = {}, print = console.log, send = fetch, timeout = 30_000 }) {
  assert.match(account.email, ACCOUNT_ADDRESS, 'not the acceptance account');
  assert.ok(account.password, 'no password');
  let failed = false;
  // Nothing about the account is printed, not even inside a browser error.
  const clean = text => [account.email, account.password].reduce((all, secret) => all.split(secret).join('***'), String(text)).split('\n')[0].slice(0, 180);
  const note = (ok, name, detail = '') => { if (!ok) failed = true; print(`${ok ? 'PASS' : 'FAIL'} account: ${name}${detail ? ` (${clean(detail)})` : ''}`); };
  const step = async (name, run) => { try { const detail = await run(); note(true, name, detail ?? ''); return true; } catch (error) { note(false, name, error.message); return false; } };

  const opened = [];
  let publicKey;   // the site's own public key, as every visitor's page sends it
  const device = async (name, options) => {
    const made = await openAccountContext(browser, { ...options, locale: 'he-IL', ...contextOptions });
    const page = await made.context.newPage();
    page.setDefaultTimeout(timeout);
    const visit = { name, page, ...made };
    page.on('request', request => { if (request.url().startsWith(DATA)) publicKey ??= request.headers().apikey; });
    opened.push(visit);
    return visit;
  };
  // When the site has read the account it draws the page again for that person (the privacy boundary of ResearchProvider.jsx): what was typed
  // or opened a moment earlier is gone. So a signed-in visit acts only after the account was read, as a person who sees their page does.
  const go = async (visit, path) => {
    // Listening starts when the new page has replaced the old one: an answer still on its way to the page before is not this page's answer.
    await visit.page.goto(origin + path, { waitUntil: 'commit', timeout });
    const account = visit.member ? visit.page.waitForResponse(reply => reply.request().method() === 'GET' && new URL(reply.url()).pathname === '/rest/v1/users', { timeout }) : null;
    await Promise.all([account, visit.page.waitForLoadState('domcontentloaded', { timeout })]);
    if (account) await visit.page.waitForTimeout(300);
  };
  const session = visit => visit.page.evaluate(key => { const now = JSON.parse(localStorage.getItem(key) || 'null'); return now && { id: now.user?.id, token: now.access_token }; }, SESSION);
  // Asked of the server itself. Inside the page the site's own worker answers first, and its refusal would prove nothing about the server.
  // Reads only, by the same door as the pages.
  const ask = async (method, path, { token, body } = {}) => {
    const url = `${DATA}/rest/v1/${path}`, text = body && JSON.stringify(body);
    assert.equal(accountDoor(url, method, text), '', 'this question is not a read');
    const reply = await send(url, { method, headers: { apikey: publicKey, 'content-type': 'application/json', Authorization: `Bearer ${token ?? publicKey}` }, ...(text ? { body: text } : {}) });
    return { status: reply.status, body: await reply.json().catch(() => null) };
  };
  const refused = ({ status }) => status >= 400 && status < 500;
  // Refused, or answered with nothing. A broken read (5xx) proves nothing.
  const closed = reply => refused(reply) || (reply.status < 400 && (reply.body === null || reply.body.ok === false || (Array.isArray(reply.body) && !reply.body.length)));
  const signIn = async visit => {
    const { page } = visit;
    await go(visit, '/login?returnTo=%2Flogin');
    await page.getByRole('button', { name: 'כניסה עם סיסמה', exact: true }).click();
    await page.getByRole('textbox', { name: 'כתובת מייל' }).fill(account.email);
    await page.getByLabel('סיסמה', { exact: true }).fill(account.password);
    await page.getByRole('button', { name: /כניסה לחשבון/ }).click();
    await page.locator('[data-auth-state="signed-in"]').waitFor();
    visit.member = true;
    return session(visit);
  };
  const saveButton = visit => visit.page.locator('.post-action-bar [data-personal-save]');
  const personalPanel = async visit => {
    await visit.page.getByRole('button', { name: 'האזור האישי שלי' }).filter({ visible: true }).first().click();
    await visit.page.getByText(/^המחקר והשמורים/).filter({ visible: true }).first().click();
    await visit.page.locator('[data-workspace-section="research"]').first().waitFor();
  };
  const read = async who => {
    const snapshot = await ask('POST', 'rpc/research_state_snapshot_v1', { token: who.token, body: { p_expected_user_id: who.id } });
    assert.equal(snapshot.status, 200, `the account's research was not read (${snapshot.status})`);
    return snapshot.body;
  };
  const savedCopies = state => (state.saved ?? []).filter(item => JSON.stringify(item).includes(SAVED_POST)).length;

  try {
    // ── the account ──
    const desk = await device('desktop', { viewport: { width: 1440, height: 900 } });
    let who;
    if (source) await step('the live site is the released version', async () => {
      await go(desk, '/login');
      const live = await desk.page.evaluate(async () => /"sourceSha"\s*:\s*"([0-9a-f]{40})"/.exec(await (await fetch('/sw.js', { cache: 'no-store' })).text())?.[1]);
      assert.equal(live, source, `the site serves ${live}`);
    });
    if (!await step('signs in with its password', async () => { who = await signIn(desk); assert.ok(who?.id, 'no session'); })) return !failed;
    // Before the first write: this must be an ordinary member and nothing more.
    if (!await step('is an ordinary member', async () => {
      const { body } = await ask('GET', `users?id=eq.${who.id}&select=id,role,is_researcher,community_moderator`, { token: who.token });
      const row = Array.isArray(body) ? body[0] : body;
      assert.ok(row?.id === who.id && row.role === 'user' && !row.is_researcher && !row.community_moderator, 'the account has a role; nothing was written');
    })) return !failed;
    await step('stays signed in after a refresh', async () => {
      await desk.page.reload({ waitUntil: 'domcontentloaded' });
      await desk.page.locator('[data-auth-state="signed-in"]').waitFor();
      assert.equal((await session(desk))?.id, who.id);
    });

    // ── search ──
    // An automatic browser is never recorded by the site (lib/botVerdict.js), so what is recorded cannot be seen from here;
    // that a private search is not recorded is proven by the site's own tests. Here: the switch is there, works and lasts.
    await step('private research turns on and stays on after a refresh', async () => {
      await go(desk, '/gematria');
      const toggle = desk.page.getByRole('switch', { name: /מחקר פרטי/ }).first();
      const is = wanted => desk.page.waitForFunction(on => [...document.querySelectorAll('[role=switch]')].some(at => /מחקר פרטי/.test(at.ariaLabel || at.textContent) && at.getAttribute('aria-checked') === on), wanted, { timeout });
      await toggle.click();
      await is('true');
      await desk.page.reload({ waitUntil: 'domcontentloaded' });
      await is('true');
      await toggle.click();
      await is('false');
    });
    const search = async visit => {
      await go(visit, '/code');
      const box = visit.page.locator('#els29-query').getByRole('textbox', { name: 'מילה או ביטוי' });
      await box.fill(CIPHER_WORD);
      await box.press('Enter');
    };
    await step('a member searches the cipher and gets verified results', async () => {
      await search(desk);
      await desk.page.getByLabel('רשימת תוצאות החיפוש', { exact: true }).getByText(/[1-9]\d* מופעים מאומתים/).first().waitFor({ timeout: 60_000 });
    });

    // ── save, and the same account on another device ──
    await step('a saved post is confirmed by the server, once', async () => {
      await go(desk, `/post/${SAVED_POST}`);
      const button = saveButton(desk);
      await button.waitFor();
      const receipt = desk.page.waitForResponse(reply => reply.url().endsWith('/rpc/research_state_apply_ops_v1') && (reply.request().postData() || '').includes('item_upsert'), { timeout });
      await button.locator('[data-save-action=save]').click();
      assert.equal((await receipt).status(), 200);
      await desk.page.waitForFunction(() => document.querySelector('.post-action-bar [data-personal-save]')?.getAttribute('data-save-phase') === 'confirmed', null, { timeout });
      assert.equal(savedCopies(await read(who)), 1, 'the account must hold one copy');
    });
    const calculator = `/gematria?${new URLSearchParams({ q: SAVED_FINDING.expression, m: SAVED_FINDING.method })}`;
    const findingButton = visit => visit.page.locator('.sod29-calcpro-side [data-personal-save]');
    const savedFindings = state => (state.saved ?? []).filter(item => item.type === 'phrase' && item.ref === SAVED_FINDING.expression);
    const factsOf = row => ({ ...row, ...row?.metadata });
    let finding;   // its identity, the same in every room (lib/research/gematriaFindingIdentity.js)
    await step('a finding of the calculator is confirmed by the server, once, with its method', async () => {
      const kept = savedFindings(await read(who)).length > 0;   // an earlier release saved it: it is shown as saved and not sent again
      await go(desk, calculator);
      const button = findingButton(desk);
      await button.waitFor();
      if (!kept) {
        const receipt = desk.page.waitForResponse(reply => reply.url().endsWith('/rpc/research_state_apply_ops_v1') && (reply.request().postData() || '').includes('item_upsert'), { timeout });
        await button.locator('[data-save-action=save]').click();
        assert.equal((await receipt).status(), 200);
      }
      await desk.page.waitForFunction(() => document.querySelector('.sod29-calcpro-side [data-personal-save]')?.getAttribute('data-save-phase') === 'confirmed', null, { timeout });
      const rows = savedFindings(await read(who));
      assert.equal(rows.length, 1, 'the account must hold one copy');
      const facts = factsOf(rows[0]);
      assert.equal(facts.method, SAVED_FINDING.method, 'the method was not kept');
      assert.match(facts.findingId ?? '', /^uf1:gematria:/, 'the finding has no identity');
      finding = { id: facts.findingId };
      return kept ? 'kept from an earlier release' : 'saved now';
    });

    // ── the display follows the account (foundation 21) ──
    // Chosen on the computer before the second device signs in. The two lights take turns, so every release carries a new choice across.
    const light = visit => visit.page.evaluate(() => document.documentElement.getAttribute('data-theme-2029'));
    let chosen;
    await step('a display choice is confirmed by the account', async () => {
      await go(desk, '/contact');
      await desk.page.getByRole('button', { name: /^עוד · פעולות/ }).first().click();
      await desk.page.locator('.sod29-more').getByRole('button', { name: /תצוגה ונגישות/ }).click();
      const palace = desk.page.locator('[data-more-section=palace]'), kept = palace.getByRole('status').filter({ hasText: 'נשמרו בחשבון' });
      await kept.waitFor();   // the account's own choice was read and is on the screen
      const now = await light(desk), next = DISPLAY_LIGHTS.find(one => one !== now);
      await Promise.all([
        desk.page.waitForResponse(answer => new URL(answer.url()).pathname.endsWith('/rpc/set_my_display_v1') && answer.request().method() === 'POST', { timeout }),
        palace.locator(`[data-palace-light=${next}]`).click(),
      ]);
      await kept.waitFor();
      const row = await ask('GET', `profiles?user_id=eq.${who.id}&select=display`, { token: who.token });
      assert.equal(row.body?.[0]?.display?.theme, next, 'the account does not hold the choice');
      chosen = next;
    });
    const phone = await device('phone', devices['Pixel 7']);
    let onPhone;
    const phoneIn = await step('signs in on a second device as the same account', async () => { onPhone = await signIn(phone); assert.equal(onPhone?.id, who.id); });
    if (phoneIn && chosen) await step('the second device opens in the display the account chose', async () => {
      await phone.page.waitForFunction(wanted => document.documentElement.getAttribute('data-theme-2029') === wanted, chosen, { timeout });
      return chosen;
    });
    // The site reads a member's saved items when the personal area is opened, not on every page.
    if (phoneIn) await step('the second device shows the saved post', async () => {
      await go(phone, `/post/${SAVED_POST}`);
      await saveButton(phone).waitFor();
      await personalPanel(phone);
      await phone.page.waitForFunction(() => document.querySelector('.post-action-bar [data-save-action=save]')?.getAttribute('aria-pressed') === 'true', null, { timeout });
    });

    if (phoneIn && finding) await step('the second device opens the saved finding in the same method', async () => {
      await go(phone, `/post/${SAVED_POST}`);
      await personalPanel(phone);
      await phone.page.locator('[data-workspace-section="research"] .sod29-workspace-follow-open').filter({ hasText: SAVED_FINDING.expression }).filter({ visible: true }).first().click();
      await phone.page.waitForURL(address => new URL(address, origin).pathname + new URL(address, origin).search === calculator, { timeout });
      await phone.page.locator(`[data-calculation-selection="${SAVED_FINDING.method}"]`).first().waitFor();
      await phone.page.waitForFunction(() => document.querySelector('.sod29-calcpro-side [data-save-action=save]')?.getAttribute('aria-pressed') === 'true', null, { timeout });
      const again = savedFindings(await read(who))[0];
      assert.equal(factsOf(again).findingId, finding.id, 'another finding was opened');
    });

    // One finding in the whole palace (foundation 3): what was kept in the calculator is known as kept in the other rooms. Reading only: nothing is
    // saved. The same word in another method is another finding, so it must not be marked.
    if (phoneIn && finding) await step('the number page and the Hall know the saved finding, and not another method of the word', async () => {
      const { expression, method } = SAVED_FINDING;
      const number = key => `/number/${METHODS.find(one => one.key === key).fn(expression)}?${new URLSearchParams({ focus: expression, method: key })}`;
      for (const [room, path, row, kept] of [
        ['the number page', number(method), '.research337', true],
        ['the Hall', `/heichal?${new URLSearchParams({ lab: 'methods', v: 'one', q: expression })}`, '.hall-keep', true],
        ['another method', number(OTHER_METHOD), '.research337', false],
      ]) {
        const button = `${row} [data-save-action=save]`;
        await go(phone, path);
        await phone.page.locator(button).first().waitFor().catch(() => { throw new Error(`${room} offers no saving`); });
        await personalPanel(phone);
        // The saved list is on the screen, so the row had the account's answer.
        await phone.page.locator('[data-workspace-section="research"] .sod29-workspace-follow-open').filter({ hasText: expression }).filter({ visible: true }).first().waitFor();
        const marked = await phone.page.waitForFunction(at => document.querySelector(at)?.getAttribute('aria-pressed') === 'true', button, { timeout: kept ? timeout : 2000 }).then(() => true, () => false);
        assert.equal(marked, kept, kept ? `${room} does not know the saved finding` : `${room} was marked as saved`);
      }
      assert.deepEqual(savedFindings(await read(who)).map(row => factsOf(row).findingId), [finding.id], 'looking changed what is saved');
    });

    // The same word written with vowel points is the same finding: it opens as kept, in the calculator and in the Hall. Reading only.
    if (phoneIn && finding) await step('the same word with vowel points is the saved finding, not a second one', async () => {
      for (const [room, path, row] of [
        ['the calculator', `/gematria?${new URLSearchParams({ q: POINTED_WORD, m: SAVED_FINDING.method })}`, '.sod29-calcpro-side'],
        ['the Hall', `/heichal?${new URLSearchParams({ lab: 'methods', v: 'one', q: POINTED_WORD })}`, '.hall-keep'],
      ]) {
        const button = `${row} [data-save-action=save]`;
        await go(phone, path);
        await phone.page.locator(button).first().waitFor().catch(() => { throw new Error(`${room} offers no saving`); });
        await personalPanel(phone);
        await phone.page.waitForFunction(at => document.querySelector(at)?.getAttribute('aria-pressed') === 'true', button, { timeout })
          .catch(() => { throw new Error(`${room} does not know the word with vowel points`); });
      }
      const after = (await read(who)).saved ?? [];
      const twins = after.filter(item => factsOf(item).findingId === finding.id || normalizeForCalc(String(item.ref ?? '')) === SAVED_FINDING.expression);
      assert.equal(twins.length, 1, 'the account holds the word twice');
    });

    // ── a journey: kept once, continued from the other device ──
    let journey;
    await step('the account keeps one private journey', async () => {
      const list = () => ask('POST', 'rpc/fn_research_path_list_v1', { token: who.token, body: { p_limit: 5, p_offset: 0 } });
      let mine = await list();
      assert.equal(mine.status, 200, `the journeys were not read (${mine.status})`);
      const first = mine.body?.total === 0;
      if (first) {
        desk.door.newJourney = true;
        await go(desk, JOURNEY.path);
        await desk.page.getByRole('heading', { name: JOURNEY.label }).first().waitFor();
        await personalPanel(desk);
        await desk.page.getByRole('button', { name: 'שמור מסלול', exact: true }).click();
        await desk.page.getByText('המסלול נשמר', { exact: true }).waitFor();
        desk.door.newJourney = false;
        mine = await list();
      }
      assert.equal(mine.body?.total, 1, `${mine.body?.total} journeys`);
      journey = mine.body.items[0];
      assert.equal(journey.state, 'private', 'the journey is not private');
      assert.equal(journey.slug, null, 'the journey has a public address');
      assert.equal(journey.life_journey, false, 'the journey is a life journey');
      return first ? 'created now' : 'kept from an earlier release';
    });
    if (phoneIn && journey) await step('the second device continues the journey at the same place', async () => {
      await go(phone, '/gematria');
      await personalPanel(phone);
      await phone.page.getByRole('button', { name: 'המשך מהמסלול השמור' }).click();
      await phone.page.waitForURL(address => new URL(address).pathname === JOURNEY.path, { timeout });
      await phone.page.getByRole('heading', { name: JOURNEY.label }).first().waitFor();
    });

    // ── permissions ──
    await step('a member cannot open the management centre', async () => {
      await go(desk, '/2029/control');
      await desk.page.getByText('הגישה דורשת חשבון והרשאה מתאימים', { exact: false }).first().waitFor();
      assert.ok(refused(await ask('POST', 'rpc/community_admin_reports', { token: who.token, body: { p_limit: 1 } })), 'the server answered a management question');
      assert.equal((await ask('POST', 'rpc/rd_is_admin', { token: who.token, body: {} })).body, false, 'the server takes the account for a manager');
    });
    await step('the life journey stays closed to a member', async () => {
      await go(desk, '/2029/journey');
      await desk.page.getByText('מסע החיים אינו פתוח לציבור עדיין', { exact: false }).first().waitFor();
    });

    // ── privacy: a guest who even knows the account's id ──
    const guest = await device('guest', { viewport: { width: 1440, height: 900 } });
    await step('a guest is asked to register before a cipher search', async () => {
      await search(guest);
      await guest.page.locator('[data-action-id="els.signin"]').waitFor();
      assert.equal(guest.door.writes['cipher search'] ?? 0, 0, 'the guest search left the browser');
    });
    await step('a guest reads none of the account\'s research, journey or details', async () => {
      // First a question a guest is answered: only then a refusal means "not yours" and not "nobody".
      const post = await ask('GET', `posts?slug=eq.${SAVED_POST}&select=slug`);
      assert.equal(post.body?.[0]?.slug, SAVED_POST, `a public post was not read (${post.status})`);
      const answers = await Promise.all([
        ask('POST', 'rpc/research_state_snapshot_v1', { body: { p_expected_user_id: who.id } }),
        ask('POST', 'rpc/fn_research_path_resume_v1', { body: { p_path_id: journey?.path_id ?? null } }),
        ask('GET', `research_items?user_id=eq.${who.id}&select=entity_ref`),
        ask('GET', `user_research?user_id=eq.${who.id}&select=updated_at`),
        ask('GET', `research_path_revisions?created_by_user_id=eq.${who.id}&select=id`),
        ask('GET', `users?id=eq.${who.id}&select=email`),
      ]);
      assert.ok(answers.every(closed), 'the server answered a guest');
    });
    await step('the personal area asks a guest to sign in', async () => {
      await go(guest, '/2029/me/research');
      await guest.page.getByText(/התחבר|כניסה לחשבון/).first().waitFor();
    });

    // ── leaving ──
    if (phoneIn) await step('signing out leaves nothing on the device', async () => {
      await go(phone, '/2029/me/profile');
      await phone.page.getByRole('button', { name: 'התנתקות' }).first().click();
      await phone.page.waitForFunction(key => !JSON.parse(localStorage.getItem(key) || 'null')?.access_token, SESSION, { timeout });
      phone.member = false;
      await go(phone, `/post/${SAVED_POST}`);
      await saveButton(phone).waitFor();
      assert.notEqual(await saveButton(phone).locator('[data-save-action=save]').getAttribute('aria-pressed'), 'true', 'the saved mark is still shown');
    });
  } catch (error) {
    note(false, 'flow', error.message);
  } finally {
    for (const visit of opened) {
      await visit.context.close();
      if (reportMeasurement(`account ${visit.name}`, visit.measurement, print)) failed = true;
      print(`SENT account ${visit.name} ${JSON.stringify(visit.door.writes)}`);
      if (Object.keys(visit.door.stopped).length) print(`STOPPED account ${visit.name} ${JSON.stringify(visit.door.stopped)}`);
    }
  }
  return !failed;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const account = { email: process.env.LIVE_ACCEPTANCE_EMAIL?.trim(), password: process.env.LIVE_ACCEPTANCE_PASSWORD };
  if (!account.email || !account.password) {
    // A run that checked nothing is not evidence, and it says so in red.
    console.log('FAIL account: NOT RUN. The acceptance account is not activated (docs/site-check-2029.md).');
    process.exit(1);
  }
  // On main in GitHub Actions only; anywhere else it needs an approval row of the journal (lib/productionApproval.mjs).
  requireProductionRun(['POST /auth/v1/token', 'POST /auth/v1/logout', 'POST /functions/v1/els-search-bridge', 'POST /rest/v1/rpc/research_state_apply_ops_v1', 'POST /rest/v1/rpc/fn_research_path_append_v1']);
  const { chromium, devices } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ headless: process.env.SITE_CHECK_HEADED !== '1' });
  try { process.exitCode = await runAccountAcceptance({ browser, devices, account, source: process.env.LIVE_ACCEPTANCE_SOURCE || '' }) ? 0 : 1; }
  finally { await browser.close(); }
}
