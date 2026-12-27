// A cipher that comes back exactly: search → save → refresh → reopen → link, in the BUILT public artifact with the real ELS engine.
// The page, the service worker, the Supabase client and the engine are the real ones. Only the server is a local in-memory double
// (accounts, saved rows with their read rule, and an occurrence oracle that reads the canonical letters). The browser resolves no
// outside host, so nothing can reach Supabase or the live site.
// Build first: VITE_ELS_UNIFIED_WORKSPACE=true node scripts/build-public-reading-production.mjs
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ELS_GOLDEN_CORPUS_ID } from './fixtures/els-runtime-goldens.mjs';
import { startFixture } from './helpers/authBrowserFixture.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const file = name => readFileSync(fileURLToPath(new URL(`../${name}`, import.meta.url)), 'utf8');
const ORIGIN = 'https://sod1820.co.il';
const AUTH_URL = 'https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password';
const LETTERS = file('tools/els/data/tk-letters.txt').trim();
const TORAH = 304805;
const PASSWORD = 'fixture-password';
const EVIDENCE = process.env.CIPHER_EVIDENCE_DIR;
if (EVIDENCE) mkdirSync(EVIDENCE, { recursive: true });

const FINAL = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const plain = text => text.replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, letter => FINAL[letter]);
const positionsOf = ({ skip, dir, start }, length) => Array.from({ length }, (_, k) => start + dir * skip * k);
const isReal = (term, hit) => positionsOf(hit, term.length).every((p, k) => p >= 0 && p < TORAH && LETTERS[p] === term[k]);

// The answers of els-search-bridge, computed from the letters. `budget` = skips one call may scan (the server's work budget).
function bridge(body, budget = Infinity) {
  const term = plain(body.term), corpus_id = ELS_GOLDEN_CORPUS_ID;
  if (body.scope !== 'torah') throw new Error(`fixture covers the Torah only, got ${body.scope}`);
  if (body.op === 'verify') {
    const ok = isReal(term, body);
    return { contract: 'els_occurrence_replay_v1', status: ok ? 'OK' : 'REPLAY_MISMATCH', verification_state: ok ? 'MATCH' : 'MISMATCH', corpus_id,
      occurrence: ok ? { skip: body.skip, dir: body.dir, start: body.start, positions: positionsOf(body, term.length), coordinate_convention: 'zero_based_character_index' } : null };
  }
  if (body.op === 'verify_batch') return body.corpus_id === corpus_id
    ? { status: 'OK', corpus_id, verified: body.candidates.filter(hit => isReal(term, hit)) } : { status: 'CORPUS_MISMATCH' };
  if (body.op !== 'page') throw new Error(`unexpected bridge call ${body.op}`);
  const hits = [];
  let stop = null, through = body.skip_min - 1, scanned = 0;
  for (let skip = body.after_skip ?? body.skip_min; skip <= body.skip_max && !stop; skip++) {
    if (skip === body.after_skip && body.after_start >= TORAH - 1) continue;
    if (scanned++ >= budget) { stop = 'work_budget'; break; }
    for (let start = LETTERS.indexOf(term[0]); start >= 0 && start < TORAH && !stop; start = LETTERS.indexOf(term[0], start + 1)) {
      for (const dir of [1, -1]) {
        if (skip === body.after_skip && (start < body.after_start || (start === body.after_start && dir >= body.after_dir))) continue;
        if (LETTERS[start + dir * skip] !== term[1] || !isReal(term, { skip, dir, start })) continue;
        if (hits.length === body.page_size) { stop = 'page_full'; break; }
        const positions = positionsOf({ skip, dir, start }, term.length);
        hits.push({ occurrence_id: `els:${corpus_id}:${term}:${skip}:${dir}:${start}`, skip, dir, start, end: positions.at(-1), positions });
      }
    }
    if (!stop) through = skip;
  }
  const last = hits.at(-1);
  const after = stop === 'page_full' ? { skip: last.skip, start: last.start, dir: last.dir } : { skip: through, start: TORAH - 1, dir: -1 };
  return { contract: 'els_search_page_v1', status: !hits.length && body.after_skip == null && !stop ? 'EXECUTED_EMPTY' : 'OK', scope: 'torah', corpus_id,
    input: { raw: body.term, normalized: term, length: term.length }, hits,
    completion: { executed: true, returned_hits: hits.length, has_more: !!stop, truncated: !!stop, stop_reason: stop || 'range_complete',
      continuation: stop ? { kind: 'els_keyset_v1', after } : null } };
}

const callerOf = headers => {
  try { return JSON.parse(Buffer.from(headers.authorization.split('.')[1], 'base64url')).sub || null; } catch { return null; }
};

async function openWorld() {
  // server: what the double was asked; rows: the saved ciphers; budget / down: how the search server behaves right now.
  const server = { asked: [], rows: [], saves: [], uploads: [], users: [], budget: Infinity, down: false };
  const tool = file('public-reading-deploy/dist/tzofen.html');
  const supabase = ({ url, method, headers, body }) => {
    const uid = callerOf(headers), query = url.searchParams, at = url.pathname;
    if (at === '/functions/v1/els-search-bridge') {
      if (server.down) return { status: 503, body: { error: 'backend_error' } };
      // As the real server: a page of results is a search and needs a registered account; opening an occurrence does not.
      const { op } = JSON.parse(body);
      server.asked.push(`${uid ? 'member' : 'guest'}:${op}`);
      if (op === 'page' && !uid) return { status: 403, body: { error: 'registered_account_required' } };
      return { body: { result: bridge(JSON.parse(body), server.budget), trace_id: 'local' } };
    }
    if (at.startsWith('/storage/v1/object/') && method !== 'GET') { server.uploads.push(at); return { body: { Key: 'fixture' } }; }
    if (at === '/rest/v1/users') return { body: server.users.filter(row => !query.get('id') || query.get('id') === `eq.${row.id}`) };
    if (at === '/rest/v1/rpc/save_els_matrix') {
      const p = JSON.parse(body);
      if (!uid) return { status: 401, body: { message: 'must be logged in' } };
      server.saves.push(p);
      const n = server.rows.length + 1, id = `20000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
      const listed = p.p_public && !!p.p_library_consent;
      server.rows.push({ id, slug: `fixture-${n}`, owner_user_id: uid, author_name: 'בודק', source: 'community', created_at: new Date().toISOString(),
        search_term: p.p_term, scope: p.p_scope, skip_distance: p.p_skip, direction: p.p_direction, start_index: p.p_start_index, corpus_id: ELS_GOLDEN_CORPUS_ID,
        title: p.p_title, description: p.p_note, positions: p.p_positions, engine_detail: p.p_engine_detail, image_url: p.p_image_url,
        status: listed ? 'published' : 'draft', visibility: p.p_public ? 'public' : 'private', self_published: !!p.p_public });
      return { body: JSON.stringify(id) };
    }
    if (at === '/rest/v1/els_records' && method === 'GET') {
      // The read rule: a private row answers its owner only.
      let rows = server.rows.filter(row => row.visibility === 'public' || (uid && row.owner_user_id === uid));
      for (const key of ['id', 'slug', 'owner_user_id', 'status', 'visibility']) {
        const want = query.get(key);
        if (want?.startsWith('eq.')) rows = rows.filter(row => String(row[key]) === want.slice(3));
      }
      const aliases = [...(query.get('select') || '').matchAll(/(\w+):positions->(?:(\w+)->)?>?(\w+)/g)];
      rows = rows.map(row => ({ ...row, ...Object.fromEntries(aliases.map(([, name, parent, key]) =>
        [name, (parent ? row.positions?.[parent] : row.positions)?.[key] ?? null])) }));
      return { body: /pgrst\.object/.test(headers.accept || '') ? rows[0] ?? null : rows };
    }
    return null;
  };
  const fixture = await startFixture({ documentFor: request => (request.path === '/tzofen.html' ? tool : null), supabase });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH,
    args: fixture.chromiumArgs, env: fixture.browserEnv });
  return {
    server, errors: [],
    member(name) {
      const user = fixture.auth.newUser(`${name}@example.invalid`, true, PASSWORD);
      server.users.push({ id: user.id, role: 'user', username: name, display_name: 'בודק', tier: 'member' });
      return user;
    },
    // Every call is a clean browser profile: another device, not another tab.
    async open(width, user = null) {
      const phone = width < 700;
      const context = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone,
        ignoreHTTPSErrors: true, locale: 'he-IL', reducedMotion: 'reduce' });
      await context.addInitScript(() => {
        try { localStorage.setItem('tzofen_onboarded_v1', '1'); } catch { /* storage may be closed in a frame */ }
        if (window !== top) return;
        addEventListener('message', ({ data }) => { if (data?.source === 'tzofen' && data.type === 'state') window.__engine = data; });
      });
      if (user) {
        const reply = await fixture.auth.handle(new Request(AUTH_URL, { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email: user.email, password: PASSWORD }) }));
        await context.addInitScript(session => {
          const key = 'sb-linswmnnkjxvweumprav-auth-token';
          if (window === top && !localStorage.getItem(key)) localStorage.setItem(key, session);
        }, JSON.stringify(await reply.json()));
      }
      const page = await context.newPage();
      page.setDefaultTimeout(25_000);
      page.on('pageerror', error => this.errors.push(`${width}: ${error.message}`));
      return page;
    },
    async close() { await browser.close(); await fixture.close(); },
  };
}

const button = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
const go = (page, to) => page.goto(new URL(to, ORIGIN).href, { waitUntil: 'domcontentloaded' });
const results = page => page.getByLabel('רשימת תוצאות החיפוש', { exact: true });
const shot = (page, name) => EVIDENCE && page.screenshot({ path: path.join(EVIDENCE, `${name}.png`) });

async function search(page, term) {
  const box = page.locator('#els29-query').getByRole('textbox', { name: 'מילה או ביטוי' });
  await box.fill(term);
  await box.press('Enter');
}
const engineIs = (page, status, term) => page.waitForFunction(
  ([wanted, text]) => window.__engine?.status === wanted && window.__engine.term === text, [status, plain(term)]);

// What a reader sees and what the engine holds: identity, axis, window, view, findings, and every marked letter on the screen.
async function snapshot(page) {
  const seen = await page.evaluate(() => {
    const s = window.__engine;
    const marked = name => [...document.querySelectorAll(`.els29-native-stage .els29-native-cell.${name}`)].map(cell => [Number(cell.dataset.elsIndex), cell.textContent.trim()]);
    return {
      identity: { term: s.term, scope: s.scope, axis: s.axis, verified: s.verification.state },
      geometry: s.geometry, searchWindow: s.searchWindow,
      view: Object.fromEntries(['zoom', 'fit', 'heat', 'niqqud', 'showN', 'findingRadius', 'hideMain'].map(key => [key, s.ui[key]])),
      findings: s.findings.map(f => ({ term: f.t, color: f.color, shown: f.hits.filter(hit => hit.shown).map(hit => [hit.hitId, hit.verified]) })),
      letters: { axis: marked('is-axis'), finding: marked('is-finding') },
      rows: document.querySelectorAll('.els29-native-stage .els29-native-matrix-row').length,
    };
  });
  return seen;
}
// The drawn axis is checked against the letters themselves, not against the engine's own word for it.
function assertDrawnAxis(seen, term, hit) {
  const want = positionsOf(hit, term.length);
  assert.ok(isReal(term, hit), 'the occurrence exists in the canonical letters');
  assert.deepEqual(seen.letters.axis.map(([index]) => index).sort((a, b) => a - b), [...want].sort((a, b) => a - b), 'every axis letter is marked in its place');
  const drawn = new Map(seen.letters.axis);
  assert.equal(want.map(index => drawn.get(index)).join(''), term, 'and the marked letters spell the term');
}
const hitOf = seen => ({ skip: seen.identity.axis.skip, dir: seen.identity.axis.direction === 'back' ? -1 : 1, start: seen.identity.axis.start });

// Reopened: the engine holds this very occurrence and its finding is verified again.
async function reopened(page, want) {
  await page.waitForFunction(id => window.__engine?.status === 'ok' && window.__engine.axis?.occurrence_id === id && window.__engine.verification?.state === 'MATCH',
    want.identity.axis.occurrence_id);
  await page.waitForFunction(count => window.__engine.findings.length === count && window.__engine.findings.every(f => f.hits.some(hit => hit.shown && hit.verified)), want.findings.length);
  await page.waitForFunction(count => document.querySelectorAll('.els29-native-stage .els29-native-cell.is-finding').length === count, want.letters.finding.length);
  return snapshot(page);
}

// Every axis letter lies inside the scrolling matrix window, so the reader does not have to look for the cipher in it.
const axisInView = page => page.waitForFunction(() => {
  const cells = [...document.querySelectorAll('.els29-native-stage .els29-native-cell.is-axis')];
  const box = document.querySelector('.els29-native-stage .els29-native-matrix-scroll')?.getBoundingClientRect();
  return cells.length > 0 && cells.every(cell => {
    const at = cell.getBoundingClientRect();
    return at.top >= box.top - 1 && at.bottom <= box.bottom + 1;
  });
}, null, { timeout: 5000 });

async function noMatrix(page) {
  assert.equal(await page.locator('.els29-native-stage .els29-native-cell.is-axis').count(), 0, 'no axis is drawn');
  assert.notEqual(await page.evaluate(() => window.__engine?.verification?.state), 'MATCH');
}

// Builds a matrix the way a member does: search, choose an occurrence, add a finding, widen the window, zoom.
async function buildMatrix(page, { term, ordinal, finding }) {
  await go(page, '/code');
  await search(page, term);
  await engineIs(page, 'ok', term);
  const item = await page.evaluate(index => window.__engine.search.occurrences.items[index - 1], ordinal);
  await button(page, `פתח מופע ${ordinal}`).click();
  await page.waitForFunction(id => window.__engine.axis.hitId === id, item.hitId);
  if (finding) {
    await button(page, 'סריקה במטריצה').click();
    await page.getByRole('textbox', { name: 'חיפוש משני במטריצה', exact: true }).fill(finding);
    await button(page, 'חפש במטריצה').click();
    await page.waitForFunction(text => window.__engine.findings.some(f => f.t === text && f.hits.some(hit => hit.shown && hit.verified)), finding);
  }
  const close = button(page, 'סגור כלי מטריצה');
  if (await close.count()) await close.click();
  await button(page, 'הגדל מטריצה').click();
  await page.waitForFunction(() => window.__engine.ui.zoom > 1);
  return item;
}

async function save(page, { note, publish = false }) {
  await button(page, 'שמור ופרסם את הצופן').click();
  const panel = page.locator('.els29-native-save');
  await panel.getByRole('textbox', { name: 'מה רואים בצופן?', exact: true }).fill(note);
  const consent = panel.getByRole('checkbox', { name: 'פרסם בספרייה המרכזית (פתוח לכולם)' });
  assert.equal(await consent.isChecked(), false, 'publishing is never the default');
  if (publish) await consent.check();
  await panel.getByRole('button', { name: publish ? 'שמור ופרסם' : 'שמירת צופן', exact: true }).click();
  const receipt = page.locator('.els29-native-save-result');
  await receipt.filter({ hasText: publish ? 'הצופן נשמר ופורסם בספריית האתר.' : 'הצופן נשמר כפרטי.' }).waitFor();
  return receipt.getByRole('link', { name: 'פתח את הצופן השמור' }).getAttribute('href');
}

for (const width of [390, 1440]) {
  test(`cipher comes back exactly at ${width}px`, { timeout: 240_000 }, async t => {
    const world = await openWorld();
    const { server } = world;
    t.after(() => world.close());
    const owner = world.member('owner'), other = world.member('other');

    await t.test('a found occurrence, an empty search, a partial scan and a failed one each say what they are', async () => {
      const page = await world.open(width, owner);
      await go(page, '/code');

      await search(page, 'תורהקדשה');
      await engineIs(page, 'ok', 'תורהקדשה');
      await results(page).getByText('1 מופעים מאומתים').waitFor();
      const found = await snapshot(page);
      assert.deepEqual(hitOf(found), { skip: 10065, dir: 1, start: 50890 });
      assertDrawnAxis(found, 'תורהקדשה', hitOf(found));
      assert.match(await results(page).innerText(), /הסתיים ללא עצירה בתקרת התוצאות/);

      await search(page, 'אליהו');
      await engineIs(page, 'ok', 'אליהו');
      await results(page).getByText(/^הסריקה מוגבלת;.*ולא כל המופעים האפשריים\.$/).waitFor();
      await results(page).getByText(/הדילוגים שמעבר לכך עדיין חלקיים/).waitFor();

      const absent = 'זזזזזגגגגג';
      await search(page, absent);
      await engineIs(page, 'empty', absent);
      await results(page).getByText(/^לא נמצאו מופעים מאומתים בסריקה הזאת\./).waitFor();
      await page.getByText(/זה אינו קובע שהמונח לא קיים/).waitFor();
      await noMatrix(page);

      server.down = true;
      await search(page, 'בראשית');
      await results(page).getByText(/^החיפוש או האימות לא הושלמו/).waitFor();
      assert.doesNotMatch(await results(page).innerText(), /לא נמצאו/, 'a failure is never shown as "nothing found"');
      await noMatrix(page);
      server.down = false;

      // The bounded range search: ירושלים has one occurrence in skips 2–100, at 71. The server may stop before reaching it.
      await page.locator('#els29-query summary').filter({ hasText: 'אפשרויות חיפוש' }).click();
      await button(page, 'חיפוש מתקדם').click();
      const range = page.locator('[data-els-registered-advanced="v1"]');
      const more = range.getByRole('button', { name: 'בדוק את הדף הבא' });
      const inRange = async (max, budget) => {
        server.budget = budget;
        await range.getByLabel('המילה לחיפוש').fill('ירושלים');
        await range.getByLabel('מדילוג').fill('2');
        await range.getByLabel('עד דילוג').fill(String(max));
        await range.getByRole('button', { name: 'חפש בטווח' }).click();
      };
      const nothing = range.getByText(/^לא נמצאו מופעים בטווח שנבדק/);
      const partial = range.getByText(/^הסריקה חלקית; תוצאות נוספות עשויות להימצא/);

      await inRange(100, 40);
      await range.getByText('לא נמצאו מופעים בדף הראשון; חלק מהטווח טרם נבדק.').waitFor();
      await partial.waitFor();
      assert.equal(await nothing.count(), 0, 'a partial scan is not a "nothing found"');
      await shot(page, `partial-${width}`);
      await more.click();
      const hit = range.getByRole('button', { name: /^דילוג 71 · מיקום 19798/ });
      await hit.waitFor();
      await partial.waitFor();
      await more.click();
      await more.waitFor({ state: 'detached' });
      assert.equal(await partial.count(), 0);
      assert.equal(await nothing.count(), 0, 'the found occurrence still stands when the last page is empty');

      await inRange(50, 40);
      await partial.waitFor();
      await more.click();
      await nothing.waitFor();
      assert.equal(await more.count(), 0);
      assert.equal(await partial.count(), 0, 'only a finished range says that nothing was found');

      await inRange(100, Infinity);
      await hit.click();
      await page.waitForFunction(() => window.__engine?.axis?.hitId === '71_1_19798' && window.__engine.verification.state === 'MATCH');
      await page.waitForFunction(() => document.querySelectorAll('.els29-native-stage .is-axis').length === 7);
      assertDrawnAxis(await snapshot(page), 'ירושלימ', { skip: 71, dir: 1, start: 19798 });
      await page.context().close();
    });

    await t.test('a guest is asked to sign in, and the word that was typed is searched after that', async () => {
      server.asked.length = 0;
      const guest = await world.open(width);
      const link = guest.locator('[data-action-id="els.sign-in"]');
      const back = () => link.getAttribute('href').then(href => new URL(href, ORIGIN).searchParams.get('returnTo'));
      await go(guest, `/code?q=${encodeURIComponent('תורהקדשה')}`);
      await link.waitFor();
      await guest.waitForFunction(() => window.__engine);
      await search(guest, 'אליהו');
      await guest.waitForFunction(() => document.activeElement?.dataset.actionId === 'els.sign-in');
      await shot(guest, `guest-${width}`);
      const target = await back();
      assert.equal(new URL(target, ORIGIN).searchParams.get('q'), 'אליהו');
      assert.equal(await button(guest, 'חיפוש מתקדם').count(), 0);
      await noMatrix(guest);
      assert.deepEqual(server.asked, [], 'no search of a guest leaves the page, not even the word in the address');
      await guest.context().close();

      const member = await world.open(width, owner);
      await go(member, target);
      await engineIs(member, 'ok', 'אליהו');
      assert.equal(await member.locator('[data-action-id="els.sign-in"]').count(), 0);
      await member.context().close();
    });

    let kept, link, shared;
    await t.test('a member saves privately, refreshes and reopens the same matrix', async () => {
      const page = await world.open(width, owner);
      await buildMatrix(page, { term: 'אליהו', ordinal: 54, finding: 'משה' });
      kept = await snapshot(page);
      assertDrawnAxis(kept, 'אליהו', hitOf(kept));
      assert.ok(kept.identity.axis.skip > 2 && kept.letters.finding.length > 0 && kept.view.zoom > 1, 'the matrix is not a default one');

      await button(page, 'שתף מטריצה').click();
      shared = await page.getByRole('textbox', { name: 'קישור למטריצה' }).inputValue();
      await button(page, 'סגור שיתוף').click();
      assert.equal(server.saves.length, 0, 'preparing a link saves nothing');

      link = await save(page, { note: 'בדיקה מבודדת' });
      assert.equal(server.saves.length, 1);
      assert.equal(server.saves[0].p_public, false);
      assert.equal('p_library_consent' in server.saves[0], false);
      assert.deepEqual(server.uploads, [], 'a private save uploads no picture');
      assert.equal(server.rows[0].start_index, kept.identity.axis.start);
      await shot(page, `saved-${width}`);

      await page.reload({ waitUntil: 'domcontentloaded' });
      await go(page, '/code?library=mine');
      const card = page.locator('.els29-library-card').filter({ hasText: 'אליהו' });
      await card.locator('[data-tier="private"]').waitFor();
      await card.getByRole('link').first().click();
      assert.deepEqual(await reopened(page, kept), kept, 'from the library, after a refresh');

      await page.reload({ waitUntil: 'domcontentloaded' });
      assert.deepEqual(await reopened(page, kept), kept, 'after refreshing the reopened page itself');
      await shot(page, `reopened-${width}`);
      await page.context().close();

      const second = await world.open(width, owner);
      await go(second, link);
      assert.deepEqual(await reopened(second, kept), kept, 'by its link, on another device of the same member');
      await axisInView(second);
      await second.context().close();
    });

    // Known defect, open: the research layout centres the axis before the matrix knows its width, so on a desktop it ends outside the matrix window.
    // docs/reviews/cipher-save-acceptance-337-20261224/README.md; ElsNativeClassic2029.jsx is held by codex/337-els-reliability-preview.
    await t.test('the matrix opened from the library shows its axis inside the matrix window', { todo: 'ElsNativeClassic2029 centres before measuring' }, async () => {
      const page = await world.open(width, owner);
      try {
        await go(page, `${link}&mode=research`);
        await reopened(page, kept);
        await axisInView(page);
      } finally { await page.context().close(); }
    });

    await t.test('a shared link opens the exact occurrence for a guest; a link that does not fit the text opens nothing', async () => {
      const guest = await world.open(width);
      await go(guest, shared);
      const opened = await reopened(guest, kept);
      assert.deepEqual(opened, kept);
      await axisInView(guest);
      assertDrawnAxis(opened, 'אליהו', hitOf(kept));
      assert.equal(server.saves.length, 1, 'opening a link saves nothing');
      await guest.context().close();

      const url = new URL(shared), [key, value] = url.hash.slice(1).split('=');
      const moved = JSON.stringify(JSON.parse(Buffer.from(value, 'base64url'))).replaceAll(String(kept.identity.axis.start), String(kept.identity.axis.start + 1));
      url.hash = `${key}=${Buffer.from(moved).toString('base64url')}`;
      const broken = await world.open(width);
      await go(broken, url.href);
      await broken.getByText(/^לא הצלחנו למצוא או לאמת מופע/).first().waitFor();
      await noMatrix(broken);
      await broken.context().close();
    });

    await t.test('a private cipher stays with its owner; a published one opens for everyone', async () => {
      for (const viewer of [null, other]) {
        const page = await world.open(width, viewer);
        await go(page, link);
        await page.getByText('הצופן אינו זמין').waitFor();
        assert.equal(await page.getByText('בדיקה מבודדת').count(), 0);
        await noMatrix(page);
        await page.context().close();
      }

      const page = await world.open(width, owner);
      const item = await buildMatrix(page, { term: 'אליהו', ordinal: 20 });
      const listed = await snapshot(page);
      const publicLink = await save(page, { note: 'פתוח לכולם', publish: true });
      assert.equal(server.saves.length, 2);
      assert.equal(server.saves[1].p_public, true);
      assert.deepEqual(server.saves[1].p_library_consent, { central_library: 'v1' });
      assert.deepEqual(server.rows.map(row => row.visibility), ['private', 'public'], 'publishing one does not open the other');
      await page.context().close();

      const guest = await world.open(width);
      await go(guest, publicLink);
      const opened = await reopened(guest, listed);
      assert.equal(opened.identity.axis.hitId, item.hitId);
      assert.deepEqual(opened, listed);
      assert.equal(server.asked.includes('guest:page'), false, 'a published cipher opens for a guest without a search');
      await guest.context().close();
    });

    await t.test('a saved position that no longer fits the text is reported, not replaced by another occurrence', async () => {
      const row = server.rows[0], start = row.start_index;
      row.start_index = start + 1;
      const page = await world.open(width, owner);
      await go(page, link);
      await page.getByText(/לא הצלחנו לשחזר את המיקום השמור.*הצופן המקורי נשאר שמור/).first().waitFor();
      await noMatrix(page);
      await shot(page, `mismatch-${width}`);
      row.start_index = start;
      await page.reload({ waitUntil: 'domcontentloaded' });
      assert.deepEqual(await reopened(page, kept), kept, 'the untouched record still opens exactly');
      await page.context().close();
    });

    assert.deepEqual(world.errors, [], 'no page error on the way');
  });
}
