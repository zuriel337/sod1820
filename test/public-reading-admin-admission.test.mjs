import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { transform } from 'esbuild';
import { verifyReadingSession, readingSessionOptions } from '../src/lib/publicReadingAuthSession.js';
import { isHeichalWorkspacePath, publicReadingPath, publicReadingContinuation, publicReadingFeatureLock } from '../src/lib/publicReadingRelease2029.js';
import { getPasswordRecovery, subscribePasswordRecovery, markPasswordRecovery, clearPasswordRecovery, resetPasswordRecoveryForTests } from '../src/lib/passwordRecovery.js';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

test('server verifies JWT and same principal; local metadata never admits a mismatched account', async () => {
 const session = { access_token: 'candidate-token', user: { id: 'a', user_metadata: { role: 'admin' } } };
 let seen;
 assert.equal((await verifyReadingSession(session, { getUser: async token => { seen=token;return {data:{user:{id:'a'}}}; } })).id, 'a');
 assert.equal(seen, 'candidate-token');
 for (const result of [{data:{user:{id:'b'}}}, {error:new Error('invalid'),data:{user:{id:'a'}}}, {data:{user:null}}]) {
  assert.equal(await verifyReadingSession(session, {getUser:async()=>result}), null);
 }
 assert.equal(await verifyReadingSession(session,{getUser:async()=>{throw Error('offline');}}),null);
 assert.equal(await verifyReadingSession({user:session.user},{getUser:async()=>assert.fail('no token')}),null);
});

test('reading account storage stays separate and tab scoped; only the exact callback can complete PKCE', () => {
 const storage = {getItem(){},setItem(){},removeItem(){}};
 // The SDK is given a storage that cannot throw; while the given store works it is written and read through unchanged.
 const map=new Map(),through={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const wrapped=readingSessionOptions(through).storage;wrapped.setItem('k','v');assert.equal(map.get('k'),'v');assert.equal(wrapped.getItem('k'),'v');wrapped.removeItem('k');assert.equal(map.has('k'),false);
 assert.equal(readingSessionOptions(storage).persistSession,true);
 assert.equal(readingSessionOptions(undefined).persistSession,false);
 assert.equal(readingSessionOptions(storage, {pathname:'/'}).detectSessionInUrl,false);
 assert.equal(readingSessionOptions(storage).flowType,'pkce');
 assert.equal(readingSessionOptions(storage).storageKey,'sod-public-reading-account');
});

test('verified admin can enter existing private surfaces while public and unknown services remain closed', () => {
 // The Bible code is public (Classic only); /els continues to /code. Neither is an administrator-only view any more.
 assert.equal(publicReadingPath('/code'),'public');assert.equal(publicReadingPath('/els'),'continuation');
 for(const path of ['/findings','/cross','/languages','/reality']) {
  assert.equal(publicReadingPath(path),'public'); assert.equal(publicReadingPath(path,{isAdmin:true}),'public');
 }
 for(const path of ['/heichal','/היכל','/research']) {
  assert.equal(publicReadingPath(path),'continuation');
  assert.equal(publicReadingContinuation(path),'/findings');
  for (const isAdmin of [false, true]) assert.equal(publicReadingPath(path,{ isAdmin, search:'?mode=workspace' }),'closed');
 }
 for(const path of ['/2029/journey','/2029/me/overview']) {
  assert.equal(publicReadingPath(path,{isAdmin:true}),'admin-view');
  assert.equal(publicReadingPath(path),'closed');
 }
 // Public source continuations are now admitted; they do not enable writes.
 for(const path of ['/books','/book/existing','/community/chat']) {
  assert.equal(publicReadingPath(path),'public');
  assert.equal(publicReadingPath(path,{isAdmin:true}),'admin-view');
 }
 // Beit Midrash is open to the public (ZURIEL 5.11.2026); an unknown method key is validated by the page itself against the method registry.
 for(const path of ['/beit-midrash','/beit-midrash/standard','/beit-midrash/unverified-method'])for(const isAdmin of [false,true])assert.equal(publicReadingPath(path,{isAdmin}),'public');
 for(const path of ['/api/unknown','/auth/unknown'])assert.equal(publicReadingPath(path,{isAdmin:true}),'closed');
 assert.equal(publicReadingPath('/auth/callback'),'account');
 assert.equal(publicReadingPath('/unknown/surface',{isAdmin:true}),'missing');
 assert.equal(publicReadingPath('/login'),'account');
 for(const key of ['lock_heichal','lock_raziel_site','lock_life_journey','unknown'])assert.equal(publicReadingFeatureLock(key).enabled,true);
 for(const key of ['lock_books','lock_els'])assert.equal(publicReadingFeatureLock(key).enabled,false);
});

async function mountAuth({profileReader=async id=>({id,role:'admin'}),verify=async token=>({data:{user:{id:token,user_metadata:{avatar_url:'https://example.invalid/avatar'}}}})}={}) {
 let callback, states=[], refs=[], effects=[], si=0,ri=0,first=true;
 const calls=[];
 const React={createContext:()=>({Provider:'context'}),useContext:()=>null,useEffect:fn=>{effects.push(fn);},
  useState:initial=>{const i=si++;if(first)states[i]=initial;return [states[i],value=>states[i]=typeof value==='function'?value(states[i]):value];},
  useRef:initial=>{const i=ri++;if(first)refs[i]={current:initial};return refs[i];},useCallback:fn=>fn,useSyncExternalStore:(subscribe,getSnapshot)=>getSnapshot(),
  createElement:(_type,props)=>props.value};
 const supabase={auth:{getSession:async()=>({data:{session:null}}),getUser:verify,onAuthStateChange:fn=>{callback=fn;return {data:{subscription:{unsubscribe(){}}}};}},rpc:(...args)=>calls.push(args)};
 let source=read('src/lib/AuthContext.jsx').replace(/^import .*;\n/gm,'').replaceAll("import.meta.env.VITE_INTEGRATED_PREVIEW",'"false"').replaceAll("import('./auth.js')", 'loadAuthModule()').replace('export const useAuth','const useAuth').replace('export function AuthProvider','function AuthProvider');
 const compiled=(await transform(source,{loader:'jsx',format:'cjs'})).code;
 const context={React,...React,supabase,PUBLIC_READING_RELEASE:true,verifyReadingSession,fetchProfile:profileReader,
  logActivity:(...args)=>calls.push(args),stitchLogin:(...args)=>calls.push(args),claimResearchLead:(...args)=>calls.push(args),getVisitorId:()=>{calls.push('visitor');return 'visitor';},doSignOut:async()=>({}),getPasswordRecovery,subscribePasswordRecovery,localStorage:{getItem:()=>{calls.push('localStorage');return null;},setItem:()=>calls.push('storageWrite')},Date,console};
 // Exercise the real lazy wrappers with an asynchronous module fixture, including stale-role races.
 context.loadAuthModule=async()=>({fetchProfile:profileReader,signOut:context.doSignOut,claimResearchLead:context.claimResearchLead});
 const measurementSource=read('src/lib/measurementAuth2029.js').replace(/^export /gm,'');
 vm.createContext(context);vm.runInContext(measurementSource+'\n'+compiled+';globalThis.AuthProvider=AuthProvider;',context);
 const render=()=>{si=0;ri=0;effects=[];const initial=first;const result=context.AuthProvider({children:null});first=false;if(!initial)effects.slice(1).forEach(fn=>fn());return result;};
 render();const cleanup=effects.map(fn=>fn());await flush();
 return {emit:session=>callback('SIGNED_IN',session),render,calls,measurement:()=>context.measurementAuth(),dispose:()=>cleanup.forEach(fn=>fn?.())};
}

test('real AuthProvider reading mode verifies admin role without credits, marketing, visitor, avatar or referral side effects',async()=>{
 const app=await mountAuth();
 app.emit({access_token:'a',user:{id:'a',user_metadata:{avatar_url:'https://example.invalid/avatar',role:'admin'}}});await flush();await flush();
 const state=app.render();assert.equal(state.user.id,'a');assert.equal(state.isAdmin,true);assert.equal(state.loading,false);assert.deepEqual(app.calls,[]);
 app.emit(null);await flush();assert.equal(app.render().isAdmin,false);assert.equal(app.render().user,null);app.dispose();
});

test('account switch revokes old admin immediately; stale profile cannot grant role to replacement',async()=>{
 let release;
 const app=await mountAuth({profileReader:id=>id==='a'?new Promise(resolve=>{release=resolve;}):Promise.resolve({id,role:'member'})});
 app.emit({access_token:'a',user:{id:'a'}});await flush();
 app.emit({access_token:'b',user:{id:'b'}});assert.equal(app.measurement().ready,false,'new account is not measured before verification');assert.equal(app.render().user,null);assert.equal(app.render().isAdmin,false);
 await flush();release({id:'a',role:'admin'});await flush();
 assert.equal(app.render().user.id,'b');assert.equal(app.render().isAdmin,false);assert.equal(app.render().profile.id,'b');assert.equal(app.measurement().userId,'b');assert.equal(app.measurement().ready,true);assert.deepEqual(app.calls,[]);app.dispose();
});

test('token verification failure clears prior admin and prevents profile fetch',async()=>{
 let count=0;
 const app=await mountAuth({verify:async token=>token==='a'?{data:{user:{id:'a'}}}:{error:Error('JWT rejected')},profileReader:async id=>{count++;return {id,role:'admin'};}});
 app.emit({access_token:'a',user:{id:'a'}});await flush();assert.equal(app.render().isAdmin,true);
 app.emit({access_token:'bad',user:{id:'a'}});await flush();assert.equal(app.render().user,null);assert.equal(app.render().isAdmin,false);assert.equal(count,1);assert.equal(app.measurement().userId,null);assert.equal(app.measurement().token,null);app.dispose();
});

test('same-principal token refresh preserves local navigation identity but revokes admin until server revalidation',async()=>{
 let release, reads=0;
 const app=await mountAuth({verify:async token=>++reads===1?{data:{user:{id:'a'}}}:new Promise(resolve=>{release=resolve;})});
 app.emit({access_token:'a',user:{id:'a'}});await flush();assert.equal(app.render().isAdmin,true);
 app.emit({access_token:'refreshed',user:{id:'a'}});
 assert.equal(app.render().user.id,'a');assert.equal(app.render().loading,false);assert.equal(app.render().isAdmin,false);
 release({data:{user:{id:'a'}}});await flush();assert.equal(app.render().user.id,'a');assert.equal(app.render().isAdmin,true);app.dispose();
});

async function featureState({admin=false,lock=null,authLoading=false,policyLoading=false,profile=true}={}) {
 let source=read('src/components/MaintenanceLock.jsx').replace(/^import .*;\n/gm,'').replace(/import\.meta\.env(?:\?\.|\.)[A-Z0-9_]+/g,'"false"').replaceAll('export default ','').replaceAll('export ','');
 const compiled=(await transform(source,{loader:'jsx',format:'cjs'})).code;
 const context={React:{},PUBLIC_READING_RELEASE:profile,publicReadingFeatureLock,useAuth:()=>({user:admin?{id:'admin'}:null,isAdmin:admin,loading:authLoading}),
  useState:()=>[{loading:policyLoading,lock,readKey:null,enabled:!profile||admin},()=>{}],useEffect:()=>{},useMemo:fn=>fn(),Set,JSON};
 vm.createContext(context);vm.runInContext(compiled+';globalThis.feature=useFeatureState;',context);
 return context.feature('lock_heichal',{requireFlag:true});
}

test('canonical feature state opens verified admin, denies public, missing flags and pending verification',async()=>{
 const state=await featureState({admin:true,lock:{enabled:false,mode:'all'}});
 assert.equal(state.adminViewAllowed,false);assert.equal(state.blocked,false);assert.equal(state.allowed,true);assert.equal(state.adminBypass,true);
 for(const options of [{admin:true,lock:null},{admin:false,lock:{enabled:false}},{admin:true,lock:{enabled:false},authLoading:true},{admin:true,lock:{enabled:false},policyLoading:true}]) {
  const denied=await featureState(options);assert.equal(denied.adminViewAllowed,false);assert.equal(denied.blocked,true);
 }
 const legacy=await featureState({profile:false,admin:true,lock:{enabled:true,mode:'all'}});assert.equal(legacy.allowed,true);assert.equal(legacy.adminBypass,true);
});

const treeElements = node => !node ? [] : Array.isArray(node) ? node.flatMap(treeElements) : typeof node==='object' ? [node,...treeElements(node.props?.children)] : [];
async function screenHarness(path, expose, overrides={}) {
 const calls=[];
 const React={createElement:(type,props,...children)=>({type,props:{...props,children}}),Fragment:'fragment'};
 const policy=read('src/lib/publicReadingRelease2029.js').replaceAll('export ','').replace('import.meta.env?.VITE_PUBLIC_READING_RELEASE','\"public-reading-20261101\"');
 const actionsLocked=vm.runInNewContext(policy+';publicReadingActionsLocked;', {__SOD_2029_BUILD__:true});
 const context={React,PUBLIC_READING_RELEASE:true,publicReadingActionsLocked:actionsLocked,useAuth:()=>({isAdmin:false,user:null}),useEffect:()=>{},useMemo:fn=>fn(),useRef:initial=>({current:initial}),useState:initial=>[initial,()=>{}],use2029Palette:()=>({}),
  useResearch:()=>({context:{subject:{id:'1820',type:'number',label:'1820'}},addToResearch:()=>calls.push('write'),saveItem:()=>calls.push('write')}),
  use2029Shell:()=>({openRaziel:()=>calls.push('model'),returnExact:()=>{},razielLocked:true}),
  useFeatureState:()=>({blocked:true}),supabase:{functions:{invoke:()=>calls.push('invoke')}},getVisitorId:()=>calls.push('visitor'),
  Link:'a',FrameState:'state',Sod2029Shell:'shell',FeatureClosedNotice:'notice',NavigationIcon2029:'icon',...overrides};
 let source=read(path).replace(/^import[\s\S]*?;\n/gm,'').replaceAll('export default ','').replaceAll('export ','')
  .replaceAll('import.meta.env.VITE_HEICHAL_REVIEW', '"false"');
 const compiled=(await transform(source,{loader:'jsx',format:'cjs'})).code;
 vm.createContext(context);vm.runInContext(compiled+';globalThis.renderTest='+expose+';',context);
 return {render:context.renderTest,calls,context};
}

test('Heichal public view rejects direct action handlers before model, telemetry or write',async()=>{
 const h=await screenHarness('src/pages/Heichal2029Page.jsx','ActiveResearchEnvironment', {
  heichalFindingId:()=>null,heichalEntityRequest:()=>({key:'1820'}), HeichalGraphRelations2029:'relations',
 });
 const controls=treeElements(h.render()).filter(n=>n.type==='button'&&n.props.onClick);
 const closed=controls.filter(n=>n.props.disabled===true);
 assert.ok(closed.length>=3,'research/save/model/ordinal controls must be disabled');
 for(const n of closed)await n.props.onClick();
 assert.deepEqual(h.calls,[]);
 const empty=await screenHarness('src/pages/Heichal2029Page.jsx','NoContextEntry');
 const elements=treeElements(empty.render());assert.equal(elements.find(n=>n.type==='input').props.disabled,true);
 await elements.find(n=>n.type==='form').props.onSubmit({preventDefault(){}});assert.deepEqual(empty.calls,[]);
});

// The Book save is the ONE personal-save hook (usePersonalSave2029). Its own lock-before-write behavior is proven against the real runtime in test/personal-save-indicator-2029.test.mjs;
// here the page must hand it the policy lock exactly, and the stub honors that lock the way the hook does (no write when locked).
const saveHookStub=(seen,writes)=>({usePersonalSave2029:(item,options)=>{seen.push(options);return {phase:'idle',busy:false,notice:'',reclaim:0,fix:false,save:()=>{if(!options?.locked)writes.push(item);}};}});
test('Book save stays disabled for public/member, including direct handler invocation',async()=>{
 const seen=[],writes=[];
 const h=await screenHarness('src/pages/Books2029Page.jsx','SaveBookItemAction',saveHookStub(seen,writes));
 const nodes=treeElements(h.render({item:{id:'book'}}));
 const button=nodes.find(n=>n.type==='button');assert.equal(button.props.disabled,true);button.props.onClick();assert.equal(writes.length,0);
 assert.equal(seen.at(-1).locked,true);
});

test('ELS public view is the Classic mode only; the administrator keeps every mode',async()=>{
 const h=await screenHarness('src/pages/Els2029Page.jsx','Els2029Page',{useResearch:()=>assert.fail('operational hooks mounted by the wrapper')});
 const node=h.render({});assert.equal(node.type.name,'OperationalEls2029Page');assert.equal(node.props.publicClassic,true);assert.equal(node.props.key,'public-classic');
 const admin=await screenHarness('src/pages/Els2029Page.jsx','Els2029Page',{useAuth:()=>({isAdmin:true,user:{id:'verified-admin'}})});
 const adminNode=admin.render({});assert.equal(adminNode.props.publicClassic,false);assert.equal(adminNode.props.key,'full');
});


test('ELS page keeps the level decided for an account while that same account is re-verified, and never lends it to another',async()=>{
 // Every auth event empties the profile of the signed-in account for a moment. The page is keyed on the level, so a flicker remounted the engine.
 const ref={current:{userId:null,publicClassic:null}};let auth={isAdmin:true,user:{id:'a'},profile:{id:'a',role:'admin'}};
 const h=await screenHarness('src/pages/Els2029Page.jsx','Els2029Page',{useAuth:()=>auth,useRef:()=>ref});
 assert.equal(h.render({}).props.key,'full');
 auth={isAdmin:false,user:{id:'a'},profile:null};assert.equal(h.render({}).props.key,'full','a token refresh of the same account keeps the mounted page');
 auth={isAdmin:true,user:{id:'a'},profile:{id:'a',role:'admin'}};assert.equal(h.render({}).props.key,'full');
 auth={isAdmin:false,user:{id:'a'},profile:{id:'a',role:'user'}};assert.equal(h.render({}).props.key,'public-classic','a role that was really removed closes the administrator view');
 auth={isAdmin:false,user:{id:'a'},profile:null};assert.equal(h.render({}).props.key,'public-classic','the removed role is the level that holds now');
 auth={isAdmin:true,user:{id:'a'},profile:{id:'a',role:'admin'}};assert.equal(h.render({}).props.key,'full');
 auth={isAdmin:false,user:null,profile:null};assert.equal(h.render({}).props.key,'public-classic','signing out closes it at once');
 auth={isAdmin:false,user:{id:'b'},profile:null};assert.equal(h.render({}).props.key,'public-classic','another account never inherits the level');
});

test('admin Book save uses the existing explicit operation and ELS operational surface',async()=>{
 const auth={useAuth:()=>({isAdmin:true,user:{id:'verified-admin'}})};
 const seen=[],writes=[];
 const h=await screenHarness('src/pages/Books2029Page.jsx','SaveBookItemAction',{...auth,...saveHookStub(seen,writes)});
 const button=treeElements(h.render({item:{id:'book'}})).find(n=>n.type==='button');
 assert.equal(button.props.disabled,false);assert.equal(writes.length,0);button.props.onClick();assert.equal(writes.length,1);
 assert.equal(seen.at(-1).locked,false);
 const els=await screenHarness('src/pages/Els2029Page.jsx','Els2029Page',auth);
 assert.equal(els.render({}).type.name,'OperationalEls2029Page');assert.deepEqual(els.calls,[]);
});

test('role revoke/regrant cannot reuse cached flags before the fresh policy read',async()=>{
 let state, effect, cleanup, reads=[];
 const context={React:{},useState:initial=>{state??=initial;return[state,value=>{state=value;}];},
  useEffect:fn=>{effect=fn;},useMemo:fn=>fn(),useAuth:()=>({}),PUBLIC_READING_RELEASE:true,publicReadingFeatureLock,
  getSiteFlags:()=>new Promise(resolve=>reads.push(resolve)),Set,JSON};
 let source=read('src/components/MaintenanceLock.jsx').replace(/^import .*;\n/gm,'').replace(/import\.meta\.env(?:\?\.|\.)[A-Z0-9_]+/g,'"false"').replaceAll('export default ','').replaceAll('export ','');
 vm.createContext(context);vm.runInContext((await transform(source,{loader:'jsx',format:'cjs'})).code+';globalThis.reader=useSiteFlag;',context);
 const render=enabled=>context.reader('lock_els',{pendingScope:'same-principal-and-page',enabled});
 const commit=()=>{cleanup?.();cleanup=effect();};
 assert.equal(render(true).loading,true);commit();reads.shift()({lock_els:{enabled:true,mode:'all'}});await flush();
 assert.equal(render(true).loading,false);
 assert.equal(render(false).loading,true);commit();
 assert.equal(render(true).loading,true);assert.equal(render(true).lock,null);commit();
 reads.shift()({});await flush();assert.equal(render(true).lock,null,'required flag removed on server must not reuse the old flag');
 cleanup?.();
});

test('password-recovery state: set only for the account whose link created the session; never grants a role, never leaks to another account',async()=>{
 resetPasswordRecoveryForTests();
 const app=await mountAuth();
 app.emit({access_token:'a',user:{id:'a'}});await flush();await flush();
 assert.equal(app.render().passwordRecovery,false,'an ordinary sign-in is not a recovery');
 markPasswordRecovery('a');
 const recovering=app.render();assert.equal(recovering.passwordRecovery,true);assert.equal(recovering.user.id,'a');assert.equal(recovering.isAdmin,true,'roles still come only from the verified profile');
 // another account in the same tab does not inherit the mark
 app.emit({access_token:'b',user:{id:'b'}});await flush();await flush();
 assert.equal(app.render().user.id,'b');assert.equal(app.render().passwordRecovery,false);
 // the mark is cleared once the password is saved, and the context follows
 app.emit({access_token:'a',user:{id:'a'}});await flush();await flush();assert.equal(app.render().passwordRecovery,true);
 clearPasswordRecovery();assert.equal(app.render().passwordRecovery,false);
 // a signed-out visitor never has it, even with a stale mark
 markPasswordRecovery('a');app.emit(null);await flush();assert.equal(app.render().user,null);assert.equal(app.render().passwordRecovery,false);
 assert.deepEqual(app.calls,[],'no credits, marketing or visitor side effect from recovery');
 clearPasswordRecovery();app.dispose();resetPasswordRecoveryForTests();
});
test('the recovery mark has subscribers that React can follow and unsubscribe',()=>{
 resetPasswordRecoveryForTests();const seen=[];const stop=subscribePasswordRecovery(()=>seen.push(getPasswordRecovery()?.userId??null));
 markPasswordRecovery('u1');clearPasswordRecovery();stop();markPasswordRecovery('u2');
 assert.deepEqual(seen,['u1',null]);clearPasswordRecovery();resetPasswordRecoveryForTests();
});
test("Heichal 337 requires verified admin admission and the protected Preview build", () => {
 for (const path of ["/heichal", "/היכל", "/%D7%94%D7%99%D7%9B%D7%9C/"]) {
  assert.equal(publicReadingContinuation(path), "/findings");
  assert.equal(isHeichalWorkspacePath(path), true);
  assert.equal(publicReadingPath(path, { search: "?review=337", isAdmin: true }), "closed");
 }
 assert.equal(isHeichalWorkspacePath("/heichal/unowned"), false);
 assert.equal(isHeichalWorkspacePath("/research"), false);
 assert.match(read("src/App2029.jsx"), /return !loading && isAdmin === true \? <Heichal2029Page/);
 assert.match(read("public-reading-deploy/api/public-document.js"), /heichalReview = isHeichalWorkspacePath\(path\) && protectedHeichalReview\(origin\)/);
 assert.match(read("scripts/build-public-reading-production.mjs"), /protectedReview\?\.target === "preview" && protectedReview\.branch === HEICHAL_PREVIEW_BRANCH/);
});
