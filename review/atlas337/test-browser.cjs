// Synthetic UI acceptance only. It does not establish a real administrator session.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let pw;try{pw=require('playwright');}catch{pw=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');}
const {chromium,devices}=pw,base=process.env.ATLAS_REVIEW_URL||'http://localhost:4387',out=process.env.ATLAS_QA_OUT||'/workspace/work/337-admin-qa';
const storageState=process.env.ATLAS_VERIFIED_STORAGE||undefined,results=[];let activePage;
const uid='e25b008a-160c-4fab-a3bc-76eccd046d73',sourceRef='channel_updates:e209d074-9876-4567-8910-000000000001';
const original='א, ב. ג׳ — (1237)!\nפיסוק מדויק: ״כן?״';
function session(){const now=Math.floor(Date.now()/1000),b=x=>Buffer.from(JSON.stringify(x)).toString('base64url'),user={id:uid,email:'fixture@invalid.example',aud:'authenticated',role:'authenticated',user_metadata:{role:'admin'},app_metadata:{provider:'email'}};return{access_token:b({alg:'HS256',typ:'JWT'})+'.'+b({sub:uid,aud:'authenticated',role:'authenticated',exp:now+3600,iat:now})+'.synthetic',refresh_token:'synthetic-refresh',expires_in:3600,expires_at:now+3600,token_type:'bearer',user};}
async function identity(context,role,verified=true){
 const s=session();await context.addInitScript(s=>sessionStorage.setItem('sod-public-reading-account',JSON.stringify(s)),s);
 await context.route('https://linswmnnkjxvweumprav.supabase.co/**',async route=>{const u=new URL(route.request().url());let data=[];
  if(u.pathname==='/auth/v1/user')return route.fulfill({status:verified?200:401,contentType:'application/json',body:JSON.stringify(verified?s.user:{message:'invalid token'})});
  if(u.pathname==='/rest/v1/users')data={id:uid,role,display_name:'חשבון סינתטי לבדיקת תצוגה',avatar_url:null};if(u.pathname==='/rest/v1/rpc/rd_is_admin')data=verified&&role==='admin';
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data),headers:{'content-range':'0-0/0'}});
 });
}
async function fakeCatalog(context,families){
 const calls=[];
 await context.route('**/api/atlas-catalog?**',async route=>{
  const u=new URL(route.request().url()),q=u.searchParams,action=q.get('action')||'list',family=q.get('family')||'sources',group=families[family],subtype=q.get('subtype')||group?.types[0].key||'messages',spec=group?.types.find(x=>x.key===subtype),page=Number(q.get('page')||1);calls.push({action,family,subtype});
  const summary=id=>({id,title:'רשומת בדיקה · '+family+' · '+id,at:'2026-11-29T10:00:00Z',status:'candidate',privacy:'private',processing:'pending',source:'מקור בדיקה רשום',contributor:'חוקר בדיקה',value:1237,sourceRef,nodeId:null,topics:[],researchCount:3,link:'unassigned',readerAvailable:subtype!=='queue_history',frozen:family==='historical',method:family==='historical'?'ragil':null});
  let payload;
  if(action==='verify')return route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'synthetic_account_is_not_live_admin_verification'})});
  if(action==='counts')payload={counts:Object.entries(families).flatMap(([f,g])=>g.types.map(t=>({family:f,subtype:t.key,count:f==='historical'?8917:t.key==='queue_history'?22:53,available:true,blocked:t.key==='queue_history'?22:0}))),capturedAt:'2026-11-29T17:00:00Z'};
  else if(action==='detail'){
   const id=q.get('id');payload={family,subtype,id,record:subtype==='queue_history'?{id,status:'decided',subject_ref:'number:1237',_readerAvailable:false}:{id,text:original,source_ref:sourceRef,created_at:'2026-11-29T10:00:00Z',status:'candidate',value:1237,engine_detail:{}},summary:summary(id),relations:[],sources:[],sourceRefs:[sourceRef],warnings:subtype==='queue_history'?['זהות היסטורית; הקורא הקיים אינו חושף גוף.']:[],hasGraphLinks:false,hasSourceResearch:false,reader:spec?.table||'fixture',readOnly:true};
  }else{
   const total=q.get('f_processing')==='extracted'?17:family==='historical'?8917:subtype==='queue_history'?22:53,start=(page-1)*25;
   payload={family,subtype,rows:Array.from({length:Math.max(0,Math.min(25,total-start))},(_,i)=>summary(family+'-'+subtype+'-'+(start+i))),page,pageSize:25,total,familyTotal:family==='historical'?8917:53,facets:{status:[{value:'candidate',count:total}],processing:[{value:'pending',count:total},{value:'extracted',count:17}],link:[{value:'unassigned',count:total},{value:'without_topic',count:total}],contributor:[{value:'fixture-person',label:'חוקר בדיקה',count:total}],source:[{value:'fixture-source',count:total}],privacy:[{value:'private',count:total}],publication:[{value:'not_published',count:total}],kind:[{value:'observation',count:total}],method:[{value:'ragil',count:total}],year:[{value:'2026',count:total}]},capturedAt:'2026-11-29T17:00:00Z',complete:true,blocked:subtype==='queue_history'?22:0,frozen:family==='historical',reader:spec?.table};
  }
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(payload)});
 });return calls;
}
async function run(){
 fs.mkdirSync(out,{recursive:true});const {CATALOG_FAMILIES}=await import('./catalogSchema.mjs');
 const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const viewport of [{name:'pixel7',...devices['Pixel 7']},{name:'390',viewport:{width:390,height:844}},{name:'1440',viewport:{width:1440,height:1000}}]){
   const {name,...options}=viewport,context=await browser.newContext({...options,storageState});const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'/2029/control/material',{waitUntil:'networkidle'});await p.getByTestId('admin-locked').waitFor();assert.equal(await p.getByTestId('admin-catalog').count(),0);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);results.push({case:'guest-private-gate',viewport:name,errors});await context.close();
  }
  for(const role of ['ordinary','forged']){const c=await browser.newContext({viewport:{width:390,height:844},storageState});await identity(c,role==='ordinary'?'member':'admin',role!=='forged');const p=await c.newPage();for(const target of ['/2029/control/material','/heichal']){await p.goto(base+target,{waitUntil:'networkidle'});await p.getByTestId('admin-locked').waitFor();assert.equal(await p.getByTestId('admin-catalog').count(),0);}results.push({case:role,admin:'blocked'});await c.close();}
  for(const width of [390,1440])for(const theme of ['dark','light','parchment']){
   const c=await browser.newContext({viewport:{width,height:900},storageState});await identity(c,'admin');await c.addInitScript(t=>localStorage.setItem('sod2029:theme-preset',t),theme);const api=await fakeCatalog(c,CATALOG_FAMILIES),p=await c.newPage(),errors=[];activePage=p;p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'/world?family=sources',{waitUntil:'networkidle'});await p.waitForURL(u=>u.pathname==='/2029/control/material');await p.getByTestId('catalog-rows').waitFor();assert.equal(await p.locator('[data-catalog-family]').count(),13);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const scope=width===390&&theme==='dark'?Object.keys(CATALOG_FAMILIES):['sources'];
   for(const family of scope){await p.locator(`[data-catalog-family="${family}"]`).click();await p.waitForURL(u=>u.searchParams.get('family')===family);await p.getByTestId('catalog-rows').waitFor();await p.getByTestId('catalog-rows').locator('button').first().click();await p.getByTestId('catalog-record').waitFor();assert.equal(await p.getByTestId('catalog-record').locator('.catalog-original').first().innerText(),original);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
   await p.locator('[data-catalog-family="sources"]').click();await p.getByTestId('catalog-rows').waitFor();await p.getByLabel('מצב קליטה ועיבוד',{exact:true}).selectOption('extracted');await p.waitForURL(u=>u.searchParams.get('c_processing')==='extracted');await p.getByTestId('catalog-rows').waitFor();assert.equal(await p.getByTestId('catalog-rows').locator('button').count(),17);
   await p.getByTestId('catalog-rows').locator('button').first().click();await p.getByTestId('catalog-record').waitFor();await p.getByTestId('catalog-heichal').scrollIntoViewIfNeeded();const before=await p.evaluate(()=>window.scrollY),urlBefore=p.url();await p.getByTestId('catalog-heichal').click();await p.getByTestId('admin-heichal').waitFor();assert.match(await p.getByTestId('admin-heichal').innerText(),/e209d074-9876-4567-8910-000000000001/);
   await p.reload({waitUntil:'networkidle'});await p.getByTestId('catalog-record').waitFor();assert.equal(await p.getByTestId('catalog-record').locator('.catalog-original').first().innerText(),original);await p.getByTestId('exact-return').click();await p.waitForURL(urlBefore);await p.getByTestId('catalog-record').waitFor();await p.getByTestId('catalog-rows').waitFor();await p.waitForFunction(y=>Math.abs(window.scrollY-y)<6,before,{timeout:10000});const after=await p.evaluate(()=>window.scrollY);assert.ok(Math.abs(before-after)<6,`viewport ${before}->${after}`);assert.deepEqual(errors,[]);
   await p.screenshot({path:path.join(out,`catalog-${width}-${theme}.png`),fullPage:true});results.push({case:'synthetic-admin',width,theme,families:scope.length,filterCount:17,originalText:'preserved',reload:true,returnFilters:true,scrollBefore:before,scrollAfter:after,errors,apiRequests:api.length});await c.close();
  }
 }catch(error){if(activePage&&!activePage.isClosed()){await activePage.screenshot({path:path.join(out,'failure.png'),fullPage:true});fs.writeFileSync(path.join(out,'failure.txt'),await activePage.locator('body').innerText());}throw error;}finally{await browser.close();fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify(results,null,2));}
 console.log(JSON.stringify(results));
}
run().catch(e=>{console.error(e.stack);process.exitCode=1;});
