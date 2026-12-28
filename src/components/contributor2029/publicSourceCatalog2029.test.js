import test from "node:test";
import assert from "node:assert/strict";
import { appendSourceCatalogWritings2029,publicSourceCatalog2029,selectSourceCatalog2029 } from "./publicSourceCatalog2029Model.js";
import { sourceCatalogFixture,sourceCatalogFixtureView,catalogFixtureIdentity,catalogFixtureSources } from "./publicSourceCatalog2029Fixtures.js";
import { loadPublicContributor2029 } from "./loadPublicContributor2029.js";

test("only catalog.recentItems opens, capped at 20; all items remain reachable with bounded pages",()=>{
  const view=sourceCatalogFixtureView(1054);
  const recent=selectSourceCatalog2029(view,"");
  assert.equal(recent.rows.length,20);
  assert.deepEqual(recent.rows,view.catalog.recentItems);
  const seen=new Set();
  for(let page=1;page<=Math.ceil(view.catalog.items.length/20);page++){
    const selected=selectSourceCatalog2029(view,`section=all&page=${page}`);
    assert.ok(selected.rows.length<=20);
    selected.rows.forEach(item=>seen.add(item.id));
  }
  assert.equal(seen.size,view.catalog.items.length);
  const last=view.catalog.items.at(-1);
  assert.ok(selectSourceCatalog2029(view,`section=all&item=${encodeURIComponent(last.id)}`).rows.some(item=>item.id===last.id));
});

test("paired image/text remains one publication and retains both native source refs",()=>{
  const view=sourceCatalogFixtureView();
  const paired=view.catalog.items.filter(item=>item.paired);
  assert.equal(paired.length,1);
  assert.equal(paired[0].sourceRecordCount,2);
  assert.equal(paired[0].linkedSourceRefs.length,2);
  assert.equal(view.catalog.items.length,24);
  assert.equal(selectSourceCatalog2029(view,"section=media").rows.length,1);
  assert.ok(paired[0].href.includes("sourceRef="));
  assert.ok(paired[0].href.includes("#source-occurrence-"));
});

test("categories need source-owned topic evidence; text and strength never infer categories",()=>{
  const c=sourceCatalogFixture();
  const items=c.items.map((item,index)=>({...item,sourceTopics:["שפה","גימטריה מרחבית"],evidence:{categoryBasis:index===0?"channel_updates.topics":null}}));
  const view=publicSourceCatalog2029({...c,items,recentItems:items.slice(0,20)});
  assert.equal(view.catalog.items.filter(item=>item.sourceTopics.length).length,1);
  assert.equal(selectSourceCatalog2029(view,"section=all&format=explicit_topics").total,1);
  assert.ok(view.catalog.items.every(item=>!Object.hasOwn(item,"strength")));
});

test("off/private/candidate sources stay closed; unavailable source count stays unknown",()=>{
  const c=sourceCatalogFixture();
  const hidden=["off","private","candidate","public_candidate"].map((state,index)=>({...c.items[0],id:`hidden-${index}`,publicationState:state}));
  const view=publicSourceCatalog2029({...c,items:[...c.items,...hidden],availability:{sources:"unavailable"}});
  assert.equal(view.catalog.sourcesAvailable,false);
  assert.equal(view.catalog.items.some(item=>item.id.startsWith("hidden-")),false);
  assert.equal(Object.hasOwn(view.catalog,"count"),false);
});

test("native live publication state survives the public adapter without broadening off/unknown states",()=>{
  const c=sourceCatalogFixture();
  assert.ok(c.items.length>20);
  assert.ok(c.items.every(item=>item.publicationState==="live"));
  const extra=["off","private","candidate","public_candidate","unexpected"].map((state,index)=>({...c.items[0],id:`blocked-${index}`,publicationState:state}));
  const view=publicSourceCatalog2029({...c,items:[...c.items,...extra]});
  assert.equal(view.catalog.items.length,c.items.length);
  assert.equal(view.catalog.recentItems.length,20);
  assert.ok(view.catalog.items.every(item=>item.publicationState==="live"));
});

test("the writer with the largest source library opens on the one general page; entry reads only already-promoted tree findings, never the full research corpus",async()=>{
  const calls=[];const researchReads=[];const identity={...catalogFixtureIdentity,public_visibility:"public"};
  const sources=catalogFixtureSources();
  // One already-promoted canonical finding carrying a term: reading it must not trigger a lexical lookup on entry.
  const promoted={id:"r-promoted",created_at:"2026-10-02T10:00:00Z",kind:"equality",statement:"ממצא",terms:["אור"],value:207,
    source_ref:`channel_updates:${sources[0].id}`,contributor:identity.display_name,source_contributor_id:identity.id,status:"canonical",promoted_node_id:"node-1",privacy_scope:"public"};
  const client={from(table){
    calls.push(table);
    // The only research relation the source library may touch is the canonical per-contributor view, and only as the
    // promoted tree slice (4157ffc78). The raw research_objects table and every other research relation stay closed.
    if(table.includes("research")&&!["research_contributions","world_contributor_research_v2"].includes(table))throw new Error("full_research_was_requested");
    const read={table,filters:[]};
    if(table==="world_contributor_research_v2")researchReads.push(read);
    let filters=[];
    const b={select:()=>b,eq:(k,v)=>{read.filters.push(["eq",k,v]);filters.push(r=>String(r[k])===String(v));return b;},
      limit:()=>b.range(),then:(f,g)=>b.range().then(f,g),in:(k,v)=>{read.filters.push(["in",k]);filters.push(r=>v.includes(r[k]));return b;},is:(k,v)=>{read.filters.push(["is",k,v]);filters.push(r=>r[k]==null&&v===null);return b;},
      or:(v)=>{read.filters.push(["or",v]);return b;},not:(k,op,v)=>{read.filters.push(["not",k,op,v]);return b;},like:(k,v)=>{read.filters.push(["like",k,v]);return b;},order:()=>b,
      maybeSingle:()=>Promise.resolve({data:identity}),
      range:()=>{const data=table==="channel_updates"?sources.filter(r=>filters.every(f=>f(r))):table==="world_contributor_research_v2"?[promoted]:[];return Promise.resolve({data,count:data.length});}};
    return b;
  },rpc(name){calls.push(`rpc:${name}`);
    // The one bounded public reader the page adds: the writer's gematria discoveries (writer_public_material_v1). Anything else is a lexical lookup.
    if(["writer_public_material_v1","writer_public_contributions_page_v1"].includes(name))return Promise.resolve({data:[],error:null});
    throw new Error("lexical_lookup_was_requested");}};
  const view=await loadPublicContributor2029("tzvi-opoc",{publicClient:()=>client});
  assert.equal(view.kind,undefined,"no separate page kind for any writer");
  assert.equal(view.findingsScope,"tree");
  assert.ok(view.items.filter(item=>item.kind==="message").length>20);
  const finding=view.items.find(item=>item.kind==="finding");
  assert.equal(finding.title,"ממצא");
  assert.equal(calls.includes("research_objects"),false);
  assert.deepEqual(calls.filter(call=>call.startsWith("rpc:")),["rpc:writer_public_contributions_page_v1","rpc:writer_public_material_v1"]);
  assert.ok(researchReads.length>0);
  for(const read of researchReads){
    assert.deepEqual(read.filters.filter(f=>f[0]==="eq"&&f[1]==="status"),[["eq","status","canonical"]]);
    assert.ok(read.filters.some(f=>f[0]==="not"&&f[1]==="promoted_node_id"&&f[2]==="is"&&f[3]===null));
    assert.equal(read.filters.some(f=>f[0]==="like"),false);
  }
});

test("five native articles join once and the recent twenty are recomputed by update/publication time",()=>{
  const base=sourceCatalogFixtureView(1054);
  const rows=Array.from({length:5},(_,i)=>({id:5000+i,slug:`article-${i}`,title:`Article ${i}`,date:"2026-08-01T12:00:00Z",
    ...(i===0?{modified:"2035-12-01T12:00:00Z"}:{})}));
  const view=appendSourceCatalogWritings2029(base,{rows:[...rows,rows[0]],complete:true,availability:"ok"},{slug:"tzvi-opoc"});
  assert.equal(view.catalog.items.length,base.catalog.items.length+5);
  assert.equal(view.catalog.recentItems.length,20);
  assert.equal(view.catalog.recentItems[0].id,"post:5000");
  assert.equal(view.catalog.recentItems[0].dateKind,"updated");
  assert.deepEqual(selectSourceCatalog2029(view,"").rows,view.catalog.recentItems);
  for(const row of rows){
    const selection=selectSourceCatalog2029(view,`section=all&item=post%3A${row.id}`);
    const item=selection.rows.find(item=>item.id===`post:${row.id}`);
    assert.equal(item.sourceRef,`posts:${row.id}`);
    assert.equal(new URL(item.href,"https://example.test").searchParams.get("source"),"tzvi-opoc");
    assert.equal(new URL(item.href,"https://example.test").searchParams.get("sourceRef"),`posts:${row.id}`);
    assert.deepEqual(item.linkedSourceRefs,[`posts:${row.id}`]);
  }
  assert.equal(view.publicationCoverage.posts.count,5);
  assert.equal(view.community,base.community);
});

test("article load failure keeps native sources and signals incomplete catalogue rather than zero",()=>{
  const base=sourceCatalogFixtureView();
  const view=appendSourceCatalogWritings2029(base,{rows:[],complete:false,availability:"unavailable"},{slug:"tzvi-opoc"});
  assert.equal(view.publicationCoverage.posts.count,null);
  assert.equal(view.catalog.truncated,true);
  assert.deepEqual(view.catalog.items,base.catalog.items);
});

