// A local run may read the live project and never write to it, or start research there, without approval (ZURIEL, 27.12.2026). No request leaves this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), live = 'https://linswmnnkjxvweumprav.supabase.co', local = 'http://127.0.0.1:54321', record = '00000000-0000-4000-8000-000000000000';
// The machine's own fetch (a function named fetch) is replaced before anything else is loaded; whatever reaches it is printed.
const net = `data:text/javascript,${encodeURIComponent(`globalThis.fetch = async function fetch(input, init) { console.log('NETWORK', init?.method || 'GET', String(input?.url || input).split('?')[0]); return new Response('[]', { headers: { 'content-type': 'application/json' } }); };`)}`;
const run = (args, env = {}) => { const { SOD_PRODUCTION_RUN_APPROVED: _a, SOD_A3_MODE: _b, NODE_TEST_CONTEXT: _c, ...clean } = process.env; const out = spawnSync(process.execPath, ['--import', net, ...args], { cwd: root, encoding: 'utf8', timeout: 60000, env: { ...clean, NODE_OPTIONS: '', ...env } }); return { code: out.status, text: out.stdout + out.stderr }; };
const client = body => ['--input-type=module', '-e', `const { supabase, SUPABASE_URL } = await import(${JSON.stringify(pathToFileURL(`${root}src/lib/supabase.js`).href)}); ${body}`];

const ask = calls => client(`for (const [address, method] of ${JSON.stringify(calls)}) await fetch(address, { method }).catch(error => console.log(/^production_door_closed/.test(error.message) ? 'REFUSED' : error.message, method, address));`);
const reads = [[`${live}/rest/v1/posts`, 'GET'], [`${live}/rest/v1/posts`, 'HEAD'], [`${live}/storage/v1/object/public/a.webp`, 'GET']];
const writes = [['/rest/v1/work_log', 'POST'], ['/rest/v1/work_log', 'PATCH'], ['/rest/v1/work_log', 'DELETE'], ['/rest/v1/rpc/anything', 'POST'], ['/rest/v1/rpc/anything', 'GET'], ['/functions/v1/research-run', 'POST'], ['/functions/v1/research-run', 'GET'], ['/storage/v1/object/gallery/a', 'POST'], ['/auth/v1/signup', 'POST']].map(([path, method]) => [live + path, method]);
const elsewhere = [[`${local}/rest/v1/work_log`, 'POST'], ['https://example.invalid/', 'POST']];
const lines = (word, calls) => calls.map(([address, method]) => `${word} ${method} ${address}`);

test('reading is open; a write, a stored procedure and a server action are refused; a local backend is not production', () => {
  assert.deepEqual(run(ask([...reads, ...writes, ...elsewhere])).text.trim().split('\n'), [...lines('NETWORK', reads), ...lines('REFUSED', writes), ...lines('NETWORK', elsewhere)]);
});

test("the machine's own fetch, untouched, is the one that is guarded", () => {
  const out = spawnSync(process.execPath, client("console.log('GUARDED', fetch.productionDoor === true)"), { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '' } });
  assert.match(out.stdout, /GUARDED true/);
});

test("the site's own server functions load the same client and are not touched", () => {
  const server = program => ['--import', `data:text/javascript,${encodeURIComponent(`process.argv[1] = ${JSON.stringify(program)}; Object.defineProperty(process, 'execArgv', { value: [] });`)}`];
  const every = [...reads, ...writes];
  for (const program of ['/var/runtime/index.mjs', '/opt/rust/nodejs.js', '/var/task/___vc/__launcher/__launcher.js']) assert.deepEqual(run([...server(program), ...ask(every)]).text.trim().split('\n'), lines('NETWORK', every), program);
  for (const program of [`${root}scripts/anything.mjs`, `${root}test/anything.browser.mjs`, `${root}src/lib/avatar.test.js`, '/tmp/session/try.mjs']) assert.match(run([...server(program), ...ask(writes.slice(0, 1))]).text, /REFUSED/, program);
});

test('an approval is the id of its journal record, not a word', () => {
  for (const value of ['1', 'true', 'approved']) assert.match(run(ask(writes.slice(0, 1)), { SOD_PRODUCTION_RUN_APPROVED: value }).text, /REFUSED/, value);
  assert.deepEqual(run(ask(writes), { SOD_PRODUCTION_RUN_APPROVED: record }).text.trim().split('\n'), lines('NETWORK', writes));
});

test("the site's own client is behind the door in every local run", () => {
  const all = client(`for (const ask of [() => supabase.functions.invoke('research-run', { body: {} }), () => supabase.rpc('anything'), () => supabase.from('work_log').insert({ a: 1 })]) await Promise.resolve().then(ask).catch(() => {});
    await supabase.from('posts').select('id');`);
  assert.deepEqual(run(all).text.match(/NETWORK .*/g), [`NETWORK GET ${live}/rest/v1/posts`], 'only the reading went out');
  assert.equal(run(all, { SOD_PRODUCTION_RUN_APPROVED: record }).text.match(/NETWORK POST/g)?.length, 3, 'with an approval the same run is what it was');
});

test('a test that answers in place of the network keeps its own answer, put there before the client or after it', () => {
  const before = spawnSync(process.execPath, ['--input-type=module', '-e', `globalThis.fetch = async () => new Response('[]', { headers: { 'content-type': 'application/json' } }); const { supabase } = await import(${JSON.stringify(pathToFileURL(`${root}src/lib/supabase.js`).href)}); const { error } = await supabase.rpc('anything'); console.log('ERROR', error);`], { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '' } });
  assert.match(before.stdout, /ERROR null/);
  assert.match(run(client(`globalThis.fetch = async () => new Response('[]', { headers: { 'content-type': 'application/json' } }); const { error } = await supabase.from('work_log').insert({ a: 1 }); console.log('ERROR', error);`)).text, /ERROR null/);
});

test('the research script that ran by accident has no live default', () => {
  const script = 'scripts/test-a3-client-correlation-live.mjs';
  const plain = run([script]); assert.notEqual(plain.code, 0); assert.match(plain.text, /a3_needs_a_mode/); assert.doesNotMatch(plain.text, /NETWORK/);
  const asked = run([script], { SOD_A3_MODE: 'live' }); assert.notEqual(asked.code, 0); assert.match(asked.text, /production_door_closed/); assert.doesNotMatch(asked.text, /NETWORK/);
});
