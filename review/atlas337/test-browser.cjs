const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
let pw;try{pw=require('playwright');}catch{pw=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');}
const {chromium,devices}=pw;
const base=process.env.ATLAS_REVIEW_URL||'http://localhost:4387';
const out=process.env.ATLAS_QA_OUT||'/workspace/work/337-atlas-qa';
const results=[];
const userId='e25b008a-160c-4fab-a3bc-76eccd046d73';
function session(){const now=Math.floor(Date.now()/1000);const user={id:userId,email:'fixture@invalid.example',aud:'authenticated',role:'authenticated',user_metadata:{role:'admin'},app_metadata:{provider:'email'}};const b=x=>Buffer.from(JSON.stringify(x)).toString('base64url');return{access_token:b({alg:'HS256',typ:'JWT'})+'.'+b({sub:userId,aud:'authenticated',role:'authenticated',exp:now+3600,iat:now})+'.fixture-signature',refresh_token:'synthetic-refresh',expires_in:3600,expires_at:now+3600,token_type:'bearer',user};}
async function identity(context,role,verified=true){
  const s=session();await context.addInitScript(({session})=>sessionStorage.setItem('sod-public-reading-account',JSON.stringify(session)),{session:s});
  await context.route('https://linswmnnkjxvweumprav.supabase.co/**',async route=>{const request=route.request(),url=new URL(request.url());if(url.pathname==='/auth/v1/user')return route.fulfill({status:verified?200:401,contentType:'application/json',body:JSON.stringify(verified?s.user:{message:'invalid token'})});if(url.pathname==='/rest/v1/users')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:userId,role,display_name:'חשבון סינתטי',avatar_url:null})});if(url.pathname==='/rest/v1/rpc/rd_is_admin')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(verified&&role==='admin')});return route.fulfill({status:200,contentType:'application/json',body:'[]',headers:{'content-range':'0-0/0'}});});
  await context.route('**/api/atlas-inventory',route=>route.fulfill({status:role==='admin'&&verified?200:403,contentType:'application/json',body:JSON.stringify(role==='admin'&&verified?{census:JSON.parse(fs.readFileSync(path.join(__dirname,'server/census.json'))),inventory:{summary:{objects:1},contract:'synthetic-only'}}:{error:'admin_required'})}));
}
async function run(){
  fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    for(const spec of [{name:'pixel7',...devices['Pixel 7']},{name:'390',viewport:{width:390,height:844}},{name:'1440',viewport:{width:1440,height:1000}}])for(const theme of ['dark','light','parchment']){
      const {name,...options}=spec;const context=await browser.newContext(options);await context.addInitScript(t=>localStorage.setItem('sod2029:theme-preset',t),theme);const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/world?item=candidate-1237',{waitUntil:'networkidle'});await p.getByTestId('selected-evidence').waitFor();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal(await p.locator('.atlas-families button').count(),12);
      for(const id of ['arrival-541','candidate-1237','finding-787','connection-2026','post-noga']){const button=p.locator(`[data-item="${id}"]`);assert.equal(await button.count(),1);{await button.click();await p.waitForURL(u=>u.searchParams.get('item')===id);await p.waitForFunction(id=>document.querySelector('[data-item="'+id+'"]')?.getAttribute('aria-pressed')==='true',id);}}
      await p.reload({waitUntil:'networkidle'});assert.equal(await p.locator('.atlas-node[aria-pressed=true]').count(),1);assert.equal(await p.getByTestId('open-heichal').count(),0);assert.deepEqual(errors,[]);const broken=await p.locator('img').evaluateAll(es=>es.filter(e=>e.complete&&e.naturalWidth===0).map(e=>e.getAttribute('src')));assert.deepEqual(broken,[]);
      await p.screenshot({path:path.join(out,`guest-${name}-${theme}.png`),fullPage:true});results.push({case:'guest',viewport:name,theme,errors,overflow:false});await context.close();
    }
    for(const role of ['ordinary','forged','admin']){
      const context=await browser.newContext({viewport:{width:390,height:844}});await identity(context,role==='ordinary'?'member':'admin',role!=='forged');const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/heichal',{waitUntil:'networkidle'});
      if(role!=='admin'){await p.getByTestId('admin-locked').waitFor();assert.equal(await p.getByTestId('admin-heichal').count(),0);results.push({case:role,heichal:'blocked'});await context.close();continue;}
      await p.getByTestId('admin-heichal').waitFor();await p.goto(base+'/world?family=candidates&item=candidate-1237',{waitUntil:'networkidle'});await p.getByRole('button',{name:'כמות, עיבוד ופערים',exact:true}).click();await p.getByTestId('admin-inventory').waitFor();assert.ok((await p.getByTestId('admin-inventory').innerText()).includes(JSON.parse(fs.readFileSync(path.join(__dirname,'server/census.json'))).research.toLocaleString('he-IL')));
      await p.evaluate(()=>window.scrollTo(0,900));await p.waitForTimeout(100);const y=await p.evaluate(()=>window.scrollY);await p.getByTestId('open-heichal').dispatchEvent('click');await p.getByTestId('admin-heichal').waitFor();let body=await p.getByTestId('admin-heichal').innerText();assert.match(body,/cd3fd885-cd5e-410e-8b00-a8faf3a73984/);assert.match(body,/2823f306-bd36-4a16-940e-57318d8ae7c4/);assert.match(body,/לא הועברה שיטה/);await p.reload({waitUntil:'networkidle'});await p.getByTestId('admin-heichal').waitFor();assert.match(await p.getByTestId('admin-heichal').innerText(),/cd3fd885-cd5e-410e-8b00-a8faf3a73984/);await p.screenshot({path:path.join(out,'admin-heichal-390.png'),fullPage:true});await p.getByTestId('exact-return').click();await p.waitForURL(u=>u.pathname==='/world');await p.waitForTimeout(300);assert.equal(new URL(p.url()).searchParams.get('item'),'candidate-1237');assert.equal(new URL(p.url()).searchParams.get('family'),'candidates');const restored=await p.evaluate(()=>window.scrollY);assert.ok(Math.abs(restored-y)<5,`scroll ${y} -> ${restored}`);assert.deepEqual(errors,[]);results.push({case:'synthetic-admin',inventory:'passed',heichal:'passed',reload:'passed',returnItem:'candidate-1237',scrollBefore:y,scrollAfter:restored});await context.close();
    }
  }finally{await browser.close();fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify(results,null,2));}
  console.log(JSON.stringify(results));
}
run().catch(e=>{console.error(e.stack);process.exitCode=1;});
