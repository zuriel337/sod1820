// Soft registration (ZURIEL c08bae20, 204f0209, ed569d3b, 0325048e): when an offer may appear, what is remembered, and what is measured. Pure rules, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACCOUNT_OFFER_AFTER, SOFT_OFFER_EVENTS, offeredFinding, pageIsBusy, signInCompleted, signInStarted, softOfferAllowed, softOfferDismissed, softOfferShown } from '../src/lib/research/softOffer2029.js';
import { emptyKept, keptPlace, recentKept } from '../src/lib/research/savedStrip2029.js';
import { PERSONAL_GROUPS } from '../src/lib/userCenter/personalArea2029.js';

class Store { d = new Map(); getItem(k) { return this.d.get(k) ?? null; } setItem(k, v) { this.d.set(k, String(v)); } removeItem(k) { this.d.delete(k); } }
const DAY = 86400000, read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const finding = (over = {}) => ({ id: 'phrase:אור', type: 'phrase', ref: 'אור', title: 'אור', link: '/gematria?q=x', metadata: { value: 207, method: 'רגיל', methodLabel: 'רגיל', ...over } });

test('an account is offered after the second item, never after the first', () => {
  assert.equal(ACCOUNT_OFFER_AFTER, 2);
  const hook = read('src/lib/research/usePersonalSave2029.js');
  assert.match(hook, /result\.count >= ACCOUNT_OFFER_AFTER && softOfferAllowed\("account"\)/);
  assert.doesNotMatch(hook, /result\.first\) shell\.openWorkspace/, 'the first item never opens the sign-in');
});

test('"not now" rests, "no more offers" ends all of them, and a save is suggested once per visit', () => {
  const store = new Store(), tab = new Store(), now = 1e12, at = t => ({ now: t, store, tab });
  assert.equal(softOfferAllowed('save', at(now)), true);
  softOfferShown('save', { tab });
  assert.equal(softOfferAllowed('save', at(now)), false, 'once in this visit');
  assert.equal(softOfferAllowed('account', at(now)), true, 'the other offer is its own');
  softOfferDismissed('account', { now, store });
  assert.equal(softOfferAllowed('account', at(now + 13 * DAY)), false);
  assert.equal(softOfferAllowed('account', at(now + 15 * DAY)), true);
  softOfferDismissed('save', { forever: true, now, store });
  for (const kind of ['save', 'account']) assert.equal(softOfferAllowed(kind, { now: now + 400 * DAY, store, tab: new Store() }), false);
  assert.equal(softOfferAllowed('popup', { now, store: new Store(), tab: new Store() }), false, 'no other kind exists');
});

test('a browser without memory is not asked again and again', () => {
  const closed = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(softOfferAllowed('save', { store: closed, tab: closed }), false);
  assert.doesNotThrow(() => { softOfferShown('save', { tab: closed }); softOfferDismissed('save', { store: closed }); });
});

test('only a calculated finding is offered: not a bare number, a post, a draft or a result without its method', () => {
  assert.deepEqual(offeredFinding(finding()), { expression: 'אור', method: 'רגיל', value: 207 });
  assert.equal(offeredFinding({ id: 'number:207', type: 'number', ref: '207', title: '207', metadata: { value: 207, method: 'רגיל' } }), null);
  assert.equal(offeredFinding({ id: 'post:1', type: 'post', ref: '1', title: 'פוסט' }), null);
  for (const broken of [{ method: '' }, { value: null }, { value: 0 }, { value: 2.5 }]) assert.equal(offeredFinding(finding(broken)), null, JSON.stringify(broken));
  assert.equal(offeredFinding(null), null);
});

test('never over a dialog, a hidden page, typing, or a selected text', () => {
  const doc = over => ({ hidden: false, activeElement: { matches: () => false }, getSelection: () => '', querySelector: () => null, ...over });
  assert.equal(pageIsBusy(doc()), false);
  assert.equal(pageIsBusy(doc({ hidden: true })), true);
  assert.equal(pageIsBusy(doc({ activeElement: { matches: () => true } })), true);
  assert.equal(pageIsBusy(doc({ getSelection: () => 'מילה' })), true);
  assert.equal(pageIsBusy(doc({ querySelector: () => ({}) })), true);
});

test('a sign-in is measured from its start to its end, once, with fixed words only', () => {
  const tab = new Store(), seen = [], measure = (event, detail) => seen.push([event, detail.action]);
  signInStarted('google', { tab, measure });
  assert.equal(signInCompleted({ tab, measure }), true);
  assert.equal(signInCompleted({ tab, measure }), false, 'a later visit of a signed-in person is not a sign-in');
  signInStarted('someone@example.invalid', { tab, measure });
  assert.deepEqual(seen, [['signin_started', 'google'], ['signin_completed', 'google']]);
  for (const event of SOFT_OFFER_EVENTS) assert.match(event, /^[a-z_]{3,40}$/);
  const card = read('src/components/experience2029/SoftOffer2029.jsx');
  assert.doesNotMatch(card, /measureSoftOffer\([^)]*(?:name|finding|entity|pathname|keptCount)/, 'no expression, number or address in an event');
});

test('the strip: pinned first, then the newest, one row per item, and "in the account" only on the receipt', () => {
  const item = (n, addedAt, over = {}) => ({ id: `post:${n}`, type: 'post', ref: String(n), title: `פוסט ${n}`, link: `/post/${n}`, addedAt, ...over });
  const { rows, total } = recentKept({ saved: [item(1, 1), item(2, 9), item(3, 5), { ...finding(), addedAt: 7 }, { id: 'raziel_session:1', type: 'raziel_session', ref: '1', title: 'שיחה' }], pinned: [item(1, 1)] }, { limit: 3, currentHref: '/post/2#x' });
  assert.deepEqual(rows.map(r => r.entity.id), ['post:1', 'post:2', 'phrase:אור']);
  assert.deepEqual([rows[0].pinned, rows[1].pinned, rows[1].current, rows[2].value, total], [true, false, true, 207, 4]);
  assert.deepEqual(recentKept(null), { rows: [], total: 0 });
  assert.equal(keptPlace({ guest: true, syncStatus: 'synced', syncPending: 0 }), 'במכשיר הזה בלבד');
  assert.equal(keptPlace({ guest: false, syncStatus: 'synced', syncPending: 0 }), 'שמור בחשבון');
  assert.notEqual(keptPlace({ guest: false, syncStatus: 'synced', syncPending: 2 }), 'שמור בחשבון');
  assert.notEqual(keptPlace({ guest: false, syncStatus: 'error', syncPending: 0 }), 'שמור בחשבון');
});

test('"nothing saved" is said only when it is known', () => {
  const emptyText = 'עוד לא שמרת גילויים.', say = (syncStatus, guest = false) => emptyKept({ guest, syncStatus, emptyText });
  assert.equal(say('synced'), emptyText); assert.equal(say('local_only', true), emptyText, 'a guest\'s list lives on this device');
  for (const status of ['local_only', 'loading', 'auth_loading', 'syncing', 'pending', 'resolving']) assert.match(say(status), /קורא את השמורים/);
  for (const status of ['error', 'conflict', 'local_error', 'local_recovery_required']) assert.match(say(status), /לא נמחקו/);
  const area = read('src/components/experience2029/WorkspaceProjection2029.jsx');
  assert.match(area, /readPersonalLibrary\?\.\(\)/, 'opening the area reads the account, on any page');
});

test('the personal area opens with the research and ends with the account', () => {
  assert.deepEqual(PERSONAL_GROUPS.map(g => g.id), ['research', 'connect', 'me', 'account']);
  const home = read('src/components/experience2029/PersonalHome2029.jsx');
  assert.ok(home.indexOf('slots.treasure : accountNode') < home.indexOf('{PERSONAL_GROUPS.map('));
  assert.ok(home.lastIndexOf('{accountNode}{house}') > home.indexOf('{PERSONAL_GROUPS.map('), 'a member finds the account after the research');
});
