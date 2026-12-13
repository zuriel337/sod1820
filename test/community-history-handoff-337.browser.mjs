// Run with the built public-reading artifact, Playwright and local Docker.
// The existing Auth fixture provides the HTTP boundary. Only disposable Postgres
// receives posts. The actual community trigger, not this adapter, creates links.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { startFixture } from './helpers/authBrowserFixture.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const db = 'qa-community-' + process.pid;
const docker = (args,input) => execFileSync('docker',args,{input,encoding:'utf8'});
const sql = input => docker(['exec','-i',db,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-qAt'],input).trim();
const rows = query => JSON.parse(sql('select coalesce(json_agg(r),\'[]\') from ('+query+') r'));
const literal = value => value == null ? 'null' : "'" + String(value).replaceAll("'","''") + "'";
const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));

test('two mobile browsers: retry once, receive one notification and focus its reply', {timeout:300000}, async t => {
  docker(['run','-d','--network','none','--name',db,'-e','POSTGRES_HOST_AUTH_METHOD=trust','postgres:17-alpine']);
  const cleanups = [];
  t.after(async () => {
    try { for (const close of cleanups.reverse()) await close(); }
    finally { docker(['rm','-f',db]); }
  });
  for(let n=0;n<50;n++){
    if(docker(['exec',db,'sh','-c','pg_isready -h 127.0.0.1 -U postgres || true']).includes('accepting')) break;
    await pause(300);
  }
  const load = file => sql(readFileSync(file,'utf8'));
  load('test/fixtures/community-thread-follow-baseline.sql');
  for(const migration of readdirSync('supabase/migrations').filter(n=>n.endsWith('_community_thread_follow_notifications.sql')).sort()) load('supabase/migrations/'+migration);
  load('supabase/migrations/20261108200000_community_legacy_reply_notification_v1.sql');
  sql('alter table user_notifications add column read_at timestamptz, add column created_at timestamptz default now()');
  let attempts = 0;
  async function open(letter){
    const fixture = await startFixture({supabase:async ({url,method,body})=>{
      const op = url.pathname.split('/').pop();
      const q = body.length ? JSON.parse(body.toString()) : {};
      const self = literal(user.id);
      const messages = where => rows('select *,false is_deleted,0 total_count,0 reply_count from research_contributions where status=\'approved\' and '+where+' order by created_at');
      if(op==='add_contribution'){
        if(++attempts===1) return {status:400,body:{message:'controlled rejection before insert'}};
        const inserted=sql(`insert into research_contributions(id,origin,status,author_name,author_user_id,parent_id,intent,body)
          values(gen_random_uuid(),'community_2029','approved','${letter}',${self},${literal(q.p_parent_id)},'תגובה',${literal(q.p_body)}) returning id`);
        return {body:JSON.stringify(inserted)};
      }
      if(op.startsWith('community_feed_page'))return {body:messages('parent_id is null')};
      if(op==='community_reply_counts')return {body:q.p_ids.map(id=>({id,total:messages('parent_id='+literal(id)).length}))};
      if(op==='community_replies_page')return {body:messages('parent_id='+literal(q.p_parent)).map(r=>({...r,total_count:1}))};
      if(op==='community_message_context')return {body:messages('id='+literal(q.p_id)+' or id=(select parent_id from research_contributions where id='+literal(q.p_id)+')')};
      if(op==='community_thread_updates')return {body:q.p_cursors.map(c=>({root_id:c.root_id,new_count:0}))};
      if(op==='user_notifications'){
        if(method==='PATCH')sql(`update user_notifications set read_at=now() where user_id=${self} and id=${literal(url.searchParams.get('id').slice(3))}`);
        const items=rows(`select * from user_notifications where user_id=${self}`);
        const count=items.filter(i=>!i.read_at).length;
        return {body:items,headers:{'content-range':'*/'+count,'access-control-expose-headers':'content-range'}};
      }
      if(op==='notification_prefs')return {body:{topics:[],channels:[]}};
      return null;
    }});
    cleanups.push(()=>fixture.close());
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:fixture.chromiumArgs,env:fixture.browserEnv});
    cleanups.push(()=>browser.close());
    if(letter==='b') fixture.auth.newUser('a@example.invalid',true,'fixture-password');
    const user=fixture.auth.newUser(letter+'@example.invalid',true,'fixture-password');
    sql(`insert into users(id,email) values(${literal(user.id)},${literal(user.email)})`);
    const session=await fixture.auth.handle(new Request('https://linswmnnkjxvweumprav.supabase.co/auth/v1/token?grant_type=password',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:user.email,password:'fixture-password'})}));
    assert.equal(session.status,200);
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true,locale:'he-IL'});
    page.setDefaultTimeout(35000);
    await page.addInitScript(s=>localStorage.setItem('sb-linswmnnkjxvweumprav-auth-token',JSON.stringify(s)),await session.json());
    await page.goto(fixture.origin+'/community/chat',{waitUntil:'domcontentloaded'});
    return {page,id:user.id};
  }
  const a=await open('a');
  const editor=a.page.locator('#community-live-draft');
  await editor.fill('בדיקת ניווט ראשית');
  const send=a.page.locator('.sod29-community-composer button.sod29-community-primary');
  await send.tap();
  await a.page.getByText(/לא הצלחנו לפרסם/).first().waitFor();
  assert.equal(sql('select count(*) from research_contributions'),'0');
  assert.match(await editor.innerText(),/בדיקת ניווט/);
  await send.tap();
  await a.page.locator('article .sod29-community-body').filter({hasText:'בדיקת ניווט'}).first().waitFor();
  assert.equal(attempts,2);
  const root=sql('select id from research_contributions');
  const b=await open('b'); assert.notEqual(a.id,b.id);
  const target=b.page.locator('#message-'+root);
  await target.getByRole('button',{name:'השב',exact:true}).first().tap();
  await target.locator('#community-live-draft').fill('תגובה מדויקת לבדיקה');
  await target.locator('button.sod29-community-primary').tap();
  await b.page.locator('article .sod29-community-body').filter({hasText:'תגובה מדויקת'}).first().waitFor();
  const reply=sql('select id from research_contributions where parent_id='+literal(root));
  assert.equal(sql('select count(*) from research_contributions'),'2');
  assert.equal(sql('select user_id from user_notifications'),a.id);
  assert.equal(sql('select count(*) from user_notifications where read_at is null'),'1');
  await a.page.reload({waitUntil:'domcontentloaded'});
  await a.page.locator('.sod29-community-head-menu > summary').tap();
  await a.page.locator('.sod29-community-reply-bell .sod29-community-unread-badge').waitFor();
  await a.page.locator('.sod29-community-reply-bell').tap();
  await a.page.locator('.fc-open').first().tap();
  const focused=a.page.locator('#message-'+reply+'.is-focused');
  await focused.waitFor();
  assert.equal(new URL(a.page.url()).searchParams.get('thread'),root);
  assert.equal(new URL(a.page.url()).searchParams.get('reply'),reply);
  assert.equal(sql('select count(*) from user_notifications where read_at is null'),'0');
  assert.equal(attempts,3);
});
