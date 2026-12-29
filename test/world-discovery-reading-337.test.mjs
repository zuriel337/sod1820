import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({ logLevel:"silent", appType:"custom", server:{ middlewareMode:true } });
after(()=>server.close());
const { foldDiscoveries, proofOf, admitDiscovery } = await server.ssrLoadModule("/src/lib/research/worldDiscoveryReading2029.js");
const row = (id,index=1,position=0,extension=false,sourceContributorId="a") => ({
  id,sourceContributorId,index,position,extension,sourceRef:"message:"+id,
  contributor:"credit "+id,method:"method "+id,value:13,title:"claim "+id,
});

test("one appearance maintains the principal, credits, variants and supporting fragments",()=>{
  const head=row("b"), text=row("c",1,1), part=row("a",1,2,true);
  const groups=foldDiscoveries([part,head,text,head,null]);
  assert.equal(groups.length,1);
  assert.deepEqual(groups[0],{head,items:[head,text,part]});
});

test("equal numbers, distinct reviews, unreviewed claims and authors stay separate",()=>{
  assert.equal(foldDiscoveries([row("1"),row("2",2),row("3",1,0,false,"b"),row("4",null),row("5",null)]).length,5);
});

test("an unavailable principal cannot lend identity or status to two supporting items",()=>{
  const groups=foldDiscoveries([row("a",1,1,true),row("b",1,2,true)]);
  assert.ok(groups.length===2 && groups.every(g=>g.items.length===1));
});

test("changed meaning, credit, source, method or governance invalidates review membership",async()=>{
  const r={id:"1",statement:"אחד",source_ref:"message:1",contributor:"a",engine_detail:{method_key:"regular"}};
  const hash=await proofOf(r);
  for (const patch of [{statement:"אהבה"},{contributor:"b"},{source_ref:"message:2"},{engine_detail:{method_key:"ordinal"}},{status:"approved"}])
    assert.notEqual(await proofOf({...r,...patch}),hash);
});

test("restricted, expired, page-only and cross-author sources fail closed",async()=>{
  const id="3271a67a-102a-4bb9-807b-cb46c357787a";
  const source={id,channel:"public",page_only:false,contributor_id:"a",status:"live"};
  const r={...row("1"),source_ref:"channel_updates:"+id,source_contributor_id:"a",privacy_scope:"public",status:"approved"};
  for(const patch of [{channel:"blaze-888"},{channel:"or-geula"},{status:"pending"},{page_only:true},{contributor_id:"b"},{expires_at:"2000-01-01"}])
    assert.equal(await admitDiscovery(r,{id:"a"},{...source,...patch}),null);
  assert.equal(await admitDiscovery({...r,privacy_scope:"private"},{id:"a"},source),null);
});
