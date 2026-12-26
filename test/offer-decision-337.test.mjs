// The one decision for the palace's proactive offers (337, 25.12.2026): save, a place of one's own, taking part. Rules over the visitor's own memory only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OFFER_GAP_MS, decideOffer, offerAccepted, offerDismissed, claimOffer } from '../src/lib/research/offerDecision2029.js';
import { SOFT_OFFER_KEY as KEY, SOFT_OFFER_SHOWN as SHOWN, softOfferAllowed } from '../src/lib/research/softOffer2029.js';

const DAY = 86400000, NOW = Date.UTC(2026, 11, 25, 12);
const memory = (initial = {}) => { const m = new Map(Object.entries(initial)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
const env = (stored, tabSeen = false) => ({ now: NOW, store: memory(stored ? { [KEY]: JSON.stringify(stored) } : {}), tab: memory(tabSeen ? { [SHOWN]: '1' } : {}) });
const read = e => JSON.parse(e.store.getItem(KEY) || '{}');

test('a visitor with no history may be asked, whatever the kind; an unknown kind never', () => {
  for (const kind of ['save', 'account', 'participate']) assert.equal(decideOffer(kind, {}, env()), 'ok');
  assert.equal(decideOffer('guide', {}, env()), 'unknown');
});

test('one offer per visit for every kind, the account card included; no memory, no offer', () => {
  for (const kind of ['save', 'account', 'participate']) assert.equal(decideOffer(kind, {}, env(null, true)), 'visit');
  assert.equal(decideOffer('save', {}, { now: NOW, store: memory(), tab: { getItem() { throw new Error('blocked'); } } }), 'visit');
});

test('"no more offers" and a kind\'s own rest hold, as before', () => {
  assert.equal(decideOffer('save', {}, env({ off: true })), 'off');
  assert.equal(decideOffer('save', {}, env({ save: NOW + 1 })), 'rest');
  assert.equal(decideOffer('participate', {}, env({ save: NOW + DAY })), 'ok');   // another kind's rest does not bind this one on its own
});

test('a different offer is not shown within a day of the last one; the same kind follows its own rest, not the gap', () => {
  assert.equal(decideOffer('participate', {}, env({ last: ['save', NOW - OFFER_GAP_MS + 60000] })), 'gap');
  assert.equal(decideOffer('account', {}, env({ last: ['save', NOW - 3600000] })), 'gap');
  assert.equal(decideOffer('participate', {}, env({ last: ['save', NOW - OFFER_GAP_MS] })), 'ok');
  assert.equal(decideOffer('save', {}, env({ last: ['save', NOW - 3600000] })), 'ok');
});

test('any "not now" quiets every kind for a day; three within a week quiet them for a week', () => {
  assert.equal(decideOffer('participate', {}, env({ later: [NOW - 3600000] })), 'rested');
  assert.equal(decideOffer('participate', {}, env({ later: [NOW - DAY - 1] })), 'ok');
  assert.equal(decideOffer('participate', {}, env({ later: [NOW - 3 * DAY, NOW - 2 * DAY, NOW - 2 * DAY + 1000] })), 'weary');
  assert.equal(decideOffer('participate', {}, env({ later: [NOW - 7 * DAY - 1, NOW - 2 * DAY, NOW - 2 * DAY + 1000] })), 'ok');   // the third is older than a week
  assert.equal(decideOffer('save', {}, env({ later: ['x', null, NOW + DAY] })), 'ok');                                                  // garbage and future stamps are ignored
});

test('a place that already took the invitation is not asked again; another place is', () => {
  assert.equal(decideOffer('participate', { place: '207' }, env({ took: ['207'] })), 'taken');
  assert.equal(decideOffer('participate', { place: '208' }, env({ took: ['207'] })), 'ok');
  assert.equal(decideOffer('save', { place: '207' }, env({ took: ['207'] })), 'ok');
  assert.equal(decideOffer('participate', { place: 207 }, env({ took: ['207'] })), 'taken', 'a number and its text are the same place');
  assert.equal(decideOffer('participate', { place: 0 }, env({ took: ['207'] })), 'ok');
});

test('"not now" counts for every kind and doubles the kind\'s own rest, up to eight times the base', () => {
  const e = env();
  offerDismissed('save', { now: NOW, store: e.store });
  assert.equal(read(e).save, NOW + 3 * DAY); assert.equal(read(e).later.length, 1);
  offerDismissed('save', { now: NOW + 1000, store: e.store });
  assert.equal(read(e).save, NOW + 1000 + 6 * DAY);
  for (let i = 0; i < 5; i += 1) offerDismissed('save', { now: NOW + 2000 + i, store: e.store });
  assert.equal(read(e).save, NOW + 2004 + 24 * DAY, 'the fourth and later answers rest 3 days x 2^3');
});

test('"no more offers" is final; accepting starts the count over, and taking part rests a month and marks the place', () => {
  const e = env();
  offerDismissed('participate', { forever: true, now: NOW, store: e.store });
  assert.equal(decideOffer('participate', {}, { ...e, now: NOW + 365 * DAY }), 'off');
  const f = env({ n: { participate: 3 } });
  offerAccepted('participate', { place: '207', now: NOW, store: f.store });
  assert.equal(read(f).n.participate, 0); assert.equal(read(f).participate, NOW + 30 * DAY); assert.deepEqual(read(f).took, ['207']);
  offerAccepted('save', { now: NOW, store: f.store });
  assert.equal(read(f).participate, NOW + 30 * DAY);
  assert.equal(decideOffer('participate', { place: '207' }, { ...f, now: NOW + 40 * DAY }), 'taken');
});

test('claimOffer takes the visit and the gap together, once; a refusal takes nothing', async () => {
  const e = env();
  assert.equal(await claimOffer('save', { immediate: true, env: e }), true);
  assert.equal(e.tab.getItem(SHOWN), '1'); assert.deepEqual(read(e).last, ['save', NOW]);
  assert.equal(await claimOffer('participate', { immediate: true, env: e }), false);     // the visit has asked
  const g = env({ last: ['save', NOW - 60000] });
  assert.equal(await claimOffer('account', { immediate: true, env: g }), false);
  assert.equal(g.tab.getItem(SHOWN), null);                                              // nothing was taken
});

test('the old checks still agree where the new ones only add (the visit slot is shared by both)', async () => {
  const e = env();
  await claimOffer('participate', { immediate: true, env: e });
  assert.equal(softOfferAllowed('save', { now: NOW, store: e.store, tab: e.tab }), false);
});

test('wiring: every candidate asks the one decision, nothing decides on its own, nothing is written to a server and no token is spent', () => {
  const read2 = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const save = read2('src/components/userCenter/SaveOffer2029.jsx'), part = read2('src/components/experience2029/ParticipateOffer2029.jsx');
  const soft = read2('src/components/experience2029/SoftOffer2029.jsx'), use = read2('src/lib/research/usePersonalSave2029.js'), rules = read2('src/lib/research/offerDecision2029.js');
  assert.match(save, /import\("\.\.\/\.\.\/lib\/research\/offerDecision2029\.js"\)\.then\(d => d\.claimOffer\("save"\)\)/);
  assert.doesNotMatch(save, /softOfferShown/);
  assert.match(part, /claimOffer\("participate"/); assert.doesNotMatch(part, /softOfferShown|softOfferAllowed/);
  assert.match(use, /claimOffer\("account", \{ immediate: true \}\)/);
  assert.match(soft, /offerDismissed\(kind/); assert.match(soft, /offerAccepted\(kind/); assert.doesNotMatch(soft, /softOfferDismissed/);
  assert.doesNotMatch(rules, /fetch\(|supabase|\.rpc\(|XMLHttpRequest|sendBeacon|openai|anthropic|import\(/i);
  assert.doesNotMatch(read2('src/lib/research/softOffer2029.js'), /from\s+["'][^"']*offerDecision2029|import\([^)]*offerDecision2029/);   // the entry never imports the decision: it stays a lazy part
});
