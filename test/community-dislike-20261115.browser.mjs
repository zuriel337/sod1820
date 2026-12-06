// Real built Community, SDK and worker; local data/Auth only, never live reactions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startFixture} from './helpers/authBrowserFixture.mjs';
const require=createRequire(import.meta.url);
let pw;for(const name of ['playwright','@playwright/test']){try{pw=require(name);break;}catch{}}
assert.ok(pw,'Browser required; never skip Community acceptance');
const executablePath=process.env.CHROMIUM_PATH||process.env.CHROMIUM_EXECUTABLE_PATH;
const id=n=>`11111111-1111-4111-8111-${String(n).padStart(12,'0')}`;
for(const width of [390,1280])for(const viewer of ['guest','member']){
 test(`${width}px ${viewer}: one member dislike, repeatable likes for everyone, reload and failed-write rollback`,{timeout:90000},async()=>{
  const rows=['openweb','community_2029'].map((origin,i)=>({id:id(i+1),origin,parent_id:null,author_name:'בודק תגובות',title:null,body:'הודעת בדיקה לספירת תגובות',created_at:'2026-11-12T12:00:00Z',is_deleted:false,total_count:2,reactions:{likes:27,dislikes:8,'👍':['v:old'],community_likes:2,community_dislikes:3}}));
  const received=[], disliked=new Set();let fail=false,viewerId;
  const fixture=await startFixture({supabase:({url,headers,body})=>{
   if(url.pathname==='/rest/v1/users'){const user=viewerId?{id:viewerId,role:'member',display_name:'בודק'}:null;return {body:headers.accept?.includes('application/vnd.pgrst.object+json')?user:user?[user]:[]};}
   if(url.pathname==='/rest/v1/rpc/community_feed_page'||url.pathname==='/rest/v1/rpc/community_feed_page_v2')return {body:rows};
   if(url.pathname==='/rest/v1/rpc/community_thread_updates')return {body:JSON.parse(body).p_cursors.map(c=>({root_id:c.root_id,new_count:0,first_reply_id:null,first_path:null}))};
   if(url.pathname==='/rest/v1/rpc/community_message_context')return {body:rows.filter(r=>r.id===JSON.parse(body).p_id)};
   if(url.pathname==='/rest/v1/rpc/toggle_contribution_reaction'){
    const args=JSON.parse(body);received.push(args);
    if(fail)return {status:503,body:{message:'synthetic write unavailable'}};
    const row=rows.find(r=>r.id===args.p_id);
    if(args.p_emoji==='👎'){
     assert.ok(viewerId && headers.authorization?.startsWith('Bearer ey'), 'dislike forwards member credentials');
     assert.equal(args.p_visitor,null);
     if(!disliked.has(args.p_id)){
      disliked.add(args.p_id);
      row.reactions={...row.reactions,community_dislikes:row.reactions.community_dislikes+1};
     }
     return {body:{...row.reactions,community_disliked_by_me:true}};
    }
    assert.equal(args.p_visitor,'community-repeatable-like');
    row.reactions={...row.reactions,community_likes:row.reactions.community_likes+1};
    return {body:row.reactions};
   }
   return null;
  }});
  const browser=await pw.chromium.launch({executablePath,headless:true,args:fixture.chromiumArgs,env:fixture.browserEnv});
  try{
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height:900},locale:'he-IL',serviceWorkers:'allow'});
   // This suite tests reactions; the invitation has its own independent acceptance.
   await context.addInitScript(()=>localStorage.setItem('sod_legacy_newsletter_invite_until',String(Date.now()+86400000)));
   if(viewer==='member'){
    const user=fixture.auth.newUser('reaction.member@example.invalid',true,'fixture-password');viewerId=user.id;
    const response=await fixture.auth.handle(new Request('https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:user.email,password:'fixture-password'})}));
    assert.equal(response.status,200);const session=await response.json();
    await context.addInitScript(session=>localStorage.setItem('sb-linswmnnkjxvweumprav-auth-token',JSON.stringify(session)),session);
   }
   const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(fixture.origin+'/community/chat',{waitUntil:'domcontentloaded'});
   const member=viewer==='member';
   const availableLabel=member?'הוסף דיסלייק':'יש להתחבר כדי לסמן דיסלייק';
   const available=page.getByRole('button',{name:availableLabel,exact:true});
   const selected=page.getByRole('button',{name:'סומן דיסלייק',exact:true});
   const allDislikes=page.getByRole('button',{name:/דיסלייק/});
   const likes=page.getByRole('button',{name:'הוסף לייק',exact:true});
   const expectCount=async(label,index,count)=>page.waitForFunction(({label,index,count})=>{
    const button=[...document.querySelectorAll('button[aria-label]')].filter(b=>b.getAttribute('aria-label')===label)[index];
    return button?.textContent.trim()===String(count);
   },{label,index,count},{timeout:20000});
   await expectCount(availableLabel,1,11);
   assert.equal(await allDislikes.count(),2);
   assert.equal(await likes.count(),2);
   for(let i=0;i<2;i++){
    const dislike=allDislikes.nth(i),like=likes.nth(i);
    assert.equal((await dislike.innerText()).trim(),'11');
    assert.equal(await dislike.isEnabled(),member);
    const a=await like.boundingBox(),b=await dislike.boundingBox();
    assert.ok(Math.abs(a.y-b.y)<2&&Math.abs(a.x-b.x)<120,'like and dislike are adjacent');
    if(member){
     await dislike.click();
     await expectCount('סומן דיסלייק',i,12);
     assert.equal(await selected.nth(i).getAttribute('aria-pressed'),'true');
     assert.equal(await selected.nth(i).isDisabled(),true);
    }
    assert.equal((await like.innerText()).trim(),'30','a dislike does not alter the likes');
    for(let n=31;n<=33;n++){
     const committed=page.waitForResponse(r=>r.url().endsWith('/toggle_contribution_reaction')&&r.status()===200);
     await like.click();
     await committed;
     await expectCount('הוסף לייק',i,n);
    }
    assert.equal((await dislike.innerText()).trim(),member?'12':'11');
    if(member) assert.equal(await dislike.isDisabled(),true,'a like keeps the recorded dislike state');
   }
   assert.equal(received.length,member?8:6);
   for(const row of rows){
    assert.equal(row.reactions.likes,27);
    assert.equal(row.reactions.dislikes,8);
    assert.deepEqual(row.reactions['👍'],['v:old']);
   }
   await page.reload({waitUntil:'domcontentloaded'});
   await expectCount(availableLabel,1,member?12:11);
   if(member){
    await available.first().click();
    await expectCount('סומן דיסלייק',0,12);
    assert.equal(disliked.size,2,'repeat after reload does not add a vote');
   }
   fail=true;
   await likes.first().click();
   await page.getByRole('alert').filter({hasText:'לא נשמרה התגובה'}).waitFor();
   assert.equal((await likes.first().innerText()).trim(),'33','failed optimistic increment is undone');
   assert.equal(rows[0].reactions.community_likes,5);
   fail=false;
   const retried=page.waitForResponse(r=>r.url().endsWith('/toggle_contribution_reaction')&&r.status()===200);
   await likes.first().click();
   await retried;
   await expectCount('הוסף לייק',0,34);
   assert.equal(await page.getByRole('alert').filter({hasText:'לא נשמרה התגובה'}).count(),0);
   if(viewer==='member')assert.ok(fixture.auth.log.some(r=>r.path==='/user'&&r.status===200),'member session actually verified');
   if(process.env.COMMUNITY_REACTION_SCREENSHOTS){
    await page.screenshot({path:`${process.env.COMMUNITY_REACTION_SCREENSHOTS}/community-${width}-${viewer}.png`,animations:'disabled'});
   }
   assert.deepEqual(errors,[]);await context.close();
  }finally{await browser.close();await fixture.close();}
 });
}
