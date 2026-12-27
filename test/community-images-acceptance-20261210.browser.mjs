// Acceptance for PR #1710 on the real built artifact: REAL image files of different shapes (wide, tall, portrait, small), no distortion,
// centered, enlarge, likes beside them with a real avatar, layout shift, request weight, and all three palettes. Local data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {startFixture} from './helpers/authBrowserFixture.mjs';
const require=createRequire(import.meta.url);
let pw;for(const name of ['playwright','@playwright/test']){try{pw=require(name);break;}catch{}}
assert.ok(pw,'Browser required; never skip Community acceptance');
const executablePath=process.env.CHROMIUM_PATH||process.env.CHROMIUM_EXECUTABLE_PATH;
const id=n=>`11111111-1111-4111-8111-${String(n).padStart(12,'0')}`;
const storage=n=>`https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/community/22222222-2222-4222-8222-${String(n).padStart(12,'0')}.jpg`;
const real=[
 {file:'public/fb-cover-1820.jpg',w:1702,h:630,type:'image/jpeg'},
 {file:'public/seals/1820-poster.jpg',w:1024,h:1536,type:'image/jpeg'},
 {file:'public/dimension-five-night-mobile-v2-720x1280-b062e53195ec.webp',w:720,h:1280,type:'image/webp'},
 {file:'public/raza-deshabbat-910-cube.jpg',w:820,h:297,type:'image/jpeg'},
].map((item,i)=>({...item,bytes:readFileSync(item.file),url:storage(i+1)}));
const longText=Array.from({length:12},(_,i)=>`שורה ${i+1} של טקסט מחקר ארוך`).join('\n');
const luminance=([r,g,b])=>{const f=c=>{c/=255;return c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;};return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);};
for(const [width,preset] of [[390,'dark'],[390,'light'],[390,'parchment'],[1280,'dark']])
 test(`${width}px ${preset}: real pictures whole and centered, enlarge, likes with a real avatar, small layout shift`,{timeout:120000},async()=>{
  const pictureRows=real.map((item,i)=>({id:id(i+1),parent_id:null,origin:'community_2029',author_name:'בודק תמונות',title:null,created_at:'2026-11-12T12:00:00Z',is_deleted:false,total_count:4,
   body:`${i===0?longText+'\n\n':''}📎 קובץ ${i+1}\n${item.url}`,reactions:{likes:5,community_likes:2}}));
  // Plain messages between the third and the last picture put the last one far below the first screen, so lazy loading is decided by the
  // page and not by how compact the rows happen to be (the browser's distance threshold depends on the connection it estimates).
  const filler=Array.from({length:10},(_,i)=>({id:id(100+i),parent_id:null,origin:'community_2029',author_name:'בודק רצף',title:null,created_at:'2026-11-12T12:00:00Z',is_deleted:false,total_count:4,
   body:Array.from({length:4},(_,j)=>`שורה ${j+1} בהודעת הרצף ${i+1}`).join('\n'),reactions:{likes:0,community_likes:0}}));
  const rows=[...pictureRows.slice(0,3),...filler,pictureRows[3]];
  const requested=[];
  const fixture=await startFixture({supabase:({url,headers,body})=>{
   if(url.pathname.startsWith('/storage/v1/')){const item=real.find(r=>url.pathname.endsWith(r.url.split('/').pop()));if(item){requested.push({path:url.pathname,bytes:item.bytes.length});return {type:item.type,body:item.bytes};}}
   if(url.pathname==='/rest/v1/users')return {body:headers.accept?.includes('application/vnd.pgrst.object+json')?null:[]};
   if(url.pathname==='/rest/v1/rpc/community_feed_page'||url.pathname==='/rest/v1/rpc/community_feed_page_v2')return {body:rows};
   if(url.pathname==='/rest/v1/rpc/community_thread_updates')return {body:JSON.parse(body).p_cursors.map(c=>({root_id:c.root_id,new_count:0,first_reply_id:null,first_path:null}))};
   if(url.pathname==='/rest/v1/rpc/community_message_context')return {body:rows.filter(r=>r.id===JSON.parse(body).p_id)};
   if(url.pathname==='/rest/v1/rpc/community_like_summaries_v1')return {body:Object.fromEntries(JSON.parse(body).p_ids.map(i=>[i,{total:2,liked_by_me:false,accounts:[{name:'חברה עם תמונה',avatar_url:'https://lh3.googleusercontent.com/a/fixture=s96-c'},{name:'חבר ללא תמונה',avatar_url:null}]}]))};
   return null;
  }});
  const browser=await pw.chromium.launch({executablePath,headless:true,args:fixture.chromiumArgs,env:fixture.browserEnv});
  try{
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height:900},locale:'he-IL',serviceWorkers:'allow'});
   await context.addInitScript(preset=>{localStorage.setItem('sod_legacy_newsletter_invite_until',String(Date.now()+86400000));localStorage.setItem('sod2029:theme-preset',preset);localStorage.setItem('sod2029:theme-preset-seeded','1');
    window.__cls=0;new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__cls+=e.value;}).observe({type:'layout-shift',buffered:true});},preset);
   await context.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({status:200,contentType:'image/png',body:readFileSync('public/crown-icon.png')}));
   const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
   // A reader scrolls; an instant jump to a picture the browser has not fetched yet is not how people read, and would count the picture's own arrival as a shift.
   const glide=async locator=>{const target=await locator.evaluate(el=>Math.max(0,Math.round(el.getBoundingClientRect().top+scrollY-120)));
    const from=await page.evaluate(()=>Math.round(scrollY));const steps=Math.max(1,Math.ceil(Math.abs(target-from)/260));
    for(let k=1;k<=steps;k++){await page.evaluate(y=>scrollTo(0,y),Math.round(from+(target-from)*k/steps));await page.waitForTimeout(90);}
    await page.waitForTimeout(250);};
   const pictureArticle=i=>page.locator('article.sod29-community-thread:has(.sod29-community-media-item)').nth(i);
   await page.goto(fixture.origin+'/community/chat',{waitUntil:'domcontentloaded'});
   const media=page.locator('.sod29-community-media-item img');
   await media.first().waitFor();
   // lazy: pictures far below the first screen are not fetched before they approach
   const offsets=await page.evaluate(()=>[...document.querySelectorAll('.sod29-community-media-item img')].map(x=>Math.round(x.getBoundingClientRect().top+scrollY)));
   assert.ok(requested.length<real.length||width>=1280,'lazy loading: not every picture is fetched at once on a phone '+requested.length+' offsets '+JSON.stringify(offsets));
   // the first (long) message: collapsed text, the picture is there
   const first=page.locator('article.sod29-community-thread').first();
   await first.getByRole('button',{name:'קריאת ההודעה המלאה'}).waitFor();
   for(let i=0;i<real.length;i++){
    const item=pictureArticle(i).locator('.sod29-community-media-item');
    await glide(item);
    const img=item.locator('img');
    await page.waitForFunction(i=>{const x=document.querySelectorAll('.sod29-community-media-item img')[i];return x&&x.complete&&x.naturalWidth>0;},i);
    const natural=await img.evaluate(x=>({w:x.naturalWidth,h:x.naturalHeight}));
    const box=await img.boundingBox(), card=await pictureArticle(i).boundingBox();
    assert.ok(Math.abs(box.width/box.height-natural.w/natural.h)<0.03,`picture ${i+1}: natural ratio kept (no crop, no distortion) ${JSON.stringify({box,natural})}`);
    assert.ok(box.height<=441,`picture ${i+1}: height bounded ${box.height}`);
    assert.ok(box.width<=natural.w+1,`picture ${i+1}: never upscaled`);
    assert.ok(box.x>=0&&box.x+box.width<=width+1,`picture ${i+1}: no overflow`);
    assert.ok(Math.abs(box.x+box.width/2-(card.x+card.width/2))<=Math.max(24,card.width*0.06),`picture ${i+1}: centered`);
   }
   // enlarge: the existing enlarger shows the stored original
   await page.locator('.sod29-community-media-item').nth(1).click();
   const dialog=page.getByRole('dialog');await dialog.waitFor();
   await page.waitForFunction(()=>{const x=document.querySelector('[role="dialog"] img');return x&&x.complete&&x.naturalWidth>0;});
   assert.match(await dialog.locator('img').first().getAttribute('src'),/1820|22222222-2222-4222-8222-000000000002/);
   await dialog.getByRole('button',{name:'סגור',exact:true}).click();await dialog.waitFor({state:'hidden'});
   // likes beside the picture: a direct like button and a real avatar from the batched summary
   const stack=page.getByRole('button',{name:/^מי סימנו לייק/}).first();
   await stack.waitFor();await stack.evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.waitForFunction(()=>{const x=document.querySelector('button[aria-label^="מי סימנו לייק"] img');return x&&x.complete&&x.naturalWidth>0;});
   // Smooth scroll can still be moving when the avatar finishes loading.
   // Require the actual sampled figure to settle before reading screen coordinates.
   const figure=stack.locator('span').last();
   await figure.evaluate(async el => {
    const start=performance.now(); let last=null, stable=0;
    while(performance.now()-start<3000){
     await new Promise(requestAnimationFrame);
     const r=el.getBoundingClientRect(), pos=[scrollY,r.x,r.y,r.width,r.height].join(',');
     if(pos===last && r.top>=0 && r.bottom<=innerHeight && Math.abs(r.top+r.height/2-innerHeight/2)<2){if(++stable>=3)return;}else stable=0;
     last=pos;
    }
    throw Error('Unstable or uncentered figure before pixel sampling');
   });
   const sb=await stack.boundingBox();assert.ok(sb.height>=44&&sb.width>=44,'tap target');
   if(process.env.COMMUNITY_REACTION_SCREENSHOTS)await page.screenshot({path:`${process.env.COMMUNITY_REACTION_SCREENSHOTS}/acceptance-${width}-${preset}.png`,animations:'disabled'});
   // the +N figure and the avatar row are readable in this palette (WCAG AA 4.5:1 against the effective background)
   // measured against the REAL rendered pixels next to the "+N" figure (the surface is translucent, so no CSS ancestor gives the true background)
   const fb=await figure.boundingBox();
   const png=await page.screenshot({animations:'disabled'});
   assert.deepEqual(await figure.boundingBox(),fb,'Figure moved during pixel sampling');
   const {data,info}=await (await import('sharp')).default(png).removeAlpha().raw().toBuffer({resolveWithObject:true});
   const at=(x,y)=>{const o=(Math.round(y)*info.width+Math.round(x))*3;return [data[o],data[o+1],data[o+2]];};
   const bgPixel=at(Math.max(1,fb.x-3),fb.y+fb.height/2);
   const contrast={fg:await figure.evaluate(el=>getComputedStyle(el).color.match(/[\d.]+/g).map(Number).slice(0,3)),bg:bgPixel};
   const l1=luminance(contrast.fg),l2=luminance(contrast.bg);
   const ratio=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
   assert.ok(ratio>=4.5,`${preset}: contrast of the likers figure ${ratio.toFixed(2)} ${JSON.stringify(contrast)}`);
   // layout shift and weight
   await page.waitForTimeout(800);
   const cls=await page.evaluate(()=>window.__cls);
   assert.ok(cls<=0.1,`${preset}: cumulative layout shift ${cls}`);
   const bytes=requested.reduce((n,r)=>n+r.bytes,0);
   console.log(JSON.stringify({width,preset,cls:+cls.toFixed(4),pictureRequests:requested.length,pictureBytes:bytes,contrast:+ratio.toFixed(2)}));
   assert.deepEqual(errors,[]);await context.close();
  }finally{await browser.close();await fixture.close();}
 });

// A slow server (27.12.2026), and a feed that does not say how many replies each message has: the preview asks for every message that comes near,
// also for one that turns out to have none. A waiting row opened and closed again there, 62px each time, under the reader (measured 0.24 at 1280 and
// 0.36 at 390 with an answer after 1.5s). The worker proves the message is public (community_message_context) before it reads its replies.
for(const width of [390,1280])
 test(`${width}px: a slow answer about replies does not move the messages the reader is on`,{timeout:60000},async()=>{
  const rows=Array.from({length:12},(_,i)=>({id:id(200+i),parent_id:null,origin:'community_2029',author_name:'בודק רצף',title:null,created_at:'2026-11-12T12:00:00Z',is_deleted:false,total_count:12,
   body:Array.from({length:4},(_,j)=>`שורה ${j+1} בהודעה ${i+1}`).join('\n'),reactions:{likes:0,community_likes:0}}));
  let asked=0;
  const fixture=await startFixture({supabase:async({url,body})=>{
   if(url.pathname==='/rest/v1/rpc/community_feed_page'||url.pathname==='/rest/v1/rpc/community_feed_page_v2')return {body:rows};
   if(url.pathname==='/rest/v1/rpc/community_thread_updates')return {body:JSON.parse(body).p_cursors.map(c=>({root_id:c.root_id,new_count:0,first_reply_id:null,first_path:null}))};
   if(url.pathname==='/rest/v1/rpc/community_message_context'){asked++;await new Promise(done=>setTimeout(done,1500));return {body:rows.filter(r=>r.id===JSON.parse(body).p_id)};}
   if(url.pathname==='/rest/v1/rpc/community_replies_page')return {body:[]};
   return null;
  }});
  const browser=await pw.chromium.launch({executablePath,headless:true,args:fixture.chromiumArgs,env:fixture.browserEnv});
  try{
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height:900},locale:'he-IL',serviceWorkers:'allow'});
   await context.addInitScript(()=>{localStorage.setItem('sod_legacy_newsletter_invite_until',String(Date.now()+86400000));
    window.__waited=0;new MutationObserver(()=>{for(const x of document.querySelectorAll('.sod29-community-feed .sod29-community-replies .waiting-line'))if(x.getClientRects().length)window.__waited++;}).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});});
   const page=await context.newPage();
   await page.goto(fixture.origin+'/community/chat',{waitUntil:'domcontentloaded'});
   const messages=page.locator('.sod29-community-feed article.sod29-community-thread');await messages.nth(11).waitFor({state:'attached'});
   const top=()=>messages.evaluateAll(all=>all.map(x=>Math.round(x.getBoundingClientRect().top+scrollY)));
   await page.waitForFunction(()=>document.fonts.status==='loaded');const before=await top();
   await page.waitForTimeout(2200);const after=await top();
   assert.ok(asked>0,'the preview asked about replies');
   assert.equal(await page.evaluate(()=>window.__waited),0,'no waiting row opens for replies nobody knows of');
   assert.deepEqual(after.map((y,i)=>y-after[0]-(before[i]-before[0])),after.map(()=>0),'the messages keep their places');
   await context.close();
  }finally{await browser.close();await fixture.close();}
 });
