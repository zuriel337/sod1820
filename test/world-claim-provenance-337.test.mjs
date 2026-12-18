import { test } from "node:test";
import assert from "node:assert/strict";
import { compareWorldClaim, projectWorldClaimOccurrences, worldResearchSourceUid, worldClaimDisplayKey } from "../src/lib/research/worldFindingClusters.js";
import { readWorldClaimOccurrences } from "../src/lib/research/worldClaimOccurrences2029.js";

const uuid = n => "12345678-1234-4123-8123-"+String(n).padStart(12,"0");
const row = n => ({ id:uuid(n), source_ref:"channel_updates:"+uuid(n+100), kind:"fact", contributor:"מחבר",
  status:"approved", privacy_scope:"public", statement:"אב + ג = 6", value:6, terms:["אב","ג"], engine_detail:{method:"רגיל"} });
const a = row(1), b = row(2);
const view = rows => projectWorldClaimOccurrences(a, rows);

test("v4 strips only exact ingestion ordinals and keeps semantic fragments, digits and operators", () => {
  for (const suffix of ["#a12","#batch001"]) assert.equal(worldResearchSourceUid(a.source_ref+suffix),a.source_ref);
  for (const suffix of ["#interpretation","#update:legacy:abc:2","#batch003:auto-regular","#A12","#a3 "])
    assert.notEqual(worldResearchSourceUid(a.source_ref+suffix),a.source_ref);
  for (const statement of ["אב - ג = 6","אב + ג = 16","אחר","אב × ג = 6"])
    assert.equal(compareWorldClaim(a,{ ...b,statement }).reason,"independent");
  assert.equal(worldClaimDisplayKey({...a,statement:"6 = 6"}),null);
});

test("logical grouping preserves all records and both original statements and is order independent", () => {
  const c={...row(3),source_ref:a.source_ref+"#batch3",statement:"א״ב + ג = 6"};
  const first=view([a,b,c]), second=view([c,b,a]);
  assert.equal(first.canonicalId,second.canonicalId);
  assert.equal(first.occurrences.length,3);
  assert.equal(first.sourceCount,2);
  assert.equal(first.identityCount,2);
  assert.equal(first.occurrences[2].duplicateOf,a.id);
  assert.equal(first.occurrences[2].row.statement,c.statement);
  assert.equal(compareWorldClaim(a,c).reason,"duplicate");
  assert.equal(compareWorldClaim(a,b).reason,"recurrence");
});

test("identity collisions with incompatible claims remain visible but never collapse", () => {
  for (const change of [{status:"candidate"},{kind:"observation"},{terms:["ג"]},{privacy_scope:"private"},
      {engine_verified:true},{value:8},{owner_person_id:uuid(8)},{promoted_node_id:uuid(6)},
      {meta:{ext:{revision:{superseded_by:uuid(2)}}}},{engine_detail:{verification_state:"mismatch"}}]) {
    const x=view([a,{...b,...change,source_ref:a.source_ref}]);
    assert.equal(x.occurrences.length,1);
    assert.equal(x.comparisons[0].sameIdentity,true);
  }
  const method={...b,engine_detail:{method:"מילוי"}};
  assert.equal(compareWorldClaim(a,method).reason,"method");
  assert.equal(compareWorldClaim(a,{...b,statement:"תוספת",parent_id:a.id}).reason,"extension");
  assert.throws(()=>view([{...a,statement:"שינוי"}]),/claim_changed/);
});

function options(rows, sources, fail = false) {
  return {admin:true,signal:new AbortController().signal,
    readSources:async (_,ids)=>sources.filter(s=>ids.includes(s.id)),
    client:{from:table=>{
      assert.equal(table,"research_objects");
      let page=rows, start, end;
      return { select(){return this;},eq(k,v){page=page.filter(r=>r[k]===v);return this;},
        ilike(){return this;},order(){return this;},in(k,ids){page=page.filter(r=>ids.includes(r[k]));return this;},
        range(i,j){start=i;end=j;return this;},async abortSignal(){return {data:page.slice(start,end+1),count:page.length,error:fail};} };
    }}};
}
const source = n=>({id:uuid(n+100),contributor_id:uuid(501),channel:"allowed"});

test("a matching byline cannot admit a missing, excluded, different-owner or private occurrence",async()=>{
  const rows=[a,b,row(3),row(4),row(5),{...row(6),privacy_scope:"private"},{...row(7),contributor:"אחר"}];
  const sources=[source(1),source(2),{...source(3),channel:"or-geula"},{...source(4),contributor_id:uuid(502)},source(6),source(7)];
  const result=await readWorldClaimOccurrences(a,options(rows,sources));
  assert.deepEqual(result.occurrences.map(entry=>entry.row.id),[a.id,b.id]);
  assert.equal(result.comparisons.length,0);
  await assert.rejects(readWorldClaimOccurrences(a,{...options(rows,sources),admin:false}),/unavailable/);
  await assert.rejects(readWorldClaimOccurrences(a,options(rows,sources.slice(1))),/source_unconfirmed/);
  await assert.rejects(readWorldClaimOccurrences(a,options(rows,sources,true)),/read_failed/);
});

test("all pages are read, bounded source batches are re-admitted and parent rows are separate",async()=>{
  const rows=Array.from({length:102},(_,i)=>row(i+1));
  rows[101]={...rows[101],parent_id:a.id,statement:"תוספת"};
  const result=await readWorldClaimOccurrences(a,options(rows,rows.map((_,i)=>source(i+1))));
  assert.equal(result.occurrences.length,101);
  assert.equal(result.comparisons.length,1);
  assert.equal(result.comparisons[0].reason,"extension");
});

test("identical message bodies keep both credits and semantic fragments never disappear", async()=>{
  const src=[{...source(1),credit:"א",text:"נוסח"},{...source(2),credit:"ב",text:"נוסח"}];
  const result=await readWorldClaimOccurrences(a,options([a,b],src));
  assert.equal(result.sourceCount,2);
  assert.equal(result.textCount,1);
  assert.ok(result.occurrences.every(x=>x.repeatedBody));
  assert.deepEqual(result.occurrences.map(x=>x.source.credit),["א","ב"]);
  assert.equal(view([a,{...b,source_ref:a.source_ref+"#interpretation"}]).comparisons.length,1);
});

import { applicableClaimCheck } from "../src/lib/research/worldFindingClusters.js";
test("a repeated operand or a frequency is not a direct gematria claim",()=>{
  const check={expression:"אב",value:3,method:"ragil",matches:false};
  for (const statement of ["אב מופיע 9 פעמים","אב × 3 = 9","אב+אב+אב = 9"]) {
    const item={terms:["אב"],statement};
    assert.equal(applicableClaimCheck(item,check),null);
    assert.ok(applicableClaimCheck(item,{...check,arithmetic:{}}));
  }
  assert.equal(applicableClaimCheck({terms:["אב"],statement:"אב = 4"},check),check);
});
