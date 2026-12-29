// A local run may read the live project and never write to it, or start research there, without approval (ZURIEL, 27.12.2026). No request leaves this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LOCAL_ONLY } from './helpers/localNetworkOnly.mjs';
import { exportDigest } from '../scripts/closure-gate-2029.mjs';
import { checkProductionRun, requireProductionRun } from '../scripts/lib/productionApproval.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), live = 'https://linswmnnkjxvweumprav.supabase.co', local = 'http://127.0.0.1:54321', record = '00000000-0000-4000-8000-000000000000';
// The machine's own fetch (a function named fetch) is replaced before anything else is loaded; whatever reaches it is printed.
const net = `data:text/javascript,${encodeURIComponent(`globalThis.fetch = async function fetch(input, init) { console.log('NETWORK', init?.method || 'GET', String(input?.url || input).split('?')[0]); return new Response('[]', { headers: { 'content-type': 'application/json' } }); };`)}`;
const run = (args, env = {}) => { const { SOD_PRODUCTION_RUN_APPROVED: _a, SOD_PRODUCTION_RUN_JOURNAL: _d, SOD_A3_MODE: _b, NODE_TEST_CONTEXT: _c, ...clean } = process.env; const out = spawnSync(process.execPath, ['--import', net, ...args], { cwd: root, encoding: 'utf8', timeout: 60000, env: { ...clean, NODE_OPTIONS: '', ...env } }); return { code: out.status, text: out.stdout + out.stderr }; };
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

// A journal export as the database writes it: the rows, and one last row with their count and digest.
const folder = mkdtempSync(join(root, 'test/.production-door-')); process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
const at = (minutes = 0) => new Date(Date.now() + minutes * 60000).toISOString();
const approval = (change = {}, row = {}) => ({ id: record, task_key: 'T', from_actor: 'CLAUDE', status: 'ZURIEL_APPROVAL_RECORDED', topic: 't', open_threads: '[]', assignment_scope: 's', created_at: at(-60),
  what_we_did: Object.entries({ 'ציטוט': '"מאשר להריץ"', 'סוג': 'ריצה-בייצור', 'תוכנית': 'scripts/tool.mjs', 'פעולות': 'POST /functions/v1/research-run, PATCH /rest/v1/work_log', 'תוקף עד': at(60), ...change }).filter(([, value]) => value !== null).map(([name, value]) => `${name}: ${value}`).join('\n'), ...row });
let written = 0;
const journal = (rows, { age = 0, spoil = body => body } = {}) => {
  const meta = { id: '00000000-0000-4000-8000-000000000001', task_key: '__EXPORT_META__', from_actor: 'GATE', status: 'EXPORT_META', topic: 'focused', created_at: at(-age), what_we_did: `n=${rows.length};digest=${exportDigest(rows)};mode=focused`, open_threads: '[]' };
  const file = join(folder, `journal-${written++}.json`); writeFileSync(file, JSON.stringify([...spoil(structuredClone(rows)), meta])); return file;
};
const ask1 = (rows, options, wanted = {}) => checkProductionRun({ id: record, program: 'scripts/tool.mjs', calls: ['POST /functions/v1/research-run'], journal: journal(rows, options), ...wanted });

test('an approval is a row of the journal: this program, these calls, still in force', () => {
  assert.deepEqual(ask1([approval()]), []);
  assert.deepEqual(ask1([approval({ 'ציטוט': null, 'סוג': null }), approval()]), [], 'the short copy of the same row does not hide the full one');
  const refused = {
    'no such row': ask1([approval({}, { id: '00000000-0000-4000-8000-000000000009' })]),
    'a report, not an approval': ask1([approval({}, { status: 'DECISION_RECORDED' })]),
    'no words of the owner': ask1([approval({ 'ציטוט': null })]),
    'an approval of a merge': ask1([approval({ 'סוג': 'חריגה-דחוף' })]),
    'expired': ask1([approval({ 'תוקף עד': at(-1) })]),
    'no end': ask1([approval({ 'תוקף עד': null })]),
    'longer than 72 hours': ask1([approval({ 'תוקף עד': at(60 * 80) })]),
    'another program': ask1([approval()], {}, { program: 'scripts/other.mjs' }),
    'code typed on the command line': ask1([approval({ 'תוכנית': '' })], {}, { program: '' }),
    'another call': ask1([approval()], {}, { calls: ['POST /functions/v1/research-run', 'DELETE /rest/v1/work_log'] }),
    'a wider word': ask1([approval({ 'פעולות': 'POST /functions/v1' })]),
    'an old export': ask1([approval()], { age: 31 }),
    'a row changed after the export': ask1([approval({ 'תוקף עד': at(-1) })], { spoil: rows => rows.map(row => ({ ...row, what_we_did: approval().what_we_did })) }),
    'a row added after the export': ask1([approval({}, { id: '00000000-0000-4000-8000-000000000009' })], { spoil: rows => [...rows, approval()] }),
    'no export': checkProductionRun({ id: record, program: 'scripts/tool.mjs', calls: [] }),
    'an id alone, in the right shape': checkProductionRun({ id: record, journal: join(folder, 'none.json'), program: 'scripts/tool.mjs', calls: [] }),
  };
  for (const [why, problems] of Object.entries(refused)) assert.ok(problems.length, why);
  const bare = join(folder, 'bare.json'); writeFileSync(bare, JSON.stringify([approval()]));
  assert.ok(checkProductionRun({ id: record, journal: bare, program: 'scripts/tool.mjs', calls: [] }).length, 'a list with no digest from the database');
});

test('the door opens for the approved call of the approved program, and for nothing else', () => {
  const program = join(folder, 'tool.test-run.mjs'), name = `test/${folder.split('/').pop()}/tool.test-run.mjs`;
  writeFileSync(program, `await import(${JSON.stringify(pathToFileURL(`${root}src/lib/supabase.js`).href)}); for (const [address, method] of ${JSON.stringify(writes)}) await fetch(address, { method }).catch(error => console.log(/^production_door_closed/.test(error.message) ? 'REFUSED' : error.message, method, address));`);
  const env = { SOD_PRODUCTION_RUN_APPROVED: record, SOD_PRODUCTION_RUN_JOURNAL: journal([approval({ 'תוכנית': name })]) };
  const allowed = ([address, method]) => ['POST /functions/v1/research-run', 'PATCH /rest/v1/work_log'].includes(`${method} ${address.slice(live.length)}`);
  assert.deepEqual(run([program], env).text.trim().split('\n'), writes.flatMap(call => lines(allowed(call) ? 'NETWORK' : 'REFUSED', [call])));
  assert.deepEqual(run([program], { SOD_PRODUCTION_RUN_APPROVED: record }).text.trim().split('\n'), lines('REFUSED', writes), 'the id alone opens nothing');
  assert.deepEqual(run(ask(writes), env).text.trim().split('\n'), lines('REFUSED', writes), 'code typed on the command line is never an approved program');
});

test('the tools that carry their own key ask the same question; the scheduled run on main goes on', () => {
  const calls = ['PATCH /rest/v1/gallery_images'], main = { GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'zuriel337/sod1820', GITHUB_REF: 'refs/heads/main' };
  requireProductionRun(calls, { env: main });
  for (const env of [{}, { ...main, GITHUB_REF: 'refs/heads/x' }, { ...main, GITHUB_REPOSITORY: 'x/sod1820' }, { SOD_PRODUCTION_RUN_APPROVED: record }]) assert.throws(() => requireProductionRun(calls, { env }), /production_run_not_approved/);
  const keys = { FB_ADMIN_KEY: 'x', ANTHROPIC_API_KEY: 'x', SUPABASE_SERVICE_KEY: 'x', SUPABASE_SERVICE_ROLE_KEY: 'x', GITHUB_ACTIONS: '', SUPABASE_URL: '' };
  const picture = join(folder, 'a.png'); writeFileSync(picture, Buffer.from('89504e470d0a1a0a00', 'hex'));
  for (const args of [['scripts/media-thumbs.mjs'], ['scripts/ocr-gallery.mjs'], ['scripts/agent-upload.mjs', '--file', picture, '--path', 'sod1820/agent/a.png']]) {
    const out = run(args, keys); assert.notEqual(out.code, 0, args[0]); assert.match(out.text, /production_run_not_approved/, args[0]); assert.doesNotMatch(out.text, /NETWORK/, args[0]);
  }
  const ticket = run(['scripts/agent-upload.mjs', '--file', picture, '--path', 'sod1820/agent/a.png', '--ticket', 'one-file'], keys);
  assert.match(ticket.text, /NETWORK POST .*agent-upload/, 'a ticket of the server is an approval of one file');
});

// A page opened by a test runs in a browser of its own, which this door does not see. Such a test closes the network itself: LOCAL_ONLY, one answer for every
// address, an offline fixture, or the reviewed read-only guard. An answer for some addresses only leaves the rest open. The files below do that; the list may only get shorter.
const CLOSED = /\bLOCAL_ONLY\b(?!\s*\})|127\.0\.0\.1:9\b|(?<!if\s*\([^;]{0,120}\)\s*(?:await\s+)?\w{1,20})\.route\(\s*(?:['"`](?:\*\*(?:\/\*)?|https:\/\/\*\*)['"`]|\/\.\*\/|\(?\w*\)?\s*=>|\/\^?https?)|startFixture\(|setOffline|installPublicReadOnlyEgress|\.route\('https:\/\/linswmnnkjxvweumprav\.supabase\.co\/\*\*'|release-visual-egress/g;
// Every browser the file opens needs its own closing: one that is closed, or closed only in one of the runs, says nothing about the others.
const closes = text => (text.match(CLOSED) || []).length >= Math.max(1, (text.match(/\.launch\(/g) || []).length);
test('no new browser test opens a page without closing the network', () => {
  const known = new Set(JSON.parse(readFileSync(join(root, 'test/browser-open-network-337.json'), 'utf8')).files);
  const files = folder => readdirSync(join(root, folder), { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? (entry.name.startsWith('.') ? [] : files(`${folder}/${entry.name}`)) : /\.(mjs|cjs|js|py)$/.test(entry.name) ? [`${folder}/${entry.name}`] : []);
  const open = ['test', 'tests'].flatMap(files).filter(path => { const text = readFileSync(join(root, path), 'utf8'); return /chromium|playwright/.test(text) && /\.launch\(|newContext|new_context|newPage|new_page|\btest\b[^}]*\}\s*=\s*require\(['"]@playwright\/test|import \{[^}]*\btest\b[^}]*\} from ['"]@playwright\/test/.test(text) && !closes(text); });
  assert.deepEqual(open.filter(path => !known.has(path)), [], 'a new browser test closes the network');
  assert.deepEqual([...known].filter(path => !open.includes(path)), [], 'a file that was closed leaves the list');
});
test('a file is closed only when each browser it opens is', () => {
  const [open, shut] = ["await pw.chromium.launch({ headless: true });", "await page.route('**/*', route => route.abort());"];
  assert.equal(closes(open + shut), true); assert.equal(closes(open.replace('{', '{ ...LOCAL_ONLY,')), true);
  assert.equal(closes(`import { LOCAL_ONLY } from './helpers/localNetworkOnly.mjs'; ${open}`), false, 'the import alone closes nothing');
  assert.equal(closes(`${open} if (telemetry) ${shut}`), false, 'closed in one of the runs');
  assert.equal(closes(open + shut + open), false, 'a second browser, open');
});
test('a closed browser still opens the pages of this computer, in the older Playwright that CI installs too', () => {
  assert.equal(LOCAL_ONLY.proxy.server, 'http://127.0.0.1:9');
  assert.deepEqual(LOCAL_ONLY.proxy.bypass.split(','), ['<-loopback>', 'localhost', '127.0.0.1'], 'without "<-loopback>" first, Playwright 1.55 sends local pages to the dead door');
});

test("the site's own client is behind the door in every local run", () => {
  const all = client(`for (const ask of [() => supabase.functions.invoke('research-run', { body: {} }), () => supabase.rpc('anything'), () => supabase.from('work_log').insert({ a: 1 })]) await Promise.resolve().then(ask).catch(() => {});
    await supabase.from('posts').select('id');`);
  assert.deepEqual(run(all).text.match(/NETWORK .*/g), [`NETWORK GET ${live}/rest/v1/posts`], 'only the reading went out');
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
