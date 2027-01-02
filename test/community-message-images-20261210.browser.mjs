// Pictures attached to a public Community message: shown by default (also while the text is collapsed), centered and whole,
// small renditions, lazy, one compact strip for several, a press opens the existing Lightbox. Real built artifact and worker; local data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startFixture} from './helpers/authBrowserFixture.mjs';
const require=createRequire(import.meta.url);
let pw;for(const name of ['playwright','@playwright/test']){try{pw=require(name);break;}catch{}}
assert.ok(pw,'Browser required; never skip Community acceptance');
const executablePath=process.env.CHROMIUM_PATH||process.env.CHROMIUM_EXECUTABLE_PATH;
const id=n=>`11111111-1111-4111-8111-${String(n).padStart(12,'0')}`;
const file=n=>`https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/community/22222222-2222-4222-8222-${String(n).padStart(12,'0')}.png`;
const svg=(w,h)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#3a6bee"/><circle cx="${w/2}" cy="${h/2}" r="${Math.min(w,h)/3}" fill="#f6e27a"/></svg>`;
const longText=Array.from({length:14},(_,i)=>`שורה ארוכה מספר ${i+1} של טקסט מחקר`).join('\n');
for(const width of [390,1280])
 test(`${width}px: attached pictures show by default, centered and whole; read-more only expands the text; press enlarges`,{timeout:90000},async()=>{
  const rows=[
   {id:id(1),body:`${longText}\n\n📎 גיליון\n${file(1)}`},
   {id:id(2),body:`שלוש תמונות\n${file(2)}\n${file(3)}\n${file(4)}`},
   {id:id(3),body:'הודעה ללא תמונה'},
  ].map(r=>({parent_id:null,origin:'community_2029',author_name:'בודק תמונות',title:null,created_at:'2026-11-12T12:00:00Z',is_deleted:false,total_count:3,reactions:{},...r}));
  const imageRequests=[];
  const fixture=await startFixture({supabase:({url,headers,body})=>{
   if(url.pathname.startsWith('/storage/v1/')){imageRequests.push(url.pathname+url.search);return {type:'image/svg+xml',body:svg(800,300)};}
   if(url.pathname==='/rest/v1/users')return {body:headers.accept?.includes('application/vnd.pgrst.object+json')?null:[]};
   if(url.pathname==='/rest/v1/rpc/community_feed_page'||url.pathname==='/rest/v1/rpc/community_feed_page_v2')return {body:rows};
   if(url.pathname==='/rest/v1/rpc/community_thread_updates')return {body:JSON.parse(body).p_cursors.map(c=>({root_id:c.root_id,new_count:0,first_reply_id:null,first_path:null}))};
   if(url.pathname==='/rest/v1/rpc/community_message_context')return {body:rows.filter(r=>r.id===JSON.parse(body).p_id)};
   return null;
  }});
  const browser=await pw.chromium.launch({executablePath,headless:true,args:fixture.chromiumArgs,env:fixture.browserEnv});
  try{
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height:900},locale:'he-IL',serviceWorkers:'allow'});
   await context.addInitScript(()=>localStorage.setItem('sod_legacy_newsletter_invite_until',String(Date.now()+86400000)));
   const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(fixture.origin+'/community/chat',{waitUntil:'domcontentloaded'});
   const first=page.locator('article.sod29-community-thread').nth(0), second=page.locator('article.sod29-community-thread').nth(1), third=page.locator('article.sod29-community-thread').nth(2);
   // collapsed long text: the picture is already there, and the toggle is not a gate to it
   const toggle=first.getByRole('button',{name:'קריאת ההודעה המלאה'});
   await toggle.waitFor();
   const single=first.locator('.sod29-community-media-item img');
   await single.waitFor({state:'visible'});
   await page.waitForFunction(()=>{const i=document.querySelector('.sod29-community-media-item img');return i&&i.complete&&i.naturalWidth>0;});
   assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   const src=await single.getAttribute('src');
   assert.match(src,/\/storage\/v1\/render\/image\/public\/gallery\/community\/.*width=720.*resize=contain/,'a small, whole-image rendition is requested');
   assert.equal(await single.getAttribute('loading'),'lazy');
   // The place kept for Or HaGeula beside the messages closes when it has nothing to show (as here). Measured while it closed, the message stood 102px aside (27.12.2026).
   await page.waitForFunction(()=>{const slot=document.querySelector('.og29-slot');return !slot||slot.classList.contains('og29-rest')||!slot.matches('.waiting-line,[aria-busy="true"]');});
   // centered, not cropped/distorted (object-fit contain, natural ratio), inside the viewport
   // The picture, its image and the message are read in one moment: read one after the other, a slow machine moved the message between two readings and the picture seemed 102px aside (31.12.2026).
   const {box,imageBox,article}=await first.evaluate(message=>{const at=node=>{const r=node.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},item=message.querySelector('.sod29-community-media-item');return {box:at(item),imageBox:at(item.querySelector('img')),article:at(message)};});
   assert.ok(box.x>=0&&box.x+box.width<=width+1,'no horizontal overflow');
   assert.ok(Math.abs((box.x+box.width/2)-(article.x+article.width/2))<=Math.max(24,article.width*0.06),'picture is centered in the message '+JSON.stringify({box,article}));
   assert.ok(Math.abs(imageBox.width/imageBox.height-800/300)<0.05,'natural ratio kept: no distortion or crop');
   assert.equal(await first.locator('a.sod29-community-attachment-image').count(),0);
   // read-more expands the text only: still exactly one picture, none duplicated
   await toggle.click();
   await first.getByRole('button',{name:'צמצום ההודעה'}).waitFor();
   assert.equal(await first.locator('.sod29-community-media-item').count(),1);
   assert.equal(await first.locator('a.sod29-community-attachment-image').count(),0);
   await first.getByRole('button',{name:'צמצום ההודעה'}).click();
   // several pictures: one compact strip
   await second.locator('.sod29-community-media[data-count="3"] .sod29-community-media-item').first().waitFor();
   assert.equal(await second.locator('.sod29-community-media-item').count(),3);
   assert.equal(await second.locator('.sod29-community-media').count(),1);
   // no picture: no strip
   assert.equal(await third.locator('.sod29-community-media').count(),0);
   // a press opens the existing enlarger (loaded only then); closing returns to the page
   assert.equal(await page.getByRole('dialog').count(),0);
   await first.locator('.sod29-community-media-item').click();
   await page.getByRole('dialog').waitFor();
   await page.getByRole('dialog').getByRole('button',{name:'סגור',exact:true}).click();
   await page.getByRole('dialog').waitFor({state:'hidden'});
   assert.ok(imageRequests.some(path=>path.includes('/render/image/public/')),'renditions, not the stored originals, were fetched for the strip');
   if(process.env.COMMUNITY_REACTION_SCREENSHOTS)await page.screenshot({path:`${process.env.COMMUNITY_REACTION_SCREENSHOTS}/images-${width}.png`,animations:'disabled'});
   assert.deepEqual(errors,[]);await context.close();
  }finally{await browser.close();await fixture.close();}
 });
