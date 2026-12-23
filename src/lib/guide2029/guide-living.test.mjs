// Living guidance contract: guidance names WHAT it points at (a functional identity), never WHERE it is.
// A move, a restyle or a new theme needs no change here. A removed control, a changed meaning, a new flag
// or a dead link fails, so the agent who changed the capability updates its guidance in the same delivery.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { TARGETS, parseRef, staleRefs } from './identities.js';
import { findTarget, labelOf, renderCopy } from './resolve.js';
import { LESSONS, ROOMS, GATES, POSTS, FAQ, GLOSSARY } from './knowledge.js';

const root = new URL('../../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const map = JSON.parse(read('docs/site-action-map-2029.json'));
const steps = Object.entries(LESSONS).flatMap(([id, l]) => l.steps.map((s, i) => ({ at: `${id}.${i + 1}`, step: s })));

test('every step points at a registered identity, never at a raw selector', () => {
  for (const { at, step } of steps) {
    if (!step.target) continue;
    const ref = parseRef(step.target);
    assert.ok(ref, `${at}: "${step.target}" is not id@rev`);
    assert.ok(TARGETS[ref.id], `${at}: unknown identity ${ref.id}`);
  }
});

test('every step was written for the current revision of its capability', () => {
  assert.deepEqual(staleRefs(LESSONS, TARGETS), [], 'update these steps in the same delivery that changed the capability');
});

test('the marks of every content identity exist in their owner files', () => {
  const tokens = (selector) => [
    ...[...selector.matchAll(/[.#]([a-zA-Z][\w-]*)/g)].map((m) => m[1]),
    ...[...selector.matchAll(/\[(data-[a-z-]+)/g)].map((m) => m[1]),
  ].filter((t) => !['chip', 'on', 'r29'].includes(t));
  for (const target of Object.values(TARGETS)) {
    if (target.fromActionMap) continue; // frame actions are checked by the browser checks that already use them
    const source = target.owners.map((file) => { assert.ok(existsSync(new URL(file, root)), `${target.id}: owner ${file} is gone`); return read(file); }).join('\n');
    for (const mark of target.marks) for (const token of tokens(mark)) {
      assert.ok(source.includes(token), `${target.id}: mark "${token}" is no longer drawn by ${target.owners.join(', ')}`);
    }
  }
});

test('every capability flag is one the site already reads', () => {
  const app = read('src/App2029.jsx') + read('src/components/experience2029/SystemFrame2029.jsx');
  const flags = new Set([...Object.values(TARGETS).map((t) => t.flag), ...ROOMS.map((r) => r.flag)].filter(Boolean));
  for (const flag of flags) assert.ok(app.includes(`"${flag}"`), `unknown capability flag ${flag}`);
});

test('control names are placeholders, so a renamed button renames itself in the guidance', () => {
  const names = Object.values(TARGETS).map((t) => t.shown).filter(Boolean);
  for (const { at, step } of steps) {
    for (const name of names) assert.ok(!`${step.title} ${step.text}`.includes(`״${name}״`), `${at}: hard-coded control name ״${name}״`);
    for (const [, id] of step.text.matchAll(/\{([a-z0-9.]+)\}/g)) assert.ok(TARGETS[id], `${at}: unknown placeholder {${id}}`);
  }
});

test('every internal link of the knowledge source is served by a route', () => {
  const patterns = map.routes.map((r) => r.path).filter((p) => p !== '*').map((p) => new RegExp(`^${p.replace(/\/\*$/, '(/.*)?').replace(/:[^/]+/g, '[^/]+')}$`));
  const hrefs = [
    ...Object.values(LESSONS).flatMap((l) => [l.at, ...l.steps.map((s) => s.go)]),
    ...ROOMS.flatMap((r) => r.next.map(([, href]) => href)),
    ...GATES.flatMap((g) => g.items.map(([, href]) => href)),
    ...Object.values(POSTS).map((p) => p.href),
    ...FAQ.map((f) => f.source?.href),
    ...GLOSSARY.map((g) => g.href),
  ].filter(Boolean);
  for (const href of hrefs) {
    const path = decodeURIComponent(new URL(href, 'https://sod1820.co.il').pathname);
    assert.ok(patterns.some((re) => re.test(path)), `no route serves ${href}`);
  }
});

// The four changes the owner asked about, played on a small page.
const page = (html) => new JSDOM(`<!doctype html><body dir="rtl">${html}</body>`).window.document;
const shown = (node) => !node.closest('[hidden]');
const island = (gematria) => `<nav class="sod29-command-island">${gematria}<button class="sod29-dock-item">עוד</button></nav>`;

test('a moved button is still found by its identity', () => {
  const before = page(island('<button class="sod29-dock-gimatria">גימטריה</button>'));
  const after = page(`<header class="sod29-header"></header><div class="sod29-command-island" hidden></div><aside><div class="sod29-command-island"><span></span><span><button class="sod29-dock-gimatria">גימטריה</button></span></div></aside>`);
  for (const doc of [before, after]) assert.ok(findTarget(TARGETS['gematria.open'], { doc, shown }));
});

test('a redesign that drops the old classes keeps working through the identity mark', () => {
  const doc = page('<div class="new-orbit"><button data-action-id="gematria.open"><svg></svg>מחשבון אותיות</button></div>');
  const node = findTarget(TARGETS['gematria.open'], { doc, shown });
  assert.ok(node);
  assert.equal(labelOf(node, TARGETS['gematria.open']), 'מחשבון אותיות', 'the guidance says what the button says now');
  assert.equal(renderCopy('{gematria.open} פותחת את המחשבון.', { labels: { 'gematria.open': 'מחשבון אותיות' } }), '״מחשבון אותיות״ פותחת את המחשבון.');
});

test('a closed capability is named as closed and never presented as open', () => {
  assert.equal(renderCopy('{here.open} מראה איפה אתם.', { closed: new Set(['here.open']) }), '״כאן״ (בבנייה) מראה איפה אתם.');
});

test('a changed capability marks the step stale until it is reviewed', () => {
  const changed = { ...TARGETS, 'research.save': { ...TARGETS['research.save'], rev: TARGETS['research.save'].rev + 1 } };
  assert.ok(staleRefs(LESSONS, changed).some((s) => s.ref.startsWith('research.save@')));
});
