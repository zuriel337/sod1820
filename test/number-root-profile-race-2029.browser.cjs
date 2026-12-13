const {test,expect}=require('./public-frame-readonly-fixture.cjs');
const fs=require('node:fs');
const origin=process.env.SOD_ACCEPTANCE_ORIGIN||'http://127.0.0.1:4251';
for(const [mode,width]of[['delay',390],['delay',1440],['failed',390]])test('root action preserves the restored operand while its profile is '+mode+' '+width,async({page},info)=>{
 test.setTimeout(150000);await page.setViewportSize({width,height:900});
 // This historically named reader has a side-effecting log path: never forward it.
 await page.route('**/rest/v1/rpc/lang_links_list',route=>route.abort());
 // Missing trace is controlled; every successful profile remains the actual
 // canonical public response. This isolates the profile/Back race.
 await page.route('**/rest/v1/rpc/gematria_method_trace',route=>route.fulfill({status:200,contentType:'application/json',body:'null'}));
 const expression='אחת ארבע שבע ושתיים',address='/number/1820?focus='+encodeURIComponent(expression)+'&method='+encodeURIComponent('רגיל')+'&source=root-race&part=2&part=7#number-essential';
 await page.goto(origin+address);const root=page.locator('.sod29-number-root-open');await expect(root).toBeEnabled({timeout:60000});
 const rail=page.locator('.sod29-number-v11-regular-track button').first();const other=await rail.locator('strong').textContent();expect(other).not.toBe(expression);await rail.click();
 await expect(page.locator('.sod29-number-v10-expression-line>:is(h1,strong)')).toHaveText(other);await expect(root).toBeEnabled({timeout:60000});
 let release,arrive,failed=mode==='failed';const gate=new Promise(resolve=>{release=resolve;}),seen=new Promise(resolve=>{arrive=resolve;});
 await page.route('**/rest/v1/rpc/fn_method_profile',async route=>{
  if(route.request().postDataJSON()?.p_phrase!==expression)return route.fallback();arrive();await gate;
  if(failed)return route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({message:'controlled profile failure'})});return route.fallback();
 });
 // Expire the bounded canonical reuse window so the original delayed/failed
 // response checks still exercise an actual read rather than a cached result.
 await page.evaluate(()=>{const actualNow=Date.now;Date.now=()=>actualNow()+31_000;});
 await page.goBack();await seen;await expect(page.locator('.sod29-number-v10-expression-line>:is(h1,strong)')).toHaveText(expression);await expect(root).toBeDisabled();await expect(root).toHaveAttribute('aria-busy','true');
 await root.evaluate(button=>button.click());await expect(page).toHaveURL(origin+address);await expect(page.getByRole('dialog')).toHaveCount(0);
 release();
 if(mode==='failed'){
  await expect(root).toHaveAttribute('title','תוצאת השיטה אינה זמינה; הביטוי נשמר',{timeout:30000});await expect(root).toBeDisabled();await expect(page).toHaveURL(origin+address);
  await expect(page.getByText('0 שיטות זמינות · 6 גלויות מיד',{exact:true})).toHaveCount(0);
  failed=false;await page.getByRole('button',{name:'נסה שוב את השיטות',exact:true}).click();await expect(root).toBeEnabled({timeout:60000});await expect(page).toHaveURL(origin+address);
 }else{
  await expect(root).toBeEnabled({timeout:60000});await root.click();await expect.poll(()=>new URL(page.url()).searchParams.has('source')).toBe(false);
  expect(new URL(page.url()).searchParams.get('focus')).toBe(expression);expect(new URL(page.url()).searchParams.get('method')).toBe('רגיל');await page.goBack();await expect(page).toHaveURL(origin+address);
 }
 fs.writeFileSync(info.outputPath('root-profile-race.json'),JSON.stringify({mode,width,controlled:'profile response delayed or failed; trace unavailable',successfulProfileData:'actual public canonical response',address,operandAndMethodPreserved:true,productWritesForwarded:0,modelsForwarded:0},null,2)+'\n');
});

// Mount the drawer independently of the account-keyed shell. Exercise the real
// readers and transport with synthetic replies only. No shared fixture cache.
const {build}=require('esbuild');
const path=require('node:path');
const drawerScripts={};
async function mountDrawer(page,width=390,measure=false){
  drawerScripts[measure] ??= build({
    stdin:{resolveDir:path.resolve(__dirname,'..'),loader:'jsx',contents:`
      import React from 'react';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {MemoryRouter} from 'react-router-dom';
      import Drawer from './src/components/number2029/NumberDrawer2029.jsx';
      import {supabase,SUPABASE_URL} from './src/lib/supabase.js';
      import {sharedReadDedupe} from './src/lib/readDedupe.js';
      import {setMeasurementAuth} from './src/lib/measurementAuth2029.js';
      const measuring=${measure};
      window.readStats=sharedReadDedupe(SUPABASE_URL).stats;
      const root=createRoot(document.body.appendChild(document.createElement('div')));
      const target={type:'number',id:'710',expression:'ישר גדי איזנקוט',method:'מסתתר'};
      supabase.auth.getSession=async()=>({data:{session:window.reader.user
        ? {access_token:'synthetic-'+window.reader.user.id} : null}});
      window.changeReader=({id,role,open=true,loading=false,verified=true,profile=true})=>{
        window.reader={user:id?{id}:null,loading,verified:!!id&&verified,
          profile:id&&profile?{id,role}:null,isAdmin:role==='admin',isMember:role==='member'};
        window.framesSeen=[];
        if(measuring)setMeasurementAuth(id?{user:{id},access_token:'synthetic-'+id}:null,!loading);
        const router=<MemoryRouter initialEntries={measuring?[location.pathname]:undefined}>{open&&<Drawer target={target}
          go={measuring?href=>{history.pushState(null,"",href);window.changeReader({id,role,open:false})}:undefined}/>}</MemoryRouter>;
        flushSync(()=>root.render(measuring?<React.StrictMode>{router}</React.StrictMode>:router));
      };
    `},
    bundle:true,write:false,define:{'import.meta.env':measure?'{"VITE_PUBLIC_READING_RELEASE":"public-reading-20261101"}':'{}',
      'import.meta.glob':'window.emptyAssets',__SOD_2029_BUILD__:String(measure),'process.env.NODE_ENV':measure?'"development"':'"production"'},
    loader:{'.css':'empty'},plugins:[{name:'drawer-boundaries',setup(builder){
      builder.onLoad({filter:/\/AuthContext\.jsx$/},()=>({contents:'export const useAuth=()=>window.reader;'}));
      if(measure)return; // use the real controls for D14
      builder.onLoad({filter:/\/NumberCore2029\.jsx$/},()=>({contents:`
        export default function Probe({projection,stageProjection,regularExpressions,onMethodSelect,stageLoading}){
          window.chooseMethod=onMethodSelect;
          const frame={root:projection.root,expression:projection.expression,stage:stageProjection.root,
            rootSources:projection.pulse.sourceCount,sources:stageProjection.pulse.sourceCount,stageLoading,
            rootMedia:projection.layers.find(layer=>layer.key==='media').count,
            media:stageProjection.layers.find(layer=>layer.key==='media').count,
            phrases:regularExpressions.map(row=>row.phrase)};
          window.framesSeen.push(frame);
          return JSON.stringify(frame);
        }
      `}));
    }}],
  }).then(result=>result.outputFiles[0].text);
  await page.setViewportSize({width,height:900});
  await page.route('**/*',route=>route.abort());
  if(measure){
    await page.route('https://sod1820.co.il/**',route=>route.fulfill({contentType:'text/html',body:'<body/>'}));
    await page.goto('https://sod1820.co.il/number/private-operand?focus=secret');
    await page.evaluate(()=>{document.cookie='vb=browser; path=/';window.events=[];window.emptyAssets=()=>({});});
  }
  await page.evaluate(()=>{
    window.calls=[];
    window.waiting=[];
    window.fetch=async(input,init)=>{
      const url=new URL(input);
      if(!url.pathname.startsWith('/rest/v1/'))throw Error('Unexpected remote request');
      const name=url.pathname.split('/').pop();
      const args=JSON.parse(init.body||'{}');
      if(name==='ingest_event'){window.events.push(args);return Response.json(null);}
      const number=args.p_value??args.num;
      const call={name,number,phrase:args.p_phrase,signal:init.signal};
      window.calls.push(call);
      let data=[];
      if(name==='posts_by_number_strict')data=Array.from({length:Math.min(args.lim,window.sourceCount)},(_,i)=>({wp_id:i+1}));
      if(name==='fn_number_lookup' && args.p_limit && window.fallback){
        if(window.fallback==='error')return Response.json({code:'PGRST202',message:'missing overload'},{status:404});
        return Response.json(Array.from({length:args.p_limit},()=>({method:'רגיל',phrase:'ישר'})));
      }
      if(name==='nodes' && url.searchParams.has('identity_key')){
        const label=url.searchParams.get('identity_key').slice(3);
        data=[{id:window.persisted ? 'node-'+label : null,label,identity_key:label,type:'number'}];
      }
      if(window.persisted && name==='gematria_words' && url.searchParams.get('limit')==='500')
        data=[{phrase:'phrase-'+window.sourceCount,is_verified:true}];
      if(name==='fn_method_profile')data=[
        {method_key:'רגיל',computed_value:args.p_phrase==='ישר'?510:args.p_phrase==='ברית'?612:710},
        {method_key:'מסתתר',computed_value:599}];
      if(name==='gematria_method_trace')data=null;
      if(name==='fn_number_journey'){
        const count=window.sourceCount;
        data={sources:Array.from({length:count},(_,i)=>({label:'source-'+i}))};
      }
      if(window.hold?.names?.includes(name) ||
         (window.hold?.name===name && window.hold.number===number && window.hold.phrase===args.p_phrase)){
        // Deliberately let an aborted call finish. Neither a late value nor
        // a late error may be observable in the current drawer.
        call.held=true;
        const status=await new Promise(resolve=>window.waiting.push(resolve));
        if(status==='offline')throw new TypeError('synthetic network failure');
        if(status==='partial')return Response.json({});
        if(status!==200)return Response.json({message:'synthetic failure'},{status});
      }
      return Response.json(data);
    };
  });
  await page.addScriptTag({content:await drawerScripts[measure]});
}
const readAs=(page,id,role,count,extra={})=>page.evaluate(({count,...next})=>{
  window.sourceCount=count;
  window.changeReader(next);
},{id,role,count,...extra});
async function assertCurrent(page,count){
  await expect.poll(()=>page.evaluate(()=>window.framesSeen.at(-1))).toMatchObject({
    root:710,stage:599,rootSources:count,sources:count,
  });
  expect(await page.evaluate(n=>window.framesSeen.some(f=>
    (f.sources && f.sources!==n)||(f.rootSources && f.rootSources!==n)),count)).toBe(false);
}
test('drawer isolation: closing, account transitions and same-user entitlement changes',async({page})=>{
  await mountDrawer(page);
  await readAs(page,'A','admin',7);
  await assertCurrent(page,7);
  await readAs(page,'A','admin',7,{open:false});
  await readAs(page,null,null,1);
  await assertCurrent(page,1);
  for(const [id,role,n] of [['A','admin',7],['B','regular',2],['A','member',4],['A','regular',2],
    ['A','admin',7],['A','regular',2],[null,null,1],['A','regular',3]]){
    await readAs(page,id,role,n);
    await assertCurrent(page,n);
  }
});

async function holdRead(page,request){
  await page.evaluate(value=>{window.hold=value;},request);
}
async function waitForRead(page){
  await expect.poll(()=>page.evaluate(()=>window.waiting.length)).toBe(1);
  await page.evaluate(()=>{window.hold=null;});
}
async function releaseRead(page,status){
  await page.evaluate(async response=>{
    window.waiting.shift()(response);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  },status);
}

test('drawer isolation: pending verification, loss of profile and a fresh session with the same id',async({page})=>{
  await mountDrawer(page,1440);
  await readAs(page,'A','admin',7);
  await assertCurrent(page,7);
  const calls=await page.evaluate(()=>window.calls.length);
  await readAs(page,'A','admin',7);
  await assertCurrent(page,7);
  for(const state of [{loading:true},{verified:false},{profile:false}]){
    await readAs(page,'A','admin',7,state);
    await expect(page.locator('[data-contextual-number-surface]')).toHaveCount(0);
    expect(await page.evaluate(()=>window.framesSeen)).toEqual([]);
    expect(await page.evaluate(()=>window.calls.length)).toBe(calls);
  }
  await readAs(page,'A','admin',5);
  await assertCurrent(page,5);
});

for(const status of [200,403])test('drawer isolation: late '+status+' cannot replace the new reader',async({page})=>{
  await mountDrawer(page);
  await holdRead(page,{name:'fn_number_journey',number:599});
  await readAs(page,'A','admin',7);
  await waitForRead(page);
  await readAs(page,'B','regular',2);
  await assertCurrent(page,2);
  await releaseRead(page,status);
  await assertCurrent(page,2);
  await readAs(page,'B','regular',2,{open:false});
  await readAs(page,'B','regular',3);
  await assertCurrent(page,3);
});

test('drawer isolation: a late manual profile cannot change the newer root',async({page})=>{
  await mountDrawer(page,320);
  await readAs(page,null,null,1);
  await assertCurrent(page,1);
  const input=page.getByRole('textbox');
  await holdRead(page,{name:'fn_method_profile',phrase:'ישר'});
  await input.fill('ישר');
  await input.press('Enter');
  await waitForRead(page);
  await input.fill('ברית');
  await input.press('Enter');
  const current=()=>page.evaluate(()=>window.framesSeen.at(-1));
  await expect.poll(current).toMatchObject({root:612,expression:'ברית'});
  await releaseRead(page,200);
  expect(await current()).toMatchObject({root:612,expression:'ברית'});
  expect(await page.evaluate(()=>window.calls.filter(c=>c.name==='fn_method_profile').map(c=>c.phrase)))
    .toEqual(['ישר גדי איזנקוט','ישר','ברית']);
});

test('drawer isolation: one fresh signed-in read on return to a method and a clean English input',async({page})=>{
  await mountDrawer(page,320);
  await readAs(page,'A','regular',2);
  await assertCurrent(page,2);
  await page.evaluate(()=>window.chooseMethod('רגיל'));
  await expect.poll(()=>page.evaluate(()=>window.framesSeen.at(-1))).toMatchObject({stage:710,sources:2});
  await page.evaluate(()=>window.chooseMethod('מסתתר'));
  await assertCurrent(page,2);
  expect(await page.evaluate(()=>window.calls.filter(c=>c.name==='fn_number_journey').map(c=>c.number).sort()))
    .toEqual([599,599,710]);
  const input=page.getByRole('textbox');
  await input.fill('Light');
  await input.press('Enter');
  await expect(page.locator('.sod29-english-lane-expression')).toHaveText('Light');
  await expect(page.locator('.sod29-number-drawer-identity')).toHaveCount(0);
});

for(const failure of ['offline','partial',403])test('drawer isolation: current '+failure+' cannot reuse old results',async({page})=>{
  await mountDrawer(page);
  await readAs(page,'A','admin',7);
  await assertCurrent(page,7);
  await holdRead(page,{name:'fn_number_journey',number:599});
  await readAs(page,'B','regular',2);
  await waitForRead(page);
  await releaseRead(page,failure);
  await expect.poll(()=>page.evaluate(()=>window.framesSeen.at(-1))).toMatchObject({
    stage:599,rootSources:2,sources:0,stageLoading:false,
  });
  expect(await page.evaluate(()=>window.framesSeen.some(f=>f.sources===7||f.rootSources===7))).toBe(false);
});

for(const [role,oldCount] of [['admin',7],['member',4]])test(
  'drawer isolation: pending '+role+' read must not cross a downgrade with unchanged authorization',
  async({page})=>{
    await mountDrawer(page);
    await holdRead(page,{name:'fn_number_journey',number:599});
    await readAs(page,'A',role,oldCount);
    await waitForRead(page);
    const sharedBefore=await page.evaluate(()=>window.readStats().shared);
    // Only the role changes. Both sessions use the same synthetic bearer.
    await readAs(page,'A','regular',2);
    const evidence=()=>page.evaluate(before=>({
      rootSources:window.framesSeen.at(-1)?.rootSources,
      sources:window.framesSeen.at(-1)?.sources,
      journeys:window.calls.filter(c=>c.name==='fn_number_journey'&&c.number===599).length,
      shared:window.readStats().shared-before,
    }),sharedBefore);
    await expect.poll(async()=>{
      const {rootSources,journeys,shared}=await evidence();
      return rootSources===2 && (journeys===2 || shared>0);
    }).toBe(true);
    await releaseRead(page,200);
    await expect.poll(evidence).toMatchObject({rootSources:2,sources:2,journeys:2});
    await assertCurrent(page,2);
  });

const protectedReads=['fn_number_lookup','fn_number_journey','fn_number_dossier',
  'number_neighbors','fn_zero_scale','posts_by_number_strict'];

for(const [role,mode,status] of [['admin',null,200],['member','error',403],['admin','cap',200]]){
  test('drawer isolation: both numbers, pending '+role+' reads, lookup '+(mode||'normal'),async({page})=>{
    await mountDrawer(page);
    await page.evaluate(value=>{window.fallback=value;},mode);
    await holdRead(page,{names:protectedReads});
    await readAs(page,'A',role,3);
    const expected=protectedReads.flatMap(name=>[name+':599',name+':710']).sort();
    const held=()=>page.evaluate(()=>window.calls.filter(c=>c.held).map(c=>c.name+':'+c.number).sort());
    await expect.poll(held).toEqual(expected);
    await page.evaluate(()=>{window.hold=null;});
    await readAs(page,'A','regular',1);
    await assertCurrent(page,1);
    const state=()=>page.evaluate(()=>({
      aborted:window.calls.filter(c=>c.held && c.signal?.aborted).length,
      independent:window.calls.filter(c=>!c.held && c.signal && !c.signal.aborted)
        .map(c=>c.name+':'+c.number),
      stale:window.framesSeen.some(f=>[f.media,f.rootMedia,f.sources,f.rootSources].some(n=>n>1)),
      last:window.framesSeen.at(-1),
    }));
    const current=await state();
    expect(current.aborted).toBe(expected.length);
    const fresh=mode ? [...expected,'fn_number_lookup:599','fn_number_lookup:710'].sort() : expected;
    expect(current.independent.filter(key=>expected.includes(key)).sort()).toEqual(fresh);
    expect(current.last).toMatchObject({media:1,rootMedia:1});
    expect(current.stale).toBe(false);
    await page.evaluate(async status=>{
      for(const release of window.waiting.splice(0))release(status);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    },status);
    await assertCurrent(page,1);
    expect(await state()).toEqual(current);
    // Missing overload needs one shared fallback per number, even when both
    // the numeric lens and the families need it. A full window also needs one.
    expect(await page.evaluate(()=>window.calls.filter(c=>c.name==='fn_number_lookup').length))
      .toBe(mode ? 8 : 4);
  });
}

test('drawer isolation: close cancels a pending projection, same account can reopen immediately',async({page})=>{
  await mountDrawer(page);
  await holdRead(page,{name:'posts_by_number_strict',number:710});
  await readAs(page,'A','admin',3);
  await waitForRead(page);
  await readAs(page,'A','admin',3,{open:false});
  await expect.poll(()=>page.evaluate(()=>window.calls.find(c=>c.held)?.signal?.aborted)).toBe(true);
  await readAs(page,'A','admin',1);
  await assertCurrent(page,1);
  await releaseRead(page,200);
  expect(await page.evaluate(()=>window.framesSeen.some(f=>f.rootMedia>1))).toBe(false);
  expect(await page.evaluate(()=>window.framesSeen.at(-1).rootMedia)).toBe(1);
});

test('drawer isolation: graph, research and regular phrases cannot resume a revoked projection',async({page})=>{
  await mountDrawer(page);
  await page.evaluate(()=>{window.persisted=true;});
  await holdRead(page,{names:['research_objects','edges','gematria_words']});
  await readAs(page,'A','admin',3);
  // Three bounded queries per persisted number for each of research and graph.
  await expect.poll(()=>page.evaluate(()=>window.waiting.length)).toBe(13);
  await page.evaluate(()=>{window.hold=null;});
  await readAs(page,'A','admin',3,{verified:false});
  await expect(page.locator('[data-contextual-number-surface]')).toHaveCount(0);
  await readAs(page,'A','regular',1);
  await assertCurrent(page,1);
  expect(await page.evaluate(()=>window.framesSeen.at(-1).phrases)).toContain('phrase-1');
  expect(await page.evaluate(()=>window.calls.filter(c=>c.held && c.signal?.aborted).length)).toBe(7);
  await page.evaluate(async()=>{
    for(const release of window.waiting.splice(0))release(200);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await assertCurrent(page,1);
  expect(await page.evaluate(()=>window.framesSeen.some(f=>f.phrases.includes('phrase-3')))).toBe(false);
  expect(await page.evaluate(()=>window.calls.filter(c=>c.name==='fn_number_journey').length)).toBe(2);
});


for(const width of [390,1440])test('D14 real drawer actions and occurrence-time privacy '+width,async({page})=>{
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  await mountDrawer(page,width,true);
  const steps=()=>page.evaluate(()=>window.events.map(e=>e.p_props.step));
  const open=extra=>readAs(page,'A','member',4,extra);
  await open({loading:true});
  expect(await steps()).toEqual([]);
  await open();
  const result=page.locator('[data-experience-action="number-result-preview"]').filter({hasText:'599'});
  await expect(result).toBeVisible();
  await open();
  const input=page.locator('.sod29-number-drawer-search input');
  await input.fill('secret input');
  expect(await steps()).toEqual(['open']);
  await result.click();
  await expect(input).toHaveValue('599');
  await input.press('Enter'); // same root
  await page.locator('.sod29-number-drawer-back').click();
  await expect(result).toBeVisible();
  await result.click();
  await page.locator('.sod29-number-core2029-foot .primary').click();
  await expect.poll(steps).toEqual(['open','root_change','return_focus','root_change','full_page_intent','close']);
  expect(new URL(page.url()).pathname).toBe('/number/599');
  await page.goBack();
  expect(new URL(page.url()).pathname).toBe('/number/private-operand');
  expect(await steps()).toHaveLength(6); // browser Back is not the drawer's return_focus
  const events=await page.evaluate(()=>window.events);
  for(const e of events){
    expect([e.p_surface,e.p_event_type,e.p_path]).toEqual(['nav_2029','number_research_step','/number/:value']);
    expect(e.p_props).toEqual({action_version:1,step:e.p_props.step,
      measurement:{version:2,page_path:'/number/:value',visitor_id:expect.any(String)}});
  }
  expect(JSON.stringify(events)).not.toMatch(/private-operand|secret|ישר|מסתתר|synthetic-/);
  await open();
  await input.fill('817');
  await input.press('Enter');
  await input.press('Enter');
  await open({open:false});
  expect((await steps()).slice(6)).toEqual(['open','root_change','close']);
  await page.evaluate(()=>sessionStorage.setItem('anon-search','1'));
  await open();
  await open({open:false});
  expect(await steps()).toHaveLength(9);
  await page.evaluate(()=>sessionStorage.clear());
  await open();
  await readAs(page,'A','regular',1);
  await readAs(page,'B','regular',1);
  await readAs(page,'B','regular',1,{open:false});
  expect((await steps()).slice(9)).toEqual(['open']);
  await readAs(page,'A','admin',1);
  await readAs(page,'A','admin',1,{open:false});
  await page.evaluate(()=>{document.cookie='vb=bot; path=/';});
  await open();
  await open({open:false});
  expect(await steps()).toHaveLength(10);
  expect(errors).toEqual([]);
});
