import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { startFixture } from './helpers/authBrowserFixture.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

async function historyFixture(t, beforeNextPage, length=40) {
  const id = randomUUID();
  const photo = 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/fixture/poster.png';
  const account = {id, display_name:'בדיקה', avatar_url:photo, contributors:[]};
  const rows = Array.from({length}, (_,i)=>({
    id:randomUUID(), author_user_id:id, author_name:account.display_name, parent_id:null,
    status:'approved', origin:'community_2029', body:'הודעת בדיקה '+i,
    created_at:new Date(Date.UTC(2026,0,1,0,0,40-i)).toISOString()
  }));
  const root = rows[39], reply = rows[23];
  reply.parent_id = root.id;
  const archiveId = randomUUID();
  Object.assign(rows[1], {origin:'openweb',author_user_id:null,author_contributor_id:archiveId});
  // Same display name, different account. Never inherit a portrait by name.
  rows[2].author_user_id = randomUUID();
  let profileReads = 0;
  const fixture = await startFixture({supabase:async ({url,body})=>{
    const op = url.pathname.split('/').pop();
    const params = url.searchParams;
    if (op==='users') { profileReads++; return {body:[account]}; }
    if (op==='contributors' && params.get('select')==='id') return {body:[{id:archiveId}]};
    if (op==='community_message_context') {
      const row = rows.find(r=>r.id===JSON.parse(body.toString()).p_id);
      return {body:row===reply ? [root,reply] : row ? [row] : []};
    }
    if (op==='research_contributions') {
      const start = Number(params.get('offset'));
      if (start > 0) await beforeNextPage?.();
      const end = start + Number(params.get('limit') || 20);
      return {body:rows.slice(start,end),headers:{'content-range':start+'-'+(end-1)+'/'+length,'access-control-expose-headers':'content-range'}};
    }
    return null;
  }});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:fixture.chromiumArgs,env:fixture.browserEnv});
  t.after(async()=>{await browser.close();await fixture.close();});
  return {browser,fixture,id,rows,account,photo,root,reply,reads:()=>profileReads};
}

test('mobile author card, public photo revocation and page two reply survive Back and reload', {timeout:240000}, async t => {
  const {browser,fixture,id,rows,account,photo,root,reply,reads} = await historyFixture(t);
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'he-IL',ignoreHTTPSErrors:true});
  page.setDefaultTimeout(30000);
  const first = selector=>page.locator(selector).first();
  await page.addLocatorHandler(first('.sod29-newsletter-invite-later'), l=>l.evaluate(el=>el.click()));
  await page.goto(fixture.origin+'/community/chat?thread='+root.id,{waitUntil:'domcontentloaded'});
  await first('#message-'+root.id+' a.sod29-community-author-link').tap();
  await first('button.sod29-community-card-full').tap();
  const items = page.locator('.sod29-community-profile article[id^="message-"]');
  const portrait = first('.pc-person-portrait');
  await items.first().waitFor();
  assert.equal(new URL(page.url()).searchParams.get('member'),'user:'+id);
  await portrait.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector(".pc-person-portrait")?.naturalWidth > 0);
  const avatars = items.locator('.sod29-community-avatar');
  const loaded = await avatars.evaluateAll(els=>els.map(el=>el.dataset.avatarState));
  assert.equal(loaded.length,20);
  assert.equal(loaded[2],'fallback');
  assert.equal(loaded.filter(x=>x==='image').length,19);
  await first('.pc-person-toggle').tap();
  const stats = await first('.pc-person-panel').innerText();
  assert.match(stats,/הודעות ותגובות/);
  assert.match(stats,/40/);
  assert.doesNotMatch(stats,/הקורא הציבורי עדיין|החיבור המלא|עדיין לא נמדד/);
  await first('.pc-person-toggle').tap();
  const beforeMore = reads();
  await first('.sod29-community-profile button.sod29-community-load').tap();
  const verifyPage = async () => {
    await items.nth(39).waitFor();
    assert.deepEqual(await items.evaluateAll(list=>list.map(el=>el.id)),rows.map(r=>'message-'+r.id));
  };
  await verifyPage();
  assert.equal(reads(),beforeMore);
  assert.equal(await avatars.locator('img').count(),39);
  await first('[data-open-thread="'+reply.id+'"]').tap();
  const exact = '#message-'+reply.id;
  await first(exact+'.is-focused').waitFor();
  const direct = page.url();
  assert.equal(new URL(direct).searchParams.get('thread'),root.id);
  assert.equal(new URL(direct).searchParams.get('reply'),reply.id);
  await page.goBack();
  for (const reload of [false,true]) {
    if (reload) await page.reload({waitUntil:'domcontentloaded'});
    await verifyPage();
    await page.waitForFunction(selector=>{
      const rect = document.querySelector(selector)?.getBoundingClientRect();
      return rect && rect.top < innerHeight && rect.bottom > 0;
    },exact);
  }
  account.contributors = [{public_avatar:{enabled:true,url:photo.replace('/media/', '/gallery/')}}];
  await page.reload({waitUntil:'domcontentloaded'});
  await portrait.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector(".pc-person-portrait")?.naturalWidth > 0);
  assert.match(await portrait.getAttribute('src'),/gallery/);
  await verifyPage();
  assert.match(await avatars.nth(1).locator('img').getAttribute('src'),/gallery/);
  for (const removed of [false,true]) {
    account.contributors = removed ? [] : [{public_avatar:{enabled:false}}];
    if (removed) account.avatar_url = null;
    await page.reload({waitUntil:'domcontentloaded'});
    await items.first().waitFor();
    await verifyPage();
    assert.equal(await avatars.locator('img').count(),0);
    assert.equal(await portrait.count(),0);
    assert.equal(await first('.pc-person-initial').textContent(),'ב');
  }
  await page.goto(direct,{waitUntil:'domcontentloaded'});
  await first(exact+'.is-focused').waitFor();
});

test('member chat mounts its actionable feed only once across delayed profile resolution', {timeout:60000}, async t => {
  const profile = Promise.withResolvers();
  const requested = Promise.withResolvers();
  let reads = 0;
  const message = {id:randomUUID(),origin:'community_2029',parent_id:null,author_name:'בדיקה',
    body:'הודעה לבדיקה',created_at:'2026-11-12T12:00:00Z',is_deleted:false,total_count:1,reactions:{}};
  const fixture = await startFixture({supabase:async ({url})=>{
    if (url.pathname==='/rest/v1/users' && url.searchParams.get('id')==='eq.'+user.id) {
      requested.resolve();
      await profile.promise;
      return {body:[{id:user.id,role:'member',display_name:'בדיקה'}]};
    }
    if (/\/rpc\/community_feed_page(_v2)?$/.test(url.pathname)) {
      reads++;
      return {body:[message]};
    }
    return null;
  }});
  const user=fixture.auth.newUser('slow.profile@example.invalid',true,'fixture-password');
  const response=await fixture.auth.handle(new Request('https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:user.email,password:'fixture-password'})
  }));
  assert.equal(response.status,200);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:fixture.chromiumArgs,env:fixture.browserEnv});
  t.after(async()=>{profile.resolve();await browser.close();await fixture.close();});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
  await page.addInitScript(session=>{
    localStorage.setItem('sb-linswmnnkjxvweumprav-auth-token',JSON.stringify(session));
    localStorage.setItem('sod_legacy_newsletter_invite_until',String(Date.now()+86400000));
    new MutationObserver(()=>{
      window.firstLike ??= document.querySelector('.sod29-community-feed button[aria-label="אהבתי"]');
    }).observe(document,{childList:true,subtree:true});
  },await response.json());
  await page.goto(fixture.origin+'/community/chat',{waitUntil:'domcontentloaded'});
  await Promise.all([requested.promise,page.locator('.sod29-community-feed').waitFor({state:'attached'})]);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  try {
    assert.equal(reads,0,'the pending principal must not start a disposable feed');
  } finally { profile.resolve(); }
  await page.getByRole('button',{name:'הוסף דיסלייק',exact:true}).waitFor();
  assert.equal(reads,1);
  assert.ok(await page.getByRole('button',{name:'אהבתי',exact:true}).evaluate(el=>el===window.firstLike && !el.disabled));
});

for (const mobile of [true,false]) {
  test(`slow profile pagination keeps CLS and scroll stable on ${mobile?'mobile':'desktop'}`, async t=>{
    let release;
    const pending = new Promise(resolve=>{ release=resolve; });
    const {browser,fixture,id} = await historyFixture(t,()=>pending,41);
    const page = await browser.newPage({
      viewport:mobile?{width:390,height:844}:{width:1280,height:900},
      hasTouch:mobile,isMobile:mobile,locale:'he-IL',ignoreHTTPSErrors:true
    });
    await page.addInitScript(()=>{
      localStorage.setItem('sod_legacy_newsletter_invite_until',String(Date.now()+86400000));
      if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return;
      window.profileCLS = 0;
      let start, last, score=0;
      new PerformanceObserver(list=>{
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue;
          const time=entry.startTime;
          if (last===undefined || time-last>=1000 || time-start>=5000) {
            start=time;
            score=0;
          }
          last=time;
          score+=entry.value;
          window.profileCLS=Math.max(window.profileCLS,score);
        }
      }).observe({type:'layout-shift',buffered:true});
    });
    await page.goto(fixture.origin+'/community/chat?member=user%3A'+id+'#messages',{waitUntil:'domcontentloaded'});
    const items = page.locator('.sod29-community-profile article[id^="message-"]');
    const more = page.locator('.sod29-community-profile button.sod29-community-load');
    const position = ()=>items.nth(19).evaluate(el=>[el.getBoundingClientRect().top,scrollY]);
    await items.nth(19).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished)));
    await more.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const before = await position();
    try {
      if (mobile) await more.tap(); else await more.click();
      await page.locator('#messages[aria-busy="true"]').waitFor();
      // Keep the response outside Chromium's recent-input exclusion.
      await page.waitForTimeout(700);
      assert.deepEqual(await position(),before);
    } finally { release(); }
    await items.nth(39).waitFor();
    await page.waitForTimeout(350);
    assert.ok(await more.isVisible());
    assert.deepEqual(await position(),before);
    const cls = await page.evaluate(()=>window.profileCLS);
    t.diagnostic('profile CLS '+cls);
    assert.ok(Number.isFinite(cls) && cls<=0.1);
  });
}
