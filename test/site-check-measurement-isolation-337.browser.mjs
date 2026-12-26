// Real Chromium, loopback only. A page that records itself in every way the site does (page fetch, keepalive, beacon on leaving, a request made by the
// service worker, an outside meter) is opened twice: the ordinary context proves that the records do arrive, the site-check context that none does.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { access } from 'node:fs/promises';
import { openSiteCheckContext, reportMeasurement } from '../scripts/lib/site-check-context-2029.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const RPC = '/rest/v1/rpc/';
const page = `<!doctype html><title>x</title><h1>content</h1><script type="module">
  const send = (name, extra) => fetch('${RPC}' + name, { method: 'POST', body: '{}', ...extra }).catch(() => {});
  addEventListener('pagehide', () => { navigator.sendBeacon('${RPC}ingest_event?from=leaving', '{}'); send('ingest_event?from=leaving-keepalive', { keepalive: true }); });
  await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise(done => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }));
  await send('track_visit'); await send('ingest_event'); await send('link_identity'); await send('log_search_2029', { keepalive: true });
  navigator.sendBeacon('${RPC}ingest_event?from=beacon', '{}');
  await fetch('/from-worker');
  document.title = (await (await fetch('${RPC}number_reader', { method: 'POST', body: '{}' })).text()) + ' ready';
</script>`;
const worker = `addEventListener('install', () => skipWaiting()); addEventListener('activate', event => event.waitUntil(clients.claim()));
addEventListener('fetch', event => { if (event.request.url.endsWith('/from-worker')) event.respondWith(fetch('${RPC}ingest_event?from=worker', { method: 'POST', body: '{}' }).then(() => new Response('ok'), () => new Response('ok'))); });`;

async function visit(open) {
  const received = [];
  const server = http.createServer((request, response) => {
    if (request.url.startsWith(RPC)) received.push(request.url.slice(RPC.length));
    const [type, body] = request.url === '/' || request.url === '/next' ? ['text/html', page] : request.url === '/sw.js' ? ['text/javascript', worker] : ['text/plain', 'answer'];
    response.writeHead(200, { 'content-type': type }); response.end(body);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const installed = process.env.CHROMIUM_PATH || await access('/opt/pw-browsers/chromium').then(() => '/opt/pw-browsers/chromium', () => undefined);
  const browser = await chromium.launch({ executablePath: installed });
  try {
    const { context, measurement } = await open(browser);
    const tab = await context.newPage();
    for (const path of ['/', '/next']) {
      await tab.goto(`http://127.0.0.1:${server.address().port}${path}`);
      await tab.waitForFunction(() => document.title.endsWith('ready'));
      assert.equal(await tab.title(), 'answer ready', 'a read the page needs is answered');
    }
    await context.close();
    await new Promise(done => setTimeout(done, 500)); // a request sent on leaving would arrive after the close
    return { received, measurement };
  } finally {
    await browser.close();
    server.closeAllConnections();
    await new Promise(done => server.close(done));
  }
}
const records = received => received.filter(name => !name.startsWith('number_reader'));

test('control: in an ordinary context the same page is recorded, by the page, on leaving and by the service worker', async () => {
  const { received } = await visit(async browser => ({ context: await browser.newContext() }));
  for (const name of ['track_visit', 'ingest_event', 'link_identity', 'log_search_2029', 'ingest_event?from=beacon', 'ingest_event?from=leaving', 'ingest_event?from=worker']) assert.ok(received.includes(name), name);
});

test('a site-check visit is recorded nowhere, and the reads of the page still work', async () => {
  const { received, measurement } = await visit(openSiteCheckContext);
  assert.deepEqual(records(received), []);
  assert.equal(received.filter(name => name === 'number_reader').length, 2);
  assert.ok(measurement.blocked >= 10, `stopped ${measurement.blocked}`); // five recording requests on each of the two pages
  assert.equal(measurement.delivered, 0);
  assert.equal(reportMeasurement('visit', measurement), false);
});
