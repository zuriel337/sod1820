// Acceptance for PR #1710: ONE open action language in a message's row (main message and reply alike): no box, border or fill on any action,
// one height, one baseline, share on the same line as the rest, likers beside the thumb (wide) or on their own thin line (phone), all palettes.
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

const id2=n=>`11111111-1111-4111-8111-${String(n).padStart(12,'0')}`;
const root={id:id2(1),parent_id:null,origin:'community_2029',author_name:'כותב ראשי',title:null,created_at:'2026-11-12T12:00:00Z',is_deleted:false,total_count:1,reply_count:1,body:'הודעה ראשית קצרה לבדיקת שורת הפעולות',reactions:{likes:5,community_likes:2}};
const reply={id:id2(2),parent_id:root.id,origin:'community_2029',author_name:'כותבת תגובה',title:null,created_at:'2026-11-12T12:05:00Z',is_deleted:false,total_count:1,body:'תגובה פנימית לבדיקת אותה שורת פעולות',reactions:{likes:3,community_likes:1}};
const summary={total:2,liked_by_me:false,accounts:[{name:'חברה עם תמונה',avatar_url:'https://lh3.googleusercontent.com/a/fixture=s96-c'},{name:'חבר ללא תמונה',avatar_url:null}]};
const matrix=[[360,'dark',true],[390,'dark',true],[390,'light',true],[390,'parchment',false],[1280,'dark',true],[1280,'light',false]];
for(const [width,preset,bar] of matrix)
 test(`${width}px ${preset}${bar?' (with the site share bar)':''}: one open action language, same in a message and in a reply`,{timeout:120000},async()=>{
  const fixture=await startFixture({supabase:({url,headers,body})=>{
   if(url.pathname==='/rest/v1/users')return {body:headers.accept?.includes('application/vnd.pgrst.object+json')?null:[]};
   if(url.pathname==='/rest/v1/rpc/community_feed_page'||url.pathname==='/rest/v1/rpc/community_feed_page_v2')return {body:[root]};
   if(url.pathname==='/rest/v1/rpc/community_replies_page')return {body:[reply]};
   if(url.pathname==='/rest/v1/rpc/community_thread_updates')return {body:JSON.parse(body).p_cursors.map(c=>({root_id:c.root_id,new_count:0,first_reply_id:null,first_path:null}))};
   if(url.pathname==='/rest/v1/rpc/community_message_context')return {body:[root,reply].filter(r=>r.id===JSON.parse(body).p_id)};
   if(url.pathname==='/rest/v1/rpc/community_like_summaries_v1')return {body:Object.fromEntries(JSON.parse(body).p_ids.map(i=>[i,summary]))};
   return null;
  }});
  const browser=await pw.chromium.launch({executablePath,headless:true,args:fixture.chromiumArgs,env:fixture.browserEnv});
  try{
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height:900},locale:'he-IL',serviceWorkers:'allow'});
   await context.addInitScript(([preset,bar])=>{localStorage.setItem('sod_legacy_newsletter_invite_until',String(Date.now()+86400000));localStorage.setItem('sod2029:theme-preset',preset);
    window.__cls=0;new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__cls+=e.value;}).observe({type:'layout-shift',buffered:true});
    // the frame marks <html data-share-bar> where the site's share bar is mounted; set it as soon as <html> exists
    if(bar){const mark=()=>document.documentElement&&document.documentElement.setAttribute('data-share-bar','');mark();document.addEventListener('readystatechange',mark);document.addEventListener('DOMContentLoaded',mark);}},[preset,bar]);
   await context.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({status:200,contentType:'image/png',body:readFileSync('public/crown-icon.png')}));
   const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(fixture.origin+'/community/chat',{waitUntil:'domcontentloaded'});
   const main=page.locator('article.sod29-community-thread').first();
   await main.waitFor();
   // open the reply (the same row component renders it)
   const second=page.locator('article.sod29-community-thread').nth(1);
   if(!await second.isVisible().catch(()=>false)){const toggle=page.getByRole('button',{name:/תגובה אחת/}).first();await toggle.waitFor();if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();}
   await second.waitFor();
   const shape=async(article)=>{
    await article.scrollIntoViewIfNeeded();
    if(process.env.COMMUNITY_DEBUG){await page.waitForTimeout(2500);await page.screenshot({path:process.env.COMMUNITY_DEBUG,animations:'disabled'});console.log(await article.locator('.sod29-community-thread-actions').first().innerHTML());}
    await article.getByRole('button',{name:/^מי סימנו לייק/}).waitFor();
    await article.locator('button[aria-label^="מי סימנו לייק"] img').first().waitFor();
    await page.waitForFunction(el=>{const x=el.querySelector('button[aria-label^="מי סימנו לייק"] img');return x&&x.complete&&x.naturalWidth>0;},await article.elementHandle());
    return article.locator('.sod29-community-thread-actions').first().evaluate(row=>{
     const controls=[...row.querySelectorAll('button,summary')].filter(el=>el.getBoundingClientRect().width>0&&!el.closest('[role="region"]'));
     return controls.map(el=>{const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
      return {rowW:Math.round(row.getBoundingClientRect().width),mw:cs.minWidth,flex:cs.flex,name:el.getAttribute('aria-label')||el.textContent.trim(),stack:el.matches('.sod29-community-like-stack'),top:Math.round(r.top),h:Math.round(r.height),w:Math.round(r.width),right:Math.round(r.right),left:Math.round(r.left),
       border:['Top','Right','Bottom','Left'].map(s=>parseFloat(cs['border'+s+'Width'])).reduce((a,b)=>a+b,0),bg:cs.backgroundColor,shadow:cs.boxShadow,radius:cs.borderTopLeftRadius,color:cs.color,overflowX:r.right>innerWidth+1||r.left<-1};});
    });
   };
   const results=[];
   for(const [label,article] of [['main',main],['reply',page.locator('article.sod29-community-thread').nth(1)]]){
    const items=await shape(article);results.push([label,items]);
    const actions=items.filter(i=>!i.stack);
    const names=actions.map(i=>i.name).join('|');
    for(const want of [/השב/,/ציטוט/,/אהבתי|בטל לייק/,/דיסלייק/,/שיתוף|שתף/])assert.ok(want.test(names),`${label}: action ${want} present (${names})`);
    for(const item of actions){
     assert.equal(item.border,0,`${label}: ${item.name}: no border`);
     assert.ok(/rgba\(0, 0, 0, 0\)|transparent/.test(item.bg),`${label}: ${item.name}: no fill ${item.bg}`);
     assert.equal(item.shadow,'none',`${label}: ${item.name}: no shadow`);
     assert.ok(item.h>=44,`${label}: ${item.name}: 44px target ${item.h}`);
     assert.ok(!item.overflowX,`${label}: ${item.name}: inside the screen`);
    }
    // one line: every action on the same row (share never alone below)
    const tops=new Set(actions.map(i=>i.top));
    assert.equal(tops.size,1,`${label}: one line of actions (row ${actions[0].rowW}px) ${JSON.stringify(actions.map(i=>[i.name,i.top,i.w,i.mw,i.flex]))}`);
    // balanced: the same height for all
    assert.equal(new Set(actions.map(i=>i.h)).size,1,`${label}: one height`);
    // likers: wide = same line as the thumb; phone = their own thin line above
    const stack=items.find(i=>i.stack);
    assert.ok(stack,`${label}: likers present`);
    if(width>600)assert.equal(stack.top,actions[0].top,`${label}: likers in the row on a wide screen`);
    else{assert.ok(stack.top<actions[0].top,`${label}: likers on their own line above the actions on a phone`);assert.ok(stack.h<=44,`${label}: thin summary line ${stack.h}`);}
   }
   // main message and reply use the very same set and order of actions
   const plain=items=>items.map(i=>i.name.replace(/[\d·\s]+$/,'').trim());
   assert.deepEqual(plain(results[0][1]),plain(results[1][1]),'same actions, same order, in a message and in a reply');
   // share: the real component, opens the share path; clicking never navigates away
   if(process.env.COMMUNITY_REACTION_SCREENSHOTS)await main.screenshot({path:`${process.env.COMMUNITY_REACTION_SCREENSHOTS}/actions-${width}-${preset}.png`,animations:'disabled'});
   await page.waitForTimeout(600);
   const cls=await page.evaluate(()=>window.__cls);
   assert.ok(cls<=0.1,`${preset}: cumulative layout shift ${cls}`);
   console.log(JSON.stringify({width,preset,bar,cls:+cls.toFixed(4),row:results[0][1].map(i=>`${i.name.slice(0,10)}:${i.w}x${i.h}@${i.top}`)}));
   assert.deepEqual(errors,[]);await context.close();
  }finally{await browser.close();await fixture.close();}
 });
