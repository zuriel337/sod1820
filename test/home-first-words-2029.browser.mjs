// Built artifact and real worker; first words use the production server helper.
// No external traffic. Missing worker is an explicit browser capability fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {dist, startFixture} from './helpers/authBrowserFixture.mjs';
import {firstWordsHtml2029,withFirstWords2029} from '../public-reading-deploy/first-words.js';
import {withRoutePreloads2029} from '../public-reading-deploy/route-preload.js';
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
   assert.equal(await words.locator('a').count(),5);assert.equal(await page.locator('#root .sod29-root').count(),0,'unsafe app never starts without its worker');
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

test('native public navigation and catalogue search work with JavaScript disabled', {timeout:60000}, async () => {
  const fixture = await startFixture({documentFor: ({template}) => withFirstWords2029(template, firstWordsHtml2029({kind:'home'})).html});
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:fixture.chromiumArgs, env:fixture.browserEnv});
    const page = await browser.newPage({viewport:{width:320,height:740}, ignoreHTTPSErrors:true, javaScriptEnabled:false});
    await page.goto(fixture.origin+'/');
    await page.getByLabel('פתח ניווט', {exact:true}).click();
    await page.getByRole('navigation', {name:'ניווט בזמן פתיחת העמוד'}).getByRole('link', {name:'פוסטים'}).click();
    assert.equal(new URL(page.url()).pathname, '/2029/posts');
    await page.locator('.sod29-opening-actions summary').last().click();
    await page.getByRole('searchbox', {name:'חיפוש בפוסטים'}).fill('תפילה');
    await page.getByRole('button', {name:'חיפוש',exact:true}).click();
    assert.equal(new URL(page.url()).searchParams.get('q'), 'תפילה');
  } finally { await browser?.close(); await fixture.close(); }
});

test('the real Home frame opens search while the Home module is held and keeps an in-progress native search', {timeout:60000}, async () => {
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
    await page.locator('.sod29-opening-actions summary').last().click();
    const native = page.getByRole('searchbox',{name:'חיפוש בפוסטים'});
    await native.fill('תפילה');
    heldFrame.resolve();
    await page.locator('#root .sod29-header').waitFor();
    assert.equal(await native.inputValue(),'תפילה');
    assert.equal(await native.evaluate(el=>el===document.activeElement),true);
    await page.locator('[data-first-words-slot] [data-first-words="home"]').waitFor();
    await native.blur();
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
  crown: ['.sod29-opening-crown img', '.sod29-header-crown>img'], menu: ['.sod29-opening-actions summary', '.sod29-mobile-menu-trigger,.sod29-logo-toggle'],
  account: ['.ff-login', '.sod29-header-workspace'], face: ['.ff-face', '.sod29-user-avatar.is-header'], display: ['.ff-show', '.rs-display'],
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
        if (/^(menu|entry [2345])/.test(name)) assert.equal(drawn[name].color, real[name].color, `${name}: colour`);
        if (/^entry [2345]/.test(name)) assert.equal(drawn[name].name, real[name].name, `${name}: the same words`);
      }
    } finally { await browser?.close(); await fixture.close(); }
  });
}
