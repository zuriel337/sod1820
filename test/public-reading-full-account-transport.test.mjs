import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { verifyReadingAdmin } from '../public-reading-deploy/admin-request.js';
import { buildPublicReadingWorker, PUBLIC_READING_POLICY_ID } from '../public-reading-deploy/transport.js';
import { readingSessionOptions } from '../src/lib/publicReadingAuthSession.js';
import { providerOAuthRequest } from '../src/lib/oauthReturn.js';
import { interceptPublicReadingAdminAuth } from '../preview-deploy/admin-readonly-auth.js';
const API='https://linswmnnkjxvweumprav.supabase.co', SITE='https://preview.invalid';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
const token=(uid=a,role='authenticated')=>'eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({sub:uid,role})).toString('base64url')+'.synthetic';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
function worker({role='admin',uid=a,rows,authError=false,throwFetch=false,fetchAction,signal,anonKey='',isAnonymous=false,site=SITE,client}={}) {
 let listener;const calls=[];
 const context={Request,Response,URL,Set,Map,JSON,atob,fetch:async(input,options)=>{
  const req=input instanceof Request?input:new Request(input,options);calls.push(req);
  if(throwFetch)throw Error('synthetic network failure');
  if(req.url===API+'/auth/v1/user')return json({id:uid,is_anonymous:isAnonymous},authError?401:200);
  if(req.url.startsWith(API+'/rest/v1/users?select=id%2Crole'))return json(rows??[{id:uid,role}]);
  return fetchAction?fetchAction(req):json({ok:true});
 },self:{location:{origin:site},clients:{get:async()=>client},addEventListener:(type,fn)=>{if(type==='fetch')listener=fn;}}};
 vm.runInNewContext(buildPublicReadingWorker('a'.repeat(40),{anonKey}),context);
 return {calls,async request(path,{method='POST',body={},raw,jwt=token(),headers={},origin=API,omitApiKey=false}={}){
  let response;
  const request=new Request(origin+path,{method,headers:{Authorization:`Bearer ${jwt}`,...(!omitApiKey?{apikey:'publishable-synthetic'}:{}),...headers},...(method==='GET'||method==='HEAD'?{}:{body:raw ?? JSON.stringify(body)}),signal});
  listener({request,clientId:client?'tab':'',respondWith(p){response=p;}});
  return response?await response:null;
 }};
}
test('cipher media uses the existing PNG insert path after member authentication', async () => {
 const path='/storage/v1/object/gallery/sod1820/ciphers/c-a1-b2.png';
 const headers={'Content-Type':'image/png','x-upsert':'false'};
 const raw=Uint8Array.of(137,80,78,71,13,10,26,10,...Array(16).fill(0));
 const member=worker({role:'member'});
 assert.equal((await member.request(path,{headers,raw})).status,200);
 assert.equal(member.calls.length,2,'principal verification, then one insert using the caller token');
 assert.equal((await member.request(path,{headers:{...headers,'x-upsert':'true'},raw})).status,403);
 assert.equal((await member.request(path,{headers,raw:'not a PNG'})).status,403);
 assert.equal((await member.request(path,{headers,raw,jwt:token(a,'anon')})).status,403);
 assert.equal((await member.request(path,{headers,raw,method:'PUT'})).status,403);
 assert.equal(member.calls.filter(req=>req.url.endsWith(path)).length,1);
});
test('worker policy changed and exact callback alone consumes tab-bound PKCE',()=>{
 assert.equal(PUBLIC_READING_POLICY_ID,'public-reading-password-recovery-20261111');
 const storage={getItem(){},setItem(){},removeItem(){}};
 for(const pathname of ['/','/world','/auth/callback/','/post/auth/callback'])assert.equal(readingSessionOptions(storage,{pathname}).detectSessionInUrl,false);
 const configured=readingSessionOptions(storage,{pathname:'/auth/callback'});
 assert.equal(configured.detectSessionInUrl,true);assert.equal(configured.flowType,'pkce');
 // The SDK now receives a storage that cannot throw. While the given storage works it is written and read through unchanged.
 const map=new Map(),through={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const wrapped=readingSessionOptions(through,{pathname:'/auth/callback'}).storage;
 wrapped.setItem('a','1');assert.equal(map.get('a'),'1');assert.equal(wrapped.getItem('a'),'1');wrapped.removeItem('a');assert.equal(map.has('a'),false);
 assert.equal(configured.storageKey,'sod-public-reading-account');
});
test('Google and Facebook share verified exact callback and reject unapproved Preview origins',()=>{
 for(const provider of ['google','facebook']) {
  const request=providerOAuthRequest({provider,origin:'https://approved.vercel.app',functionalPreview:true,returnTo:'/world?q=1820#world-map',verifiedPreviewOrigins:['https://approved.vercel.app']});
  assert.equal(request.options.redirectTo,'https://approved.vercel.app/auth/callback');
  assert.equal(request.options.scopes,provider==='facebook'?'email public_profile':undefined);
  assert.throws(()=>providerOAuthRequest({provider,origin:'https://other.vercel.app',functionalPreview:true,verifiedPreviewOrigins:['https://approved.vercel.app']}),/OAUTH_PREVIEW_UNVERIFIED/);
 }
});
test('emitted account transport admits existing login, new signup, verification and exact PKCE exchange',async()=>{
 const w=worker();
 for(const [path,body] of [
  ['/auth/v1/otp',{email:'owner@example.invalid',data:{},create_user:false,gotrue_meta_security:{},code_challenge:'a'.repeat(43),code_challenge_method:'s256'}],
  ['/auth/v1/verify',{email:'owner@example.invalid',token:'12345678',type:'email',gotrue_meta_security:{}}],
  ['/auth/v1/otp',{email:'owner@example.invalid',data:{},create_user:true,gotrue_meta_security:{},code_challenge:'a'.repeat(43),code_challenge_method:'s256'}],
  ['/auth/v1/token?grant_type=pkce',{auth_code:'auth-code-synthetic',code_verifier:'a'.repeat(56)}],
 ]){const response=await w.request(path,{body});assert.equal(response.status,200,path);}
 assert.equal(w.calls.length,4);
});
test('new Auth transport denies role/data injection, phone, arbitrary callback, recovery and non-PKCE grants',async()=>{
 for(const [path,body] of [
  ['/auth/v1/otp',{email:'owner@example.invalid',data:{role:'admin'},create_user:true,code_challenge:'a'.repeat(43),code_challenge_method:'s256'}],
  ['/auth/v1/otp?redirect_to=https://evil.invalid',{email:'owner@example.invalid',data:{},create_user:true}],
  ['/auth/v1/otp',{phone:'+15555555555',create_user:true}],
  ['/auth/v1/verify',{email:'owner@example.invalid',token:'123456',type:'recovery'}],
  ['/auth/v1/token?grant_type=pkce',{auth_code:'code',code_verifier:'short'}],
  ['/auth/v1/token?grant_type=pkce&grant_type=password',{auth_code:'code',code_verifier:'a'.repeat(56)}],
  ['/auth/v1/user',{role:'admin'}],['/auth/v1/signup',{}],['/auth/v1/recover',{}],
 ]){const w=worker();assert.equal((await w.request(path,{body})).status,403,path);assert.equal(w.calls.length,0,path);}
});
test('historical Preview Auth remains password-only unless explicitly opted in by this worker',async()=>{
 let reply;const ev={request:new Request(API+'/auth/v1/otp',{method:'POST',body:JSON.stringify({email:'owner@example.invalid',data:{},create_user:true,code_challenge:'a'.repeat(43),code_challenge_method:'s256'})}),respondWith(p){reply=p;}};
 assert.equal(interceptPublicReadingAdminAuth(ev,API),true);assert.equal((await reply).status,403);
});
test('explicit admin actions verify canonical JWT and exact own role before forwarding original request',async()=>{
 for(const path of ['/functions/v1/ai-analyze','/functions/v1/research-run','/rest/v1/rpc/fn_get_or_create_my_person']) {
  const w=worker();const response=await w.request(path,{body:{user_id:a,operation:'explicit'},method:path.includes('/users?')?'PATCH':'POST'});
  assert.equal(response.status,200,path);assert.equal(w.calls.length,3,path);
  assert.equal(w.calls[0].url,API+'/auth/v1/user');assert.match(w.calls[1].url,new RegExp('id=eq.'+a));
  assert.equal(w.calls[2].url,API+path);assert.equal(w.calls[2].headers.get('authorization'),'Bearer '+token());
  assert.equal(w.calls[2].cache,'no-store');assert.equal(w.calls[2].redirect,'error');
 }
});
test('anonymous/member/spoofed identity, stale role, JWT failure and transport failure cannot invoke action',async()=>{
 for(const opts of [{role:'member'},{uid:b},{rows:[{id:b,role:'admin'}]},{rows:[{id:a,role:'admin'},{id:a,role:'admin'}]},{authError:true},{throwFetch:true}]){
  const w=worker(opts);assert.equal((await w.request('/functions/v1/ai-analyze',{body:{user_id:a,role:'admin'}})).status,403);assert.equal(w.calls.some(req=>req.url.endsWith('/functions/v1/ai-analyze')),false);
 }
 for(const jwt of ['',token(a,'anon'),'malformed']){const w=worker();assert.equal((await w.request('/functions/v1/ai-analyze',{jwt})).status,403);assert.equal(w.calls.length,0);}
});
test('no private role cache survives revocation or replacement; denied action never reaches endpoint',async()=>{
 let role='admin';const calls=[];
 const fetchImpl=async(url,options)=>{calls.push({url,options});return json(url.endsWith('/auth/v1/user')?{id:a}:[{id:a,role}]);};
 assert.equal(await verifyReadingAdmin({token:token(),apiKey:'publishable',fetchImpl}),a);
 role='member';assert.equal(await verifyReadingAdmin({token:token(),apiKey:'publishable',fetchImpl}),null);assert.equal(calls.length,4);
 const abort=new AbortController();abort.abort();assert.equal(await verifyReadingAdmin({token:token(),apiKey:'publishable',fetchImpl,signal:abort.signal}),null);assert.equal(calls.length,4);
});
test('financial, shared flag, unscoped mail and foreign writes remain unavailable even to admin',async()=>{
 for(const path of ['/functions/v1/cardcom-checkout','/functions/v1/send-newsletter','/functions/v1/welcome-backfill','/functions/v1/wa-system-outbox','/rest/v1/rpc/credit_reserve_v1','/rest/v1/rpc/claim_daily_credit','/rest/v1/rpc/membership_credit_summary_v1','/rest/v1/profiles','/rest/v1/credit_ledger','/rest/v1/site_flags','/rest/v1/subscribers']) {
  const w=worker();assert.equal((await w.request(path)).status,403,path);assert.equal(w.calls.length,0,path);
 }
 const w=worker();assert.equal((await w.request('/functions/v1/ai-analyze',{origin:'https://other.supabase.co'})).status,403);assert.equal(w.calls.length,0);
});
test('signed private media TUS requires verified admin JWT on every chunk; signature alone grants nothing',async()=>{
 const origin='https://linswmnnkjxvweumprav.storage.supabase.co';
 for(const method of ['POST','PATCH','HEAD']) {
  const w=worker();assert.equal((await w.request('/storage/v1/upload/resumable/object',{origin,method,headers:{'Tus-Resumable':'1.0.0','x-signature':'signed-object'}})).status,200);assert.equal(w.calls.length,3);
  const denied=worker();assert.equal((await denied.request('/storage/v1/upload/resumable/object',{origin,method,jwt:'',headers:{'Tus-Resumable':'1.0.0','x-signature':'signed-object'}})).status,403);assert.equal(denied.calls.length,0);
 }
});
test('same-origin private adapter preserves only same-origin protection cookies; it independently verifies the current server principal',async()=>{
 const w=worker({anonKey:'publishable-policy'});assert.equal((await w.request('/api/contributor-self',{origin:SITE,method:'GET',omitApiKey:true})).status,200);
 assert.equal(w.calls.length,2);assert.equal(w.calls[0].url,API+'/auth/v1/user');assert.equal(w.calls[1].credentials,'same-origin');assert.equal(w.calls[1].headers.get('authorization'),'Bearer '+token());
 const none=worker();assert.equal((await none.request('/api/contributor-self',{origin:SITE,jwt:'',omitApiKey:true})).status,403);assert.equal(none.calls.length,0);
});
test('server private wrapper checks deployment, host, method and verified admin independently of worker',async()=>{
 let source=readFileSync(new URL('../public-reading-deploy/api/contributor-self.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export function','function').replace('export default readingContributorSelfHandler();','globalThis.handlerFactory=readingContributorSelfHandler;');
 const ctx={contributorSelfHandler:()=>()=>{},SUPABASE_ANON:'publishable',deploymentAuthorized:()=>false,requestOrigin:()=>null,verifyReadingAdmin};vm.createContext(ctx);vm.runInContext(source,ctx);
 function res(){return{statusCode:0,headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.statusCode=code;return this;},json(data){this.data=data;return this;}};}
 let calls=0,checked=0;
 const base={authorized:()=>true,originOf:()=>SITE,verify:async args=>{checked++;assert.equal(args.token,token());return a;},handler:(_req,r)=>{calls++;return r.status(200).json({state:'ready'});}};
 const req={method:'GET',headers:{authorization:'Bearer '+token(),host:'preview.invalid'}};
 const good=res();await ctx.handlerFactory(base)(req,good);assert.equal(good.statusCode,200);assert.equal(calls,1);
 for(const [options,request] of [[{authorized:()=>false},req],[{originOf:()=>null},req],[{}, {...req,method:'DELETE'}],[{}, {...req,headers:{...req.headers,origin:'https://evil.invalid'}}],[{verify:async()=>null},req]]){
  const r=res();await ctx.handlerFactory({...base,...options})(request,r);assert.ok([403,405,421,503].includes(r.statusCode));assert.equal(calls,1);
 }
 assert.equal(checked,1);
});

test('prepared full-account helper retains actual SDK PKCE shapes and exact callbacks, separately from current emitted restriction',async()=>{
 const storageMap=new Map();const storage={getItem:key=>storageMap.get(key)??null,setItem:(key,value)=>storageMap.set(key,value),removeItem:key=>storageMap.delete(key)};
 const calls=[];
 const client=createClient(API,'publishable-synthetic',{auth:{...readingSessionOptions(storage,{pathname:'/login'}),autoRefreshToken:false},global:{fetch:async(input,init)=>{
  const request=new Request(input,init);
  // Exercise the exact SDK request against the same interceptor in a VM so no
  // external request is possible, including if admission behavior regresses.
  let result;
  const ctx={URL,Request,Response,JSON,fetch:async req=>{calls.push(req);return json({});}};
  vm.createContext(ctx);vm.runInContext(interceptPublicReadingAdminAuth.toString()+';globalThis.check=interceptPublicReadingAdminAuth;',ctx);
  ctx.check({request,respondWith(p){result=p;}},API,{accountAccess:true,clientOrigin:SITE});
  return await result;
 }}});
 // Avoid invoking the outer interceptor with global fetch: all transport is the VM stub.
 const result=await client.auth.signInWithOtp({email:'synthetic@example.invalid',options:{shouldCreateUser:true,data:{}}});
 assert.equal(result.error,null);assert.equal(calls.length,1);
 const body=await calls[0].clone().json();assert.equal(body.create_user,true);assert.deepEqual(body.data,{});assert.equal(body.code_challenge_method,'s256');
 for(const provider of ['google','facebook']){
  const request=providerOAuthRequest({provider,origin:SITE,functionalPreview:true});
  const response=await client.auth.signInWithOAuth({...request,options:{...request.options,skipBrowserRedirect:true}});
  assert.equal(response.error,null);const url=new URL(response.data.url);assert.equal(url.searchParams.get('redirect_to'),SITE+'/auth/callback');assert.equal(url.searchParams.get('code_challenge_method'),'s256');
 }
 await client.auth.stopAutoRefresh();
});

test('existing publishable fallback is used only for verification; original target bearer is never replaced',async()=>{
 const w=worker({anonKey:'existing-public-key'});
 const response=await w.request('/functions/v1/media-upload-intent',{omitApiKey:true});
 assert.equal(response.status,200);assert.equal(w.calls.length,3);
 for(const req of w.calls.slice(0,2)){assert.equal(req.headers.get('apikey'),'existing-public-key');assert.equal(req.headers.get('authorization'),'Bearer '+token());}
 assert.equal(w.calls[2].headers.get('apikey'),null);assert.equal(w.calls[2].headers.get('authorization'),'Bearer '+token());
});

test('public-reading reuses existing Auth without acquisition, while untrusted callback and metadata still fail closed',async()=>{
 const load=(path)=>readFileSync(new URL('../'+path,import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/import\.meta\.env/g,'ENV').replaceAll('export ','');
 for(const reading of [true,false]){
  const origin=reading?'https://approved-preview.vercel.app':'https://sod1820.co.il';
  const calls=[],ctx={PUBLIC_READING_RELEASE:reading,ENV:{VITE_AUTH_VERIFIED_PREVIEW_ORIGINS:JSON.stringify([origin])},URL,Date,window:{location:{origin}},
   supabase:{auth:{signInWithOtp:async input=>{calls.push(['otp',input]);return {};},signInWithOAuth:async input=>{calls.push(['oauth',input]);return {};}}},
   signupAttribution:()=>{calls.push(['attribution']);return {source:'legacy'};},visitorId:()=>{calls.push(['visitor']);return 'legacy-fixture';}};
  vm.createContext(ctx);vm.runInContext(load('src/lib/oauthReturn.js')+';globalThis.oauth=providerOAuthRequest;',ctx);
  vm.runInContext(load('src/lib/auth.js')+';globalThis.otp=requestEmailOtp;globalThis.provider=signInWithConfiguredProvider;',ctx);
  if(reading){
   for(const provider of ['google','facebook']){
    await ctx.provider(provider,{returnTo:'/world#map'});const [kind,request]=calls.at(-1);
    assert.equal(kind,'oauth');assert.equal(request.provider,provider);assert.equal(request.options.redirectTo,origin+'/auth/callback');
    assert.equal(request.options.scopes,provider==='facebook'?'email public_profile':undefined);
   }
   calls.length=0;
   for(const options of [undefined,{shouldCreateUser:true},{shouldCreateUser:false}])await ctx.otp('fixture@example.invalid',options);
   assert.equal(calls.length,3);assert.deepEqual(calls.map(([,input])=>input.options.shouldCreateUser),[true,true,false]);
   for(const [kind,input]of calls){assert.equal(kind,'otp');assert.equal(JSON.stringify(input.options.data),'{}');}
   ctx.ENV.VITE_AUTH_VERIFIED_PREVIEW_ORIGINS='[]';
   for(const provider of ['google','facebook'])assert.throws(()=>ctx.provider(provider),{code:'OAUTH_PREVIEW_UNVERIFIED'});
   assert.equal(calls.length,3);
  }else{
   await ctx.otp('fixture@example.invalid');assert.equal(calls.find(c=>c[0]==='otp')[1].options.shouldCreateUser,true);
   assert.equal(calls.filter(c=>c[0]==='attribution').length,1);assert.equal(calls.filter(c=>c[0]==='visitor').length,1);
   await ctx.provider('google',{returnTo:'/world'});assert.equal(calls.at(-1)[0],'oauth');
  }
 }
});
test('emitted OAuth navigation requires exact callback, genuine PKCE shape and bounded provider scopes before browser navigation',async()=>{
 let reply,listener,calls=0;
 const ctx={Request,Response,URL,Set,Map,JSON,atob,fetch:async()=>{calls++;throw Error('OAuth must not reach test network');},self:{location:{origin:SITE},addEventListener:(type,fn)=>{if(type==='fetch')listener=fn;}}};
 vm.runInNewContext(buildPublicReadingWorker('a'.repeat(40)),ctx);
 const base={provider:'google',redirect_to:SITE+'/auth/callback',code_challenge:'a'.repeat(43),code_challenge_method:'s256'};
 async function send(values,{mode='navigate',suffix=''}={}){
  reply=undefined;const url=API+'/auth/v1/authorize?'+new URLSearchParams(values)+suffix;
  listener({request:{url,method:'GET',mode,headers:new Headers(),clone(){return this;},text:async()=>''},respondWith(p){reply=p;}});
  return reply?await reply:null;
 }
 for(const provider of ['google','facebook'])assert.equal(await send({...base,provider,...(provider==='facebook'?{scopes:'email public_profile'}:{})}),null);
 for(const values of [{...base,redirect_to:'https://evil.invalid/auth/callback'},{...base,redirect_to:SITE+'/auth/callback?next=evil'},{...base,redirect_to:SITE+'/auth/callback#token'},{...base,code_challenge:'short'},{...base,code_challenge_method:'plain'},{...base,scopes:'email public_profile'},{...base,provider:'facebook',scopes:'email public_profile pages_manage_posts'}])assert.equal((await send(values)).status,403);
 assert.equal((await send(base,{mode:'cors'})).status,403);assert.equal((await send(base,{suffix:'&provider=facebook'})).status,403);assert.equal(calls,0);
});

test('emitted worker sends a top-level navigation to the raw engine page to /code and leaves the engine iframe alone',async()=>{
 let listener,network=[];
 const ctx={Request,Response,URL,Set,Map,JSON,atob,fetch:async req=>{network.push(req.url);return new Response('<engine>',{status:200});},self:{location:{origin:SITE},addEventListener:(type,fn)=>{if(type==='fetch')listener=fn;}}};
 vm.runInNewContext(buildPublicReadingWorker('a'.repeat(40)),ctx);
 const send=async(path,{mode='navigate',destination='document'}={})=>{let reply;const request=new Request(SITE+path);Object.defineProperty(request,'mode',{value:mode});Object.defineProperty(request,'destination',{value:destination});listener({request,respondWith(p){reply=p;}});return reply?await reply:null;};
 const top=await send('/tzofen.html?embed=1');
 assert.equal(top.status,307);assert.equal(top.headers.get('location'),SITE+'/code');assert.equal(network.length,0,'the raw page is never fetched for a top-level navigation');
 // the engine inside the app is an iframe document (or a same-origin fetch): it still reaches the network
 for(const [mode,destination] of [['navigate','iframe'],['same-origin','empty']]){const r=await send('/tzofen.html?embed=1&bridge=hidden&experience=2029',{mode,destination});assert.ok(!r||r.status===200,`${mode}/${destination}`);}
 assert.ok(network.length>=1,'iframe loads still pass through to the network');
 // other pages are unaffected
 assert.notEqual((await send('/code')).status,307);
});

test('actual emitted worker admits only read-only verified WhatsApp association with server-verified matching JWT',async()=>{
 const path='/rest/v1/wa_account_links?select=verified_at&user_id=eq.'+a+'&verified_at=not.is.null&limit=1';
 for(const method of ['GET','HEAD']){const w=worker({role:'user'});assert.equal((await w.request(path,{method})).status,200);assert.equal(w.calls.length,2);assert.equal(w.calls[1].url,API+path);assert.equal(w.calls[1].headers.get('authorization'),'Bearer '+token());assert.equal(w.calls[1].cache,'no-store');}
 for(const path of [
  '/rest/v1/wa_account_links?select=phone&user_id=eq.'+a+'&verified_at=not.is.null&limit=1',
  '/rest/v1/wa_account_links?select=verified_at,phone&user_id=eq.'+a+'&verified_at=not.is.null&limit=1',
  '/rest/v1/wa_account_links?select=verified_at&user_id=eq.'+b+'&verified_at=not.is.null&limit=1',
  '/rest/v1/wa_account_links?select=verified_at&user_id=eq.'+a+'&user_id=eq.'+a+'&verified_at=not.is.null&limit=1',
  '/rest/v1/wa_account_links?select=verified_at&user_id=eq.'+a+'&verified_at=not.is.null&limit=1&or=(user_id.eq.'+b+')',
  '/rest/v1/wa_account_links?select=verified_at&user_id=eq.'+a+'&limit=1',
  '/rest/v1/wa_account_links?select=verified_at&user_id=eq.'+a+'&verified_at=not.is.null&limit=2',
 ]){const w=worker({role:'user'});assert.equal((await w.request(path,{method:'GET'})).status,403);assert.equal(w.calls.length,1);}
 for(const method of ['POST','PATCH','DELETE']){const w=worker({role:'user'});assert.equal((await w.request(path,{method})).status,403);assert.equal(w.calls.length,0);}
 for(const opts of [{uid:b},{authError:true},{throwFetch:true}]){const w=worker(opts);assert.equal((await w.request(path,{method:'GET'})).status,403);assert.ok(w.calls.length<=1);}
 const w=worker();assert.equal((await w.request(path,{method:'GET',jwt:''})).status,403);assert.equal(w.calls.length,0);
 for(const rpc of ['request_wa_link_code','verify_wa_link_code','unlink_my_wa']){const w=worker({role:'user'});assert.equal((await w.request('/rest/v1/rpc/'+rpc,{body:{p_phone:'synthetic'}})).status,403);assert.equal(w.calls.some(req=>new URL(req.url).pathname.endsWith('/'+rpc)),false);}
});


const communityBody = Object.freeze({p_intent:'תגובה',p_origin:'community_2029',p_body:'A public message',p_target_type:'home',p_target_id:'community',p_parent_id:null,p_title:null,p_gematria_claim:null,p_author_name:null,p_image_url:null});
test('restored native Community publishes for a verified ordinary member through the existing RPC',async()=>{
 const w=worker({role:'user'});
 const r=await w.request('/rest/v1/rpc/add_contribution',{body:communityBody});
 assert.equal(r.status,200);assert.equal(w.calls.length,2);
 assert.equal(w.calls[0].url,API+'/auth/v1/user');
 assert.equal(w.calls[1].url,API+'/rest/v1/rpc/add_contribution');
 assert.equal(await w.calls[1].clone().text(),JSON.stringify(communityBody));
 assert.equal(w.calls[1].headers.get('authorization'),'Bearer '+token());
});
test('restored Community rejects guests, expired sessions, forged actors and malformed publication',async()=>{
 for(const options of [{jwt:token(a,'anon')},{jwt:'malformed'}]){
  const w=worker({role:'user'});assert.equal((await w.request('/rest/v1/rpc/add_contribution',{body:communityBody,...options})).status,403);
  assert.equal(w.calls.length,0);
 }
 for(const config of [{authError:true},{uid:b}]){
  const w=worker({...config,role:'user'});assert.equal((await w.request('/rest/v1/rpc/add_contribution',{body:communityBody})).status,403);
  assert.ok(!w.calls.some(r=>r.url.endsWith('/add_contribution')));
 }
 for(const body of [{...communityBody,p_body:''},{...communityBody,p_origin:'broadcast'},{...communityBody,p_target_id:'private'},{...communityBody,p_body:'x'.repeat(6001)},{...communityBody,author_user_id:b}]){
  const w=worker({role:'user'});assert.equal((await w.request('/rest/v1/rpc/add_contribution',{body})).status,403);
  assert.ok(!w.calls.some(r=>r.url.endsWith('/add_contribution')));
 }
});
test('reply and reaction targets require the canonical anonymous public context',async()=>{
 for(const visible of [true,false])for(const kind of ['reply','reaction']){
  const w=worker({role:'user',anonKey:'public-synthetic',fetchAction:req=>req.url.includes('/community_message_context?')?json(visible?[{id:b}]:[]):json({ok:true})});
  const path=kind==='reply'?'/rest/v1/rpc/add_contribution':'/rest/v1/rpc/toggle_contribution_reaction';
  const body=kind==='reply'?{...communityBody,p_parent_id:b}:{p_id:b,p_emoji:'👍',p_visitor:null};
  assert.equal((await w.request(path,{body})).status,visible?200:403);
  const context=w.calls.find(r=>r.url.includes('/community_message_context?'));
  assert.equal(context.headers.get('authorization'),'Bearer public-synthetic');
  assert.equal(w.calls.filter(r=>r.url===API+path).length,visible?1:0);
 }
});
test('original OpenWeb API and authenticated existing SSO are available without opening foreign writes or model access',async()=>{
 const w=worker({role:'user'});
 assert.equal(await w.request('/v1.0.0/conversation/read',{origin:'https://api-2-0.spot.im'}),null);
 assert.equal(await w.request('/api/v2/events',{origin:'https://event-stream.spot.im'}),null);
 assert.equal((await w.request('/v1.0.0/conversation/read',{origin:'https://api-2-0.spot.im.foreign.invalid'})).status,403);
 assert.equal((await w.request('/v1.0.0/conversation/read',{origin:'https://foreign.invalid'})).status,403);
 assert.equal((await w.request('/functions/v1/openweb-sso',{body:{code_a:'synthetic-code'}})).status,200);
 assert.equal((await w.request('/functions/v1/openweb-sso',{body:{code_a:'synthetic-code',user_id:b}})).status,403);
 assert.equal((await w.request('/functions/v1/ai-analyze',{body:{persona:'raziel'}})).status,403);
});


test('published CSP admits the original OpenWeb service while retaining object/frame/base restrictions',()=>{
 const config=JSON.parse(readFileSync(new URL('../public-reading-deploy/vercel.json',import.meta.url),'utf8'));
 const csp=config.headers.flatMap(r=>r.headers).find(h=>h.key==='Content-Security-Policy').value;
 assert.match(csp,/connect-src[^;]+https:\/\/\*\.spot\.im/);
 assert.match(csp,/form-action[^;]+https:\/\/\*\.spot\.im/);
 assert.match(csp,/object-src 'none'/);assert.match(csp,/frame-ancestors 'self'/);assert.match(csp,/base-uri 'self'/);
});


test('Community like additions and removals forward the verified account token',async()=>{
 const path='/rest/v1/rpc/toggle_contribution_reaction';
 for (const action of ['on','off']) {
  const w=worker({role:'user',anonKey:'public-synthetic',fetchAction:req=>req.url.includes('/community_message_context?')?json([{id:b}]):json({community_likes:7,community_liked_by_me:action==='on'})});
  const body={p_id:b,p_emoji:'👍',p_visitor:'community-registered-like:'+action};
  const r=await w.request(path,{body});
  assert.equal(r.status,200);
  assert.equal((await r.json()).community_liked_by_me,action==='on');
  const mutation=w.calls.find(req=>req.url.endsWith(path));
  assert.equal(mutation.headers.get('authorization'),'Bearer '+token());
  assert.deepEqual(await mutation.json(),body);
 }
});
test('unregistered repeatable likes use public context and the anonymous counter path on every press',async()=>{
 let count=0;
 const w=worker({role:'user',authError:true,anonKey:'public-synthetic',fetchAction:req=>req.url.includes('/community_message_context?')?json([{id:b}]):json({likes:7,community_likes:++count})});
 for(let i=1;i<=3;i++){
  const r=await w.request('/rest/v1/rpc/toggle_contribution_reaction',{jwt:token(a,'anon'),body:{p_id:b,p_emoji:'👍',p_visitor:'community-repeatable-like'}});
  assert.equal(r.status,200);assert.equal((await r.json()).community_likes,i);
 }
 assert.equal(w.calls.filter(r=>r.url.endsWith('/auth/v1/user')).length,0);
 const mutations=w.calls.filter(r=>r.url.endsWith('/toggle_contribution_reaction'));
 assert.equal(mutations.length,3);assert.ok(mutations.every(r=>r.headers.get('authorization')==='Bearer public-synthetic'));
});
test('guest repeatable mode cannot broaden emoji, body shape or nonpublic targets',async()=>{
 const w=worker({authError:true,anonKey:'public-synthetic',fetchAction:req=>json([])});
 assert.equal((await w.request('/rest/v1/rpc/toggle_contribution_reaction',{jwt:token(a,'anon'),body:{p_id:b,p_emoji:'👍',p_visitor:'community-repeatable-like'}})).status,403);
 for(const body of [{p_id:b,p_emoji:'🔥',p_visitor:'community-repeatable-like'},{p_id:b,p_emoji:'👍',p_visitor:'other'},{p_id:b,p_emoji:'👍',p_visitor:'community-repeatable-like',user_id:a}])
  assert.equal((await w.request('/rest/v1/rpc/toggle_contribution_reaction',{jwt:token(a,'anon'),body})).status,403);
 assert.equal(w.calls.filter(r=>r.url.endsWith('/toggle_contribution_reaction')).length,0);
});

test('named likes reject guests, anonymous sessions, other actions and nonpublic targets',async()=>{
 const path='/rest/v1/rpc/toggle_contribution_reaction';
 const body={p_id:b,p_emoji:'👍',p_visitor:'community-registered-like:on'};
 for (const [options, input, publicTarget] of [
  [{}, {body,jwt:token(a,'anon')}, true],
  [{isAnonymous:true}, {body}, true],
  [{}, {body}, false],
  [{}, {body:{...body,p_emoji:'🔥'}}, true],
  [{}, {body:{...body,user_id:a}}, true],
 ]) {
  const w=worker({...options,anonKey:'public-synthetic',fetchAction:()=>json(publicTarget?[{id:b}]:[])});
  assert.equal((await w.request(path,input)).status,403);
  assert.equal(w.calls.filter(r=>r.url.endsWith(path)).length,0);
 }
});
test('guests can request one paged public Community liker list on demand', async()=>{
 const path='/rest/v1/rpc/community_like_accounts_v1';
 const w=worker({authError:true,anonKey:'public-synthetic',fetchAction:()=>json({total:1,names:['חבר הקהילה'],liked_by_me:false})});
 const result=await w.request(path,{jwt:token(a,'anon'),body:{p_id:b,p_page:0}});
 assert.equal(result.status,200);
 assert.deepEqual(await result.json(),{total:1,names:['חבר הקהילה'],liked_by_me:false});
 for (const body of [{p_id:b,p_page:-1},{p_id:b,p_page:10001},{p_id:b,p_page:0,user_id:a},{p_id:'bad-id',p_page:0}])
  assert.equal((await w.request(path,{jwt:token(a,'anon'),body})).status,403);
 assert.equal(w.calls.filter(r=>r.url.endsWith(path)).length,1);
});

test('one bounded batched Community like summary is admitted; wrong shapes are not', async()=>{
 const path='/rest/v1/rpc/community_like_summaries_v1';
 const w=worker({authError:true,anonKey:'public-synthetic',fetchAction:()=>json({})});
 const ok=await w.request(path,{jwt:token(a,'anon'),body:{p_ids:[b]}});
 assert.equal(ok.status,200);
 const many=Array.from({length:41},(_,i)=>`11111111-1111-4111-8111-${String(i).padStart(12,'0')}`);
 for (const body of [{p_ids:[]},{p_ids:many},{p_ids:[b,b]},{p_ids:['bad']},{p_ids:[b],extra:1},{p_id:b}])
  assert.equal((await w.request(path,{jwt:token(a,'anon'),body})).status,403);
 assert.equal(w.calls.filter(r=>r.url.endsWith(path)).length,1);
});

test('a registered Community dislike sends the verified account token to the existing RPC', async () => {
 const path='/rest/v1/rpc/toggle_contribution_reaction';
 const body={p_id:b,p_emoji:'👎',p_visitor:null};
 const w=worker({role:'user',anonKey:'public-synthetic',fetchAction:req=>req.url.includes('/community_message_context?')?json([{id:b}]):json({community_dislikes:1,community_disliked_by_me:true})});
 const r=await w.request(path,{body});
 assert.equal(r.status,200);
 assert.deepEqual(await r.json(),{community_dislikes:1,community_disliked_by_me:true});
 const target=w.calls.find(req=>req.url.endsWith(path));
 assert.equal(target.headers.get('authorization'),'Bearer '+token());
 assert.deepEqual(await target.json(),body);
});

test('dislikes reject guests, anonymous accounts, nonpublic targets, old markers and extra fields', async () => {
 const path='/rest/v1/rpc/toggle_contribution_reaction';
 const body={p_id:b,p_emoji:'👎',p_visitor:null};
 for (const [options, request, publicTarget] of [
  [{}, {body,jwt:token(a,'anon')}, true],
  [{isAnonymous:true}, {body}, true],
  [{}, {body}, false],
  [{}, {body:{...body,p_visitor:'community-repeatable-dislike'}}, true],
  [{}, {body:{...body,p_visitor:'community-repeatable-like'}}, true],
  [{}, {body:{...body,user_id:a}}, true],
 ]) {
  const w=worker({...options,anonKey:'public-synthetic',fetchAction:()=>json(publicTarget?[{id:b}]:[])});
  assert.equal((await w.request(path,request)).status,403);
  assert.ok(!w.calls.some(req=>req.url.endsWith(path)));
 }
});

test('explicit verified-account Community thread follow preserves the existing private and channel ceiling',async()=>{
 const body={p_topic:'thread:'+b,p_source:'community_thread',p_on:true,p_visitor:null};
 for(const on of [true,false]){
  const w=worker({role:'user'});
  assert.equal((await w.request('/rest/v1/rpc/watch_toggle',{body:{...body,p_on:on}})).status,200);
  assert.equal(w.calls.filter(r=>r.url===API+'/rest/v1/rpc/watch_toggle').length,1);
 }
 for(const bad of [{...body,p_topic:'news'},{...body,p_source:'center'},{...body,p_visitor:'visitor'},{...body,p_on:'true'},{...body,user_id:b},{...body,p_topic:'thread:invalid'}]){
  const w=worker({role:'user'});assert.equal((await w.request('/rest/v1/rpc/watch_toggle',{body:bad})).status,403);
  assert.ok(!w.calls.some(r=>r.url===API+'/rest/v1/rpc/watch_toggle'));
 }
 for(const denied of [{jwt:token(a,'anon')},{jwt:token(b)},{authError:true}]){
  const w=worker({role:'user',authError:denied.authError});
  assert.equal((await w.request('/rest/v1/rpc/watch_toggle',{body,jwt:denied.jwt})).status,403);
  assert.ok(!w.calls.some(r=>r.url===API+'/rest/v1/rpc/watch_toggle'));
 }
 const old=worker({role:'user'});
 assert.equal((await old.request('/rest/v1/rpc/watch_toggle',{body:{p_topic:'news',p_source:'center',p_on:false,p_visitor:null}})).status,200);
 assert.equal((await old.request('/functions/v1/send-push',{body:{topic:body.p_topic}})).status,403);
});

test('reading continuation accepts only bounded public cursors and strips account credentials',async()=>{
 const path='/rest/v1/rpc/community_thread_updates?select=root_id,new_count,first_reply_id,first_path';
 const cursor={root_id:a,message_id:b,created_at:'2026-11-04T12:00:00.123456Z'};
 const w=worker({anonKey:'public-cursor-key'});assert.equal((await w.request(path,{body:{p_cursors:[cursor]}})).status,200);
 assert.equal(w.calls.length,1);assert.equal(w.calls[0].headers.get('Authorization'),'Bearer public-cursor-key');
 for(const [url,body] of [[path,{p_cursors:Array(41).fill(cursor)}],[path,{p_cursors:[cursor,cursor]}],[path,{p_cursors:[{...cursor,user_id:a}]}],[path,{p_cursors:[{...cursor,root_id:'bad'}]}],[path,{p_cursors:[cursor],p_user_id:a}],[path+'&user_id='+a,{p_cursors:[cursor]}],[path.replace('first_path','body'),{p_cursors:[cursor]}]]) {
  const bad=worker();assert.equal((await bad.request(url,{body})).status,403);assert.equal(bad.calls.length,0);
 }
});
test('replies to me requires canonical account verification and its exact private pagination contract',async()=>{
 const path='/rest/v1/rpc/replies_to_me';
 const w=worker({role:'member'});assert.equal((await w.request(path,{body:{p_limit:50,p_before:null}})).status,200);
 assert.equal(w.calls.length,2);assert.equal(w.calls[1].headers.get('Authorization'),'Bearer '+token());
 for(const body of [{p_limit:101,p_before:null},{p_limit:50,p_before:'bad'},{p_limit:50,p_before:null,user_id:b}]) {
  const bad=worker();assert.equal((await bad.request(path,{body})).status,403);assert.equal(bad.calls.some(c=>c.url===API+path),false);
 }
 const guest=worker();assert.equal((await guest.request(path,{jwt:'',body:{p_limit:50,p_before:null}})).status,403);assert.equal(guest.calls.length,0);
});

test('reply unread count is an exact own-inbox read; arbitrary filters and foreign accounts stay blocked',async()=>{
 const path='/rest/v1/user_notifications?select=id&user_id=eq.'+a+'&read_at=is.null&kind=eq.reply';
 const w=worker({role:'member'});assert.equal((await w.request(path,{method:'HEAD'})).status,200);assert.equal(w.calls.length,2);assert.equal(w.calls[1].url,API+path);
 for(const url of [path.replace('eq.reply','eq.other'),path+'&kind=eq.reply',path.replace('eq.'+a,'eq.'+b),path.replace('user_notifications','user_notes')]){
  const bad=worker({role:'member'});assert.equal((await bad.request(url,{method:'HEAD'})).status,403);assert.equal(bad.calls.some(c=>c.url===API+url),false);
 }
});

test('unread mark count and DM-notification read: the EMITTED worker admits exactly these two shapes, own account only',async()=>{
 const kinds=encodeURIComponent('in.(post_new,or_geula_new,reply,new_follower,contribution_approved,matrix_approved,chiddush_approved)');
 const countPath='/rest/v1/user_notifications?select=id&user_id=eq.'+a+'&read_at=is.null&kind='+kinds;
 const w=worker({role:'member'});assert.equal((await w.request(countPath,{method:'HEAD'})).status,200);assert.equal(w.calls.length,2);
 assert.equal(new URL(w.calls[1].url).searchParams.get('kind'),'in.(post_new,or_geula_new,reply,new_follower,contribution_approved,matrix_approved,chiddush_approved)');
 for(const url of [countPath.replace('reply%2C','reply%2Cpost_new%2C'),countPath.replace('eq.'+a,'eq.'+b),countPath+'&kind=eq.reply',countPath.replace('read_at=is.null','read_at=not.is.null&or=(user_id.eq.'+b+')')]){
  const bad=worker({role:'member'});assert.equal((await bad.request(url,{method:'HEAD'})).status,403,url);assert.equal(bad.calls.some(c=>c.url===API+url),false);
 }
 const sender='36f5cb84-71c3-4977-a2c7-d6413e973443', body={read_at:'2026-11-26T12:00:00.000Z'};
 const link=encodeURIComponent('eq./me?tab=messages&dm='+sender);
 const dmPath='/rest/v1/user_notifications?user_id=eq.'+a+'&read_at=is.null&kind=eq.dm&link='+link+'&select=id%2Cread_at';
 const ok=worker({role:'member'});assert.equal((await ok.request(dmPath,{method:'PATCH',body})).status,200);assert.equal(ok.calls.length,2);
 for(const url of [dmPath.replace('kind=eq.dm','kind=eq.reply'),dmPath.replace('user_id=eq.'+a,'user_id=eq.'+b),dmPath.replace('&kind=eq.dm',''),dmPath.replace('&link='+link,''),dmPath.replace(link,encodeURIComponent('like./me?tab=messages&dm=*')),dmPath+'&link='+link]){
  const bad=worker({role:'member'});assert.equal((await bad.request(url,{method:'PATCH',body})).status,403,url);assert.equal(bad.calls.some(c=>c.url===API+url),false);
 }
 const extra=worker({role:'member'});assert.equal((await extra.request(dmPath,{method:'PATCH',body:{...body,title:'x'}})).status,403);
});

test('the retired Community guest reply RPC stays closed for every caller', async () => {
 const path='/rest/v1/rpc/add_guest_community_message', key='anon-public-key-synthetic';
 for (const jwt of [key, token()]) {
  const w=worker({anonKey:key});
  const body={p_body:'שלום',p_parent_id:a,p_website:''};
  for (const url of [path,path+'?x=1']) assert.equal((await w.request(url,{body,jwt})).status,403);
  assert.equal(w.calls.length,0);
 }
});

test('community tree hints and online-now reads are forwarded without requiring a verified admin, matching the database\'s own public grant (ZURIEL, 8.11.2026: these were silently falling to the admin-only fallback)',async()=>{
 for(const path of ['/rest/v1/rpc/community_tree_hints_list','/rest/v1/rpc/community_tree_hints_by_number','/rest/v1/rpc/community_presence_online']){
  const w=worker({anonKey:'anon-read-key'});
  const response=await w.request(path,{jwt:'',body:{p_limit:20}});
  assert.equal(response.status,200,path);
  assert.equal(w.calls.length,1,path+' must reach the database directly, with no admin-verification round trip');
  assert.equal(w.calls[0].url,API+path);
 }
});
test('community_tree_hint_set stays administrator-only: the new public reads above do not widen it',async()=>{
 const path='/rest/v1/rpc/community_tree_hint_set';
 const admin=worker({role:'admin'});
 assert.equal((await admin.request(path,{body:{p_id:a,p_action:'enter',p_numbers:null}})).status,200);
 const member=worker({role:'user'});
 assert.equal((await member.request(path,{body:{p_id:a,p_action:'enter',p_numbers:null}})).status,403);
 const guest=worker();
 assert.equal((await guest.request(path,{jwt:'',body:{p_id:a,p_action:'enter',p_numbers:null}})).status,403);
});
test('presence heartbeat requires a real verified signed-in account; exact empty body only',async()=>{
 const pingPath='/rest/v1/rpc/community_presence_ping';
 const member=worker({role:'user'});
 assert.equal((await member.request(pingPath,{body:{}})).status,200);
 assert.equal(member.calls.filter(c=>c.url===API+pingPath).length,1);
 const guest=worker();
 assert.equal((await guest.request(pingPath,{jwt:'',body:{}})).status,403);
 for(const body of [{p_extra:1},{p_limit:1}]){
  const bad=worker({role:'user'});
  assert.equal((await bad.request(pingPath,{body})).status,403,JSON.stringify(body));
 }
});
test('community_guest_unreviewed admits only a bounded uuid list or null, from a verified signed-in account',async()=>{
 const path='/rest/v1/rpc/community_guest_unreviewed';
 const nullIds=worker({role:'user'});
 assert.equal((await nullIds.request(path,{body:{p_ids:null}})).status,200);
 const withIds=worker({role:'user'});
 assert.equal((await withIds.request(path,{body:{p_ids:[a,b]}})).status,200);
 for(const body of [{p_ids:['not-a-uuid']},{p_ids:a},{p_ids:null,extra:1}]){
  const bad=worker({role:'user'});
  assert.equal((await bad.request(path,{body})).status,403,JSON.stringify(body));
 }
 const guest=worker();
 assert.equal((await guest.request(path,{jwt:'',body:{p_ids:null}})).status,403);
});
test('community_guest_review admits only the exact approve/hide body, from a verified signed-in account',async()=>{
 const path='/rest/v1/rpc/community_guest_review';
 for(const action of ['approve','hide']){
  const w=worker({role:'user'});
  assert.equal((await w.request(path,{body:{p_id:a,p_action:action}})).status,200,action);
 }
 for(const body of [{p_id:a,p_action:'delete'},{p_id:'not-a-uuid',p_action:'hide'},{p_id:a,p_action:'hide',extra:1}]){
  const bad=worker({role:'user'});
  assert.equal((await bad.request(path,{body})).status,403,JSON.stringify(body));
 }
 const guest=worker();
 assert.equal((await guest.request(path,{jwt:'',body:{p_id:a,p_action:'hide'}})).status,403);
});

test('guest-harassment management RPCs: exact bodies from a verified signed-in NON-admin account (a moderator); never anonymous; permanent-block RPCs are never admitted',async()=>{
 const base='/rest/v1/rpc/';
 const reason='הטרדה חוזרת של אורח';
 const good=[['community_guest_recent_v1',{p_limit:30}],['community_net_blocks_list_v1',{p_include_ended:true,p_limit:30}],['community_guest_hide_v1',{p_message_id:a,p_reason:reason}],
  ['community_guest_block_from_message_v1',{p_message_id:a,p_duration:'d3',p_reason:reason}],['community_net_block_lift_v1',{p_block_id:a,p_reason:reason}]];
 for(const [name,body] of good){
  const moderator=worker({role:'user'});
  assert.equal((await moderator.request(base+name,{body})).status,200,name);
  const guest=worker();
  assert.equal((await guest.request(base+name,{jwt:'',body})).status,403,name+' anonymous');
 }
 const bad=[['community_guest_recent_v1',{p_limit:0}],['community_guest_recent_v1',{p_limit:30,extra:1}],['community_net_blocks_list_v1',{p_include_ended:'yes',p_limit:30}],
  ['community_guest_hide_v1',{p_message_id:'x',p_reason:reason}],['community_guest_hide_v1',{p_message_id:a,p_reason:'קצר'}],['community_guest_hide_v1',{p_message_id:a,p_reason:'א'.repeat(301)}],
  ['community_guest_block_from_message_v1',{p_message_id:a,p_duration:'permanent',p_reason:reason}],['community_guest_block_from_message_v1',{p_message_id:a,p_duration:'d3',p_reason:reason,p_hide:true}],
  ['community_net_block_lift_v1',{p_block_id:'x',p_reason:reason}],
  ['community_net_block_request_permanent_v1',{p_block_id:a,p_reason:reason}],['community_net_block_approve_permanent_v1',{p_block_id:a,p_reason:reason}]];
 for(const [name,body] of bad){
  const w=worker({role:'user'});
  assert.equal((await w.request(base+name,{body})).status,403,name+' '+JSON.stringify(body));
 }
});

test('community link preview: only the exact public GET is forwarded, without session or key',async()=>{
 const base='/functions/v1/link-preview?url=';
 const good=base+encodeURIComponent('https://example.org/article?id=1');
 const w=worker();
 const accepted=await w.request(good,{method:'GET'});
 assert.equal(accepted.status,200);
 assert.equal(w.calls.length,1);
 assert.equal(w.calls[0].method,'GET');
 assert.equal(w.calls[0].headers.get('Authorization'),null);
 assert.equal(w.calls[0].headers.get('apikey'),null);
 assert.equal(new URL(w.calls[0].url).searchParams.get('url'),'https://example.org/article?id=1');
 const denyCases=[
  ['http address',base+encodeURIComponent('http://example.org/')],
  ['no address',base],
  ['extra parameter',good+'&x=1'],
  ['too long',base+encodeURIComponent('https://example.org/'+'a'.repeat(2100))],
  ['other function',good.replace('link-preview','ai-analyze')],
 ];
 for(const [label,path] of denyCases){
  const v=worker({role:'user'});
  const response=await v.request(path,{method:'GET'});
  assert.equal(response.status,403,label);
  assert.ok(!v.calls.some(call=>call.url.includes('/functions/v1/')),label+' must not reach any function');
 }
 const post=worker({role:'user'});
 assert.equal((await post.request(good,{method:'POST',body:{}})).status,403);
 assert.ok(!post.calls.some(call=>call.url.includes('/functions/v1/')));
});

test('Bible code bridge: visitors reach the rate-limited verifier with the public key only; bad shapes never leave the worker',async()=>{
 const path='/functions/v1/els-search-bridge';
 const body={op:'verify_batch',term:'משיח',scope:'torah',corpus_id:'a'.repeat(16),candidates:[{skip:2,dir:1,start:5}],interaction_id:'x'};
 const guest=worker({anonKey:'anon-key'});
 const ok=await guest.request(path,{body,jwt:'anon-key'});
 assert.equal(ok.status,200);
 const call=guest.calls.find(c=>c.url.includes(path));
 assert.ok(call);assert.equal(call.method,'POST');assert.equal(call.headers.get('Authorization'),'Bearer anon-key');assert.equal(call.headers.get('apikey'),'anon-key');
 assert.equal((await call.clone().json()).op,'verify_batch');
 // a member's own verified session is kept (per-user rate), a forged token is replaced by the public key
 const member=worker({role:'user',anonKey:'anon-key'});
 assert.equal((await member.request(path,{body:{op:'page',term:'משיח',scope:'tanakh',skip_min:2,skip_max:50}})).status,200);
 assert.match(member.calls.find(c=>c.url.includes(path)).headers.get('Authorization'),/^Bearer eyJ/);
 // a page of results is a search: a guest or a forged token never reaches the function with one
 for(const [w,jwt] of [[worker({anonKey:'anon-key'}),'anon-key'],[worker({anonKey:'anon-key',authError:true})],[worker({anonKey:'anon-key',isAnonymous:true})]]) {
  assert.equal((await w.request(path,{jwt,body:{op:'page',term:'משיח',scope:'tanakh',skip_min:2,skip_max:50}})).status,403);
  assert.ok(!w.calls.some(c=>c.url.includes(path)));
 }
 const forged=worker({anonKey:'anon-key',authError:true});
 assert.equal((await forged.request(path,{body})).status,200);
 assert.equal(forged.calls.find(c=>c.url.includes(path)).headers.get('Authorization'),'Bearer anon-key');
 for(const [label,bad,extra] of [
  ['unknown op',{...body,op:'admin'}],['no term',{op:'page'}],['short term',{op:'page',term:'א'}],['long term',{op:'page',term:'א'.repeat(201)}],
  ['bad scope',{...body,scope:'everything'}],['array body',[1,2]],['too large',{...body,pad:'x'.repeat(262200)}],
  ['query string',body,'?x=1']]) {
  const w=worker({anonKey:'anon-key'});
  const response=await w.request(path+(extra||''),{body:bad,jwt:'anon-key'});
  assert.equal(response.status,403,label);
  assert.ok(!w.calls.some(c=>c.url.includes(path)),label+' must not reach the function');
 }
 const get=worker({anonKey:'anon-key'});
 assert.equal((await get.request(path,{method:'GET',jwt:'anon-key'})).status,403);
});

test('Bible code save: a verified member saves to their own library with the exact panel shape; everything else stays out',async()=>{
 const save={p_term:'משיח',p_scope:'torah',p_skip:2,p_direction:'fwd',p_positions:{findings:[]},p_image_url:null,p_title:'משיח',p_note:'הסבר קצר של הממצא',p_public:false,p_from_topic:null,p_start_index:100,p_engine_detail:{v:1}};
 const update={p_id:'33333333-3333-4333-8333-333333333333',p_positions:{findings:[]},p_image_url:null,p_description:'הסבר',p_engine_detail:{v:1}};
 const member=worker({role:'user',anonKey:'anon-key'});
 assert.equal((await member.request('/rest/v1/rpc/save_els_matrix',{body:save})).status,200);
 assert.equal((await member.request('/rest/v1/rpc/update_els_matrix',{body:update})).status,200);
 assert.equal(member.calls.filter(c=>/rpc\/(save|update)_els_matrix$/.test(c.url)).length,2);
 const cdn=API+'/storage/v1/object/public/gallery/sod1820/ciphers/c-abc-def.png';
 assert.equal((await worker({role:'user'}).request('/rest/v1/rpc/save_els_matrix',{body:{...save,p_image_url:cdn}})).status,200);
 const bad=[
  ['extra key',{...save,p_owner:'x'}],['missing key',(({p_note,...rest})=>rest)(save)],['short term',{...save,p_term:'א'}],['bad scope',{...save,p_scope:'all'}],
  ['public flag not boolean',{...save,p_public:'yes'}],['foreign image',{...save,p_image_url:'https://evil.invalid/a.png'}],['huge',{...save,p_note:'x'.repeat(5000)}],
 ];
 for(const [label,body] of bad){const w=worker({role:'user'});assert.equal((await w.request('/rest/v1/rpc/save_els_matrix',{body})).status,403,label);assert.ok(!w.calls.some(c=>c.url.includes('save_els_matrix')),label);}
 for(const [label,body] of [['bad id',{...update,p_id:'nope'}],['extra',{...update,p_status:'published'}]]){const w=worker({role:'user'});assert.equal((await w.request('/rest/v1/rpc/update_els_matrix',{body})).status,403,label);assert.ok(!w.calls.some(c=>c.url.includes('update_els_matrix')),label);}
 // not a verified member: forged identity or failed verification never reaches the server
 const forged=worker({authError:true});assert.equal((await forged.request('/rest/v1/rpc/save_els_matrix',{body:save})).status,403);
 assert.ok(!forged.calls.some(c=>c.url.includes('save_els_matrix')));
 // a verified member manages only their own cipher through the two owner-scoped functions, with the exact body
 const owned={p_id:update.p_id,p_title:'שם חדש'};
 const manager=worker({role:'user',anonKey:'anon-key'});
 assert.equal((await manager.request('/rest/v1/rpc/rename_my_els_matrix',{body:owned})).status,200);
 assert.equal((await manager.request('/rest/v1/rpc/delete_my_els_matrix',{body:{p_id:update.p_id}})).status,200);
 for(const [name,body] of [['rename_my_els_matrix',{...owned,p_owner:'x'}],['rename_my_els_matrix',{p_id:'nope',p_title:'x'}],['rename_my_els_matrix',{p_id:update.p_id,p_title:5}],
   ['delete_my_els_matrix',{p_id:update.p_id,p_status:'published'}],['delete_my_els_matrix',{p_id:'nope'}]]){
  const w=worker({role:'user'});assert.equal((await w.request('/rest/v1/rpc/'+name,{body})).status,403,name);assert.ok(!w.calls.some(c=>c.url.includes(name)),name);
 }
 for(const name of ['rename_my_els_matrix','delete_my_els_matrix']){
  const w=worker({authError:true});assert.equal((await w.request('/rest/v1/rpc/'+name,{body:name.startsWith('rename')?owned:{p_id:update.p_id}})).status,403,name);
  assert.ok(!w.calls.some(c=>c.url.includes(name)),name);
 }
 // Old requests remain unchanged. Only the confirmed, versioned shapes can ask for library publication.
 const consent = {central_library:'v1'};
 const librarySave = {...save,p_public:true,p_library_consent:consent};
 const libraryPublish = {p_id:update.p_id,p_on:true,p_library_consent:consent};
 for(const [name,body] of [['save_els_matrix',{...save,p_public:true}],['save_els_matrix',librarySave],['self_publish_matrix',libraryPublish]]){
  const w=worker({role:'user'});
  assert.equal((await w.request('/rest/v1/rpc/'+name,{body})).status,200);
  const forged=worker({authError:true});
  assert.equal((await forged.request('/rest/v1/rpc/'+name,{body})).status,403);
 }
 for(const [name,body] of [['save_els_matrix',{...librarySave,p_public:false}],['self_publish_matrix',{...libraryPublish,p_on:false}],
  ['request_els_library_review',libraryPublish],...['yes',true,null,{},['v1'],{central_library:'v2'},{...consent,extra:true}].flatMap(value=>
    [['self_publish_matrix',{...libraryPublish,p_library_consent:value}],['save_els_matrix',{...librarySave,p_library_consent:value}]])]){
  const w=worker({role:'user'});
  assert.equal((await w.request('/rest/v1/rpc/'+name,{body})).status,403);
  assert.ok(!w.calls.some(c=>c.url.includes(name)));
 }
 // page publication and the library request: a verified member, exact body only; forged identity or extra fields never reach the server
 for(const name of ['self_publish_matrix','request_els_library_review']){
  const ok=worker({role:'user',anonKey:'anon-key'});assert.equal((await ok.request('/rest/v1/rpc/'+name,{body:{p_id:update.p_id,p_on:true}})).status,200,name);
  for(const body of [{p_id:update.p_id},{p_id:update.p_id,p_on:'yes'},{p_id:'nope',p_on:true},{p_id:update.p_id,p_on:true,p_status:'published'}]){
   const w=worker({role:'user'});assert.equal((await w.request('/rest/v1/rpc/'+name,{body})).status,403,name);assert.ok(!w.calls.some(c=>c.url.includes(name)),name);
  }
  const f=worker({authError:true});assert.equal((await f.request('/rest/v1/rpc/'+name,{body:{p_id:update.p_id,p_on:true}})).status,403,name);assert.ok(!f.calls.some(c=>c.url.includes(name)),name);
 }
 // moderation stays administrator-only
 for(const name of ['moderate_els_matrix','admin_els_to_dossier','merge_els_variant','delete_els_matrix']){
  const w=worker({role:'user'});assert.equal((await w.request('/rest/v1/rpc/'+name,{body:{p_id:update.p_id,p_status:'published'}})).status,403,name);
 }
});

test('emitted worker: already-public storage media (one shared rule) loads natively with Range, version keys and a media start fragment; signed, private and other shapes stay guarded',async()=>{
 let listener;const calls=[];
 const ctx={Request,Response,URL,Set,Map,JSON,atob,fetch:async req=>{calls.push(req.url);return new Response('x');},self:{location:{origin:SITE},addEventListener:(type,fn)=>{if(type==='fetch')listener=fn;}}};
 vm.runInNewContext(buildPublicReadingWorker('a'.repeat(40)),ctx);
 const S='https://linswmnnkjxvweumprav.supabase.co/storage/v1';
 const probe=(href,{destination='video',mode='no-cors',method='GET'}={})=>{let handled=false;const request=new Request(href,{method,headers:{Range:'bytes=0-'}});Object.defineProperty(request,'mode',{value:mode});Object.defineProperty(request,'destination',{value:destination});listener({request,clientId:'',respondWith(){handled=true;}});return handled;};
 const native=[
  [S+'/object/public/media/sod1820/2029/video/2026/11/5d8e605b-5e32-4d79-a916-d4d13e989a1e/original.mp4','video'],
  [S+'/object/public/media/sod1820/2029/video/2026/11/5d8e605b-5e32-4d79-a916-d4d13e989a1e/original.mp4#t=0.1','video'],
  [S+'/object/public/media/uploads/2024/03/4f63afb8e1288120.mp4?_=4','video'],
  [S+'/object/public/gallery/sod1820/videos/a.mp4?v=2','video'],
  [S+'/object/public/media/uploads/2023/11/6933fd7c8549be77.mp3','audio'],
  [S+'/object/public/media/uploads/2023/11/a.wav?_=12','audio'],
  [S+'/object/public/media/_thumb/p/5047.jpg?v=1786548126','image'],
  [S+'/render/image/public/media/_thumb/p/5047.jpg?v=1786548126&width=480&quality=62&resize=contain','image'],
  [S+'/object/public/gallery/sod1820/videos/a.he.vtt?v=1','track'],
 ];
 for(const [href,destination] of native){assert.equal(probe(href,{destination}),false,href);assert.equal(probe(href,{destination,mode:'cors'}),false,'cors '+href);}
 const guarded=[
  [S+'/object/sign/media/a.mp4?token=synthetic','video'],[S+'/object/sign/media/a.mp4?_=4','video'],
  [S+'/object/public/submission-inbox/a.mp4','video'],[S+'/object/authenticated/media/a.mp4','video'],
  [S+'/object/public/media/a.mp4?token=1','video'],[S+'/object/public/media/a.mp4?download','video'],[S+'/object/public/media/a.mp4?v=1&v=2','video'],
  [S+'/object/public/media/a.mp4?_=4&x=1','video'],[S+'/object/public/media/a.mp4?v=%3Cx%3E','video'],[S+'/object/public/media/a.mp4#x','video'],
  [S+'/object/public/media/a.jpg#t=1','image'],[S+'/render/image/public/media/a.jpg?v=1','image'],
 ];
 for(const [href,destination] of guarded)assert.equal(probe(href,{destination}),true,href);
 // a script-initiated read and a write of a public object keep their existing worker handling
 assert.equal(probe(S+'/object/public/media/a.mp4',{destination:''}),true);
 assert.equal(probe(S+'/object/public/media/a.mp4',{method:'POST'}),true);
 assert.equal(calls.length>0,true);
});

// ZURIEL 27.11.2026 (post 5144): the Post comment tool sends target_type "post". The transport admitted only home/community, so the worker refused the request before it
// left the browser. It now admits ONE exact shape for a verified PUBLIC post; nothing else widens.
const postBody = Object.freeze({...communityBody,p_target_type:'post',p_target_id:'5144'});
const ANON='anon-publishable-synthetic';
const postsFetch=(rows)=>req=>req.url.startsWith(API+'/rest/v1/posts?')?json(rows):json({ok:true});
test('a signed-in member comments on a verified public post through the existing RPC',async()=>{
 const w=worker({role:'user',fetchAction:postsFetch([{id:5144}])});
 const r=await w.request('/rest/v1/rpc/add_contribution',{body:postBody});
 assert.equal(r.status,200);
 const lookup=w.calls.find(req=>req.url.startsWith(API+'/rest/v1/posts?'));
 assert.ok(lookup,'the post is looked up before the write');
 assert.match(decodeURIComponent(lookup.url),/id=eq\.5144&or=\(tags\.is\.null,tags\.not\.ov\.\{טיוטה,פורום\}\)/,'public-post boundary, exact id');
 const write=w.calls.find(req=>req.url.endsWith('/add_contribution'));
 assert.equal(await write.clone().text(),JSON.stringify(postBody));
 assert.equal(write.headers.get('authorization'),'Bearer '+token());
});
test('a post that is not public, missing or ambiguous takes no comment, and nothing is written',async()=>{
 for(const rows of [[],[{id:5144},{id:5144}],[{id:7}]]){
  const w=worker({role:'user',fetchAction:postsFetch(rows)});
  assert.equal((await w.request('/rest/v1/rpc/add_contribution',{body:postBody})).status,403);
  assert.ok(!w.calls.some(r=>r.url.endsWith('/add_contribution')));
 }
 const w=worker({role:'user',fetchAction:req=>req.url.startsWith(API+'/rest/v1/posts?')?json({},500):json({ok:true})});
 assert.equal((await w.request('/rest/v1/rpc/add_contribution',{body:postBody})).status,503);
 assert.ok(!w.calls.some(r=>r.url.endsWith('/add_contribution')));
});
test('a post comment of any other shape stays refused (target id, origin, intent, extra fields, size, parent)',async()=>{
 for(const body of [{...postBody,p_target_id:'05144'},{...postBody,p_target_id:'5144/../x'},{...postBody,p_target_id:5144},{...postBody,p_target_id:'12345678901'},
   {...postBody,p_target_type:'book'},{...postBody,p_origin:'broadcast'},{...postBody,p_intent:'שאלה'},{...postBody,p_title:'t'},{...postBody,p_image_url:'https://x.invalid/a.png'},
   {...postBody,p_body:'x'.repeat(6001)},{...postBody,p_body:'  '},{...postBody,author_user_id:b},{...postBody,p_parent_id:'not-a-uuid'}]){
  const w=worker({role:'user',fetchAction:postsFetch([{id:5144}])});
  assert.equal((await w.request('/rest/v1/rpc/add_contribution',{body})).status,403,JSON.stringify(body).slice(0,80));
  assert.ok(!w.calls.some(r=>r.url.endsWith('/add_contribution')));
 }
});
test('an open place passes each kind on exactly as it was written; a wrong shape stops here (337, 25.12.2026)',async()=>{
 const claim={value:358,claim:'משיח',method:'רגיל'};
 for(const [type,id] of [['number','358'],['topic','x'],['post','5144']]) for(const intent of ['תגובה','תצפית','חידוש','מקור','קשר','גימטריה']){
  const body={...postBody,p_intent:intent,p_gematria_claim:intent==='גימטריה'?claim:null,p_target_type:type,p_target_id:id};
  const w=worker({role:'user',fetchAction:postsFetch([{id:5144}])});
  assert.equal((await w.request('/rest/v1/rpc/add_contribution',{body})).status,200,type+' '+intent);
  assert.deepEqual(await w.calls.find(r=>r.url.endsWith('/add_contribution')).clone().json(),body);
  const bad=worker({role:'user',fetchAction:postsFetch([{id:5144}])});
  assert.equal((await bad.request('/rest/v1/rpc/add_contribution',{body:{...body,p_image_url:'https://example.com/a.png'}})).status,403);
  assert.ok(!bad.calls.some(r=>r.url.endsWith('/add_contribution')));
 }
});
test('a place whose entry is closed refuses every kind, even a plain comment (337, 25.12.2026)',async()=>{
 const kinds={תצפית:null,חידוש:null,מקור:null,קשר:null,גימטריה:{value:358,claim:'משיח',method:'רגיל'}};
 const bodies=[];
 for(const [intent,claim] of Object.entries(kinds)) for(const [type,id] of [['book','ahavat-torah'],['journey','a#st-1'],['home','community']])
  bodies.push({...postBody,p_intent:intent,p_gematria_claim:claim,p_target_type:type,p_target_id:id});
 bodies.push({...postBody,p_target_type:'book',p_target_id:'x'},{...postBody,p_target_type:'journey',p_target_id:'a'});   // even a plain comment
 for(const body of bodies){
  const w=worker({role:'user',fetchAction:postsFetch([{id:5144}])});
  assert.equal((await w.request('/rest/v1/rpc/add_contribution',{body})).status,403,JSON.stringify(body).slice(0,90));
  assert.ok(!w.calls.some(r=>r.url.endsWith('/add_contribution')));
 }
});
test('Community comments in chat and posts require a registered account', async () => {
 const path='/rest/v1/rpc/add_contribution';
 for (const [jwt,isAnonymous] of [[ANON,false],[token(a,'anon'),false],[token(),true]]) {
  const w=worker({role:'user',anonKey:ANON,isAnonymous,fetchAction:postsFetch([{id:5144}])});
  for (const body of [postBody,communityBody]) assert.equal((await w.request(path,{body,jwt})).status,403);
  assert.ok(!w.calls.some(req=>req.url.endsWith(path)));
 }
});

test('post and writer follows reach the existing RPC for guests and verified accounts, within their exact scope', async () => {
 const rpc = '/rest/v1/rpc/watch_toggle', anonKey = 'publishable-synthetic';
 const cases = [
  ['post_follow_panel_2029', 'cat:רמזים חזקים', 200],
  ['post_follow_panel_2029', 'series:reality-map', 200],
  ['writer-2029', 'author:אלון לוי', 200],
  ['writer-2029', 'cat:רמזים חזקים', 403],
  ['post_follow_panel_2029', 'number:1820', 403],
  ['knowledge_follow_2029', 'number:1820', 200],
  ['knowledge_follow_2029', 'codes:new', 200],
  ['knowledge_follow_2029', 'number:0', 403],
  ['knowledge_follow_2029', 'number:01', 403],
  ['knowledge_follow_2029', 'number:1234567', 403],
  ['knowledge_follow_2029', 'number:18a', 403],
  ['knowledge_follow_2029', 'number:', 403],
  ['knowledge_follow_2029', 'number:1820\n', 403],
  ['knowledge_follow_2029', ' number:1820', 403],
  ['knowledge_follow_2029', 'codes:all', 403],
  ['knowledge_follow_2029', 'book:ahavat-torah', 403],
  ['knowledge_follow_2029', 'author:אלון לוי', 403],
  ['knowledge_follow_2029', 'cat:רמזים חזקים', 403],
  ['knowledge_follow_2029', 'series:reality-map', 403],
  ['knowledge_follow_2029', 'channel:or-geula', 403],
  ['knowledge_follow_2029', 'stream:reality', 403],
  ['knowledge_follow_2029', 'thread:x', 403],
  ['home_series_2029', 'number:1820', 403],
  ['writer-2029', 'codes:new', 403],
  ['post_follow_panel_2029', 'cat: בחירות', 403],
 ];
 for (const guest of [false, true]) {
  for (const [source, topic, status] of cases) {
   const w = worker({ role: 'user', anonKey });
   const body = { p_topic: topic, p_source: source, p_on: true, p_visitor: guest ? a : null };
   const response = await w.request(rpc, { body, jwt: guest ? anonKey : token() });
   assert.equal(response.status, status, [guest, source, topic].join(' '));
   assert.equal(w.calls.filter(request => request.url.endsWith(rpc)).length, status === 200 ? 1 : 0);
  }
 }
});

test('newsletter composer on the public site forwards only verified admin requests to the canonical function', async () => {
 const site='https://sod1820.co.il',client={type:'window',url:site+'/admin?gate=mail'};
 const path='/functions/v1/send-newsletter',headers={'Content-Type':'application/json'};
 const dry={subject:'subject',html:'<p>test</p>',source:null,purpose:'general',test_email:null,dry_run:true,campaign_key:'same-key'};
 const sample={...dry,dry_run:false,test_email:'owner@example.invalid'};
 const pulse={...dry,dry_run:false,expected_count:375};
 for(const body of [dry,{...dry,subject:'',html:'',campaign_key:undefined,purpose:'site-updates'},sample,pulse]){
  const w=worker({site,client});
  assert.equal((await w.request(path,{headers,body})).status,200);
  assert.deepEqual(w.calls.map(c=>new URL(c.url).pathname),['/auth/v1/user','/rest/v1/users',path]);
  const sent=w.calls[2];assert.equal(sent.headers.get('Authorization'),'Bearer '+token());
  assert.equal(sent.credentials,'omit');assert.equal(sent.redirect,'error');assert.equal(sent.cache,'no-store');
  assert.deepEqual(await sent.json(),JSON.parse(JSON.stringify(body)));
 }
 for(const opts of [{role:'member'},{authError:true},{uid:b},{rows:[]},{client:null},{site:SITE,client:{type:'window',url:SITE+'/admin'}},{client:{type:'window',url:SITE}},{client:{...client,type:'worker'}}]){
  const w=worker({site,client,...opts});
  for(const body of [dry,sample,pulse])assert.equal((await w.request(path,{headers,body})).status,403);
  assert.ok(!w.calls.some(r=>r.url.endsWith(path)));
 }
 for(const patch of [{jwt:''},{jwt:token(a,'anon')},{method:'PUT'},{headers:{}},{raw:'{'},{raw:'x'.repeat(65537)},
  ...[{...dry,dry_run:'true'},{...dry,test_email:sample.test_email},{...dry,purpose:'all'},{...dry,extra:1},
   {...sample,test_email:' '},{...sample,expected_count:1},{...pulse,campaign_key:undefined},{...pulse,campaign_key:'bad'},
   {...pulse,dry_run:undefined},{...pulse,expected_count:undefined},{...pulse,expected_count:'375'},{...pulse,expected_count:0}
  ].map(body=>({body}))]){
  const w=worker({site,client});
  assert.equal((await w.request(path,{headers,body:dry,...patch})).status,403);
  assert.equal(w.calls.length,0);
 }
 const w=worker({site,client});
 assert.equal((await w.request(path+'?preview=1',{headers,body:dry})).status,403);
 assert.equal(w.calls.length,0);
});

test('Or Geula story: only a verified member can change this exact channel through the existing Follow RPC', async () => {
 const rpc='/rest/v1/rpc/watch_toggle';
 const body={p_source:'story_or_geula_2029',p_topic:'channel:or-geula',p_visitor:null,p_on:true};
 for(const on of [true,false]){
  const w=worker({role:'user'});
  assert.equal((await w.request(rpc,{body:{...body,p_on:on}})).status,200);
  assert.equal(w.calls.filter(req=>req.url===API+rpc).length,1);
  assert.equal(w.calls.filter(req=>req.url===API+'/auth/v1/user').length,1);
 }
 for(const [args,request] of [
  [{isAnonymous:true},{body}], [{authError:true},{body}], [{},{body,jwt:token(b)}],
  [{anonKey:'publishable-synthetic'},{jwt:'publishable-synthetic',body:{...body,p_visitor:'guest-12345678'}}],
  [{},{body:[body]}], [{},{body:{...body,p_topic:'channel:other'}}], [{},{body:{...body,p_source:'other'}}],
  [{},{body:{...body,p_topic:'orgeula:new'}}], [{},{body:{...body,p_on:'true'}}],
  [{},{body:{...body,p_visitor:'visitor-1234'}}], [{},{body:{...body,user_id:b}}]
 ]){
  const w=worker({role:'user',...args});
  assert.equal((await w.request(rpc,request)).status,403);
  assert.ok(!w.calls.some(req=>req.url===API+rpc));
 }
});
test('name reading (name-reading-v1) is the only public ai-analyze shape: guest, registered and admin; the budget and every other body stay closed (ZURIEL 18.12.2026)',async()=>{
 const site='https://sod1820.co.il',client={type:'window',url:site+'/community/calculator'},anon='anon-synthetic-key';
 const reading={kind:'name_lab',again:false,contract:'name-reading-v1',subject:'יוסף',visitor_id:'v1',name_request:{expression:'יוסף',methodKey:'רגיל',domain:''},interaction_id:'i1',surface:'community-calculator:name-reading'};
 const opts=(body,jwt)=>({body,jwt,headers:{'Content-Type':'application/json'}});
 // guest: only the public key, no session lookup, forwarded with the key
 let w=worker({site,client,anonKey:anon});
 let r=await w.request('/functions/v1/ai-analyze',opts(reading,anon));
 assert.equal(r.status,200);assert.equal(w.calls.length,1);assert.equal(w.calls[0].url,API+'/functions/v1/ai-analyze');assert.equal(w.calls[0].headers.get('authorization'),'Bearer '+anon);
 assert.equal(w.calls[0].headers.get('apikey'),anon);
 // registered (verified principal): the account's own token reaches the server, so the server applies the account tier
 w=worker({site,client,anonKey:anon});
 r=await w.request('/functions/v1/ai-analyze',opts({...reading,kind:'name_domain',name_request:{...reading.name_request,domain:'זוגיות'}},token()));
 assert.equal(r.status,200);assert.equal(w.calls[0].url,API+'/auth/v1/user');assert.equal(w.calls.at(-1).url,API+'/functions/v1/ai-analyze');assert.equal(w.calls.at(-1).headers.get('authorization'),'Bearer '+token());
 // an unverifiable token degrades to the guest key, never to the caller's token
 w=worker({site,client,anonKey:anon,authError:true});
 r=await w.request('/functions/v1/ai-analyze',opts(reading,token()));
 assert.equal(r.status,200);assert.equal(w.calls.at(-1).headers.get('authorization'),'Bearer '+anon);
 // every other ai-analyze body stays on the admin path: a guest is refused and nothing is forwarded
 for(const bad of [{...reading,kind:'raziel'},{...reading,facts:{x:1}},{...reading,surface:'calculator-pro-2029:name-reading'},{kind:'compare',subject:'x'},{...reading,persona:'raziel'}]){
  w=worker({site,client,anonKey:anon});
  r=await w.request('/functions/v1/ai-analyze',opts(bad,anon));
  assert.equal(r.status,403,JSON.stringify(bad));assert.equal(w.calls.some(c=>c.url===API+'/functions/v1/ai-analyze'),false);
 }
 // outside a live public window of the site, or past the per-window budget, nothing is forwarded
 w=worker({site:'https://preview.invalid',client,anonKey:anon});
 assert.equal((await w.request('/functions/v1/ai-analyze',opts(reading,anon))).status,403);
 w=worker({site,client,anonKey:anon});
 let last;for(let i=0;i<13;i++)last=await w.request('/functions/v1/ai-analyze',opts(reading,anon));
 assert.equal(last.status,403);assert.equal(w.calls.filter(c=>c.url===API+'/functions/v1/ai-analyze').length,12);
 // the other AI functions are not opened by this path
 for(const fn of ['claude-raziel','raziel-attention','lab-teacher']){w=worker({site,client,anonKey:anon});assert.equal((await w.request('/functions/v1/'+fn,opts(reading,anon))).status,403,fn);}
});

test('the follow of a number: exact shape only, for the asking identity only', async () => {
 const rpc = '/rest/v1/rpc/watch_toggle', anonKey = 'publishable-synthetic', body = { p_topic: 'number:1820', p_source: 'knowledge_follow_2029', p_on: true, p_visitor: null };
 const refused = [
  [{ ...body, p_visitor: a }, token()],                      // an account never names a visitor
  [{ ...body, p_visitor: b }, token()],
  [{ ...body, p_user_id: b }, token()],                      // no other account can be named
  [{ ...body, p_on: 'true' }, token()],
  [body, anonKey],                                           // a guest without its own visitor id
  [{ ...body, p_visitor: 'x' }, anonKey],
  [{ ...body, p_visitor: a, p_user_id: b }, anonKey],
  [[{ ...body, p_visitor: a }], anonKey],
 ];
 for (const [sent, jwt] of refused) {
  const w = worker({ role: 'user', anonKey });
  assert.equal((await w.request(rpc, { body: sent, jwt })).status, 403, JSON.stringify(sent));
  assert.equal(w.calls.filter(request => request.url.endsWith(rpc)).length, 0);
 }
 // What leaves is exactly what was asked: the number, the source, on or off, and one identity.
 const w = worker({ role: 'user', anonKey });
 assert.equal((await w.request(rpc, { body, jwt: token() })).status, 200);
 assert.deepEqual(await w.calls.find(request => request.url.endsWith(rpc)).json(), body);
});
