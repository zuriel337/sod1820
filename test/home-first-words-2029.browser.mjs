// Built artifact and real worker; first words use the production server helper.
// No external traffic. Missing worker is an explicit browser capability fixture.
import { LOCAL_ONLY } from './helpers/localNetworkOnly.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {dist, startFixture} from './helpers/authBrowserFixture.mjs';
import {firstWordsHtml2029,withFirstWords2029} from '../public-reading-deploy/first-words.js';
import {withRoutePreloads2029} from '../public-reading-deploy/route-preload.js';
// The Home's own opening from the first paint (26.12.2026): measured in its own file, run with this one.
import './home-opening-continuity-337.browser.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
for(const width of [320,390,1440])for(const unavailable of [false,true])test(`Home ${width}: worker ${unavailable?'unavailable keeps public words':'admitted replaces first words once'}`,{timeout:60000},async()=>{
 const fixture=await startFixture({documentFor:({path,template})=>path==='/'?withFirstWords2029(template,firstWordsHtml2029({kind:'home'})).html:null});
 let browser;
 try{
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:fixture.chromiumArgs,env:fixture.browserEnv});
  const context=await browser.newContext({viewport:{width,height:900},ignoreHTTPSErrors:true});
  if(unavailable)await context.addInitScript(()=>Object.defineProperty(navigator,'serviceWorker',{value:undefined,configurable:true}));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(fixture.origin+'/',{waitUntil:'domcontentloaded'});
  if(unavailable){
   const words=page.locator('[data-first-words="home"]');await words.waitFor();
   await page.locator('[data-sod-reading-only]').waitFor();
   assert.match(await words.innerText(),/מפת המציאות/);assert.equal(await words.locator('h1').count(),1);
   assert.equal(await words.locator('a').count(),5);assert.equal(await page.locator('body>#root .sod29-root').count(),0,'unsafe app never starts without its worker');
   assert.equal(await page.locator('#root [aria-busy]').count(),0);
  }else{
   await page.locator('#root .sod29-root').first().waitFor({timeout:40000});
   await page.locator('[data-first-words]').waitFor({state:'detached'});
   assert.equal(await page.locator('[data-first-words]').count(),0,'normal hydration leaves no duplicate introduction');
   assert.equal(await page.locator('[data-sod-reading-only]').count(),0);
  }
  assert.equal(await page.locator('body').innerText().then(t=>t.trim()==='העמוד לא נפתח. אפשר לרענן ולנסות שוב.'),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);assert.deepEqual(errors,[]);
  if(process.env.HOME_FALLBACK_EVIDENCE_DIR){await mkdir(process.env.HOME_FALLBACK_EVIDENCE_DIR,{recursive:true});await page.screenshot({path:join(process.env.HOME_FALLBACK_EVIDENCE_DIR,`home-${width}-${unavailable?'reading-only':'normal'}.png`)});}
  await context.close();
 }finally{await browser?.close();await fixture.close();}
});

test('native public navigation works with JavaScript disabled', {timeout:60000}, async () => {
  const fixture = await startFixture({documentFor: ({template}) => withFirstWords2029(template, firstWordsHtml2029({kind:'home'})).html});
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:fixture.chromiumArgs, env:fixture.browserEnv});
    const page = await browser.newPage({viewport:{width:320,height:740}, ignoreHTTPSErrors:true, javaScriptEnabled:false, reducedMotion:'reduce'});
    await page.goto(fixture.origin+'/');
    await page.getByLabel('פתח ניווט', {exact:true}).click();
    await page.locator('.ff-menu a.sod29-nav-link:visible', {hasText:'פוסטים'}).click();
    assert.equal(new URL(page.url()).pathname, '/post');
  } finally { await browser?.close(); await fixture.close(); }
});

test('the real Home frame opens search while the Home module is held and keeps the menu that was opened before it', {timeout:60000}, async () => {
  const manifest = JSON.parse(await readFile(join(dist,'.vite/manifest.json'),'utf8'));
  const home = `/${manifest['src/pages/Home2029Page.jsx'].file}`;
  const frame = `/${manifest['src/components/experience2029/HomeFrame2029.jsx'].file}`;
  const heldHome = Promise.withResolvers(), heldFrame = Promise.withResolvers();
  const fixture = await startFixture({
    asset: async ({path}) => { if(path===home) await heldHome.promise; if(path===frame) await heldFrame.promise; return null; },
    documentFor: ({path,template}) => withFirstWords2029(withRoutePreloads2029(template,{path,status:200}), firstWordsHtml2029({kind:'home'})).html,
  });
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:fixture.chromiumArgs, env:fixture.browserEnv});
    const page = await browser.newPage({viewport:{width:390,height:820}, ignoreHTTPSErrors:true});
    await page.goto(fixture.origin+'/', {waitUntil:'commit'});
    await page.locator('.sod29-opening-actions > details > summary').click();
    const early = page.locator('.ff-menu a.sod29-nav-link:visible', {hasText:'פוסטים'});
    await early.focus();
    heldFrame.resolve();
    await page.locator('.sod29-opening-actions').waitFor({state:'detached'});
    const live = page.locator('#root .sod29-mobile-drawer a.sod29-nav-link', {hasText:'פוסטים'});
    assert.equal(await live.evaluate(el=>el===document.activeElement),true);
    await page.locator('[data-first-words-slot] [data-first-words="home"]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#root .sod29-mobile-drawer').waitFor({state:'detached'});
    await page.getByRole('button',{name:'עוד · פעולות, כלים, חיפוש ואזור אישי',exact:true}).click();
    await page.locator('[data-royal-tile="search"]').click();
    await page.getByRole('combobox',{name:'מה מחפשים?'}).waitFor();
    heldHome.resolve();
    await page.locator('[data-first-words]').waitFor({state:'detached'});
    assert.equal(await page.locator('#root .sod29-header').count(),1);
  } finally { heldHome.resolve(); heldFrame.resolve(); await browser?.close(); await fixture.close(); }
});

test("long public headings wrap in the shared first screen at 320px without application code", {timeout:60000}, async () => {
  const title = "מגילת אסתר ומפת ההתכנסויות של רצף הקריאה באתר סוד אלף שמונה מאות ועשרים";
  const path = "/topic/first-screen-fixture";
  const fixture = await startFixture({documentFor: ({path: requestPath, template}) => requestPath === path
    ? withFirstWords2029(template, firstWordsHtml2029({kind:"topic", topic:{title,highlight_numbers:[1820]}})).html : null});
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args:fixture.chromiumArgs, env:fixture.browserEnv});
    const context = await browser.newContext({viewport:{width:320,height:740},ignoreHTTPSErrors:true,javaScriptEnabled:false});
    const page = await context.newPage();
    await page.goto(fixture.origin+path);
    const titleGeometry = await page.locator("[data-first-words] h1").evaluate(node => ({
      title: node.textContent, height: node.getBoundingClientRect().height,
      lineHeight: parseFloat(getComputedStyle(node).lineHeight), scroll: node.scrollWidth, width:node.clientWidth,
    }));
    assert.equal(titleGeometry.title,title);
    assert.ok(titleGeometry.height > titleGeometry.lineHeight,"title wraps on the opening screen");
    assert.equal(titleGeometry.scroll,titleGeometry.width,"no title clipping or horizontal overflow");
    const link = page.locator('[data-first-words] li a').first();
    await link.focus();
    assert.equal(await link.evaluate(node => document.activeElement === node), true);
    assert.equal(await link.getAttribute('href'), '/number/1820');
    await context.close();
  } finally { await browser?.close(); await fixture.close(); }
});

// The document draws the palace's closed frame before any script (scripts/lib/royal-first-frame.mjs). It is a copy, so it is measured against
// the original: the same page once with the application held and once settled, at the same place, size and colour, in the three lights.
const FRAME_PAIRS = {
  crown: ['.sod29-opening-crown img', '.sod29-header-crown>img'], menu: ['.sod29-opening-actions > details > summary', '.sod29-mobile-menu-trigger,.sod29-logo-toggle'],
  account: ['.ff-login', '.sod29-header-workspace'], face: ['.ff-face', '.sod29-user-avatar.is-header'], display: ['.ff-show', '.rs-display'],
  'display mark': ['.ff-show svg', '.rs-display svg'], cube: ['.ff-die svg', '.rs-die svg'], search: ['.ff-find svg', '.sod29-header-search svg'],
  strip: ['.ff-strip', '.sod29-discovery-slot'], rail: ['.ff-rail', '.sod29-sidebar'], dock: ['.ff-dock', '.sod29-command-island'],
  ...Object.fromEntries([1, 2, 3, 4, 5].map(i => [`entry ${i}`, [`.ff-dock>:nth-child(${i})`, `.sod29-command-island>button:nth-of-type(${i})`]])),
  ...Object.fromEntries([1, 2, 3, 4, 5].map(i => [`icon ${i}`, [`.ff-dock>:nth-child(${i}) svg`, `.sod29-command-island>button:nth-of-type(${i}) svg`]])),
};
const readFrame = side => page => page.evaluate(([pairs, side]) => Object.fromEntries(Object.entries(pairs).map(([name, selectors]) => {
  const node = [...document.querySelectorAll(selectors[side])].find(item => item.getBoundingClientRect().width);
  if (!node) return [name, null];
  const box = node.getBoundingClientRect();
  return [name, { box: [box.left, box.top, box.width, box.height], color: getComputedStyle(node.matches('svg') ? node : [...node.querySelectorAll('svg')].at(-1) || node).color, name: node.textContent.replace(/\s+/g, ' ').trim() }];
})), [FRAME_PAIRS, side]);
for (const [width, height, theme, path] of [[390, 844, 'dark', '/world'], [390, 844, 'light', '/'], [390, 844, 'parchment', '/start'], [1000, 800, 'dark', '/world'], [1200, 800, 'parchment', '/2029/posts'], [1440, 900, 'dark', '/'], [1440, 900, 'light', '/world']]) {
  test(`the first frame of ${path} at ${width}px in ${theme} stands where the real frame settles`, {timeout:60000}, async () => {
    const fixture = await startFixture();
    let browser;
    try {
      browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:fixture.chromiumArgs, env:fixture.browserEnv});
      const phone = width < 700, seen = [];
      for (const held of [true, false]) {
        const context = await browser.newContext({viewport:{width,height}, isMobile:phone, hasTouch:phone, ignoreHTTPSErrors:true, reducedMotion:'reduce'});
        await context.addInitScript(preset => localStorage.setItem('sod2029:theme-preset', preset), theme);
        const page = await context.newPage();
        if (held) await page.route(/\/assets\/.*\.js/, () => {});
        await page.goto(fixture.origin+path, {waitUntil:'commit'});
        if (held) await page.locator('.ff-dock').waitFor();
        else {
          await page.locator('.sod29-command-island>button').nth(4).waitFor();
          assert.equal(await page.locator('.sod29-first-frame').isVisible(), false, 'the drawing leaves with the opening');
        }
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(held ? 200 : 1500);
        seen.push(await readFrame(held ? 0 : 1)(page));
        await context.close();
      }
      const [drawn, real] = seen;
      for (const name of Object.keys(FRAME_PAIRS)) {
        assert.equal(!!drawn[name], !!real[name], `${name}: present in both`);
        if (!drawn[name]) continue;
        const off = Math.max(...drawn[name].box.map((value, i) => Math.abs(value - real[name].box[i])));
        // The Home strip has a 2px taller border box (royalHome337.css); every other part is the same to the pixel.
        assert.ok(off <= (name === 'strip' && path === '/' ? 2 : 1), `${name}: ${JSON.stringify(drawn[name].box)} → ${JSON.stringify(real[name].box)}`);
        // The wide day frame keeps its menu lines in the dark palace's bright gold (1.7:1 on a light ground); the drawing uses the light's own gold.
        if (/^(menu|entry [2345])/.test(name) && !(name === 'menu' && width > 980 && theme !== 'dark')) assert.equal(drawn[name].color, real[name].color, `${name}: colour`);
        if (/^entry [2345]/.test(name)) assert.equal(drawn[name].name, real[name].name, `${name}: the same words`);
      }
    } finally { await browser?.close(); await fixture.close(); }
  });
}

// The public words are drawn in the palace's own look, and stay what they are: visible text, below the frame, in readable contrast, for every reader.
const WORDS_FACTS = {
  '/': {kind:'home'}, '/map': {kind:'map'}, '/community/chat': {kind:'community-chat'},
  '/number/358': {kind:'number', value:358, anchor:{fact:'358 הוא הערך של משיח'}, posts:[], phrases:['משיח','נחש','גשנה','יבא שילה','חשן'].map(phrase => ({phrase, ragil:358}))},
};
for (const [theme, ground] of Object.entries({dark:['#080f20','#041325','#07040e'], light:['#f2f5fa','#f6f9ff'], parchment:['#f7f1e4','#f7e9ce']}))
  test(`the public words stand readable under the drawn frame in ${theme}`, {timeout:60000}, async () => {
    const fixture = await startFixture({documentFor: ({path, template}) => WORDS_FACTS[path] ? withFirstWords2029(template, firstWordsHtml2029(WORDS_FACTS[path])).html : null});
    let browser;
    try {
      browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:fixture.chromiumArgs, env:fixture.browserEnv});
      await Promise.all(Object.keys(WORDS_FACTS).flatMap(path => [320, 390, 1440].map(async width => {
        const context = await browser.newContext({viewport:{width,height:844}, ignoreHTTPSErrors:true, reducedMotion:'reduce'});
        await context.addInitScript(preset => { localStorage.setItem('sod2029:theme-preset', preset); window.shifts = 0; new PerformanceObserver(list => { for (const entry of list.getEntries()) { window.shifts += entry.value; (window.moved ||= []).push(...(entry.sources || []).map(source => `${source.node?.nodeName || '?'}.${String(source.node?.className?.baseVal ?? source.node?.className ?? '').slice(0, 60)} ${Math.round(source.previousRect.y)}>${Math.round(source.currentRect.y)} ${Math.round(source.previousRect.x)}>${Math.round(source.currentRect.x)}`)); } }).observe({type:'layout-shift', buffered:true}); }, theme);
        const page = await context.newPage();
        await page.route(/\/assets\/.*\.js/, () => {});
        await page.goto(fixture.origin+path, {waitUntil:'commit'});
        await page.locator('[data-first-words] h1').waitFor();
        await page.evaluate(() => document.fonts.ready);
        const seen = await page.evaluate(grounds => {
          const canvas = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
          const light = color => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
          const words = document.querySelector('[data-first-words]');
          const text = [...words.querySelectorAll('h1,h2,p,a,li span')].map(node => { const a = light(getComputedStyle(node).color); return [node.textContent.slice(0, 30), Math.min(...grounds.map(ground => { const b = light(ground); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }))]; });
          const box = words.querySelector('h1').getBoundingClientRect(), strip = document.querySelector('.ff-strip').getBoundingClientRect();
          return {poor: text.filter(([, ratio]) => ratio < 4.5), top: box.top, strip: strip.bottom, overflow: document.documentElement.scrollWidth - innerWidth, shifts: window.shifts, moved: window.moved || [],
            hit: words.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)), small: [...words.querySelectorAll('ul a')].filter(a => a.closest('li').getBoundingClientRect().height < 44).length};
        }, ground);
        const at = `${path} ${width} ${theme}`;
        assert.deepEqual(seen.poor, [], at);
        assert.ok(seen.top >= seen.strip, `${at}: the heading (${seen.top}) is under the strip (${seen.strip})`);
        assert.ok(seen.overflow <= 0, `${at}: no sideways scroll`);
        assert.ok(seen.shifts < .001, `${at}: nothing moves (${seen.shifts}; ${seen.moved.join(' | ')})`);
        assert.equal(seen.hit, true, `${at}: nothing covers the heading`);
        assert.equal(seen.small, 0, `${at}: every row is a full touch target`);
        await context.close();
      })));
    } finally { await browser?.close(); await fixture.close(); }
  });

// The document can reach the browser in pieces, and a paint can fall between the opening shell and the script that writes the page's address.
// The drawn frame may stand only where it stays: it waits for the address, and without scripts (no address ever comes) it is there at once.
test('a paint before the page knows its address moves nothing, and without scripts the frame is still drawn', {timeout:60000}, async () => {
  const html = withFirstWords2029(await readFile(new URL('../public-reading-deploy/.generated/2029.html', import.meta.url), 'utf8'), firstWordsHtml2029({kind:'home'})).html;
  const cut = html.indexOf('<script>document.currentScript.parentNode');
  assert.ok(cut > 0, 'the opening shell carries its address script');
  const server = createServer((request, response) => {
    if (request.url !== '/') { response.writeHead(404); response.end(); return; }
    response.writeHead(200, {'content-type':'text/html; charset=utf-8'});
    response.write(html.slice(0, cut)); setTimeout(() => response.end(html.slice(cut)), 500);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  let browser;
  try {
    browser = await chromium.launch({ ...LOCAL_ONLY, executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium'});
    const address = `http://127.0.0.1:${server.address().port}/`;
    await Promise.all([320, 390, 1440].flatMap(width => [true, false].map(async javaScriptEnabled => {
      const context = await browser.newContext({viewport:{width,height:844}, reducedMotion:'reduce', javaScriptEnabled});
      if (javaScriptEnabled) await context.addInitScript(() => {
        window.shifts = 0; window.tops = [];
        new PerformanceObserver(list => { for (const entry of list.getEntries()) window.shifts += entry.value; }).observe({type:'layout-shift', buffered:true});
        const look = () => { const strip = document.querySelector('.ff-strip'); if (strip?.getClientRects().length) { const top = strip.getBoundingClientRect().top; if (window.tops.at(-1) !== top) window.tops.push(top); } requestAnimationFrame(look); };
        requestAnimationFrame(look);
      });
      const page = await context.newPage();
      await page.goto(address, {waitUntil:'domcontentloaded'});
      await page.locator('.ff-strip').waitFor();
      if (javaScriptEnabled) {
        await page.waitForTimeout(700);
        const seen = await page.evaluate(() => ({shifts:window.shifts, tops:window.tops, at:document.querySelector('#root>.sod29-opening')?.getAttribute('data-at')}));
        assert.equal(seen.at, '/', `${width}: the address arrived`);
        assert.equal(seen.tops.length, 1, `${width}: the strip is drawn once, in its place (${seen.tops})`);
        assert.ok(seen.shifts < .001, `${width}: nothing moves (${seen.shifts})`);
      }
      await context.close();
    })));
  } finally { await browser?.close(); await new Promise(done => server.close(done)); }
});

test('a move between rooms keeps the palace on the screen while the next room loads', {timeout:60000}, async () => {
  const fixture = await startFixture({supabase: ({url}) => url.pathname.endsWith('/site_flags') ? {body:[{key:'lock_heichal', enabled:false, mode:null, message:null}]} : null});
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:fixture.chromiumArgs, env:fixture.browserEnv});
    const context = await browser.newContext({viewport:{width:390,height:844}, ignoreHTTPSErrors:true, reducedMotion:'reduce'}), page = await context.newPage();
    await page.goto(fixture.origin+'/world');
    await page.locator('.sod29-command-island>button').nth(4).waitFor();
    await page.route(/\/assets\/2029-Heichal2029Page.*\.js/, async route => { await new Promise(done => setTimeout(done, 900)); await route.continue(); });
    const frames = await page.evaluate(() => new Promise(done => {
      const seen = new Set(), until = performance.now() + 2500, shown = selector => !!document.querySelector(selector)?.getClientRects().length;
      const look = () => { seen.add(shown('.sod29-command-island') ? 'real' : shown('.sod29-first-frame') ? 'drawn' : 'none'); performance.now() < until ? requestAnimationFrame(look) : done([...seen]); };
      history.pushState({}, '', '/heichal'); dispatchEvent(new PopStateEvent('popstate', {state:{}})); requestAnimationFrame(look);
    }));
    assert.equal(frames.includes('none'), false, `every painted frame carries the palace: ${frames}`);
  } finally { await browser?.close(); await fixture.close(); }
});

// A slow device paints while it still reads the document. The answer stops here after every list item in turn: a list that is on screen with two of its five
// phrases moves when the others are read (.0040 on a number page at 1440, seen in CI on 25.12.2026). The words take no paint until they are whole.
test('public words that arrive in two parts are drawn once, whole', {timeout:60000}, async () => {
  const html = withFirstWords2029(await readFile(new URL('../public-reading-deploy/.generated/2029.html', import.meta.url), 'utf8'), firstWordsHtml2029(WORDS_FACTS['/number/358'])).html;
  const from = html.indexOf('<main class="sod29-first-words"'), cuts = [...html.slice(from, html.indexOf('</main>', from)).matchAll(/<\/(?:h1|p|li)>/g)].map(found => from + found.index + found[0].length);
  assert.ok(from > 0 && cuts.length >= 6, 'the document carries the words of the number');
  const server = createServer((request, response) => {
    const {pathname, searchParams} = new URL(request.url, 'http://localhost'), cut = Number(searchParams.get('cut'));
    if (pathname !== '/number/358') { response.writeHead(404); response.end(); return; }
    response.writeHead(200, {'content-type':'text/html; charset=utf-8'});
    response.write(html.slice(0, cut)); setTimeout(() => response.end(html.slice(cut)), 500);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  let browser;
  try {
    browser = await chromium.launch({ ...LOCAL_ONLY, executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium'});
    await Promise.all(cuts.map(async cut => {
      const context = await browser.newContext({viewport:{width:1440,height:844}, reducedMotion:'reduce'});
      // Only the document is under test: no other file comes, so the page reports by itself right after its last byte, before the opening gives up on them.
      const page = await context.newPage(), told = new Promise(done => page.exposeFunction('tell', done).then(async () => {
        await page.addInitScript(() => {
          let shifts = 0; new PerformanceObserver(list => { for (const entry of list.getEntries()) shifts += entry.value; }).observe({type:'layout-shift', buffered:true});
          document.addEventListener('DOMContentLoaded', () => setTimeout(() => window.tell({shifts, drawn:getComputedStyle(document.querySelector('[data-first-words]')).visibility}), 120));
        });
        await page.goto(`http://127.0.0.1:${server.address().port}/number/358?cut=${cut}`, {waitUntil:'commit'});
      }));
      const seen = await told;
      assert.equal(seen.drawn, 'visible', 'the whole words are on screen');
      assert.ok(seen.shifts < .001, `after "${html.slice(cut - 30, cut)}": nothing moves (${seen.shifts})`);
      await context.close();
    }));
  } finally { await browser?.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); }
});

// The site's font files are held back on purpose, each kind by a different time: the words are already on screen in the measured stand-ins, and a file that
// arrives late must not move the line being read. Same limit as above (.001). Before the words had their own `optional` faces this moved up to .05.
test('a font file that arrives after the public words are on screen moves nothing', {timeout:60000}, async () => {
  const fixture = await startFixture({documentFor: ({path, template}) => WORDS_FACTS[path] ? withFirstWords2029(template, firstWordsHtml2029(WORDS_FACTS[path])).html : null});
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:fixture.chromiumArgs, env:fixture.browserEnv});
    for (const [regular, bold, rubik] of [[300, 300, 900], [900, 300, 300], [900, 900, 900]])
      await Promise.all(Object.keys(WORDS_FACTS).flatMap(path => [320, 390].map(async width => {
        const context = await browser.newContext({viewport:{width,height:844}, ignoreHTTPSErrors:true, reducedMotion:'reduce'});
        await context.addInitScript(() => { localStorage.setItem('sod2029:theme-preset', 'light'); window.shifts = 0; new PerformanceObserver(list => { for (const entry of list.getEntries()) window.shifts += entry.value; }).observe({type:'layout-shift', buffered:true}); });
        const page = await context.newPage(), held = [];
        await page.route(/\/assets\/.*\.js/, () => {});
        await page.route(/\.woff2/, async route => {
          const url = route.request().url(); held.push(url);
          await new Promise(done => setTimeout(done, /NotoSansHebrew-Regular/.test(url) ? regular : /NotoSansHebrew-Bold/.test(url) ? bold : rubik));
          await route.continue().catch(() => {});
        });
        await page.goto(fixture.origin+path, {waitUntil:'commit'});
        await page.locator('[data-first-words] h1').waitFor();
        await page.waitForTimeout(1300);
        await page.evaluate(() => document.fonts.ready);
        const at = `${path} ${width}, fonts after ${regular}/${bold}/${rubik} ms`;
        assert.ok(held.some(url => /NotoSansHebrew-Regular/.test(url)) && held.some(url => /Rubik-Hebrew-Common/.test(url)), `${at}: both files were really held back`);
        const shifts = await page.evaluate(() => window.shifts);
        assert.ok(shifts < .001, `${at}: nothing moves (${shifts})`);
        await context.close();
      })));
  } finally { await browser?.close(); await fixture.close(); }
});
