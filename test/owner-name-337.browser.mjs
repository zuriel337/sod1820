// ZURIEL 24.12.2026: the owner's name is never shown in the public site. Every stored row here carries one name in every name field, first another
// writer's (which must be seen, so the rows really reach the page) and then the owner's (which must be seen nowhere, not even in an attribute).
// The mechanism is src/lib/publicIdentity.js; the source guards are in test/owner-name-337.test.mjs.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const OWNER = 'צוריאל', WRITER = 'כותב לדוגמה', id = (n) => `a0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const FLAGS = ['lock_world', 'lock_number', 'lock_gematria', 'lock_books', 'lock_els', 'lock_heichal'];
const at = '2026-12-20T09:00:00Z';
let fixture, browser, name = WRITER;

const post = (n) => ({ id: 900 + n, slug: `owner-name-${n}`, title: `פוסט לבדיקה ${n}`, excerpt: 'תקציר לבדיקה', content: '<p>תוכן לבדיקה על 358</p>', author: name, authors: [name], tags: [], categories: [],
  published: true, status: 'published', created_at: at, date: at, updated_at: at, image_url: null, comment_count: 0 });
const update = (n, channel) => ({ id: id(n), channel, status: 'live', page_only: false, text: `הודעה לבדיקה ${n}: משיח 358`, credit: name, speaker: name, contributor_id: null, contributor_name: name, contributor_slug: null,
  created_at: at, expires_at: null, enrichment_status: 'processed', image_url: null, thumb_url: null, link_url: null });
const image = (n) => ({ id: id(n), name: `תמונה לבדיקה ${n}`, title: `תמונה לבדיקה ${n}`, image_url: 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/fixture/a.jpg', status: 'published', active: true, is_public: true,
  post_slug: null, created_at: at, tags: [], ocr_meta: { author: name, publication: 'עיתון', event: `מסגרת של ${name}` } });
const cipher = (n) => ({ id: id(n), slug: `cipher-${n}`, title: `צופן לבדיקה ${n}`, search_term: 'משיח', scope: 'torah', skip_distance: 50, author_name: name, source: 'community', visibility: 'public', status: 'published', created_at: at, positions: [], image_url: null });
const finding = (n) => ({ id: id(n), statement: `משיח = 358 (${n})`, phrase: 'משיח', value: 358, method: 'רגיל', contributor: name, credit_name: name, credit: name, privacy_scope: 'public', approval_state: 'approved', status: 'approved', created_at: at });
const message = (n) => ({ id: id(n), parent_id: null, author_name: name, author_user_id: null, author_contributor_id: id(90), title: '', body: `הודעת קהילה לבדיקה ${n}`, reactions: {}, origin: 'community_2029', created_at: at, edited_at: null, is_deleted: false, total_count: 2, reply_count: 0 });
const TABLES = [[/\/rpc\/community_feed_page\w*$/, () => [message(51), message(52)]], [/\/(?:posts|public_posts\w*|post_cards\w*)$/, () => [post(1), post(2)]], [/\/channel_updates$/, () => [update(11, 'or-geula'), update(12, 'or-geula')]],
  [/\/(?:gallery_images\w*|public_gallery\w*)$/, () => [image(21), image(22)]], [/\/els_records\w*$/, () => [cipher(31), cipher(32)]], [/\/(?:research_objects|research_contributions)\w*$/, () => [finding(41), finding(42)]]];

before(async () => {
  fixture = await startFixture({ supabase: ({ url }) => {
    if (url.pathname.endsWith('/site_flags')) return { body: FLAGS.map((key) => ({ key, enabled: false, mode: 'all', message: null })) };
    const table = TABLES.find(([path]) => path.test(url.pathname));
    return table ? { body: table[1]() } : null;
  } });
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: fixture.chromiumArgs, env: fixture.browserEnv });
});
after(async () => { await browser?.close(); await fixture?.close(); });

const PAGES = ['/', '/2029/posts', '/community', '/community/chat', '/heichal', '/world', '/number/358', '/gallery', '/gallery?view=gallery&flow=1', '/post/owner-name-1', '/codes', '/or-geula'];
// The pages where the rows of the fixture must be seen. A page is scrolled until they arrive, and the reading of the owner's name is given the same time and
// more: a fixed five seconds ended before the World's rows, which take five and a half, so the check of the owner's name could pass on an empty page.
const EXPECTED = ['/', '/community/chat', '/world', '/post/owner-name-1', '/codes', '/or-geula'], took = {};
async function read(path) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, locale: 'he-IL', reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(fixture.origin + path, { waitUntil: 'domcontentloaded' });
  await page.locator('main').first().waitFor({ timeout: 20000 });
  const writing = name === WRITER && EXPECTED.includes(path), arrived = async () => (await page.evaluate(() => document.body.innerText)).includes(WRITER);
  const least = Math.max(10, (took[path] || 0) + 6);
  for (let step = 0; step < least || (writing && step < 60 && !took[path]); step++) {
    await page.evaluate(() => scrollBy(0, innerHeight)); await page.waitForTimeout(500);
    if (writing && !took[path] && await arrived()) took[path] = step + 1;
  }
  if (path === '/') { const field = page.locator('.h29-royal-search input'); await field.fill('לבדיקה'); await page.locator('.ssi29 a').first().waitFor({ timeout: 15000 }); }
  // What a person reads, and what a screen reader or a hovering pointer gets.
  const seen = await page.evaluate(() => [document.title, document.body.innerText, ...[...document.querySelectorAll('[alt],[title],[aria-label],meta[content]')].flatMap((el) => ['alt', 'title', 'aria-label', 'content'].map((key) => el.getAttribute(key) || ''))].join('\n'));
  await context.close();
  return seen;
}

test('the name of a writer is shown, and the name of the owner is shown nowhere', async () => {
  const pass = async (stored) => {
    name = stored; const seen = {};
    for (let i = 0; i < PAGES.length; i += 4) await Promise.all(PAGES.slice(i, i + 4).map(async (path) => { seen[path] = await read(path); }));
    return seen;
  };
  const writer = await pass(WRITER), owner = await pass(OWNER);
  const shown = PAGES.filter((path) => writer[path].includes(WRITER));
  const leaks = PAGES.flatMap((path) => { const line = owner[path].split('\n').find((text) => /צוריאל|zuriel/i.test(text)); return line ? [`${path}: ${line.trim().slice(0, 120)}`] : []; });
  console.log(`# a writer's name is shown on: ${shown.join(' ')}`);
  assert.deepEqual(leaks, []);
  for (const path of EXPECTED) assert.ok(shown.includes(path), `the rows reached ${path} (seen on ${shown.join(' ')})`);
});
