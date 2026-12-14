import test from "node:test";
import assert from "node:assert/strict";
import { projectTopicCardContent } from "../src/lib/research/topicConvergence.js";
import { lensKind, readLensPage, readStudyLenses, studyLenses, topicLens, witnessed } from "../src/lib/research/worldSemanticLenses2029.js";

const id = "11111111-1111-4111-8111-111111111111";
const source = {id,text:"הביטוי ״כֶּתֶר״ במקור"};
const row = {id,source_ref:"channel_updates:"+id+"#a2",terms:["כתר"],relates:["חכמה"],value:620};
const card = {id,slug:"test",title:"בדיקה",status:"approved",numbers:[620],search_terms:["מבחן"]};
const station = {id:"1c4f3c3b-e63a-44cd-a04c-6295f1e83450",label:"כתר",type:"entity",is_active:true};
const make = (f,c=card) => topicLens(c,projectTopicCardContent(f));
const lens = make({phrases:["כתר","חכמה","כתר"]});
const links = (r=row,s=source,c=lens,n=station) => studyLenses(r,s,[c],[n]);

test("one finding, separate topic and node, independent text witnesses per operand",()=>{
  const snapshot = JSON.stringify(row);
  const result = links();
  assert.deepEqual(result.map(r=>r.kind),["topic","station"]);
  assert.equal(result[0].matches[0].line,source.text);
  assert.deepEqual(result[0].matches.map(({term,inSource})=>({term,inSource})),[{term:"כתר",inSource:true},{term:"חכמה",inSource:false}]);
  assert.equal(result[1].href,"/world?focus=context&node="+station.id);
  assert.equal(JSON.stringify(row),snapshot);
});
test("number alone, search aliases, hints and unreviewed candidates are not joins",()=>{
  const t = make({hint:"כתר",candidates:["כתר"],phrases:["620"]});
  assert.deepEqual(links({...row,terms:["מבחן"]},source,t),[]);
  assert.equal(make({}, {...card,status:"pending"}),null);
  assert.equal(topicLens(card,{flags:{doNotPublish:true}}),null);
});
test("do not join same-label entities, inactive nodes or wrong types",()=>{
  for (const bad of [{id},{is_active:false},{type:"number"}]) assert.deepEqual(links(row,source,null,{...station,...bad}),[]);
});
test("source boundaries and original spelling survive",()=>{
  assert.equal(witnessed("שנאת חינם","שנאת חנם"),false);
  assert.equal(witnessed("בכתר","כתר"),false);
  assert.equal(witnessed("786","786"),false);
  assert.equal(witnessed("כֶּתֶר","כתר"),true);
  for(const s of [null,{...source,id:station.id},{...source,channel:"or-geula"}])
    assert.equal(links(row,s)[0].matches[0].inSource,false);
});
test("never infer from an unavailable research record",()=>{
  for(const r of [{source:"openweb_legacy"},{id:null},{meta:{ext:{personal_scope:{scope:"person_only"}}}},{meta:{ext:{revision:{superseded_by:id}}}}])
    assert.deepEqual(links({...row,...r}),[]);
});
test("post citation respects exact primary key, preserves fragments, never matches prefixes",()=>{
  const t = make({posts:[{id:7,title:"מקור",slug:"source"}]});
  const post = source_ref=>links({id,source_ref},null,t);
  assert.equal(post("posts:7#part")[0].kind,"post");
  assert.deepEqual(post("posts:71"),[]);
  assert.deepEqual(post("posts:7 annotation"),[]);
});
test("only the five resolved catalog anchors",()=>{
  const item={id,href:"/world"};
  for (const kind of ["number","topic","contributor"]) assert.equal(lensKind(kind,item),kind);
  assert.equal(lensKind("post",{...item,id:7}),"post");
  assert.equal(lensKind("entity",{...item,id:station.id}),"station");
  assert.equal(lensKind("entity",item),null);
  assert.equal(lensKind("number",{id}),null);
  assert.equal(lensKind("post",{...item,id:"7,or"}),null);
});
test("deny before any query unless explicitly in admin mode",async()=>{
  for(const admin of [false,undefined,1,"true"]){
    await assert.rejects(readLensPage("topic",{id,href:"/"},{admin}),/denied/);
    await assert.rejects(readStudyLenses(row,source,{admin}),/denied/);
  }
});

test("additional co-mentions belong to the message, never to the finding",()=>{
  const [view] = links({...row,relates:[]},{...source,text:"כתר וגם חכמה"});
  assert.deepEqual(view.accompanying,["חכמה"]);
  assert.equal(view.matches.length,1);
  assert.deepEqual(links(row,{id,text:"כתר".repeat(200)})[0].matches[0].line,null);
});
