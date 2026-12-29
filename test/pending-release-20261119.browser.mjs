// Combined release acceptance through the compiled public site, real worker and CSP.
// Every remote request is served by the existing local fixture; no live writes or AI.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
const id=n=>`11111111-1111-4111-8111-${String(n).padStart(12,'0')}`;
const message=(n,parent=null)=>({id:id(n),parent_id:parent,author_name:'בודק',origin:'community_2029',body:`הודעת בדיקה ${n}`,created_at:'2026-11-18T12:00:00Z',reactions:{},is_deleted:false,total_count:1,reply_count:parent?0:1});
async function openFixture(supabase,run){
 const fixture=await startFixture({deploymentCsp:true,supabase});
 const browser=await chromium.launch({headless:true,executablePath,args:fixture.chromiumArgs,env:fixture.browserEnv});
 try{await run(fixture,browser);}finally{await browser.close();await fixture.close();}
}
const contextOptions=width=>({ignoreHTTPSErrors:true,viewport:{width,height:900},locale:'he-IL',reducedMotion:'reduce'});

// The palace header (22.12.2026): one display centre holds the three palettes, the crown is the centre of the window.
for(const theme of ['dark','light','parchment']) test(`combined top bar: ${theme}, display centre at nine widths and a centred crown`,{timeout:90000},async()=>{
 await openFixture(null,async(fixture,browser)=>{
  const context=await browser.newContext(contextOptions(390));
  await context.addInitScript(theme=>localStorage.setItem('sod2029:theme-preset',theme),theme);
  const page=await context.newPage();await page.goto(fixture.origin+'/community/chat');
  const trigger=page.locator('.sod29-header .rs-display');await trigger.waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for(const width of [360,375,390,414,480,600,768,1024,1440]){
   await page.setViewportSize({width,height:900});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await trigger.locator(':scope > svg').isVisible(),true,`${width}: display glyph`);
   const box=await trigger.boundingBox();assert.ok(box.height>=44&&box.width>=44,`${width}: display target ${box.width}x${box.height}`);
   const head=await page.evaluate(()=>{
    const middle=el=>{const r=el.getBoundingClientRect();return (r.left+r.right)/2;};
    const shown=[...document.querySelectorAll('.sod29-header :is(a,button)')].map(el=>el.getBoundingClientRect()).filter(r=>r.width>0).sort((x,y)=>x.left-y.left);
    return {crown:middle(document.querySelector('.sod29-header-crown'))-middle(document.documentElement),
     overlap:shown.some((r,i)=>i>0&&r.left<shown[i-1].right-1&&r.top<shown[i-1].bottom&&r.bottom>shown[i-1].top),fits:document.documentElement.scrollWidth<=innerWidth};
   });
   assert.ok(Math.abs(head.crown)<=1,`${width}: the crown is centred (${head.crown})`);
   assert.equal(head.overlap,false,`${width}: no header control covers another`);
   assert.equal(head.fits,true,`${width}: no sideways scroll`);
  }
  await trigger.click();
  const palettes=page.getByRole('dialog',{name:'תצוגה ונגישות'}).locator('.sod29-palace-options').first().getByRole('button');
  await palettes.first().waitFor();
  assert.deepEqual(await palettes.evaluateAll(all=>all.map(b=>[b.textContent.trim(),b.getAttribute('aria-pressed')])),
   [['יום',String(theme==='light')],['קלף',String(theme==='parchment')],['לילה',String(theme==='dark')]]);
  await context.close();
 });
});

for(const width of [390,1440]) test(`combined Community ${width}: late update keeps the message still and one accessible reply toggle`,{timeout:60000},async()=>{
 let release,requested=false;
 const delayed=new Promise(resolve=>{release=resolve;});
 await openFixture(async({url,body})=>{
  const path=url.pathname, args=body.length?JSON.parse(body):{};
  if(/\/community_feed_page(?:_v2)?$/.test(path))return {body:[message(1)]};
  if(path.endsWith('/community_message_context'))return {body:args.p_id===id(2)?[message(2,id(1))]:[message(1)]};
  if(path.endsWith('/community_replies_page'))return {body:args.p_parent===id(1)?[message(2,id(1))]:[]};
  if(path.endsWith('/community_thread_updates')){
   const cursors=args.p_cursors;
   if(cursors.some(c=>Date.parse(c.created_at)>Date.parse('2026-01-01'))){requested=true;await delayed;}
   return {body:cursors.map(c=>({root_id:c.root_id,new_count:1,first_reply_id:id(2),first_path:[id(1),id(2)]}))};
  }
  return null;
 },async(fixture,browser)=>{
  const context=await browser.newContext(contextOptions(width));
  await context.addInitScript(({root})=>localStorage.setItem('sod29-community-reading-v1:guest',JSON.stringify({version:1,updatedAt:Date.now(),last:null,threads:[{root_id:root,message_id:root,created_at:'2026-11-19T12:00:00Z'}]})),{root:id(1)});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(fixture.origin+'/community/chat');
   const root=page.locator(`#message-${id(1)}`);await root.waitFor();await root.scrollIntoViewIfNeeded();
   await page.locator(`#message-${id(2)}`).waitFor();
   const until=Date.now()+10000;while(!requested&&Date.now()<until)await new Promise(r=>setTimeout(r,25));assert.ok(requested);
   await page.waitForTimeout(300);
   const before=(await root.boundingBox()).y;
   await page.evaluate(()=>{window.__releaseCls=0;new PerformanceObserver(list=>list.getEntries().forEach(e=>{if(!e.hadRecentInput)window.__releaseCls+=e.value;})).observe({type:'layout-shift'});});
   release();
   const group=root.locator('..');
   const toggle=group.locator(':scope > .sod29-community-thread-context > .sod29-community-replies-toggle');
   const notice=toggle.locator('.sod29-community-reply-indicator');
   await notice.waitFor();await page.waitForTimeout(300);
   assert.ok(Math.abs((await root.boundingBox()).y-before)<=1,'late notice preserves visible message position');
   assert.ok(await page.evaluate(()=>window.__releaseCls<=0.1),'unchanged CLS ceiling');
   assert.ok((await toggle.boundingBox()).height>=44,'the reply toggle retains the 44px target');
   assert.match(await toggle.getAttribute('aria-label'),/תגובה חדשה/);
   assert.equal(await toggle.count(),1);assert.equal(await group.locator(':scope > .sod29-community-replies > [data-close-at-end]').count(),0);
   await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
   assert.deepEqual(errors,[]);
  }finally{release();await context.close();}
 });
});

const image='https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/fixture/poster.png';
const streamVideo='https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/fixture/clip.mp4';
const matrixImage='https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/fixture/poster.png';
const savedAt='2026-11-19T12:00:00Z';
const post=(n,extra={})=>({id:n,slug:`release-fixture-${n}`,title:`תיעוד בדיקה ${n}`,excerpt:'תוכן בדיקה',author:'המערכת',categories:[],tags:[],source:'site',home_hidden:false,date:new Date().toISOString(),modified:new Date().toISOString(),image_url:image,...extra});
for(const width of [390,1440]) test(`combined Home ${width}: responsive media stays in cards and video remains explicit`,{timeout:90000},async()=>{
 // Leave older entries for the stream and the shelf after the front takes seven posts and two ciphers.
 const now=Date.now();
 const rows=[
  post(5107,{tags:['מפת המציאות'],categories:['סוד 1820']}),
  post(5108,{tags:['מפת המציאות'],categories:['שבילי שפה']}),
  post(5109,{tags:['מה קורה הבורא'],author:'אלון לוי'}),
  post(5110),post(5111),post(5112),post(5113),post(5114),post(5115),
 ].map((row,i)=>{
  const date=new Date(now-(i+1)*3600000).toISOString();
  return {...row,date,modified:date};
 });
 const cipher={id:id(19),slug:'release-cipher-fixture',title:'צופן בדיקה',search_term:'צופן בדיקה',scope:'torah',
  status:'published',visibility:'public',skip_distance:1820,created_at:savedAt,saved_shape:matrixImage};
 const arrivals=[1,2].map(n=>({...cipher,id:id(19+n),slug:'front-cipher-'+n,title:'צופן עדכונים '+n,library_published_at:new Date(now-n*60000).toISOString(),saved_mini:matrixImage}));
 const featuredVideo={id:'b83221ae-53bc-59f4-8cb6-158c852db7af',wp_gallery_id:1,name:'סרטון בדיקה',
  source:'update',published:1,min_tier:0,stream_at:savedAt,image_url:image,video:streamVideo};
 await openFixture(async({url,headers})=>{
  if(url.pathname==='/rest/v1/posts')return {body:headers.accept?.includes('object')?rows.find(r=>url.searchParams.get('id')===`eq.${r.id}`)||null:rows};
  if(url.pathname==='/rest/v1/els_records'&&url.searchParams.get('status')==='eq.published'&&url.searchParams.get('visibility')==='eq.public')return {body:[...arrivals,cipher]};
  if(url.pathname==='/rest/v1/home_videos')return {body:[{title:'סרטון משלים',slug:'fixture-video-card',poster_url:image,uploaded_at:savedAt}]};
  if(url.pathname==='/rest/v1/gallery_images'&&url.searchParams.get('id')===`eq.${featuredVideo.id}`)return {body:[featuredVideo]};
  return null;
 },async(fixture,browser)=>{
  const context=await browser.newContext(contextOptions(width)),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // The Home is the living layout (HOME_LIVING_DEFAULT): the same behaviours are checked on its own sections (ZURIEL 4.12.2026; the default layout's assertions are not weakened, they move with the markup).
  await page.goto(fixture.origin+'/');await page.locator('.hl29').waitFor();
  // The palace Home (ZURIEL 29.12.2026): the newest post leads, up to three that were not read stand under it by name, the approved ciphers are one line that opens
  // in its place, and "פתח עוד" opens the rest. No post and no cipher is dropped or listed twice.
  const latest=page.locator('[data-living-front="true"]');
  const ids=()=>latest.locator('[data-home-update-item]').evaluateAll(items=>items.map(el=>el.dataset.homeUpdateItem));
  await latest.scrollIntoViewIfNeeded();await latest.locator('[data-together="public_cipher"] > button').click();await latest.locator('[data-home-update-item^="cipher:"]').first().waitFor();
  // The registered book is told for the week of its real opening, so by the calendar it may or may not stand here.
  assert.deepEqual((await ids()).filter(id=>!id.startsWith('book:')),[...rows.slice(0,4).map(row=>'post:'+row.id),...arrivals.map(row=>'cipher:'+row.id)]);
  for(const [selector,expected] of [['.h29-lead-img',[320,480]]]){
   const img=latest.locator('img'+selector).first();await img.waitFor();
   const props=await img.evaluate(e=>({src:e.getAttribute('src'),srcset:e.getAttribute('srcset'),sizes:e.getAttribute('sizes')}));
   assert.match(props.src,/\/render\/image\/public\//);assert.equal(new URL(props.src).searchParams.get('resize'),'contain');
   for(const n of expected)assert.ok(props.srcset.includes(`width=${n}&`)&&props.srcset.includes(` ${n}w`),`${selector}: ${n} in ${props.srcset}`);
   assert.ok(props.sizes);
  }
  // Every stored picture in the updates is a sized copy, whatever row it stands in.
  assert.deepEqual(await latest.locator('img').evaluateAll(all=>all.map(e=>e.getAttribute('src')).filter(src=>/\/storage\/v1\//.test(src)&&!/\/render\/image\/public\//.test(src))),[]);
  await latest.getByRole('button',{name:'פתח עוד'}).click();
  await latest.locator(`[data-home-update-item="post:${rows.at(-1).id}"]`).waitFor();
  const opened=await ids();
  assert.deepEqual(opened.filter(id=>id.startsWith('post:')),rows.map(row=>'post:'+row.id));
  assert.deepEqual(opened.filter(id=>id.startsWith('cipher:')),[...arrivals,cipher].map(row=>'cipher:'+row.id));
  for(const arrival of arrivals)assert.equal(await page.locator(`.hl29 a[href="/codes/${arrival.slug}"]`).count(),1,'a cipher is listed once');
  // The stream loads when a reader comes near it; the jump to the updates above passed over it.
  await page.locator('#arrivals').scrollIntoViewIfNeeded();
  for(const section of ['#reality-stream','#home-dimension-five','#home-or-geula'])await page.locator(section).scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  // No film file is asked for before a deliberate press (ZURIEL 4.12.2026).
  assert.equal(await page.locator('video').evaluateAll(nodes=>nodes.every(v=>v.preload==='none'&&v.paused)),true);
  assert.equal(fixture.state.storage.some(r=>r.path.endsWith('/clip.mp4')),false);
  assert.ok(fixture.state.storage.some(r=>r.path.includes('/render/image/public/')),'transformed media requests reached the fixture');
  assert.equal(fixture.state.functions.filter(r=>r.path.endsWith('/ai-analyze')).length,0);assert.deepEqual(errors,[]);
  await context.close();
 });
});
