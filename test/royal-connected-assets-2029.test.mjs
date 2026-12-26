import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';

test('connected palace derivatives are document-owned, fingerprinted, responsive and immutable',()=>{
 const source=fs.readFileSync('src/lib/brandAssets2029.js','utf8');
 const document=fs.readFileSync('scripts/lib/royal-backdrop-document.mjs','utf8');
 const urls=[...source.matchAll(/"(\/backgrounds\/2029\/royal-connected-[^"]+)"/g)].map(x=>x[1]);
 assert.equal(urls.length,4);
 for(const url of urls){
  const bytes=fs.readFileSync('public'+url);
  assert.ok(url.includes(createHash('sha256').update(bytes).digest('hex').slice(0,12)));
  assert.ok(bytes.length < (url.includes('mobile') ? 30100 : 89135));
  for(const config of ['public-reading-deploy/vercel.json']){
   const rules=JSON.parse(fs.readFileSync(config)).headers;
   const idx=rules.findIndex(x=>x.source===url);
   assert.ok(idx>rules.findIndex(x=>x.source==='/(.*)'));
   assert.ok(rules[idx].headers.some(x=>x.key==='Cache-Control'&&x.value==='public, max-age=31536000, immutable'));
  }
 }
 assert.match(document,/type="image\/avif"/);assert.match(document,/type="image\/webp"/);assert.doesNotMatch(document,/fetchpriority="low"/);
 const frame=fs.readFileSync('src/components/experience2029/SystemFrame2029.jsx','utf8');
 const app=fs.readFileSync("src/App2029.jsx","utf8");
 assert.doesNotMatch(app,/RoyalBackdrop/,'no React mount or client dependency delays the document background');
 assert.match(document,/replace\(\/<body/,'picture belongs to the document outside React root');
 const config=fs.readFileSync('vite.config.js','utf8');
 assert.match(config,/transformIndexHtml\(html\) \{\s*const document = royalBackdropDocument2029\(html\)/);
 assert.doesNotMatch(config,/process\.env\.VITE_ROYAL_FOUNDATION_PREVIEW/,'the palace is the only build; no variable selects it');
 assert.match(config,/return document\.replace\('<\/head>',/);
 assert.doesNotMatch(frame,/RoyalBackdrop2029/);
 assert.match(frame,/introVariant === "none" \? "none"/);
 assert.match(frame,/filter\(item => item.key !== "page"\)/);
 assert.doesNotMatch(fs.readFileSync('src/components/experience2029/RoyalIntro2029.jsx','utf8'),/<picture/);
});

test('approved cipher and calculator routes each mount their section statistics once',()=>{
 for(const [file,pulse] of [
   ['Calculator2029Page', '<SectionPulseSlot2029 weekly section="calculator" />'],
   // ZURIEL 24.12.2026: the full Diamond calculator shows the statistics row at its head, so the weekly counter stays only where that row is absent.
   ['CalculatorPro2029Page', 'trailing={quick || !DIAMOND ? <SectionPulseSlot2029 inline weekly section="calculator" /> : null}'],
 ]) {
  const page=fs.readFileSync('src/pages/'+file+'.jsx','utf8');
  assert.equal(page.split(pulse).length-1,1,file);
  assert.doesNotMatch(page,/NowPulseLineSlot2029|CalculatorPulseLineSlot2029/);
 }
 assert.equal(fs.readFileSync('src/components/gematria2029/CalculatorDiamond2029.jsx','utf8').split('<SectionPulseSlot2029 section="calculator"/>').length-1,1,'the full calculator head mounts the row once');
 assert.doesNotMatch(fs.readFileSync('src/pages/CommunityCalculator2029Page.jsx','utf8'),/SectionPulseSlot2029|NowPulseLineSlot2029|CalculatorPulseLineSlot2029/);
 const now=fs.readFileSync('src/components/experience2029/NowPublications2029.jsx','utf8');
 assert.doesNotMatch(now,/SectionPulseSlot2029|CalculatorPulseLineSlot2029/);
 assert.equal((now.match(/<RoyalGaugeSlot2029\b/g)||[]).length,1,'the Now pulse is declared once, in one place');
 // ZURIEL 25.11.2026 (no empty places on the Home either): the same line, mounted once on the Home, lazily.
 assert.equal((fs.readFileSync('src/components/experience2029/HomeComposition2029.jsx','utf8').match(/<RoyalGaugeSlot2029\b/g)||[]).length,1,'the Home mounts the pulse line once');
 const number=fs.readFileSync('src/pages/Number2029Page.jsx','utf8');
 assert.equal(number.split('<SectionPulseSlot2029 inline section="number" value={root} />').length-1,1);
 const library=fs.readFileSync('src/pages/PublicLibraryContinuity2029Page.jsx','utf8');
 assert.equal((library.match(/<SectionPulseSlot2029\b/g)||[]).length,1,'the library declares a single statistics mount');
 assert.match(library,/const cipherList = kind === "codes" && !slug;/);
 assert.match(library,/\{cipherList \? <SectionPulseSlot2029 weekly section="els" \/> : null\}/,
  'the library shows the weekly count only on cipher collection pages');
 const els=fs.readFileSync('src/pages/Els2029Page.jsx','utf8');
 assert.equal((els.match(/^    <RoyalGaugeSlot2029 screen="els" \/>$/gm)||[]).length,1,'the saved and unified cipher views retain the weekly count');
});


test('retired page backgrounds and early fetches cannot compete with the document-owned image',()=>{
 for(const file of ['src/pages/community2029.css','src/pages/post2029-legacy-grade.css','src/components/experience2029/homeComposition2029.css','src/components/experience2029/guestNewsletterInvite2029.css'])
  assert.doesNotMatch(fs.readFileSync(file,'utf8'),/url\(|var\(--(?:post-background|home-atmosphere)/);
 assert.doesNotMatch(fs.readFileSync('src/components/experience2029/GuestNewsletterInvite2029.jsx','utf8'),/HOME_ATMOSPHERE/);
 const early=fs.readFileSync('src/lib/homeAtmospherePreload2029.js','utf8');
 assert.doesNotMatch(early,/createElement|appendChild|function run\(/);
 assert.doesNotMatch(early,/startHomePinnedLeadEarly2029|preloadPinnedCover2029/);
 assert.doesNotMatch(fs.readFileSync('src/lib/research/post2029ReadingProjection.js','utf8'),/preloadPostBackground2029/);
});
