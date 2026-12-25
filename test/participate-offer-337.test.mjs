// "Take part" as the third kind of the ONE soft offer (ZURIEL 25.12.2026, 337). Pure rules and wiring; no browser, no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARTICIPATE_AFTER_MS, numberPageIsPublic, participateEligible, participateTarget } from '../src/lib/community/participateOffer2029.js';
import { softOfferAllowed, softOfferDismissed, softOfferShown } from '../src/lib/research/softOffer2029.js';

class Store { d = new Map(); getItem(k) { return this.d.get(k) ?? null; } setItem(k, v) { this.d.set(k, String(v)); } removeItem(k) { this.d.delete(k); } }
const DAY = 86400000, read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const finding = (over = {}) => ({ id: 'phrase:אור', type: 'phrase', ref: 'אור', title: 'אור', link: '/gematria?q=x', metadata: { value: 207, method: 'רגיל', methodLabel: 'רגיל', ...over } });

test('only a registered member who has just saved a calculated finding is invited, to the public page of its number', () => {
  const ok = participateEligible({ member: true, justSaved: true, entity: finding() });
  assert.deepEqual(ok, { expression: 'אור', value: 207, href: '/number/207' });
  assert.equal(participateEligible({ member: false, justSaved: true, entity: finding() }), null, 'a guest is offered the account, never this');
  assert.equal(participateEligible({ member: true, justSaved: false, entity: finding() }), null, 'entering or staying is not an action');
  assert.equal(participateEligible({ member: undefined, justSaved: true, entity: finding() }), null);
  assert.equal(participateEligible({ member: true, justSaved: 1, entity: finding() }), null, 'exactly true, not truthy');
});

test('a bare number, a post, a result without its method or a value outside a place is not offered', () => {
  assert.equal(participateTarget({ id: 'number:207', type: 'number', ref: '207', title: '207', metadata: { value: 207, method: 'רגיל' } }), null);
  assert.equal(participateTarget({ id: 'post:1', type: 'post', ref: '1', title: 'פוסט' }), null);
  for (const bad of [{ method: '' }, { value: 0 }, { value: -5 }, { value: 2.5 }, { value: 10000000 }]) assert.equal(participateTarget(finding(bad)), null, JSON.stringify(bad));
  assert.equal(participateTarget(finding({ value: 9999999 })).href, '/number/9999999');
  assert.equal(participateTarget(null), null);
});

test('the page must be public today, and an answer that did not arrive offers nothing', async () => {
  const answer = (data, error = null) => ({ rpc: async (name, args) => { assert.equal(name, 'is_number_indexable'); assert.deepEqual(args, { p_value: 207 }); return { data, error }; } });
  assert.equal(await numberPageIsPublic(207, answer(true)), true);
  assert.equal(await numberPageIsPublic('207', answer(true)), true);
  for (const [data, error] of [[false, null], [null, null], ['true', null], [true, { message: 'x' }], [undefined, null]]) assert.equal(await numberPageIsPublic(207, answer(data, error)), false);
  assert.equal(await numberPageIsPublic(207, { rpc: async () => { throw new Error('offline'); } }), false);
  assert.equal(await numberPageIsPublic(207, null), false);
  assert.ok(PARTICIPATE_AFTER_MS >= 3000, 'never at the moment of the click');
});

test('one of "save" and "take part" per visit, "not now" rests a week, "no more offers" ends all of them', () => {
  const store = new Store(), tab = new Store(), now = 1e12, at = t => ({ now: t, store, tab });
  assert.equal(softOfferAllowed('participate', at(now)), true);
  softOfferShown('participate', { tab });
  assert.equal(softOfferAllowed('participate', at(now)), false, 'once in this visit');
  assert.equal(softOfferAllowed('save', at(now)), false, 'and the "save" offer does not follow it in the same visit');
  assert.equal(softOfferAllowed('account', at(now)), true, 'the account card is its own, with its own rest');
  softOfferDismissed('participate', { now, store });
  assert.equal(softOfferAllowed('participate', at(now + 6 * DAY)), false);
  assert.equal(softOfferAllowed('participate', { now: now + 8 * DAY, store, tab: new Store() }), true);
  softOfferDismissed('participate', { forever: true, now, store });
  for (const kind of ['save', 'account', 'participate']) assert.equal(softOfferAllowed(kind, { now: now + 400 * DAY, store, tab: new Store() }), false, kind);
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(softOfferAllowed('participate', { store: blocked, tab: blocked }), false, 'a browser without memory is not asked again and again');
});

test('the save offer keeps its own once-per-visit rule exactly as before', () => {
  const store = new Store(), tab = new Store(), now = 1e12;
  assert.equal(softOfferAllowed('save', { now, store, tab }), true);
  softOfferShown('save', { tab });
  assert.equal(softOfferAllowed('save', { now, store, tab }), false);
  assert.equal(softOfferAllowed('popup', { now, store: new Store(), tab: new Store() }), false, 'no other kind exists');
});

test('wiring: a member, a save made in this view, a lazy part, no static supabase, the existing card, one registered action, nothing written', () => {
  const save = read('src/components/userCenter/SaveOffer2029.jsx'), part = read('src/components/experience2029/ParticipateOffer2029.jsx'), card = read('src/components/experience2029/SoftOffer2029.jsx'), rules = read('src/lib/community/participateOffer2029.js');
  assert.match(save, /React\.lazy\(\(\) => import\("\.\.\/experience2029\/ParticipateOffer2029\.jsx"\)\)/, 'the entry path pays nothing until a member has saved');
  assert.doesNotMatch(save, /participateOffer2029|AuthContext/, 'no rules and no account hook on the entry path');
  assert.match(save, /id && save\.saved && !was\.current\[1\] && !save\.guest/, 'only a save made in this view, by a member');
  assert.match(part, /auth\.user\.is_anonymous !== true/);
  assert.match(part, /import\("\.\.\/\.\.\/lib\/supabase\.js"\)/);
  assert.doesNotMatch(part, /^import[^\n]*supabase/m, 'the client is loaded only when the invitation is about to be checked');
  assert.match(part, /claimOffer\("participate", \{ place \}\)/);   // the visit and the gap are claimed through the one decision (offerDecision2029.js)
  assert.match(card, /data-action-id="offer\.participate"/);
  assert.match(card, /offer\.later[\s\S]*offer\.off/, 'the same two ways to decline');
  assert.match(card, /navigate\(target\.href\)/);
  for (const file of [save, part, card, rules]) assert.doesNotMatch(file, /add_contribution|addContribution|approve_contribution|\.insert\(|\.upsert\(|\.update\(|\.delete\(|fetch\(|supabase\.from\(/, 'nothing is written or approved from the offer');
  assert.deepEqual([...rules.matchAll(/\.rpc\("([a-z_]+)"/g)].map(m => m[1]), ['is_number_indexable'], 'the one read it makes');
  const map = JSON.parse(read('docs/site-action-map-2029.json')), entry = Object.values(map).filter(Array.isArray).flat().find(a => a?.id === 'offer.participate');
  assert.ok(entry, 'registered in the action map');
  assert.equal(entry.owner, 'src/components/experience2029/SoftOffer2029.jsx');
});

test('public wording follows the system voice: no owner, no promise the site cannot keep', () => {
  const card = read('src/components/experience2029/SoftOffer2029.jsx'), part = card.slice(card.indexOf('kind === "participate" && target'), card.indexOf('kind === "save" ? <>'));
  assert.ok(part.length > 200);
  assert.doesNotMatch(part, /בעל(?:ים|\s+האתר)|צוריאל/);
  assert.match(part, /נבדקת לפני שהיא מתפרסמת/, 'a contribution other than a plain comment waits for approval, and the card says so');
  assert.doesNotMatch(part, /מיד|אוטומטית|הפרס|נשמר/);
});
