// Foundation 27 (ZURIEL, 26.12.2026): one opening for every room. What must never happen: a closed or unread room shown as open, a changed document for a
// reader without scripts or for a search engine, a picture that comes before the application's code, or a press and typed words that are lost.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { LEAD_PICTURE_BYTES, LIGHT_PICTURE_BYTES, ROOM_OPENINGS, ROOM_LOCKS_FRESH_MS, roomIsOpen2029, roomLocksReader, roomOpeningFragment, roomOpeningScript2029, withRoomOpening2029 } from '../public-reading-deploy/room-opening.js';
import postcss from 'postcss';
import { dropOverruled, dropUnasked, settleHas, strengthOf } from '../scripts/lib/room-opening-css.mjs';
import { publicReadingBootstrap, startPublicReading } from '../public-reading-deploy/transport.js';
import { AREA_ADDRESSES } from '../src/lib/closedAreas2029.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const document = '<!doctype html><html><head><title>t</title></head><body><section data-first-words><h1>מילים</h1><a href="/x">קישור</a></section><div id="root"></div></body></html>';
const fragment = roomOpeningFragment({ css: '#sod29-room{color:red}', html: '<h1>חדר</h1>', hints: ['/assets/a.js', '/assets/a.css'], pictures: ['/assets/p.webp'] });
const rooms = { read: async () => fragment };

test('every room of the table is a real address with its own page, and an area with a live switch names it', async () => {
  const app = await read('src/App2029.jsx');
  for (const { path, lock, page } of ROOM_OPENINGS) {
    assert.ok(app.includes(`path="${path}"`) || path === '/map', path);
    assert.ok((await read(page)).length, page);
    const area = AREA_ADDRESSES.find(([, address]) => address.test(path))?.[0];
    if (area) assert.equal(lock, area, path);
  }
  assert.equal(ROOM_OPENINGS.find(room => room.path === '/heichal').lock, 'lock_heichal');
});

// A fixed public address either opens as its own room from the first frame, or stands here with the reason. A new address without a decision stops here.
const WITHOUT_OPENING = {
  '/': 'has its own opening (home-opening)', '/beit-midrash': 'a new study area, not measured yet', '/community/comments': 'a quiet page, not measured yet', '/community/researcher/me': 'sends the member on',
  '/cross': 'a list of the posts room', '/early-access': 'a sign-up page', '/els': 'another name of /code', '/forum': 'a quiet page, not measured yet', '/languages': 'a list of the posts room', '/login': 'an account page',
  '/melech-hamisparim/718': 'a campaign page with its own document', '/members': 'a quiet page, not measured yet', '/posts': 'another name of /post', '/research': 'another name of /gematria',
  '/verified': 'a list of the posts room', '/admin': 'not public', '/auth/callback': 'an account address', '/היכל': 'another name of /heichal',
};
test('every fixed public address has a decision: its own room from the first frame, or a written reason', async () => {
  const app = await read('src/App2029.jsx'), rooms = new Set(ROOM_OPENINGS.map(room => room.path));
  const fixed = [...new Set([...app.matchAll(/path="(\/[^":*]*)"/g)].map(match => match[1]))].filter(path => !path.startsWith('/2029'));
  assert.deepEqual(fixed.filter(path => !rooms.has(path) && !WITHOUT_OPENING[path]), [], 'add the address to ROOM_OPENINGS, or give the reason here');
  assert.deepEqual(Object.keys(WITHOUT_OPENING).filter(path => rooms.has(path) || !fixed.includes(path)), [], 'a reason that is no longer true');
});

test('a room is drawn only when its switch was read and says open', async () => {
  const locks = answer => async () => answer;
  for (const answer of [null, {}, { lock_world: true }, { lock_world: null }, { lock_world: undefined }, { lock_world: 'false' }]) assert.equal(await roomIsOpen2029({ path: '/world', locks: locks(answer) }), false, JSON.stringify(answer));
  assert.equal(await roomIsOpen2029({ path: '/world', locks: async () => { throw new Error('down'); } }), false);
  assert.equal(await roomIsOpen2029({ path: '/world', locks: locks({ lock_world: false }) }), true);
  assert.equal(await roomIsOpen2029({ path: '/world', search: '?q=1', locks: locks({ lock_world: false }) }), false);
  assert.equal(await roomIsOpen2029({ path: '/start', locks: locks(null) }), true);
  assert.equal(await roomIsOpen2029({ path: '/number/358', locks: locks({}) }), false);
});

test('the switches are read once for many readers, again after a short while, and a failed read is never kept', async () => {
  let time = 0, calls = 0, fail = true;
  const locks = roomLocksReader({ now: () => time, request: async () => { calls++; if (fail) throw new Error('down'); return { ok: true, json: async () => [{ key: 'lock_world', enabled: false }] }; } });
  assert.equal(await locks(), null); fail = false;
  assert.deepEqual(await Promise.all([locks(), locks()]), [{ lock_world: false }, { lock_world: false }]); assert.equal(calls, 2);
  await locks(); assert.equal(calls, 2); time = ROOM_LOCKS_FRESH_MS; await locks(); assert.equal(calls, 3);
});

test('a document that gets no room keeps every byte, and one that does keeps every byte around it', async () => {
  for (const options of [{ path: '/world', status: 200, open: false }, { path: '/world', status: 404, open: true }, { path: '/world', status: 200, search: '?x=1', open: true }, { path: '/topic/x', status: 200, open: true }])
    assert.equal((await withRoomOpening2029(document, { ...options, ...rooms })).html, document, JSON.stringify(options));
  assert.deepEqual(await withRoomOpening2029(document, { path: '/world', status: 200, open: true, read: async () => null }), { html: document, state: 'missing' });
  const { html, state } = await withRoomOpening2029(document, { path: '/world', status: 200, open: true, ...rooms });
  assert.equal(state, 'served'); assert.equal(html.replace(fragment, ''), document);
  // Without scripts the room is inert: the words, the one heading and the links of the document are what the page shows.
  const plain = new JSDOM(html).window.document;
  assert.deepEqual([...plain.querySelectorAll('h1')].map(node => node.textContent), ['מילים']); assert.equal(plain.querySelectorAll('a').length, 1); assert.equal(plain.getElementById('sod29-room'), null);
});

test('pictures wait for the code: no picture address is asked for by the room itself, except the small crown', () => {
  const made = roomOpeningFragment({ css: '', pictures: ['/assets/wall.webp'],
    html: '<img src="/assets/hall.webp" srcset="/assets/hall2.webp 2x" alt="x"><picture><source srcset="/assets/s.webp"></picture><img src="/brand/2029/canonical-lockup-384.webp" alt=""><span style="mask-image:url(/brand/2029/canonical-lockup-384.webp)"></span>' });
  const inside = new JSDOM(made).window.document.querySelector('template').content;
  assert.deepEqual([...inside.querySelectorAll('img')].map(img => [img.getAttribute('src'), img.getAttribute('data-ro-src'), img.getAttribute('srcset')]), [[null, '/assets/hall.webp', null], ['/brand/2029/canonical-lockup-128.webp', '/brand/2029/canonical-lockup-384.webp', null]]);
  assert.equal(inside.querySelector('source').getAttribute('srcset'), null);
  assert.match(inside.querySelector('[style]').getAttribute('style'), /lockup-128/);
  assert.equal(inside.querySelector('[data-ro-pictures]').getAttribute('media'), 'not all');
  assert.throws(() => roomOpeningFragment({ css: '', html: '<script>1</script>' }), /room_opening_markup/);
});

test('art lighter than its own request is there from the first frame, for the screen it belongs to; everything heavier still waits', () => {
  const made = roomOpeningFragment({ css: '', html: '<h1>חדר</h1>', hints: ['/assets/a.js'], pictures: ['/royal337/sky.webp', '/royal337/sky-tall.webp', '/royal337/wall.webp', '/assets/dot.webp'], weight: address => address.includes('wall') ? LIGHT_PICTURE_BYTES + 1 : LIGHT_PICTURE_BYTES });
  const page = new JSDOM(made).window.document, links = [...page.querySelectorAll('link[rel=preload][as=image]')];
  assert.deepEqual(links.map(link => [link.getAttribute('href'), link.getAttribute('media')]), [['/royal337/sky.webp', '(min-width:601px)'], ['/royal337/sky-tall.webp', '(max-width:600px)'], ['/assets/dot.webp', null]]);
  assert.ok(made.startsWith('<link rel="preload"'), 'asked for before the room and before the code');
  const styles = [...page.querySelector('template').content.querySelectorAll('style')].filter(style => style.textContent.includes('--ro-p'));
  assert.deepEqual(styles.map(style => [style.getAttribute('media'), style.textContent]), [[null, ':host{--ro-p0:url(/royal337/sky.webp);--ro-p1:url(/royal337/sky-tall.webp);--ro-p3:url(/assets/dot.webp)}'], ['not all', ':host{--ro-p2:url(/royal337/wall.webp)}']]);
  assert.ok(LIGHT_PICTURE_BYTES <= 8192, 'a light picture stays light');
});

test('the picture a room puts first stands in its first frame when it is small, in the reader’s own light; a heavy one and every other picture wait', async () => {
  const by = JSON.stringify([['light', 'srcset', '/assets/day.webp']]).replaceAll('"', '&quot;'), rest = '<img src="/assets/card.webp" alt="">';
  const html = `<h1>חדר</h1><picture><source media="(max-width:760px)" srcset="/assets/night.webp" data-ro-by="${by}"><img src="/assets/wide.webp" fetchpriority="high" alt="מדף"></picture>${rest}`;
  const drawn = heavy => new JSDOM(roomOpeningFragment({ css: '', html, weight: address => address.includes(heavy) ? LEAD_PICTURE_BYTES + 1 : 100 })).window.document.querySelector('template').innerHTML;
  const first = await stand(drawn('none')), marks = room => [...room.querySelectorAll('source,img')].map(node => [node.hasAttribute('data-ro-lead'), node.getAttribute('srcset') || node.getAttribute('src')]);
  // jsdom has no code to wait for, so by now every picture has begun; the mark says which of them did not wait.
  assert.deepEqual(marks(first.room()).map(([lead]) => lead), [true, true, false]);
  assert.equal(first.room().querySelector('source').getAttribute('srcset'), '/assets/day.webp');
  assert.deepEqual(marks((await stand(drawn('day'))).room()).map(([lead]) => lead), [false, false, false], 'one heavy light is enough to wait');
  assert.deepEqual(marks((await stand(drawn('wide'))).room()).map(([lead]) => lead), [true, true, false], 'the file of a wide screen is not the one a phone asks for');
  assert.ok(LEAD_PICTURE_BYTES <= 49152);
});

const windows = []; afterEach(() => { for (const window of windows.splice(0)) window.close(); });
async function stand(html, { width = 390, theme = 'light' } = {}) {
  const { window } = new JSDOM(`<!doctype html><html data-theme-2029="${theme}"><body><template id="sod29-room-source">${html}</template><div id="root"></div></body></html>`, { pretendToBeVisual: true });
  windows.push(window); window.matchMedia = query => ({ matches: query === '(min-width:981px)' && width >= 981 });
  // Asking the window for its measure lays the unfinished page out before it is drawn (29.12.2026): the room asks the media instead.
  Object.defineProperty(window, 'innerWidth', { get() { throw new Error('the window was measured before the first paint'); } });
  roomOpeningScript2029(window.document, window);
  const settle = () => new Promise(resolve => window.setTimeout(resolve, 20));
  return { window, doc: window.document, room: () => window.document.getElementById('sod29-room')?.shadowRoot || null, settle };
}

test('the room stands in the reader’s own width and light', async () => {
  const by = JSON.stringify([['wide', 'class', 'w'], ['light', 'data-tone', 'day'], ['parchment', 'data-tone', 'klaf']]).replaceAll('"', '&quot;');
  const phone = await stand(`<h1>חדר</h1><p data-ro-at="narrow">צר</p><p data-ro-at="wide">רחב</p><i data-ro-by="${by}"></i>`);
  assert.equal(phone.room().querySelectorAll('p').length, 1); assert.equal(phone.room().querySelector('p').textContent, 'צר');
  assert.equal(phone.room().querySelector('i').getAttribute('data-tone'), 'day'); assert.equal(phone.room().querySelector('i').getAttribute('class'), null);
  const desk = await stand(`<p data-ro-at="narrow">צר</p><p data-ro-at="wide">רחב</p><i data-ro-by="${by}"></i>`, { width: 1440, theme: 'parchment' });
  assert.equal(desk.room().querySelector('p').textContent, 'רחב'); assert.equal(desk.room().querySelector('i').getAttribute('data-tone'), 'klaf'); assert.equal(desk.room().querySelector('i').getAttribute('class'), 'w');
});

test('the room leaves only when the live room has its heading, and hands over the typed words and the focus', async () => {
  const { window, doc, room, settle } = await stand('<h1>חדר</h1><input name="q"><button data-action-id="a.b">חיפוש</button>');
  assert.ok(doc.documentElement.hasAttribute('data-room-opening'));
  const field = room().querySelector('input'); field.focus(); field.value = 'משיח'; field.dispatchEvent(new window.Event('input', { bubbles: true }));
  const root = doc.getElementById('root'); root.innerHTML = '<div class="sod29-root"><p>מסגרת</p></div>'; await settle();
  assert.ok(room(), 'a frame without the room is not the room');
  root.querySelector('.sod29-root').innerHTML = '<h1>חדר</h1><input name="q"><button data-action-id="a.b">חיפוש</button>'; await settle();
  assert.equal(room(), null); assert.equal(doc.documentElement.hasAttribute('data-room-opening'), false);
  assert.equal(root.querySelector('input').value, 'משיח'); assert.equal(doc.activeElement, root.querySelector('input'));
});

test('the room stands apart: its rules do not reach the page, and a browser without that ability gets the document as it is', async () => {
  const { doc, room } = await stand('<style>h1{color:red}</style><h1>חדר</h1>');
  assert.equal(doc.querySelector('h1'), null); assert.ok(room().querySelector('ro-html.ro-root > ro-body > #root > h1'));
  assert.equal(room().querySelector('ro-html').getAttribute('data-theme-2029'), 'light');
  const { window } = new JSDOM('<!doctype html><body><template id="sod29-room-source"><h1>חדר</h1></template><div id="root"></div></body>'); windows.push(window);
  window.Element.prototype.attachShadow = undefined; roomOpeningScript2029(window.document, window);
  assert.equal(window.document.getElementById('sod29-room'), null); assert.ok(window.document.getElementById('sod29-room-source')); assert.equal(window.document.documentElement.hasAttribute('data-room-opening'), false);
});

test('only what never wins and what nobody asks for is left out of the room', () => {
  assert.deepEqual(['#a .b c', ':is(#a, .b) c', ':where(#a) .b', 'a:not(.b.c)::before', '[data-x="a.b#c"]:hover', 'li:nth-child(2n of .a)'].map(strengthOf), [[1, 1, 1], [1, 0, 1], [0, 1, 0], [0, 2, 2], [0, 2, 0], [0, 2, 1]]);
  const dom = new JSDOM('<p class="a b"></p><p class="b"></p>').window; windows.push(dom);
  const slim = css => { const tree = postcss.parse(css); dropOverruled(tree, selector => [[...dom.document.querySelectorAll(selector.replace(/::?(?:before|hover|focus)$/, ''))]]); return tree.toString().replace(/\s+/g, ''); };
  assert.equal(slim('.b{color:red}p.b{color:blue}'), 'p.b{color:blue}', 'overruled on every element');
  assert.equal(slim('.b{color:red}p.a{color:blue}'), '.b{color:red}p.a{color:blue}', 'still wins on one element');
  assert.equal(slim('.b{color:red!important}p.b{color:blue}'), '.b{color:red!important}');
  assert.equal(slim('.b{color:red}@media(min-width:1px){p.b{color:blue}}'), '.b{color:red}@media(min-width:1px){p.b{color:blue}}', 'a condition does not overrule');
  assert.equal(slim('.b{color:red}p.b:focus{color:blue}'), '.b{color:red}p.b:focus{color:blue}', 'a state does not overrule');
  assert.equal(slim('.b{height:100vh}p.b{height:100dvh}'), '.b{height:100vh}p.b{height:100dvh}', 'a value an older browser does not read does not overrule');
  assert.equal(slim('.b{color:red}p.b::before{color:blue}'), '.b{color:red}p.b::before{color:blue}', 'another part is another place');
  const tree = postcss.parse('.a{--one:1;--two:var(--three);--three:3;width:var(--two)}.b{--one:2}'); dropUnasked([tree], '<p></p>');
  assert.equal(tree.toString(), '.a{--two:var(--three);--three:3;width:var(--two)}');
  assert.equal(settleHas('html:has(.x) p', (_, next) => next.includes(':where([data-theme-2029=dark])')), 'html:where([data-theme-2029=dark]):is(*,.x) p', 'an answer of one light only');
  assert.equal(settleHas('html:has(.x) p', () => true), 'html:is(*,.x) p'); assert.equal(settleHas('html:has(.x) p', () => false), 'html:has(.x) p');
});

test('a drawn room starts the application while it is being read; every other document starts it as before, and the application opens only in a whole document', async () => {
  const start = publicReadingBootstrap('/assets/2029-x.js', 'a'.repeat(40)), whole = document.replace('</head>', () => start + '</head>');
  const { html } = await withRoomOpening2029(whole, { path: '/world', status: 200, open: true, ...rooms });
  assert.equal(html.split('<script type="module" async>(async function startPublicReading').length, 2); assert.equal(html.split('startPublicReading(').length, whole.split('startPublicReading(').length);
  assert.equal((await withRoomOpening2029(whole, { path: '/topic/x', status: 200, open: true })).html, whole); assert.ok(!whole.includes('type="module" async'));
  // The same start in a document that is still arriving: the worker is admitted at once, the application waits; a failure waits too, and then speaks.
  const page = () => { const hears = []; return { readyState: 'loading', body: { textContent: '' }, getElementById: () => null, querySelector: () => null, addEventListener: (name, done) => { assert.equal(name, 'DOMContentLoaded'); hears.push(done); },
    arrive() { this.readyState = 'interactive'; hears.splice(0).forEach(done => done()); } }; };
  const config = { entry: '/assets/2029-x.js', sourceSha: 'a'.repeat(40), policy: 'p', timeoutMs: 1000 }, opened = [], settled = () => new Promise(done => setTimeout(done, 20));
  const answer = { postMessage: (message, [port]) => port.postMessage({ policy: 'p', sourceSha: 'a'.repeat(40) }) };
  const worker = { register: async () => ({ installing: null, active: {}, update: async () => {} }), ready: Promise.resolve(), controller: answer };
  const runtime = (view, navigator) => ({ navigator, document: view, MessageChannel, setTimeout, clearTimeout, loadEntry: async entry => { opened.push([entry, view.readyState]); } });
  const good = page(), running = startPublicReading(config, runtime(good, { serviceWorker: worker })); await settled(); assert.deepEqual(opened, []);
  good.arrive(); assert.equal(await running, true); assert.deepEqual(opened, [['/assets/2029-x.js', 'interactive']]);
  const bad = page(), failing = startPublicReading(config, runtime(bad, {})); await settled(); assert.equal(bad.body.textContent, '');
  bad.arrive(); assert.equal(await failing, false); assert.match(bad.body.textContent, /לא נפתח/);
});

test('every room is drawn by an application that has opened no other room, so it asks only for its own code', async () => {
  const source = await read('scripts/render-room-openings.mjs'), loop = source.slice(source.indexOf('for (const room of ROOM_OPENINGS'));
  assert.match(source, /server\.moduleGraph\.invalidateAll\(\); loaded\.clear\(\);/); assert.ok(loop.indexOf('await freshApplication()') > 0 && loop.indexOf('await freshApplication()') < loop.indexOf('await render('));
});

test('a rule is skipped without asking only when something it plainly needs is missing', async () => {
  const { needsOf } = await import('../scripts/lib/room-opening-css.mjs');
  assert.deepEqual(needsOf('#root .a.b>[data-x="y z"] button'), ['[data-x=y z', '#root', '.a', '.b']);
  assert.deepEqual(needsOf('.a:not(.gone):is(.one,.two):has(>.three)'), ['.a'], 'what stands inside a function may be missing');
  for (const open of ['.a,.b', '.a\\:b', '*', ':is(.a,.b)']) assert.deepEqual(needsOf(open), [], open);
  assert.deepEqual(needsOf('[data-at^="/books"] .a'), ['[data-at', '.a'], 'only an exact value is needed as it is written');
  const source = await read('scripts/render-room-openings.mjs');
  assert.match(source, /room_openings_failed/); assert.match(source, /room_opening_missing/);
});

test('rooms drawn side by side share no working file', async () => {
  const source = await read('scripts/render-room-openings.mjs');
  assert.match(source, /createServer\(\{ root, cacheDir,/); assert.match(source, /mkdtemp\(resolve\(tmpdir\(\), "room-openings-"\)\)/);
  assert.ok(source.indexOf('await createServer(') < source.indexOf('Math.random = '), 'a fixed random number gives every process the same temporary names');
});

test("a room that brings its own row of tools keeps the row's height from its first frame", () => {
  const drawer = readFileSync(new URL("../scripts/render-room-openings.mjs", import.meta.url), "utf8"), frame = readFileSync(new URL("../src/components/experience2029/systemFrame2029-unified-bar.css", import.meta.url), "utf8");
  assert.match(frame, /\.has-tool-dock \{ --s29-island-clearance: \d+px; \}/, "the height is the frame's own rule, not a second number");
  assert.match(drawer, /if \(room\.dock\)/); assert.match(drawer, /room_opening_dock_height/);
  assert.deepEqual(ROOM_OPENINGS.filter(room => room.dock).map(room => room.path), ["/code"]);
});

test('the bar has the name of the room before the application asks for it', async () => {
  assert.match(roomOpeningFragment({ css: '', html: '<h1>חדר</h1>', place: 'הארמון' }), /<template id="sod29-room-source" data-place="הארמון">/);
  assert.match(roomOpeningFragment({ css: '', html: '<h1>חדר</h1>', place: 'א"<b>' }), /data-place="אb"/);
  assert.match(roomOpeningFragment({ css: '', html: '<h1>חדר</h1>' }), /<template id="sod29-room-source"><style>/);
  const { window } = new JSDOM('<!doctype html><body><template id="sod29-room-source" data-place="היכל הספרים"><h1>חדר</h1></template><div id="root"></div></body>', { url: 'https://example.invalid/books', pretendToBeVisual: true }); windows.push(window); window.matchMedia = () => ({ matches: false });
  roomOpeningScript2029(window.document, window);
  assert.deepEqual({ ...window.__sodPlace }, { '/books': 'היכל הספרים' }, 'the name belongs to this address alone');
});
