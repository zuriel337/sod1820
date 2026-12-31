// The account check itself, proven in the BUILT public artifact before it may open the live site (ZURIEL 27.12.2026, foundation 7).
// scripts/check-account-2029.mjs runs exactly as it will on GitHub: the real page, service worker and Supabase client. Only the server is an
// in-memory double, and no outside host resolves, so nothing here can reach production. Each fault is one the check must catch in red.
// Playwright 1.64.1, the version the live check runs with: 1.55 does not show the requests of the site's worker to the door.
// Build first, as production does: VITE_ROYAL_FOUNDATION_PREVIEW=true VITE_ELS_UNIFIED_WORKSPACE=true node scripts/build-public-reading-production.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test, { describe } from 'node:test';
import { runAccountAcceptance } from '../scripts/check-account-2029.mjs';
import { accountDoor, SAVED_FINDING, SAVED_POST } from '../scripts/lib/account-acceptance-context-2029.mjs';
import { METHODS } from '../src/lib/gematria.js';
import { applyResearchOps, emptyResearchState } from '../src/lib/research/researchSyncState.js';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { bridge } from './helpers/elsLetterBridge.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const TOOL = readFileSync(new URL('../public-reading-deploy/dist/tzofen.html', import.meta.url), 'utf8');
const PASSWORD = 'fixture-password', EMAIL = 'check@acceptance.sod1820.invalid', PATH_ID = '30000000-0000-4000-8000-000000000001';
const POST = { id: 631, wp_id: null, slug: SAVED_POST, source: 'ai', link: null, title: 'פוסט לבדיקה', excerpt: 'פוסט לבדיקה', author: 'SOD1820', date: '2026-11-16T20:00:00+00:00',
  modified: '2026-11-16T20:05:00+00:00', tags: [], categories: ['רמזים'], image_url: null, content: '<p>פסקה ראשונה של הפוסט.</p><p>פסקה שנייה של הפוסט.</p>' };
const callerOf = headers => { try { return JSON.parse(Buffer.from(headers.authorization.split('.')[1], 'base64url')).sub || null; } catch { return null; } };

// One life of the server. `fault` breaks one promise of the site.
async function world(fault = '', latency = 0) {
  const server = { display: {}, displays: [], research: emptyResearchState(), revision: 0, paths: [], appends: 0, unexpected: [], role: fault === 'admin' ? 'admin' : 'user' };
  let account;
  const snapshot = () => ({ ...server.research, revision: server.revision });
  const refused = { status: 401, body: { code: '42501', message: 'authentication required' } };
  const supabase = ({ url, method, headers, body }) => {
    const uid = callerOf(headers), at = url.pathname, rpc = at.split('/rest/v1/rpc/')[1], mine = uid === account?.id;
    const input = () => JSON.parse(body || '{}');
    if (at === '/functions/v1/els-search-bridge') {
      const asked = input();
      return asked.op === 'page' && !uid ? { status: 403, body: { error: 'registered_account_required' } } : { body: { result: bridge(asked), trace_id: 'local' } };
    }
    if (at === '/rest/v1/site_flags') return { body: [{ key: 'lock_journeys', enabled: true }, { key: 'lock_life_journey', enabled: true }, { key: 'lock_heichal', enabled: fault === 'hall-closed' }] };
    if (at === '/rest/v1/posts') return { body: /slug|id=/.test(url.search) && !/order=/.test(url.search) ? [POST] : [] };
    if (at === '/rest/v1/users') return { body: mine ? [{ id: account.id, role: server.role, username: 'check', display_name: 'חשבון בדיקה', tier: 'free', is_researcher: false, community_moderator: false }] : [] };
    if (at === '/rest/v1/profiles') { const row = { display: server.display }; return { body: headers.accept?.includes('vnd.pgrst.object') ? (mine ? row : null) : mine ? [row] : [] }; }
    if (rpc === 'set_my_display_v1') {
      if (!mine) return refused;
      const next = { ...server.display, ...input().p_display };
      server.displays.push(input().p_display);
      if (fault !== 'lost-display') server.display = next;
      return { body: next };
    }
    // The calculator offers "save" only for a value the server has confirmed.
    if (rpc === 'fn_method_profile') return { body: METHODS.map(method => ({ method_key: method.key, display_label: method.label || method.key, category: 'base', lifecycle_active: true, required_entitlement: 'public',
      atomic_or_composite: 'atomic', computed_value: method.fn(input().p_phrase), ...(fault === 'no-version' ? {} : { definition_version: 1 }) })) };
    if (rpc === 'rd_is_admin') return { body: mine && server.role === 'admin' };
    if (rpc === 'community_admin_reports') return fault === 'open-management' ? { body: [] } : { status: 400, body: { code: 'P0001', message: 'not authorized' } };
    // The fault: the pages (they name a browser) get the saved rows without what names a finding, so only the exact spelling is known.
    const nameless = rows => rows.map(row => ({ ...row, metadata: { ...row.metadata, findingId: undefined, methodVersion: undefined } }));
    if (rpc === 'research_state_snapshot_v1') return mine || fault === 'open-research' ? { body: fault === 'spelling' && headers['user-agent'] ? { ...snapshot(), saved: nameless(server.research.saved) } : snapshot() } : refused;
    if (rpc === 'research_state_apply_ops_v1') {
      if (!mine) return refused;
      const { p_ops, p_batch_id } = input();
      // The fault: the site is told "saved" and the server kept nothing.
      if (fault !== 'lost-save' && !(fault === 'lost-finding' && body.includes(SAVED_FINDING.expression))) server.research = applyResearchOps(server.research, p_ops);
      server.revision++;
      return { body: { ok: true, batch_id: p_batch_id, applied_revision: server.revision, snapshot: snapshot() } };
    }
    if (rpc === 'fn_research_path_append_v1') {
      if (!mine) return refused;
      const p = input();
      server.appends++;
      const saved = { ok: true, path_id: PATH_ID, revision_id: '40000000-0000-4000-8000-000000000001', revision_no: 1, created_at: new Date().toISOString(), governance_status: 'candidate',
        access_scope: fault === 'public-journey' ? 'public' : 'private', steps: p.p_steps, provenance: p.p_provenance, representation: p.p_representation, identity_metadata: p.p_identity_metadata };
      if (fault === 'lost-place') saved.representation = { ...p.p_representation, href: '/number/26' };
      server.paths = [saved];
      return { body: saved };
    }
    if (rpc === 'fn_research_path_resume_v1') return mine ? { body: server.paths[0] ?? { ok: false, error: 'not_found' } } : refused;
    if (rpc === 'fn_research_path_list_v1') return mine ? { body: { ok: true, limit: 5, offset: 0, total: server.paths.length, items: server.paths.map(path => ({ path_id: path.path_id, revision_no: 1, station_count: 1,
      life_journey: false, slug: path.access_scope === 'public' ? 'open-to-all' : null, state: path.access_scope === 'public' ? 'address' : 'private' })) } } : refused;
    if (method !== 'GET' && !at.startsWith('/auth/') && accountDoor(url.href, method, body, { newJourney: true }) === null) server.unexpected.push(`${method} ${at}`);
    return null;
  };
  // On a slow line the page itself is on its way for longer than an answer to the page before it.
  const documentFor = async ({ path }) => { if (path === '/tzofen.html') return TOOL; if (latency) await new Promise(done => setTimeout(done, latency * 4)); return null; };
  const fixture = await startFixture({ documentFor, supabase, latency });
  account = fixture.auth.newUser(fault === 'person' ? 'someone@example.com' : EMAIL, true, PASSWORD);
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH, args: fixture.chromiumArgs, env: fixture.browserEnv });
  return {
    server, account,
    async check(options) {
      const lines = [];
      // The double answers a direct question exactly as it answers the pages.
      const send = async (address, { method, headers, body }) => {
        const reply = supabase({ url: new URL(address), method, headers: { ...headers, authorization: headers.Authorization }, body }) ?? { status: 401, body: { message: 'permission denied' } };
        return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 });
      };
      const passed = await runAccountAcceptance({ browser, devices, account: { email: account.email, password: PASSWORD }, contextOptions: { ignoreHTTPSErrors: true, reducedMotion: 'reduce' }, print: line => lines.push(line), send, ...options });
      if (process.env.ACCOUNT_CHECK_VERBOSE) console.log(lines.join('\n'));
      return { passed, lines, failed: lines.filter(line => line.startsWith('FAIL')) };
    },
    async close() { await browser.close(); await fixture.close(); },
  };
}

const run = async (t, fault, latency) => { const opened = await world(fault, latency); t.after(() => opened.close()); return opened; };

test('the healthy site passes, a second release leaves the same single save and single journey', { timeout: 240_000 }, async t => {
  const { server, check, account } = await run(t);
  const first = await check();
  assert.deepEqual(first.failed, []);
  assert.equal(first.passed, true);
  assert.equal(server.appends, 1);
  const second = await check({ source: '0'.repeat(40) });
  assert.equal(second.failed.length, 1, second.failed.join('\n'));
  assert.match(second.failed[0], /released version/, 'another version than the released one is said, and nothing else is red');
  assert.equal(server.appends, 1, 'a later run never adds a journey');
  assert.equal(server.research.saved.length, 2, 'one post and one finding');
  assert.deepEqual(server.displays, [{ theme: 'parchment' }, { theme: 'light' }], 'one display choice in a release, and not the same one twice');
  assert.deepEqual(server.unexpected, [], 'only the named writes reached the server');
  const printed = [...first.lines, ...second.lines].join('\n');
  for (const secret of [account.email, PASSWORD, account.id]) assert.ok(!printed.includes(secret), 'the report names no account');
});

// The live run of 28.12.2026 failed twice here: the check typed and opened before the account was read. Instant answers hid it.
test('a slow line passes the same check: late answers, and pages later still', { timeout: 240_000 }, async t => {
  const { check } = await run(t, '', 400);
  assert.deepEqual((await check()).failed, []);
});

// Each fault: the line that must be red. A check that cannot fail is not a check.
const FAULTS = [
  ['admin', /ordinary member/],
  ['lost-save', /saved post is confirmed/],
  ['lost-finding', /finding of the calculator/],
  ['lost-display', /display choice is confirmed/],
  ['no-version', /finding of the calculator/],
  ['hall-closed', /know the saved finding.*the Hall/],
  ['spelling', /vowel points.*the calculator/],
  ['public-journey', /one private journey/],
  ['lost-place', /same place/],
  ['open-management', /management centre/],
  ['open-research', /guest reads none/],
];
describe('faults', { concurrency: 3 }, () => {
  for (const [fault, line] of FAULTS) test(`caught in red: ${fault}`, { timeout: 120_000 }, async t => {
    const { server, check } = await run(t, fault);
    const { passed, failed } = await check({ timeout: 12_000 });
    assert.equal(passed, false);
    assert.match(failed.join('\n'), line);
    if (fault === 'admin') assert.equal(server.revision + server.appends, 0, 'nothing was written');
  });
});

test('a person\'s address is refused before a page is opened', { timeout: 60_000 }, async t => {
  const { check, server } = await run(t, 'person');
  await assert.rejects(check(), /not the acceptance account/);
  assert.equal(server.revision, 0);
});

test('the door: named calls only', () => {
  const data = 'https://linswmnnkjxvweumprav.supabase.co';
  const rpc = (name, body, state) => accountDoor(`${data}/rest/v1/rpc/${name}`, 'POST', JSON.stringify(body ?? {}), state);
  const save = { kind: 'item_upsert', bucket: 'library', entity: { type: 'post', id: SAVED_POST } };
  assert.equal(rpc('research_state_apply_ops_v1', { p_ops: [save, { kind: 'history_add' }] }), 'own research');
  const finding = { kind: 'item_upsert', bucket: 'library', entity: { type: 'phrase', ref: SAVED_FINDING.expression, link: `/gematria?${new URLSearchParams({ q: SAVED_FINDING.expression, m: SAVED_FINDING.method })}` } };
  assert.equal(rpc('research_state_apply_ops_v1', { p_ops: [finding] }), 'own research');
  assert.equal(rpc('fn_research_path_append_v1', { p_path_id: null, p_steps: [{}] }, { newJourney: true }), 'first journey');
  assert.equal(rpc('set_my_display_v1', { p_display: { theme: 'light' } }), 'own display');
  assert.equal(rpc('fn_number_lookup'), '');
  assert.equal(accountDoor(`${data}/rest/v1/posts`, 'GET'), '');
  const stopped = [
    rpc('research_state_apply_ops_v1', { p_ops: [{ ...save, entity: { type: 'post', id: 'another' } }] }), rpc('research_state_apply_ops_v1', { p_ops: [save, { kind: 'item_remove' }] }),
    rpc('research_state_apply_ops_v1', { p_ops: [{ ...finding, entity: { ...finding.entity, ref: 'מילה אחרת' } }] }), rpc('research_state_apply_ops_v1', { p_ops: [{ ...finding, bucket: 'pinned' }] }),
    rpc('set_my_display_v1', { p_display: { theme: 'light', crown: 1 } }), rpc('set_my_display_v1', { p_display: { theme: 'other' } }), rpc('set_my_display_v1', { p_display: {} }),
    rpc('research_state_apply_ops_v1', { p_ops: [] }), rpc('fn_research_path_append_v1', { p_path_id: null, p_steps: [{}] }), rpc('fn_research_path_append_v1', { p_path_id: PATH_ID, p_steps: [{}] }, { newJourney: true }),
    rpc('fn_research_path_publish_v1'), rpc('add_contribution'), rpc('dm_send'), rpc('save_els_matrix'), rpc('claim_daily_credit'), rpc('a_new_function'),
    accountDoor(`${data}/rest/v1/community_messages`, 'POST'), accountDoor(`${data}/rest/v1/users`, 'PATCH'), accountDoor(`${data}/functions/v1/ai-analyze`, 'POST'),
    accountDoor(`${data}/storage/v1/object/a`, 'POST'), accountDoor(`${data}/auth/v1/signup`, 'POST'), accountDoor(`${data}/auth/v1/user`, 'PUT'), accountDoor('https://example.com/', 'POST'),
  ];
  assert.deepEqual(stopped, stopped.map(() => null));
});
