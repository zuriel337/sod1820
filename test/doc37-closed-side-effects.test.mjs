import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rm } from 'node:fs/promises';

const outputs = [];
async function compiled(entry, reading = true) {
  const outfile = resolve(`.test-closed-side-effects-${outputs.length}-${process.pid}.mjs`); outputs.push(outfile);
  const stub = {
    'supabase.js': `const hit=(...args)=>{globalThis.__closedEffects.push(args);return Promise.resolve({});};export const supabase={from:table=>({insert:body=>hit(table,body)}),rpc:hit};export const getNotificationPrefs=()=>hit('follow-read');export const SUPABASE_URL='https://fixture.invalid';export const SUPABASE_ANON='fixture-anon';`,
    'visitorId.js': `export const getVisitorId=()=>{globalThis.__closedEffects.push(['visitor']);return 'fixture-visitor';};`,
    'identity.js': `export const getSodId=()=> 'fixture-person';export const appContext=()=> 'browser';export const sessionId=()=> 'fixture-session';`,
    'theme.js': 'export const F={heading:"sans-serif",body:"sans-serif"};',
    'palette.js': `export const PALETTES={};export const usePalette=()=>{globalThis.__closedEffects.push(['mounted-follow-controller']);return {};};`,
    'AuthContext.jsx': `export const useAuth=()=>({user:null});`,
    'commandCenter.js': `export const watchToggle=()=>{globalThis.__closedEffects.push(['follow-write']);};`,
    'push.js': `export const PUSH_CONFIGURED=true;export const pushSupported=()=>{globalThis.__closedEffects.push(['push-support']);return true;};export const enablePush=()=>{globalThis.__closedEffects.push(['push']);};`,
    'EmailVerify.jsx': 'export default function Verify(){return null;}',
    'WatchControl2029.jsx': 'export default function Control(){return null;}',
  };
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile,
    external: ['react', 'react/jsx-runtime'], define: { __SOD_2029_BUILD__: String(reading),
      'import.meta.env.VITE_PUBLIC_READING_RELEASE': '"public-reading-20261101"',
      'import.meta.env.VITE_META_PIXEL_ID': '"fixture-meta"', 'import.meta.env.VITE_GOOGLE_ADS_ID': '"AW-fixture"' },
    plugins: [{ name: 'IO-boundaries', setup(b) {
      b.onResolve({ filter: /\/(supabase\.js|visitorId\.js|identity\.js|theme\.js|palette\.js|AuthContext\.jsx|commandCenter\.js|push\.js|EmailVerify\.jsx|WatchControl2029\.jsx)$/ }, args => ({ path: args.path.split('/').at(-1), namespace: 'fixture' }));
      b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => ({ contents: stub[args.path], loader: 'js' }));
    } }] });
  return import(pathToFileURL(outfile));
}
const tracking = await compiled('src/lib/tracking.js');
const events = await compiled('src/lib/events.js');
const marketing = await compiled('src/lib/marketing.js');
const watch = await compiled('src/components/WatchButton.jsx');
const legacy = await compiled('src/lib/tracking.js', false);
after(async () => { await Promise.all(outputs.map(path => rm(path, { force: true }))); delete globalThis.__closedEffects; });

test('closed Follow never mounts its controller, creates identity or reads preferences', () => {
  globalThis.__closedEffects = [];
  const html = renderToStaticMarkup(React.createElement(watch.default, { topic: 'stream:reality', variant: '2029',
    followIO: { read: () => assert.fail('unexpected custom read'), toggle: () => assert.fail('unexpected toggle') } }));
  assert.match(html, /disabled/); assert.match(html, /data-follow-state="unavailable"/);
  assert.ok(!html.includes('aria-pressed="false"'), 'closed is not a measured not-following state');
  assert.deepEqual(globalThis.__closedEffects, []);
});

test('reading profile suppresses both telemetry sinks and sharing credits before attempted IO', () => {
  globalThis.__closedEffects = [];
  globalThis.window = { fbq: () => assert.fail('pixel'), gtag: () => assert.fail('ads') };
  tracking.track('home'); tracking.trackShare('facebook', 'fixture'); tracking.trackWhatsappJoin('home');
  tracking.captureArrivalSource(); tracking.captureAcquisition(); tracking.initAppInstallTracking();
  events.emit('home', 'view');
  assert.deepEqual(globalThis.__closedEffects, []);
});

// ZURIEL, 11.11.2026: the Meta Pixel is enabled on the 2029 public site, so the reading profile no longer suppresses marketing for people (proved with
// a real browser in test/marketing-browser-2029.browser.mjs). A bot (edge verdict or automation) still gets nothing: no script, no fbq call, no event.
test('a bot gets no Pixel script, no fbq call and no marketing event in the reading profile', () => {
  globalThis.__closedEffects = [];
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 HeadlessChrome/124', webdriver: true }, configurable: true });
  try {
    globalThis.window = { fbq: () => assert.fail('pixel'), gtag: () => assert.fail('ads') }; globalThis.document = undefined;
    marketing.initMarketing(); marketing.trackMarketingPageview();
    assert.deepEqual(globalThis.__closedEffects, []);
  } finally { if (original) Object.defineProperty(globalThis, 'navigator', original); else delete globalThis.navigator; }
});

test('reading errors remain locally visible, sanitized and deduplicated with zero telemetry IO', () => {
  globalThis.__closedEffects = []; const listeners = {}, warnings = [], original = console.warn;
  globalThis.window = { location: { pathname: '/post/fixture?token=secret' }, addEventListener: (type, cb) => { listeners[type] = cb; } };
  console.warn = (...args) => warnings.push(args);
  try {
    assert.equal(tracking.initRuntimeErrorCapture(), true);
    for (let i = 0; i < 10; i++) listeners.error({ message: 'error person@example.invalid', filename: 'https://fixture.invalid/page?token=secret', error: new Error('test') });
    assert.equal(warnings.length, 1); assert.ok(!JSON.stringify(warnings).includes('person@example.invalid'));
    assert.ok(!JSON.stringify(warnings).includes('token=secret')); assert.deepEqual(globalThis.__closedEffects, []);
  } finally { console.warn = original; }
});

test('Legacy tracking keeps ONE sink, the canonical emitter; the duplicate visitor_events table sink is retired (tracking.js: "retire only the duplicate sink")', async () => {
  globalThis.__closedEffects = []; globalThis.document = { cookie: 'vb=browser', referrer: '' };
  globalThis.window = { location: { pathname: '/legacy' } };
  globalThis.location = { pathname: '/legacy', search: '', host: 'fixture.invalid' };
  legacy.track('legacy', 'fixture', 'click'); await Promise.resolve();
  assert.ok(globalThis.__closedEffects.some(x => x[0] === 'ingest_event'), 'the canonical emitter still receives the action');
  assert.ok(!globalThis.__closedEffects.some(x => x[0] === 'visitor_events'), 'the retired duplicate table sink is not written');
});
