import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { startFixture } from './helpers/authBrowserFixture.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

test('mobile author card, public photo revocation and page two reply survive Back and reload', {timeout:240000}, async t => {
  const id = randomUUID();
  const photo = 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/fixture/poster.png';
  const account = {id, display_name:'בדיקה', avatar_url:photo, contributors:[]};
  const rows = Array.from({length:40}, (_,i)=>({
    id:randomUUID(), author_user_id:id, author_name:account.display_name, parent_id:null,
    status:'approved', origin:'community_2029', body:'הודעת בדיקה '+i,
    created_at:new Date(Date.UTC(2026,0,1,0,0,40-i)).toISOString()
  }));
  const root = rows[39], reply = rows[23];
  reply.parent_id = root.id;
  const fixture = await startFixture({supabase:async ({url,body})=>{
    const op = url.pathname.split('/').pop();
    const params = url.searchParams;
    if (op==='users') return {body:[account]};
    if (op==='community_message_context') {
      const row = rows.find(r=>r.id===JSON.parse(body.toString()).p_id);
      return {body:row===reply ? [root,reply] : row ? [row] : []};
    }
    if (op==='research_contributions') {
      const start = Number(params.get('offset'));
      const end = start + Number(params.get('limit') || 20);
      return {body:rows.slice(start,end),headers:{'content-range':start+'-'+(end-1)+'/40','access-control-expose-headers':'content-range'}};
    }
    return null;
  }});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:fixture.chromiumArgs,env:fixture.browserEnv});
  t.after(async()=>{await browser.close();await fixture.close();});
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
  await first('.sod29-community-profile button.sod29-community-load').tap();
  const verifyPage = async () => {
    await items.nth(39).waitFor();
    assert.deepEqual(await items.evaluateAll(list=>list.map(el=>el.id)),rows.map(r=>'message-'+r.id));
  };
  await verifyPage();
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
  for (const removed of [false,true]) {
    account.contributors = removed ? [] : [{public_avatar:{enabled:false}}];
    if (removed) account.avatar_url = null;
    await page.reload({waitUntil:'domcontentloaded'});
    await items.first().waitFor();
    assert.equal(await portrait.count(),0);
    assert.equal(await first('.pc-person-initial').textContent(),'ב');
  }
  await page.goto(direct,{waitUntil:'domcontentloaded'});
  await first(exact+'.is-focused').waitFor();
});
