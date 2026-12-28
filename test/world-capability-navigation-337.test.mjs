import test from "node:test";
import assert from "node:assert/strict";
import {worldMapLinks,letterHref,treeHref,returningFromFinding} from "../src/lib/research/worldCapabilityNavigation2029.js";
import {WORLD_KNOWLEDGE_KIND,resolveWorldKnowledgeKind,worldNodeLocation} from "../src/lib/research/worldLandingNavigation.js";
import {readStationIndex} from "../src/lib/research/worldSemanticLenses2029.js";
import {readPublicLetterTool} from "../src/lib/research/structuredFindingReaders.js";
import {CONTENT_SERIES_2029} from "../src/lib/research/contentSeries2029Identity.js";

const paths=worldMapLinks({admin:true});
const query=href=>new URL(href,"https://example.invalid").searchParams;
test("no map entries before role admission",()=>{
  for (const admin of [null,undefined,false,1,"true"]) assert.deepEqual(worldMapLinks({admin}),[]);
});
test("existing World explore kinds all remain reachable",()=>{
  const routes=paths.filter(r=>query(r.href).get("view")==="explore");
  assert.deepEqual(new Set(routes.map(r=>resolveWorldKnowledgeKind("?"+query(r.href)))),new Set(Object.values(WORLD_KNOWLEDGE_KIND)));
  for(const r of paths) assert.match(r.href,/^\/(?!\/)/);
});
test("movie and language destinations retain the source category, never assign to a series",()=>{
  for(const key of ["movies-cipher","language-paths"]){
    const f=CONTENT_SERIES_2029.flatMap(s=>s.families||[]).find(x=>x.key===key);
    const q=query(paths.find(p=>p.label===f.label).href);
    assert.equal(q.get("category"),f.category);
    assert(!q.has("series"));
  }
});
test("a word cannot switch readers and a station is an entity lens",()=>{
  const q=query(letterHref("אב&station=x#hash"));
  assert.equal(q.get("q"),"אב&station=x#hash");
  assert.equal(q.get("family"),"expression");
  assert(!q.has("station"));
  assert.equal(query(treeHref).get("family"),"entity");
});
const signal=new AbortController().signal;
function stationClient(transform){
  const x={from(table){assert.equal(table,"nodes");return x},select(){return x},eq(){return x},order(){return x},range(){return x},
    in(field,ids){assert.equal(field,"id");x.ids=ids;return x},
    abortSignal(){const data=transform(x.ids.map((id,i)=>({id,label:String(i),type:"entity",is_active:true})));return {data,count:data.length}}};
  return x;
}
test("ten existing identities plus one source-dependent station with stable ordering and destinations",async()=>{
  const client=stationClient(x=>x.reverse());
  const rows=await readStationIndex({client,signal,admin:true});
  assert.equal(new Set(rows.map(x=>x.id)).size,11);
  assert.equal(rows.filter(x=>!x.sourceDependent).length,10);
  assert.equal(rows.at(-1).sourceDependent,true);
  for(const [i,r] of rows.entries()){assert.equal(r.title,String(i));assert.equal(r.href,worldNodeLocation(r.id));}
});
test("re-read after revocation, reject lookalikes, non-entities and inactive stations",async()=>{
  let revoked=false;
  const client=stationClient(x=>revoked?[{...x[0],is_active:false},{...x[1],type:"number"},{...x[2],id:"wrong"},x[3]]:x);
  const first=await readStationIndex({client,signal,admin:true});revoked=true;
  assert.deepEqual(await readStationIndex({client,signal,admin:true}),[first[3]]);
  await assert.rejects(readStationIndex({client,signal,admin:false}),/denied/);
  await assert.rejects(readStationIndex({client,signal:AbortSignal.abort(),admin:true}));
});
test("key decomposition uses the canonical lab response, interpretation stays separate",async()=>{
  const data={input:"אב",clean:"אב",space:"lab",FACT:{ragil:3,kadmi:4,misratar:1,hidden_vs_revealed:"opinion"},
    INTERPRETATION:{letters:[{letter:"א",pos:1,meaning:"example"},{letter:"ב",pos:2}]}};
  const client={rpc:(name,args)=>{assert.equal(name,"fn_maftech_decompose");assert.deepEqual(args,{word:"אב"});return {data}}};
  const read=()=>readPublicLetterTool("maftech","אב",client);
  const result=await read();
  assert.equal(result.ragil,3);
  assert.equal(result.interpretation[0].meaning,"example");
  assert(!JSON.stringify(result).includes("opinion"));
  data.INTERPRETATION.letters.reverse();
  assert.deepEqual((await read()).interpretation,[]);
  data.input="בא";
  assert.equal(await read(),null);
  data.input="אב";data.FACT.ragil=null;
  assert.equal(await read(),null);
});
test("no implicit spelling conversions or arbitrary tool names",async()=>{
  for (const q of ["א ב","א-ב","ab","123",""]) assert.equal(await readPublicLetterTool("maftech",q,{}),null);
  assert.equal(await readPublicLetterTool("other","אב",{}),null);
});

test("only the exact public finding return opens the parent message before its footer", () => {
  const id = "11111111-2222-4333-8444-555555555555";
  const origin = "https://example.org";
  const href = "/world?finding=" + id;
  assert.ok(returningFromFinding(href+"#finding-"+id,id));
  for (const other of [null,"/world?finding=76",href+"&admin=1",href+"&study=1",href+"&finding=2",origin+href,href+"#finding-22222222-3333-4444-8555-666666666666"]) {
    assert.equal(returningFromFinding(other,id),false);
  }
});
