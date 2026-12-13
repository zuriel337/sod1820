import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {countOnce} from '../src/lib/admin2029/exp27Preflight2029.js';
import {readAdminLocation} from '../src/lib/admin2029/adminTree2029.js';

test('existing admin gate and locked file only, before account or network',async t=>{
  assert.equal(readAdminLocation('?gate=raziel&check=exp27').gate,'raziel');
  const old=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  t.after(()=>old?Object.defineProperty(globalThis,'navigator',old):delete globalThis.navigator);
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:()=>assert.fail()}}});
  const client={supabaseUrl:'https://linswmnnkjxvweumprav.supabase.co'};
  await assert.rejects(countOnce(client,'{}',''),/secure_browser_required/);
  await assert.rejects(countOnce(client,'{"op":"start"}','fixture'),/unapproved_action/);
  const body=readFileSync(new URL('../src/components/admin2029/AdminExp27Check2029.jsx',import.meta.url),'utf8');
  assert.match(body,/JSON.stringify\(report\)/);
  assert.doesNotMatch(body,/JSON.stringify\(result\)|access_token|refresh_token|console\.|localStorage/);
});

// Full positive path is opt-in with the restricted file outside the repository.
if(process.env.ELS_EXP27_ACTION){
const raw=readFileSync(process.env.ELS_EXP27_ACTION,"utf8");
const lock="968e3a3fed687deb23f74f34211d38bc106d618e593b70e898f9afb87aaf6a46";
test("local guard, closed action and safe result, no actual network",async t=>{
  const storage=new Map();
  let admin=false,invoked=0;
  const saved=["navigator","localStorage"].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
  t.after(()=>{for(const [k,d] of saved){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}});
  Object.defineProperty(globalThis,"navigator",{configurable:true,value:{locks:{request:(_,f)=>f()}}});
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
  const profile={select:()=>profile,eq:()=>profile,maybeSingle:async()=>({data:{role:admin?"admin":"user"}})};
  const reply={mode:"PREFLIGHT_ONLY",model:"claude-haiku-5-5",ticket:"never-export",manifestSha256:lock,
    inputTokens:Array(8).fill(100),modelLookup:true,batchPermissionVerified:false,dispatchAllowed:false,verifiedAt:new Date().toISOString()};
  const client={supabaseUrl:"https://linswmnnkjxvweumprav.supabase.co",auth:{getUser:async()=>({data:{user:{id:"fixture"}}})},
    from:()=>profile,functions:{invoke:async(fn,{body})=>{
      invoked++;assert.equal(fn,"ai-analyze");assert.equal(body.els_matrix_reading_action.op,"preview");
      assert.deepEqual(body.els_matrix_reading_action,JSON.parse(raw));assert.equal(body.persona,"raziel");
      return {data:{els_selection:reply}};
    }}};
  await assert.rejects(countOnce({},raw,"fixture"),/wrong_project/);
  await assert.rejects(countOnce(client,raw+" ","fixture"),/unapproved_action/);
  await assert.rejects(countOnce(client,raw,"fixture"),/admin_required/);
  assert.equal(invoked,0);admin=true;
  const receipt=await countOnce(client,raw,"fixture");
  assert.equal(receipt.report.total,800);assert.equal(receipt.inMemoryTicket(),reply.ticket);
  assert(!JSON.stringify(receipt).includes("never-export"));
  await assert.rejects(countOnce(client,raw,"fixture"),/already_attempted/);assert.equal(invoked,1);
  storage.clear();reply.dispatchAllowed=true;await assert.rejects(countOnce(client,raw,"fixture"),/invalid_preview/);
  storage.clear();reply.dispatchAllowed=false;reply.inputTokens[7]=12001;
  await assert.rejects(countOnce(client,raw,"fixture"),/invalid_counts/);
  await assert.rejects(countOnce(client,raw,"fixture"),/already_attempted/);assert.equal(invoked,3);
  storage.clear();
  const invoke=client.functions.invoke;
  client.functions.invoke=async()=>({data:{error:"selection_disabled"}});
  await assert.rejects(countOnce(client,raw,"fixture"),/selection_disabled/);
  assert.equal(storage.size,0);
  client.functions.invoke=invoke;
  reply.inputTokens[7]=100;
  let checks=0;
  client.auth.getUser=async()=>({data:{user:{id:++checks>2?"other":"fixture"}}});
  await assert.rejects(countOnce(client,raw,"fixture"),/check_delivery/);
  assert.equal(storage.size,1);
});
}
