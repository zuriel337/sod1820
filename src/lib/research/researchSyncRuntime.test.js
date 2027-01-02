import test from 'node:test';
import assert from 'node:assert/strict';
import { createResearchSyncRuntime } from './researchSyncRuntime.js';
import { applyResearchOps, emptyResearchState, appendResearchOp, principalStateKey, principalContextKey, principalToken, LEGACY_CONTEXT_SESSION_KEY } from './researchSyncState.js';
import { readFile } from 'node:fs/promises';
const copy = x => JSON.parse(JSON.stringify(x));
const tick = () => new Promise(resolve => setImmediate(resolve));
const op = (kind, payload={}) => ({ kind, op_id: crypto.randomUUID(), ...payload });
const item = id => ({ id, ref: id, type: 'number', title: id });
class Storage {
  data = new Map(); fail = false;
  getItem(k) { return this.data.get(k) ?? null; }
  setItem(k,v) { if(this.fail) throw new Error('quota'); this.data.set(k,String(v)); }
  removeItem(k) { this.data.delete(k); }
  clone() { const s = new Storage(); s.data = new Map(this.data); return s; }
}
function deferred() { let resolve, reject; const promise=new Promise((a,b)=>{resolve=a;reject=b;}); return {promise,resolve,reject}; }
class Server {
  data = new Map(); calls=[]; reads=[]; readError=false; writeError=false; loseAck=false; gate=null;
  state(uid) { if(!this.data.has(uid))this.data.set(uid,{...emptyResearchState(),revision:0,receipts:new Map()});return this.data.get(uid); }
  snapshot(uid) { const {receipts,...s}=this.state(uid);return copy(s); }
  read=async uid=>{this.reads.push(uid);if(this.readError)throw new Error('read failed');return this.snapshot(uid);};
  write=async(uid,ops,{batchId,expectedRevision})=>{
    this.calls.push(copy({uid,ops,batchId,expectedRevision}));
    if(this.gate)await this.gate.promise;
    if(this.writeError)throw new Error('write failed');
    const s=this.state(uid),fingerprint=JSON.stringify(ops),receipt=s.receipts.get(batchId);
    if(receipt){if(receipt.fingerprint!==fingerprint)throw new Error('RESEARCH_BATCH_PAYLOAD_MISMATCH');return {ok:true,batch_id:batchId,applied_revision:receipt.rev,snapshot:this.snapshot(uid),replayed:true};}
    if(expectedRevision!==s.revision)throw new Error('RESEARCH_SYNC_CONFLICT');
    const next={...applyResearchOps(s,ops),revision:s.revision+1,receipts:s.receipts};
    next.receipts.set(batchId,{fingerprint,rev:next.revision});
    while(next.receipts.size>128)next.receipts.delete(next.receipts.keys().next().value);
    this.data.set(uid,next);
    if(this.loseAck){this.loseAck=false;throw new Error('lost response');}
    return {ok:true,batch_id:batchId,applied_revision:next.revision,snapshot:this.snapshot(uid)};
  };
}
function setup({uid='A',server=new Server(),storage=new Storage(),session=new Storage(),readCloud=server.read,disabled=false,...options}={}) {
  const contexts=[];
  const runtime=createResearchSyncRuntime({userId:uid,storage,session,readCloud,writeCloud:server.write,delay:60000,disabled,onContext:x=>contexts.push(copy(x)),...options});
  runtime.start();
  return {runtime,server,storage,session,contexts};
}
async function ready(f){await tick();assert.notEqual(f.runtime.getSnapshot().syncStatus,'loading');return f;}
const add=(r,id)=>r.commit([op('item_upsert',{bucket:'library',entity:item(id)})]);

test('ordered add/update/remove and clear/add never compact away intent',()=>{
  let q=[];q=appendResearchOp(q,op('collection_add',{collection:{id:'c',name:'old'}}));q=appendResearchOp(q,op('collection_update',{id:'c',patch:{name:'new'}}));
  assert.equal(q.length,2);assert.equal(applyResearchOps({},q).collections[0].name,'new');
  assert.equal(applyResearchOps({},[...q,op('collection_remove',{id:'c'})]).collections.length,0);
  assert.deepEqual(applyResearchOps({},[op('history_clear'),op('history_add',{entity:{id:'h'}})]).history,[{id:'h'}]);
});
test('identity uses exact type/ref tuple; delimiter collisions do not merge',()=>{
  const s=applyResearchOps({},[op('item_upsert',{bucket:'library',entity:{type:'a|b',ref:'c'}}),op('item_upsert',{bucket:'library',entity:{type:'a',ref:'b|c'}})]);
  assert.equal(s.saved.length,2);
});
test('invalid collection identity patches and unknown ops fail loudly',()=>{
  assert.throws(()=>applyResearchOps({},[op('collection_update',{id:'a',patch:{id:'b'}})]));
  assert.throws(()=>applyResearchOps({},[op('bad')]));
});
test('guest remains local, survives account login, never auto-adopted',async()=>{
  const g=setup({uid:null});add(g.runtime,'guest');g.runtime.stop();
  const a=await ready(setup({uid:'A',storage:g.storage,session:g.session,server:g.server}));
  assert.equal(a.runtime.getSnapshot().saved.length,0);assert.equal(a.server.calls.length,0);
  a.runtime.stop();const again=setup({uid:null,storage:g.storage,session:g.session,server:g.server});
  assert.equal(again.runtime.getSnapshot().saved[0].id,'guest');again.runtime.stop();
});
test('auth loading does not render a guest/cache partition',()=>{
  const storage=new Storage();storage.setItem(principalStateKey('guest'),JSON.stringify({saved:[item('private-cache')]}));
  const f=setup({uid:null,storage,disabled:true});assert.equal(f.runtime.getSnapshot().saved.length,0);assert.equal(add(f.runtime,'bad'),false);f.runtime.stop();
});
test('A logout B has no A state and stale A callbacks cannot mutate B',async()=>{
  const a=await ready(setup());add(a.runtime,'A-private');a.runtime.stop();
  const b=await ready(setup({uid:'B',storage:a.storage,session:a.session,server:a.server}));
  assert.equal(b.runtime.getSnapshot().saved.length,0);assert.equal(add(a.runtime,'stale'),false);
  assert.equal(b.server.calls.length,0);b.runtime.stop();
});
test('stale hydration after principal unmount is ignored',async()=>{
  const d=deferred(),a=setup({readCloud:()=>d.promise});a.runtime.stop();
  const b=await ready(setup({uid:'B',storage:a.storage,session:a.session,server:a.server}));
  d.resolve({...emptyResearchState(),revision:1,saved:[item('A-secret')]});await tick();
  assert.equal(b.runtime.getSnapshot().saved.length,0);assert.equal(a.runtime.getSnapshot().saved.length,0);b.runtime.stop();
});
test('cloud hydration never overwrites active Context or return_exact',async()=>{
  const d=deferred(),f=setup({readCloud:()=>d.promise});const context={subject:{id:'878',type:'number'},returnTo:{href:'/books?locator=12'},dimensions:{filter:'source'}};
  f.runtime.commit([op('context_set',{context})]);d.resolve({...emptyResearchState(),revision:0,context:{old:'cloud'}});await tick();
  assert.deepEqual(f.runtime.getSnapshot().context,context);f.runtime.stop();
});
test('a fresh browser origin resumes the same principal cloud Context',async()=>{
  const context={subject:{id:'person:A:self',type:'person'},lens:'person',dimensions:{lifeJourneyView:'person'}};
  const f=await ready(setup({readCloud:async()=>({...emptyResearchState(),revision:3,context})}));
  assert.equal(f.runtime.getSnapshot().context.subject.id,'person:A:self');
  assert.equal(f.runtime.getSnapshot().context.dimensions.lifeJourneyView,'person');f.runtime.stop();
});
test('clear context during hydration stays null after read finishes',async()=>{
  const d=deferred(),f=setup({readCloud:()=>d.promise});f.runtime.commit([op('context_set',{context:{subject:'x'}})]);f.runtime.commit([op('context_set',{context:null})]);
  d.resolve({...emptyResearchState(),revision:0,context:{old:'cloud'}});await tick();assert.equal(f.runtime.getSnapshot().context,null);f.runtime.stop();
});
test('read error is not empty authoritative cloud; write remains disabled',async()=>{
  const server=new Server();server.readError=true;const f=await ready(setup({server}));add(f.runtime,'local');await f.runtime.flush();
  assert.equal(server.calls.length,0);assert.equal(f.runtime.getSnapshot().syncStatus,'error');assert.equal(f.runtime.getSnapshot().syncPending,1);
  server.readError=false;await f.runtime.retry();await f.runtime.flush();assert.equal(server.snapshot('A').saved[0].id,'local');f.runtime.stop();
});
test('malformed snapshot fails closed',async()=>{
  const f=await ready(setup({readCloud:async()=>({})}));add(f.runtime,'x');await f.runtime.flush();assert.equal(f.server.calls.length,0);assert.equal(f.runtime.getSnapshot().syncStatus,'error');f.runtime.stop();
});
test('failed write retains exact batch id, revision and operations on retry',async()=>{
  const f=await ready(setup());f.server.writeError=true;add(f.runtime,'x');await f.runtime.flush();const first=f.server.calls[0];
  assert.equal(f.runtime.getSnapshot().syncPending,1);f.server.writeError=false;await f.runtime.retry();assert.deepEqual(f.server.calls[1],first);assert.equal(f.runtime.getSnapshot().syncStatus,'synced');f.runtime.stop();
});
test('new actions during an inflight write cannot invalidate its acknowledgement',async()=>{
  const f=await ready(setup());f.server.gate=deferred();add(f.runtime,'one');const first=f.runtime.flush();await tick();add(f.runtime,'two');await f.runtime.flush();
  assert.equal(f.server.calls.length,1);f.server.gate.resolve();await first;assert.equal(f.runtime.getSnapshot().syncPending,1);f.server.gate=null;
  await f.runtime.flush();assert.deepEqual(f.server.snapshot('A').saved.map(x=>x.id),['two','one']);assert.equal(f.runtime.getSnapshot().syncPending,0);f.runtime.stop();
});
test('caller mutation after enqueue cannot alter the request payload',async()=>{
  const f=await ready(setup());const e=item('original');f.runtime.commit([op('item_upsert',{bucket:'library',entity:e})]);e.id='tampered';await f.runtime.flush();
  assert.equal(f.server.snapshot('A').saved[0].id,'original');f.runtime.stop();
});
test('lost clear acknowledgement is replayed once, not applied after a newer remote save',async()=>{
  const f=await ready(setup());f.server.loseAck=true;f.runtime.commit([op('item_clear_bucket',{bucket:'cart'})]);await f.runtime.flush();
  await f.server.write('A',[op('item_upsert',{bucket:'cart',entity:item('remote-new')})],{batchId:crypto.randomUUID(),expectedRevision:1});
  await f.runtime.retry();assert.equal(f.server.snapshot('A').cart[0].id,'remote-new');assert.equal(f.server.snapshot('A').revision,2);f.runtime.stop();
});
test('stale-device partial cache does not delete remotely added items',async()=>{
  const f=await ready(setup());await f.server.write('A',[op('item_upsert',{bucket:'library',entity:item('remote')})],{batchId:crypto.randomUUID(),expectedRevision:0});
  add(f.runtime,'local');await f.runtime.flush();assert.equal(f.runtime.getSnapshot().syncStatus,'conflict');assert.equal(f.server.snapshot('A').saved[0].id,'remote');
  assert.equal(f.runtime.exportPending().queue.length,1);f.runtime.stop();
});
test('conflict resolution needs explicit confirmation and retains disputed provenance',async()=>{
  const f=await ready(setup());await f.server.write('A',[op('item_upsert',{bucket:'library',entity:item('remote')})],{batchId:crypto.randomUUID(),expectedRevision:0});
  add(f.runtime,'local');await f.runtime.flush();assert.equal(await f.runtime.resolveConflict({action:'reapply'}),false);
  assert.equal(await f.runtime.resolveConflict({confirm:true,action:'reapply'}),true);await f.runtime.flush();
  assert.equal(f.server.snapshot('A').saved.length,2);assert.ok([...f.storage.data.keys()].some(k=>k.includes(':conflict:')));f.runtime.stop();
});
test('explicit single-item deletion preserves other buckets and other items',async()=>{
  const f=await ready(setup());add(f.runtime,'a');await f.runtime.flush();add(f.runtime,'b');await f.runtime.flush();
  f.runtime.commit([op('item_upsert',{bucket:'pinned',entity:item('a')}),op('item_delete',{bucket:'library',entity_type:'number',entity_ref:'a'})]);await f.runtime.flush();
  assert.deepEqual(f.server.snapshot('A').saved.map(e=>e.id),['b']);assert.equal(f.server.snapshot('A').pinned.length,1);f.runtime.stop();
});
test('storage failure prevents sending a request without a recoverable journal',async()=>{
  const f=await ready(setup());f.storage.fail=true;add(f.runtime,'x');await f.runtime.flush();assert.equal(f.server.calls.length,0);assert.equal(f.runtime.getSnapshot().syncStatus,'local_error');
  f.storage.fail=false;await f.runtime.retry();assert.equal(f.server.snapshot('A').saved.length,1);f.runtime.stop();
});
test('unscoped legacy data is preserved but never imported or attributed',async()=>{
  const storage=new Storage();const raw=JSON.stringify({saved:[item('unknown-owner')]});storage.setItem('sod_research_v1',raw);
  const f=await ready(setup({storage}));assert.equal(f.runtime.getSnapshot().saved.length,0);assert.equal(f.runtime.getSnapshot().legacyRecoveryAvailable,true);assert.equal(storage.getItem('sod_research_v1'),raw);f.runtime.stop();
});
test('corrupt journal is retained for recovery and blocks all uploads',async()=>{
  const storage=new Storage(),session=new Storage(),key=principalStateKey(principalToken('A'));
  session.setItem(`${key}:journal`,`${key}:pending:bad`);storage.setItem(`${key}:pending:bad`,'{broken');
  const f=setup({storage,session});await tick();assert.equal(f.runtime.getSnapshot().syncStatus,'local_recovery_required');assert.equal(add(f.runtime,'x'),false);assert.equal(storage.getItem(`${key}:pending:bad`),'{broken');assert.equal(f.server.calls.length,0);f.runtime.stop();
});
test('StrictMode start-stop-start does not strand an old in-flight hydration',async()=>{
  const d=deferred(),server=new Server();let count=0;const f=setup({server,readCloud:()=>++count===1?d.promise:server.read('A')});
  f.runtime.stop();f.runtime.start();d.resolve(server.snapshot('A'));await tick();await tick();assert.equal(f.runtime.getSnapshot().syncStatus,'synced');assert.equal(count,2);f.runtime.stop();
});
test('reload reuses exact uncertain request and cannot duplicate its server effects',async()=>{
  const f=await ready(setup());f.server.loseAck=true;add(f.runtime,'x');await f.runtime.flush();const first=f.server.calls[0];f.runtime.stop();
  const g=await ready(setup({storage:f.storage,session:f.session,server:f.server}));await g.runtime.flush();assert.deepEqual(g.server.calls[1],first);assert.equal(g.server.snapshot('A').revision,1);g.runtime.stop();
});
test('duplicated tabs own distinct durable pending journals',async()=>{
  const a=await ready(setup());add(a.runtime,'a');const b=await ready(setup({storage:a.storage,session:a.session.clone(),server:a.server}));
  add(b.runtime,'b');assert.equal(a.runtime.exportPending().queue.length,1);assert.equal(b.runtime.exportPending().queue.length,2);
  const pending=[...a.storage.data.entries()].filter(([k])=>k.includes(':pending:'));assert.ok(pending.length>=2);
  await a.runtime.flush();await b.runtime.flush();await b.runtime.flush();assert.equal(a.server.snapshot('A').saved.length,2);a.runtime.stop();b.runtime.stop();
});
test('out-of-order acknowledgement after stop cannot update a new principal',async()=>{
  const a=await ready(setup());a.server.gate=deferred();add(a.runtime,'A');const call=a.runtime.flush();a.runtime.stop();
  const b=await ready(setup({uid:'B',storage:a.storage,session:a.session,server:a.server}));a.server.gate.resolve();await call;
  assert.equal(b.runtime.getSnapshot().saved.length,0);assert.equal(a.runtime.exportPending().queue.length,1);b.runtime.stop();
});
test('provider wiring preserves public APIs, uses keyed principal, no hydration-reactivation effect',async()=>{
  const source=await readFile(new URL('./ResearchProvider.jsx',import.meta.url),'utf8');
  for(const name of ['saveItem','clearResearchContext','addJourney','returnTo','setMode'].filter(x=>x!=='returnTo'))assert.ok(source.includes(name));
  assert.match(source,/key=\{principal\}/);assert.ok(!source.includes('cloudHydrationRevision'));
  assert.match(source,/frame\.contentWindow === event\.source/);assert.ok(!source.includes('setContextState((prev)'));
});

test('actual auth IO rejects a spoofed/stale principal before calling an RPC',async()=>{
  let calls=0;
  const key=`__client_${crypto.randomUUID().replaceAll('-','')}`;
  globalThis[key]={auth:{getSession:async()=>({data:{session:{user:{id:'B'}}}})},rpc:async()=>{calls++;return {};}};
  const source=await readFile(new URL('../auth.js',import.meta.url),'utf8');
  const code=`const supabase=globalThis['${key}'];const signupAttribution=()=>({});const visitorId=()=>null;\n`+source.replace(/^import .*;\n/gm,'');
  const io=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
  await assert.rejects(io.getCloudResearch('A'),/RESEARCH_PRINCIPAL_MISMATCH/);
  await assert.rejects(io.applyCloudResearchOps('A',[op('history_clear')],{batchId:'x',expectedRevision:0}),/RESEARCH_PRINCIPAL_MISMATCH/);
  assert.equal(calls,0);delete globalThis[key];
});
test('actual auth IO propagates read errors rather than returning empty state',async()=>{
  const key=`__client_${crypto.randomUUID().replaceAll('-','')}`;
  globalThis[key]={auth:{getSession:async()=>({data:{session:{user:{id:'A'}}}})},rpc:async()=>({data:null,error:new Error('read outage')})};
  const source=await readFile(new URL('../auth.js',import.meta.url),'utf8');
  const code=`const supabase=globalThis['${key}'];const signupAttribution=()=>({});const visitorId=()=>null;\n`+source.replace(/^import .*;\n/gm,'');
  const io=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
  await assert.rejects(io.getCloudResearch('A'),/read outage/);delete globalThis[key];
});


test('legacy recovery export requires explicit local-access confirmation and never adopts it',async()=>{
  const storage=new Storage(),raw=JSON.stringify({saved:[item('unknown-owner')]});storage.setItem('sod_research_v1',raw);
  const f=await ready(setup({storage}));assert.equal(f.runtime.exportLegacy(),null);
  assert.deepEqual(f.runtime.exportLegacy({confirmLocalAccess:true}),{source:'sod_research_v1',owner:'unknown',raw});
  assert.equal(f.runtime.getSnapshot().saved.length,0);assert.equal(f.server.calls.length,0);f.runtime.stop();
});

test('guest legacy session context is adopted once and the old key retired',()=>{
  const session=new Storage(),legacy={subject:{id:'1820',type:'number'},selection:{entityId:'1820',entityType:'number'},lens:'world'};
  session.setItem(LEGACY_CONTEXT_SESSION_KEY,JSON.stringify(legacy));
  const f=setup({uid:null,session});
  assert.deepEqual(f.runtime.getSnapshot().context,legacy);
  assert.equal(session.getItem(LEGACY_CONTEXT_SESSION_KEY),null);
  assert.equal(session.getItem(principalContextKey('guest')),JSON.stringify(legacy));
  f.runtime.stop();
});

test('malformed legacy session context is never adopted and cannot crash startup',()=>{
  const session=new Storage();session.setItem(LEGACY_CONTEXT_SESSION_KEY,'not json');
  const f=setup({uid:null,session});
  assert.equal(f.runtime.getSnapshot().context,null);
  assert.equal(session.getItem(LEGACY_CONTEXT_SESSION_KEY),'not json');
  f.runtime.stop();
  const arraySession=new Storage();arraySession.setItem(LEGACY_CONTEXT_SESSION_KEY,JSON.stringify([1,2,3]));
  const g=setup({uid:null,session:arraySession});
  assert.equal(g.runtime.getSnapshot().context,null);g.runtime.stop();
});

test('authenticated principal never adopts the unscoped guest legacy context',()=>{
  const session=new Storage(),legacy={subject:{id:'1820',type:'number'}};
  session.setItem(LEGACY_CONTEXT_SESSION_KEY,JSON.stringify(legacy));
  const f=setup({uid:'A',session});
  assert.equal(f.runtime.getSnapshot().context,null);
  assert.equal(session.getItem(LEGACY_CONTEXT_SESSION_KEY),JSON.stringify(legacy));
  f.runtime.stop();
});

test('an existing guest principal context key always wins over the legacy key',()=>{
  const session=new Storage(),current={subject:{id:'878',type:'number'}},legacy={subject:{id:'1820',type:'number'}};
  session.setItem(principalContextKey('guest'),JSON.stringify(current));
  session.setItem(LEGACY_CONTEXT_SESSION_KEY,JSON.stringify(legacy));
  const f=setup({uid:null,session});
  assert.deepEqual(f.runtime.getSnapshot().context,current);
  assert.equal(session.getItem(LEGACY_CONTEXT_SESSION_KEY),JSON.stringify(legacy));
  f.runtime.stop();
});


test('reading admin login retains pending intent without automatically replaying it', async () => {
  const before = await ready(setup()); add(before.runtime, 'prior-explicit-save');
  const pending = before.runtime.exportPending(); before.runtime.stop();
  const f = await ready(setup({ storage: before.storage, session: before.session, server: before.server, resumePendingOnStart: false }));
  assert.deepEqual(f.runtime.exportPending().queue, pending.queue);
  assert.equal(f.runtime.getSnapshot().syncAwaitingAction, true);
  await f.runtime.flush(); assert.equal(f.server.calls.length, 0);
  f.runtime.commit([op('context_set', { context: { subject: { id: '1820', type: 'number' }, returnTo: { href: '/old-post?p=1#part' } } })]);
  f.runtime.commit([op('history_add', { entity: item('visited') })]);
  await f.runtime.flush(); assert.equal(f.server.calls.length, 0, 'navigation/history does not authorize a write');
  add(f.runtime, 'new-explicit-save');
  assert.equal(f.runtime.getSnapshot().syncAwaitingAction, false);
  while (f.runtime.getSnapshot().syncPending) await f.runtime.flush();
  assert.deepEqual(f.server.snapshot('A').saved.map(x => x.id), ['new-explicit-save', 'prior-explicit-save']);
  assert.equal(f.runtime.getSnapshot().context.returnTo.href, '/old-post?p=1#part');
  f.runtime.stop();
});

test('explicit retry admits an existing journal without changing its request identity', async () => {
  const f = await ready(setup()); f.server.loseAck = true; add(f.runtime, 'uncertain'); await f.runtime.flush();
  const first = f.server.calls[0]; f.runtime.stop();
  const next = await ready(setup({ storage: f.storage, session: f.session, server: f.server, resumePendingOnStart: false }));
  await next.runtime.flush(); assert.equal(f.server.calls.length, 1);
  await next.runtime.retry(); assert.deepEqual(f.server.calls[1], first);
  assert.equal(f.server.snapshot('A').revision, 1); next.runtime.stop();
});

test('cloud permission is revocable without remounting or losing exact return', async () => {
  const f = setup({ cloudEnabled: false, resumePendingOnStart: false });
  f.runtime.commit([op('context_set', { context: { subject: { id: '314', type: 'number' }, returnTo: { href: '/world?author=zvi#source' } } })]);
  await tick(); assert.equal(f.server.reads.length, 0); assert.equal(await f.runtime.retry(), false);
  f.runtime.setCloudAccess(true); await tick(); assert.equal(f.server.reads.length, 1);
  add(f.runtime, 'saved'); f.runtime.setCloudAccess(false); await f.runtime.flush();
  assert.equal(f.server.calls.length, 0); assert.equal(f.runtime.getSnapshot().syncPending, 1);
  f.runtime.setCloudAccess(true); await tick(); await f.runtime.flush();
  assert.equal(f.server.calls.length, 0, 'reverification never starts replay');
  assert.equal(f.runtime.getSnapshot().context.returnTo.href, '/world?author=zvi#source');
  await f.runtime.retry(); assert.equal(f.server.snapshot('A').saved[0].id, 'saved'); f.runtime.stop();
});

test('permission loss ignores a late read and requires a fresh read on regain', async () => {
  const d = deferred(); let reads = 0;
  const f = setup({ resumePendingOnStart: false, readCloud: async () => ++reads === 1 ? d.promise : { ...emptyResearchState(), revision: 2, saved: [item('current')] } });
  f.runtime.setCloudAccess(false);
  d.resolve({ ...emptyResearchState(), revision: 1, saved: [item('stale')] }); await tick();
  assert.equal(f.runtime.getSnapshot().saved.length, 0);
  f.runtime.setCloudAccess(true); await tick();
  assert.deepEqual(f.runtime.getSnapshot().saved.map(x => x.id), ['current']); f.runtime.stop();
});

test('late write acknowledgement after permission loss remains recoverable and is not replayed on regain', async () => {
  const f = await ready(setup({ resumePendingOnStart: false }));
  f.server.gate = deferred(); add(f.runtime, 'explicit'); const request = f.runtime.flush();
  await tick(); const first = f.server.calls[0]; f.runtime.setCloudAccess(false);
  f.server.gate.resolve(); await request;
  assert.equal(f.runtime.getSnapshot().syncPending, 1); assert.deepEqual(f.runtime.exportPending().inflight.ops, first.ops);
  f.server.gate = null; f.runtime.setCloudAccess(true); await tick(); await f.runtime.flush();
  assert.equal(f.server.calls.length, 1);
  await f.runtime.retry(); assert.deepEqual(f.server.calls[1], first); assert.equal(f.server.snapshot('A').revision, 1); f.runtime.stop();
});

// The account is the truth of what a person holds. An item that is added before the account was read was decided against this device only,
// so it is placed in the account's own lists before it is applied or sent: it never writes over a row the device did not know.
const LIST = { library: 'saved', cart: 'cart', pinned: 'pinned' }, BUCKETS = Object.keys(LIST);
const said = (findingId, method, value, ref = 'משיח') => ({ id: `phrase:${ref}`, type: 'phrase', ref, title: ref, metadata: { findingId, method, value } });
const HELD = said('f:358', 'רגיל', 358), ADDED = said('f:352', 'אטבח', 352);
const put = (bucket, entity) => op('item_upsert', { bucket, entity });
const names = rows => rows.map(x => x.metadata.findingId).sort();
const holding = (bucket, ...entities) => { const server = new Server(); server.data.set('A', { ...applyResearchOps(emptyResearchState(), entities.map(entity => put(bucket, entity))), revision: 41, receipts: new Map() }); return server; };
const until = async (ok, what) => { for (let i = 0; i < 500 && !ok(); i += 1) await new Promise(resolve => setTimeout(resolve, 2)); assert.ok(ok(), what); };
const status = f => f.runtime.getSnapshot().syncStatus, read = f => f.runtime.exportPending().cloudReady === true;
// Every runtime of these tests is stopped at the end, so no timer of a later send keeps the run waiting.
const opened = [], open = options => { const f = setup(options); opened.push(f); return f; };
test.afterEach(() => { for (const f of opened.splice(0)) f.runtime.stop(); });
const sendAll = async f => { for (let i = 0; i < 6 && f.runtime.getSnapshot().syncPending; i += 1) await f.runtime.flush(); };
function bothHeld(server, bucket, revision) {
  const account = server.snapshot('A');
  assert.deepEqual(names(account[LIST[bucket]]), ['f:352', 'f:358'], `${bucket}: the account holds both findings`);
  assert.deepEqual(account[LIST[bucket]].find(x => x.metadata.findingId === 'f:358'), HELD, `${bucket}: the row the account held is word for word what it was`);
  assert.equal(account.revision, revision, `${bucket}: one write`);
}

for (const bucket of BUCKETS) test(`${bucket}: an item added while the account is still being read stands beside the row the account holds`, async () => {
  const server = holding(bucket, HELD), gate = deferred();
  const f = open({ server, readCloud: async uid => { await gate.promise; return server.read(uid); } });
  assert.equal(f.runtime.commit([put(bucket, ADDED)]), true);
  gate.resolve(); await until(() => read(f), 'the account was read');
  assert.deepEqual(names(f.runtime.getSnapshot()[LIST[bucket]]), ['f:352', 'f:358'], 'on the device, before anything is sent');
  await sendAll(f);
  bothHeld(server, bucket, 42); assert.equal(status(f), 'synced');
  assert.deepEqual(names(f.runtime.getSnapshot()[LIST[bucket]]), ['f:352', 'f:358']);
  assert.deepEqual(await f.runtime.localOnly('list'), [], 'and nothing is left waiting on the device: the pressed finding is held under its own name');
  const other = open({ server }); await until(() => read(other), 'a second device reads the account');
  assert.deepEqual(names(other.runtime.getSnapshot()[LIST[bucket]]), ['f:352', 'f:358'], 'and a second device sees both');
});

test('a read of the account that failed loses nothing: after the retry both are held, in every list', async () => {
  for (const bucket of BUCKETS) for (const early of [true, false]) {
    const server = holding(bucket, HELD); server.readError = true;
    const f = open({ server });
    if (early) f.runtime.commit([put(bucket, ADDED)]);   // pressed while the read was still on its way
    await until(() => status(f) === 'error', 'the read failed');
    if (!early) f.runtime.commit([put(bucket, ADDED)]);   // pressed after it failed
    assert.equal(server.calls.length, 0, 'nothing is sent to an account that was not read');
    server.readError = false; assert.equal(await f.runtime.retry(), true); await sendAll(f);
    bothHeld(server, bucket, 42);
  }
});

test('a reload before the account was read keeps the press, and the account keeps both', async () => {
  for (const bucket of BUCKETS) {
    const server = holding(bucket, HELD), storage = new Storage(), session = new Storage(), never = deferred();
    const first = open({ server, storage, session, readCloud: async uid => { await never.promise; return server.read(uid); } });
    first.runtime.commit([put(bucket, ADDED)]); first.runtime.release(); first.runtime.stop();   // the page goes away while the read still hangs
    const again = open({ server, storage, session });
    await until(() => read(again), 'the account is read after the reload'); await sendAll(again);
    bothHeld(server, bucket, 42);
  }
  // A reading page: after the reload nothing is read or sent until the person acts again.
  const server = holding('library', HELD), storage = new Storage(), session = new Storage(), never = deferred();
  const reading = { resumePendingOnStart: false, cloudEnabled: false };
  const first = open({ server, storage, session, ...reading, readCloud: async uid => { await never.promise; return server.read(uid); } });
  first.runtime.setCloudAccess(true); first.runtime.commit([put('library', ADDED)]); first.runtime.release(); first.runtime.stop();
  const again = open({ server, storage, session, ...reading }); await tick();
  assert.equal(server.reads.length, 0); assert.equal(again.runtime.getSnapshot().syncAwaitingAction, false, 'no cloud access yet, so nothing is promised');
  again.runtime.setCloudAccess(true); assert.equal(await again.runtime.retry(), true); await sendAll(again);
  bothHeld(server, 'library', 42);
});

test('taking back an item that was added before the account was read takes back that item only', async () => {
  for (const bucket of BUCKETS) {
    const server = holding(bucket, HELD), gate = deferred();
    const f = open({ server, readCloud: async uid => { await gate.promise; return server.read(uid); } });
    f.runtime.commit([put(bucket, ADDED)]);
    f.runtime.commit([op('item_delete', { bucket, entity_type: 'phrase', entity_ref: 'משיח' })]);
    gate.resolve(); await until(() => read(f), 'the account was read'); await sendAll(f);
    assert.deepEqual(server.snapshot('A')[LIST[bucket]], [HELD], `${bucket}: what the account held is still there, alone and unchanged`);
    assert.deepEqual(f.runtime.getSnapshot()[LIST[bucket]], [HELD]);
  }
});

test('the same finding added before the read joins the row the account holds and makes no second row', async () => {
  const server = holding('library', HELD), gate = deferred();
  const f = open({ server, readCloud: async uid => { await gate.promise; return server.read(uid); } });
  f.runtime.commit([put('library', said('f:358', 'רגיל', 358, 'מָשִׁיחַ'))]);
  gate.resolve(); await until(() => read(f), 'the account was read'); await sendAll(f);
  const saved = server.snapshot('A').saved;
  assert.deepEqual(saved.map(x => [x.type, x.ref, x.metadata.findingId]), [['phrase', 'משיח', 'f:358']], 'one finding is one row, under the words the account already had');
});

test('an addition made without another device\'s addition is placed when the person re-applies it after the conflict', async () => {
  const server = new Server(), f = await ready(open({ server }));
  server.data.set('A', { ...applyResearchOps(server.state('A'), [put('library', HELD)]), revision: 1, receipts: server.state('A').receipts });   // another device
  f.runtime.commit([put('library', ADDED)]); await f.runtime.flush();
  assert.equal(status(f), 'conflict');
  assert.equal(await f.runtime.resolveConflict({ confirm: true, action: 'reapply' }), true); await sendAll(f);
  bothHeld(server, 'library', 2);
});

test('a batch that was already sent keeps its exact words; only what was never sent is placed', async () => {
  const { place } = await import('./researchLocalOnly.js');
  const cloud = { ...applyResearchOps(emptyResearchState(), [put('library', HELD)]), revision: 41 };
  const sent = { batch_id: 's', ops: [put('library', ADDED)] }, apart = { batch_id: 'c', ops: [put('cart', ADDED)] }, waiting = { batch_id: 'w', ops: [put('library', said('f:350', 'אלבם', 350))] };
  const before = JSON.stringify([sent, apart, waiting]), out = place(cloud, [sent, apart, waiting], 's');
  assert.equal(out[0], sent, 'the server knows a sent batch by its exact words'); assert.equal(out[1], apart, 'a list that holds nothing of it changes nothing');
  assert.deepEqual([out[2].batch_id, out[2].ops[0].op_id, out[2].ops[0].entity.type, out[2].ops[0].entity.ref], ['w', waiting.ops[0].op_id, 'finding', 'f:350'], 'the same batch and operation, under the finding\'s own name');
  assert.equal(JSON.stringify([sent, apart, waiting]), before, 'what was handed in is never changed in place');
});
