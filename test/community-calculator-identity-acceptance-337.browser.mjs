// Every way the recognition of an account can end while a person already types in the community calculator (independent review 039d6f21 of #1936).
// An account that was not confirmed is not a guest: what was typed meanwhile is kept for nobody else, and what the account kept before stays whole.
// The checks read the field, the history entry, the tab's storage and the requests that leave the page.
// VITE_GA_ID=G-TEST node scripts/build-public-reading-production.mjs
// CHROMIUM_PATH=/usr/bin/chromium node --test test/community-calculator-identity-acceptance-337.browser.mjs
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { siteAction } from '../scripts/lib/pageActions2029.mjs';
import { PAGE, PASSWORD, WIDTHS, community, signIn } from './helpers/communityCalculatorHarness337.mjs';

const FIRST = 'first.member@example.invalid', SECOND = 'second.member@example.invalid', BEFORE = 'טופסקודם', WORD = 'שירבזמןזיהוי';
const stored = page => page.evaluate(() => { const row = Object.entries(localStorage).find(([key]) => /auth-token$/.test(key)); return row ? JSON.parse(row[1]).user.id : null; });
// The access token's time is over: the next load has to renew it before it knows anyone.
const expire = page => page.evaluate(() => { const [key, value] = Object.entries(localStorage).find(([name]) => /auth-token$/.test(name)); localStorage.setItem(key, JSON.stringify({ ...JSON.parse(value), expires_at: Math.floor(Date.now() / 1000) - 60 })); });

// The first account is signed in and has a form of its own on this page; then the page loads again and its identity is still being checked.
async function waiting(tool, { expired = false, before = BEFORE } = {}) {
  const { page, field, fixture, identity } = tool;
  // The harness maps every host to the local fixture; a page that asks for anything beyond the site and its database host gets nothing.
  await page.context().route(/^https?:\/\/(?!(www\.)?sod1820\.co\.il[/:]|linswmnnkjxvweumprav\.supabase\.co[/:])/, route => route.abort());
  const [first, second] = [FIRST, SECOND].map(email => fixture.auth.newUser(email, true, PASSWORD).id);
  await signIn(tool, FIRST);
  const other = { page: await page.context().newPage(), fixture };
  await other.page.goto(fixture.origin + '/login', { waitUntil: 'domcontentloaded' });
  await other.page.locator('[data-auth-state="signed-in"]').waitFor({ timeout: 30000 });
  await page.bringToFront();
  await tool.open();
  if (before) { await tool.type(before); await page.waitForTimeout(500); }
  const back = await page.evaluate(() => history.state.communityBack);
  if (expired) { await other.page.goto('about:blank'); await expire(page); }
  identity.hold(first);
  await page.reload({ waitUntil: 'domcontentloaded' }); await field.waitFor({ timeout: 40000 });
  for (let i = 0; i < 100 && !identity.waiting; i += 1) await page.waitForTimeout(100);
  assert.ok(identity.waiting, 'the page is waiting for the identity');
  await page.waitForTimeout(600);
  await tool.privacy(true);
  await tool.type(WORD);
  await tool.privacy(false);
  await page.waitForTimeout(400);
  await nowhere(tool, 'while waiting');
  return { other, first, second, back };
}
async function nowhere({ page, field, kept, carrying }, when, { empty = false } = {}) {
  if (empty) assert.equal(await field.inputValue(), '', `${when}: the field`);
  assert.doesNotMatch(await kept(), new RegExp(WORD), `${when}: the history entry and the tab's storage`);
  assert.deepEqual(carrying(WORD), [], `${when}: requests`);
  assert.doesNotMatch(decodeURIComponent(page.url()), new RegExp(WORD), `${when}: the address`);
}
// The second account signs in from the other tab, and then loads the page again and comes back by its key.
async function nextAccount(tool, { other, second, back }) {
  if (await stored(tool.page) !== second) await signIn(other, SECOND);
  await tool.page.waitForTimeout(2500);
  assert.equal(await stored(tool.page), second);
  await nowhere(tool, 'the second account', { empty: true });
  await tool.reload();
  await nowhere(tool, 'the second account, after a reload', { empty: true });
  await tool.open(PAGE + '?back=' + back);
  await nowhere(tool, 'the second account, by the return key', { empty: true });
}

// Every test has a site, a port and a browser of its own.
describe('every way the recognition of an account can end', { concurrency: 3 }, () => { for (const [width, height] of WIDTHS) {
  // [how it ends, the answer, whether the renewal of an expired session is what was waiting, whether the device still holds the session]
  for (const [name, outcome, expired, remains] of [
    ['the server rejects the token', [401, 'bad_jwt'], false, true],
    ['the server says the session is over', [403, 'session_not_found'], false, false],
    ['the server is down', [503, 'unavailable'], false, true],
    ['the network fails', 'offline', false, true],
    ['the session expired and cannot be renewed', [400, 'refresh_token_not_found'], true, false],
    ['the session expired and the network fails', 'offline', true, true],
  ]) test(`[${width}] ${name}: the words typed meanwhile reach neither a guest nor the next account`, { timeout: 180000 }, () => community(width, height, async tool => {
    const { page, identity } = tool, state = await waiting(tool, { expired });
    const mine = await tool.kept();
    assert.match(mine, new RegExp(BEFORE), 'waiting leaves the form the account kept');
    identity.end(outcome);
    // The client repeats a renewal that found no network for up to half a minute; until it gives up the person still waits, with the words.
    if (expired && outcome === 'offline') await page.waitForFunction(() => document.querySelector('#community-calculator-name')?.value === '', null, { timeout: 60000 });
    await page.waitForTimeout(2500);
    await nowhere(tool, 'after the end', { empty: true });
    assert.equal(await stored(page), remains ? state.first : null);
    if (remains) {
      // Not confirmed is not a guest: nothing typed now is kept under a guest's name either, and the account's own form is not overwritten.
      await tool.type('מיכלאחרי'); await page.waitForTimeout(500);
      assert.equal(await tool.kept(), mine);
    }
    await nextAccount(tool, state);
    assert.doesNotMatch(await tool.kept(), /מיכלאחרי/);
  }));

  for (const [name, act] of [
    ['leaves', async ({ other }) => { await siteAction(other.page, 'account.leave').click(); await other.page.locator('[data-auth-state="guest"]').waitFor({ timeout: 30000 }); }],
    ['leaves, and the storage of this tab shows it late,', async ({ other }) => {
      await other.page.evaluate(() => { const key = Object.keys(localStorage).find(name => /auth-token$/.test(name)); new BroadcastChannel(key).postMessage({ event: 'SIGNED_OUT', session: null }); return new Promise(done => setTimeout(() => { localStorage.removeItem(key); done(); }, 1500)); });
    }],
    ['is replaced by another', async ({ other, fixture }) => {
      // As the client tells its other tabs about a sign-in.
      const answer = await fixture.auth.handle(new Request('https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: SECOND, password: PASSWORD }) }));
      await other.page.evaluate(value => { const key = Object.keys(localStorage).find(name => /auth-token$/.test(name)); localStorage.setItem(key, value); new BroadcastChannel(key).postMessage({ event: 'SIGNED_IN', session: JSON.parse(value) }); }, await answer.text());
    }],
  ]) test(`[${width}] the account ${name} while its identity is being checked: its words are gone with it`, { timeout: 180000 }, () => community(width, height, async tool => {
    const { page, identity } = tool, state = await waiting(tool);
    await act({ ...state, fixture: tool.fixture });
    await page.waitForTimeout(2500);
    await nowhere(tool, 'after the change', { empty: true });
    assert.doesNotMatch(await tool.kept(), new RegExp(BEFORE), 'and so is the form it kept here before');
    identity.end('ok');   // the late answer about the first account arrives now
    await page.waitForTimeout(1500);
    await nowhere(tool, 'after the late answer', { empty: true });
    await nextAccount(tool, state);
  }));

  test(`[${width}] the same account keeps its words: a slow check, a renewed session, and a return of the network`, { timeout: 180000 }, () => community(width, height, async tool => {
    const { page, field, identity } = tool, shows = word => page.waitForFunction(value => document.querySelector('#community-calculator-name')?.value === value, word, { timeout: 20000 });
    const { first, back } = await waiting(tool, { before: '' });
    const again = async expired => {
      await tool.type(''); await page.waitForTimeout(300);
      if (expired) await expire(page);
      identity.hold(first);
      await page.reload({ waitUntil: 'domcontentloaded' }); await field.waitFor({ timeout: 40000 });
      for (let i = 0; i < 100 && !identity.waiting; i += 1) await page.waitForTimeout(100);
      await page.waitForTimeout(600);
      await tool.privacy(true); await tool.type(WORD); await tool.privacy(false);
    };
    const confirmed = async () => {
      await shows(WORD);
      await page.waitForTimeout(400);
      const kept = JSON.parse(await tool.kept())[0];
      assert.deepEqual([kept.communityForm.name1, kept.communityOwner], [WORD, first], 'kept again, for the same account');
      await tool.use();
      assert.deepEqual(tool.logged(), [], 'and still private, as it was typed');
    };
    identity.end('ok'); await confirmed();
    await again(true); identity.end('ok'); await confirmed();
    await again(false); identity.end('offline'); await page.waitForTimeout(2500);
    assert.equal(await field.inputValue(), '', 'not shown while the account is not confirmed');
    identity.id = null;   // the network is back; the client checks again when the person returns to the tab
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })));
    await confirmed();
    await tool.reload(); await shows(WORD);
    await tool.open(PAGE + '?back=' + back); await shows(WORD);
    assert.deepEqual(tool.carrying(WORD), []);
  }));

  test(`[${width}] a confirmed account whose later check fails keeps its form for itself only`, { timeout: 180000 }, () => community(width, height, async tool => {
    const { page, field, identity } = tool, state = await waiting(tool, { before: '' });
    identity.end('ok');
    const shows = word => page.waitForFunction(value => document.querySelector('#community-calculator-name')?.value === value, word, { timeout: 20000 });
    const check = async () => { await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))); await page.waitForTimeout(2500); };
    await shows(WORD); await page.waitForTimeout(500);
    const mine = await tool.kept();
    assert.match(mine, new RegExp(WORD));
    for (const outcome of [[401, 'bad_jwt'], [503, 'unavailable'], 'offline']) {
      identity.hold(state.first); identity.end(outcome); await check();
      assert.equal(await field.inputValue(), '', String(outcome));
      assert.equal(await tool.kept(), mine, 'the form the account kept is not overwritten');
      identity.id = null; await check();
      await shows(WORD);
      assert.equal(await tool.kept(), mine);
    }
    identity.hold(state.first); identity.end([401, 'bad_jwt']); await check();
    await signIn(state.other, SECOND).catch(async error => { if (await stored(page) !== state.second) throw error; });
    await page.waitForTimeout(2500);
    assert.equal(await field.inputValue(), '', 'the second account');
    await tool.reload(); assert.equal(await field.inputValue(), '');
    await tool.open(PAGE + '?back=' + state.back); assert.equal(await field.inputValue(), '');
    assert.doesNotMatch(await tool.kept(), new RegExp(WORD));
    assert.deepEqual(tool.carrying(WORD), []);
  }));
} });
