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
 test(`${width}px ${viewer}: public liker names, account-only reactions, reload and failed writes`,{timeout:90000},async()=>{
  const rows=['openweb','community_2029'].map((origin,i)=>({id:id(i+1),origin,parent_id:null,author_name:'בודק תגובות',title:null,body:'הודעת בדיקה לספירת תגובות',created_at:'2026-11-12T12:00:00Z',is_deleted:false,total_count:2,reactions:{likes:27,dislikes:8,'👍':['v:old'],community_likes:2,community_dislikes:3}}));
  const received=[], disliked=new Set();
  const liked=new Map(rows.map((row,i)=>[row.id,new Set(i===0?['other-public-account']:[])]));
  const guestLikes=new Map();
  const summaryCalls=[];
  let fail=false,viewerId;
  const fixture=await startFixture({supabase:({url,headers,body})=>{
   if(url.pathname==='/rest/v1/users'){const user=viewerId?{id:viewerId,role:'member',display_name:'בודק'}:null;return {body:headers.accept?.includes('application/vnd.pgrst.object+json')?user:user?[user]:[]};}
   if(url.pathname==='/rest/v1/rpc/community_feed_page'||url.pathname==='/rest/v1/rpc/community_feed_page_v2')return {body:rows};
   if(url.pathname==='/rest/v1/rpc/community_thread_updates')return {body:JSON.parse(body).p_cursors.map(c=>({root_id:c.root_id,new_count:0,first_reply_id:null,first_path:null}))};
   if(url.pathname==='/rest/v1/rpc/community_message_context')return {body:rows.filter(r=>r.id===JSON.parse(body).p_id)};
   if(url.pathname==='/rest/v1/rpc/community_like_summaries_v1'){
    const args=JSON.parse(body);summaryCalls.push(args.p_ids);
    return {body:Object.fromEntries(args.p_ids.map(id=>{
     const accounts=liked.get(id), guests=guestLikes.get(id)||0;
     return [id,{total:accounts.size+guests,liked_by_me:accounts.has(viewerId),
      accounts:[...accounts].map(account=>({name:account===viewerId?'בודק':'חבר רשום אחר',avatar_url:account===viewerId?null:'https://lh3.googleusercontent.com/a/fixture=s96-c'}))}];
    }))};
   }
   if(url.pathname==='/rest/v1/rpc/community_like_accounts_v1'){
    const args=JSON.parse(body);
    assert.equal(args.p_page,0);
    const accounts=liked.get(args.p_id), guests=guestLikes.get(args.p_id)||0;
    return {body:{total:accounts.size+guests,liked_by_me:accounts.has(viewerId),
     names:[...[...accounts].map(account=>account===viewerId?'בודק':'חבר רשום אחר'),...Array(guests).fill('אורח')],
     accounts:[...[...accounts].map(account=>({name:account===viewerId?'בודק':'חבר רשום אחר',avatar_url:null})),...Array(guests).fill({name:'אורח',avatar_url:null})]}};
   }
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
    if(args.p_visitor==='community-repeatable-like'){
     // Guest like: repeatable, no hard block, no identity; the list shows it as a guest.
     assert.ok(!viewerId,'a member never likes as a guest');
     guestLikes.set(args.p_id,(guestLikes.get(args.p_id)||0)+1);
     row.reactions={...row.reactions,community_likes:row.reactions.community_likes+1};
     return {body:row.reactions};
    }
    assert.ok(viewerId && headers.authorization?.startsWith('Bearer ey'), 'like forwards member credentials');
    assert.ok(['community-registered-like:on','community-registered-like:off'].includes(args.p_visitor));
    const accounts=liked.get(args.p_id), wasLiked=accounts.has(viewerId);
    const wanted=args.p_visitor.endsWith(':on');
    if(wanted)accounts.add(viewerId);
    else accounts.delete(viewerId);
    row.reactions={...row.reactions,community_likes:row.reactions.community_likes+Number(wanted)-Number(wasLiked)};
    return {body:{...row.reactions,community_liked_by_me:wanted}};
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
   // The like button records at once (no confirmation); its label flips between «אהבתי» and «בטל לייק» for a member.
   const likes=page.locator('button[aria-label="אהבתי"], button[aria-label="בטל לייק"]');
   const likerStack=page.getByRole('button',{name:/^מי סימנו לייק/});
   const likerList=page.getByRole('region',{name:'מי סימנו לייק',exact:true});
   const expectCount=async(label,index,count)=>page.waitForFunction(({label,index,count})=>{
    const button=[...document.querySelectorAll('button[aria-label]')].filter(b=>b.getAttribute('aria-label')===label)[index];
    return button?.textContent.trim()===String(count);
   },{label,index,count},{timeout:20000});
   const expectLikes=async(index,count)=>page.waitForFunction(({index,count})=>{
    const button=[...document.querySelectorAll('button[aria-label="אהבתי"], button[aria-label="בטל לייק"]')][index];
    return button?.textContent.trim()===String(count);
   },{index,count},{timeout:20000});
   await expectCount(availableLabel,1,11);
   assert.equal(await allDislikes.count(),2);
   assert.equal(await likes.count(),2);
   // The avatar row of the first message is drawn from ONE batched read for both rows on screen (not one read per message).
   await likerStack.first().waitFor();
   assert.equal(summaryCalls.length,1,'one batched summary read for the screen');
   assert.equal(summaryCalls[0].length,2);
   assert.equal(await likerStack.count(),1,'a message with no named liker has no avatars');
   for(let i=0;i<2;i++){
    const dislike=allDislikes.nth(i),like=likes.nth(i);
    assert.equal((await dislike.innerText()).trim(),'11');
    assert.equal(await dislike.isEnabled(),member);
    // The row can still be settling when the counts first match (late reads); the contract: they end on the same line, in one group (the liker circles may sit between them, 10.12.2026 action-row design).
    let a,b,adjacent=false;
    for(let tries=0;tries<20&&!adjacent;tries++){
     a=await like.boundingBox();b=await dislike.boundingBox();
     adjacent=Math.abs(a.y-b.y)<2&&Math.abs(a.x-b.x)<200;
     if(!adjacent)await page.waitForTimeout(150);
    }
    assert.ok(adjacent,'like and dislike are adjacent '+JSON.stringify({a,b}));
    if(member){
     await dislike.click();
     await expectCount('סומן דיסלייק',i,12);
     assert.equal(await selected.nth(i).getAttribute('aria-pressed'),'true');
     assert.equal(await selected.nth(i).isDisabled(),true);
    }
    assert.equal((await like.innerText()).trim(),'30','a dislike does not alter the likes');
    // Direct like: one press records it, nothing opens and nothing asks for confirmation.
    await like.click();
    await expectLikes(i,31);
    assert.equal(await likerList.count(),0,'a like press opens no dialog');
    if(member){
     assert.equal(await like.getAttribute('aria-label'),'בטל לייק');
     assert.equal(await like.getAttribute('aria-pressed'),'true');
     // the liker avatars appear (small, overlapping) and open the list of people on press
     await likerStack.nth(i).waitFor();
     await likerStack.nth(i).click();
     await likerList.getByRole('listitem').filter({hasText:/בודק$/}).waitFor();
     await likerList.getByText('ועוד '+(i===0?29:30)+' לייקים מהארכיון ומהמערכת, ללא שמות').waitFor();
     await likerStack.nth(i).click();
     await likerList.waitFor({state:'hidden'});
    }else{
     // two likes from the same guest (another browser behaves the same): both count, both are listed as guests
     assert.equal(await like.getAttribute('aria-label'),'אהבתי');
     await like.click();
     await expectLikes(i,32);
     if(i===0){await likerStack.first().click();await likerList.getByText(/ועוד 29 לייקים מהארכיון/).waitFor();await likerList.getByText('אורח',{exact:true}).first().waitFor();assert.equal(await likerList.getByText('אורח',{exact:true}).count(),2);await likerStack.first().click();}
    }
    assert.equal((await dislike.innerText()).trim(),member?'12':'11');
    if(member) assert.equal(await dislike.isDisabled(),true,'a like keeps the recorded dislike state');
   }
   if(!member)assert.equal(await likerStack.count(),1,'guest-only likes keep a counter and show no avatars');
   assert.equal(received.length,member?4:4);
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
    const cancelLike=page.locator('button[aria-label="בטל לייק"]').first();
    await cancelLike.waitFor();
    fail=true;
    await cancelLike.click();
    await page.getByRole('alert').filter({hasText:'לא נשמרה התגובה'}).waitFor();
    await expectLikes(0,31);
    assert.equal(rows[0].reactions.community_likes,3);
    fail=false;
    await cancelLike.click();
    await expectLikes(0,30);
    await page.locator('button[aria-label="אהבתי"]').first().waitFor();
    assert.equal(await page.getByRole('alert').filter({hasText:'לא נשמרה התגובה'}).count(),0);
   }
   if(viewer==='member')assert.ok(fixture.auth.log.some(r=>r.path==='/user'&&r.status===200),'member session actually verified');
   if(process.env.COMMUNITY_REACTION_SCREENSHOTS){
    await page.screenshot({path:`${process.env.COMMUNITY_REACTION_SCREENSHOTS}/community-${width}-${viewer}.png`,animations:'disabled'});
   }
   assert.deepEqual(errors,[]);await context.close();
  }finally{await browser.close();await fixture.close();}
 });
}
