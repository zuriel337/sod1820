import test from "node:test";
import assert from "node:assert/strict";
import { catalogSubject, cipherSubject, findingSubject, mappedRoot, readPublicCipherTarget, readCipherHistory, readDiscussionRoot,
  readDiscussionRoots, sourceSubject, submitDiscussion } from "../src/lib/community/communityDiscussion2029.js";
import { realityItem } from "../src/lib/community/communityGroupStream2029.js";
import { contributorSourceLocator } from "../src/lib/research/worldContributorSourceLocator.js";

const id = n => "11111111-1111-4111-8111-" + String(n).padStart(12,"0");
const sourceRef = "channel_updates:" + id(1);
const at = "2026-12-01T01:00:00Z";
const group = {sourceKind:"group_message",publicState:"group_source_message_unverified",sourceRef,
  arrivalAt:at,sourceGroup:{key:"gilui-yomi"}};
const finding = {id:id(2),sourceRef,findingRef:"research:"+id(2),humanGateVerified:true,
  publicationState:"approved",findingHref:"/world?finding="+id(2)};
const subject = findingSubject(finding);
const native = {id:id(3),parent_id:null,status:"approved",deleted_at:null,thread_hidden_at:null,
  origin:"community_2029",body:"הודעה",created_at:at,target_type:"research_object",target_id:id(2)};
const fixture = (rows, library=[], context=[]) => {
  const query = data => new Proxy({data,error:null}, {get(value,key) {
    if (key === "then") return undefined;
    return key in value ? value[key] : () => query(data);
  }});
  return {from:name=>query(name==="els_records" ? library : rows),rpc:()=>query(context)};
};

test("one exact public occurrence across group and writer, no inheritance through credit or paired media",()=>{
  const catalog = {sourceRef,publicationState:"live",linkedSourceRefs:["channel_updates:"+id(5)],
    href:contributorSourceLocator(sourceRef,{slug:"example"}).href};
  assert.equal(catalogSubject(catalog).id,sourceSubject(group).id);
  assert.equal(catalogSubject(catalog).type,"channel_update");
  for (const change of [{publicationState:"held"},{sourceRef:"channel_updates:"+id(5)},{href:"/world?view=sources"},
    {href:"/world?sourceRef="+sourceRef+"&sourceRef="+sourceRef},{sourceRef:sourceRef+"#unit"}]) {
    assert.equal(catalogSubject({...catalog,...change}),null);
  }
  assert.equal(sourceSubject({...group,publicState:"private"}),null);
  assert.equal(sourceSubject({...group,sourceGroup:{key:"torat-haremez"},creatorSlug:"unreviewed"}).id,id(1)); // every group message is community material (ZURIEL 23.12.2026)
  assert.equal(sourceSubject({...group,sourceGroup:{key:"unknown-group"}}),null);
  const channel=realityItem({id:id(1),status:"live",group_source_intake_public:false,page_only:false,channel:"reality-code",text:"דוגמה",created_at:at});
  assert.equal(sourceSubject(channel).id,id(1));
  assert.equal(sourceSubject({...channel,expiresAt:at}),null);
});

test("approved World finding survives transition to Remez and never borrows source identity",()=>{
  assert.deepEqual(subject,{type:"research_object",id:id(2)});
  assert.deepEqual(subject,findingSubject({...finding,findingHref:null,href:finding.findingHref,title:"translated"}));
  assert.notEqual(subject.type,sourceSubject(group).type);
  for(const patch of [{humanGateVerified:false},{humanGateVerified:"true"},{publicationState:"candidate"},
    {sourceRef:null},{findingRef:null},{findingHref:"/world?finding="+id(4)}]) assert.equal(findingSubject({...finding,...patch}),null);
});

test("mapping requires exact publisher proof, one root and a matching community URL",async()=>{
  const target=sourceSubject(group);
  const map={sourceKind:"community_thread",sourceGroup:{key:"gilui-yomi"},publicState:"published_community_thread",
    sourceRefs:[sourceRef],id:"community:"+id(3),href:"/community/chat?thread="+id(3)};
  assert.equal(mappedRoot(target,[map]),id(3));
  assert.equal(mappedRoot(subject,[map]),null);
  assert.equal(mappedRoot(target,[{...map,sourceRefs:[sourceRef+"#fragment"]}]),null);
  assert.throws(()=>mappedRoot(target,[map,map]));
  assert.throws(()=>mappedRoot(target,[{...map,href:"/community/chat?thread="+id(5)}]));
  await assert.rejects(submitDiscussion({...target,root:id(3)},{text:"duplicate"},fixture([])),/reply only/);
});

test("only distinct approved native roots for this exact target reach the community reader",async()=>{
  const rows=[native,native,...[{origin:"els"},{parent_id:id(9)},{status:"held"},{deleted_at:at},
    {thread_hidden_at:at},{target_type:"channel_update"},{target_id:id(4)}].map((patch,n)=>({...native,id:id(10+n),...patch}))];
  assert.deepEqual(await readDiscussionRoots(subject,fixture(rows)),{ids:[id(3)],more:false});
  await assert.rejects(readDiscussionRoot(id(3),fixture([],[],[{...native,is_deleted:true}])),/unavailable/);
  await assert.rejects(submitDiscussion(subject,{text:"already exists"},fixture(rows)),/already started/);
});

test("revalidate the parent and target at submit, reject moves, loops and tombstones before writing",async()=>{
  const parent={...native,id:id(4),parent_id:id(3)};
  const reply={parent,root:id(3),text:"תגובה"};
  for (const context of [[],[native,{...parent,parent_id:id(9)}],[native,{...parent,is_deleted:true}]]) {
    await assert.rejects(submitDiscussion(subject,reply,fixture([native],[],context)),/thread changed|reply unavailable/);
  }
  await assert.rejects(submitDiscussion(subject,reply,fixture([{...native,target_id:id(6)}],[],[native,parent])),/wrong subject/);
  await assert.rejects(submitDiscussion(subject,{text:"  "},fixture([])),/invalid message/);
});

test("cipher history admits a verified unique slug, deduplicates IDs and rejects hidden or orphaned replies",async()=>{
  const record={id:id(5),slug:"sample"}, cipher=cipherSubject(record.id,record.slug);
  const root={...native,origin:"els",target_type:"els",target_id:record.slug};
  const child={...root,id:id(4),parent_id:root.id};
  const saved={...root,id:id(6),target_id:record.id};
  const cycle={...root,id:id(7),parent_id:id(7)};
  const read=async(library,rows=[root,child,child,saved,cycle])=>
    (await readCipherHistory(cipher,fixture(rows,library))).map(r=>r.id);
  assert.deepEqual(await read([record]),[root,child,saved].map(r=>"c:"+r.id));
  for (const library of [[],[record,record],[{...record,id:id(8)}]]) assert.deepEqual(await read(library),["c:"+saved.id]);
  assert.deepEqual(await read([record],[{...root,thread_hidden_at:at},child]),[]);
  assert.deepEqual(await read([record],[{...root,origin:"forum"},child]),[]);
});

test("cipher navigation rechecks the library instead of trusting router state or admitting author-only tiers",async()=>{
  const row={id:id(4),slug:"sample",status:"published",visibility:"public",title:"צופן לדוגמה"};
  const read=rows=>readPublicCipherTarget(row.id,row.slug,{readRows:async()=>rows});
  assert.equal((await read([row])).id,row.id);
  for (const rows of [[],[row,row],[{...row,id:id(9)}],[{...row,visibility:"private"}],
      [{...row,status:"pending",self_published:true}],[{...row,slug:"other"}]]) assert.equal(await read(rows),null);
});

test("like on a message without comments: invisible technical anchor through the existing toggle, missing function writes nothing", async () => {
  const {ensureLikeAnchor,likeFirstMessage}=await import("../src/lib/community/communityDiscussion2029.js");
  const calls=[]; const anchor="22222222-2222-4222-8222-222222222222";
  const ok=(anchored=true)=>({rpc:async (n,a)=>{calls.push([n,a]);return n==="community_like_anchor_v1"?{data:{id:anchor,anchor:anchored}}:{data:{community_likes:1}};}});
  assert.deepEqual(await ensureLikeAnchor({type:"inbound_email",id:"12"},ok()),{id:anchor,anchor:true});
  assert.deepEqual(await ensureLikeAnchor({type:"inbound_email",id:"12"},ok(false)),{id:anchor,anchor:false});
  assert.deepEqual(calls[0],["community_like_anchor_v1",{p_target_type:"inbound_email",p_target_id:"12"}]);
  assert.deepEqual(await ensureLikeAnchor({type:"inbound_email",id:"12"},{rpc:async()=>({data:null,error:{code:"PGRST202"}})}),{missing:true});
  await assert.rejects(()=>ensureLikeAnchor({type:"inbound_email",id:"12"},{rpc:async()=>({data:"not-a-uuid"})}));
  await assert.rejects(()=>ensureLikeAnchor({type:"inbound_email",id:"12"},{rpc:async()=>({data:{id:"x",anchor:true}})}));
  await assert.rejects(()=>ensureLikeAnchor({type:"inbound_email",id:"12"},{rpc:async()=>({data:null,error:{code:"42501"}})}));
  await assert.rejects(()=>ensureLikeAnchor({type:"els",id:"12"},ok()),/unknown subject/);
  await assert.rejects(()=>ensureLikeAnchor({type:"channel_update",id:"11111111-1111-4111-8111-111111111111",root:anchor},ok()),/unknown subject/);
  // A single click: create/find the holder, then exactly one named-like "on" through the existing toggle on the SAME row.
  calls.length=0;
  assert.deepEqual(await likeFirstMessage({type:"inbound_email",id:"12"},ok()),{id:anchor,anchor:true});
  assert.deepEqual(calls.map(c=>c[0]),["community_like_anchor_v1","toggle_contribution_reaction"]);
  assert.deepEqual(calls[1][1],{p_id:anchor,p_emoji:"👍",p_visitor:"community-registered-like:on"});
  // A real root already exists: the like goes to that root (anchor:false), no second row is made.
  calls.length=0;
  assert.equal((await likeFirstMessage({type:"inbound_email",id:"12"},ok(false))).anchor,false);
  assert.equal(calls[1][1].p_id,anchor);
  // Missing server function: nothing is toggled. A failed toggle is an error, never reported as a saved like.
  calls.length=0;
  assert.deepEqual(await likeFirstMessage({type:"inbound_email",id:"12"},{rpc:async(n)=>{calls.push(n);return {data:null,error:{code:"PGRST202"}};}}),{missing:true});
  assert.deepEqual(calls,["community_like_anchor_v1"]);
  await assert.rejects(()=>likeFirstMessage({type:"inbound_email",id:"12"},{rpc:async(n)=>n==="community_like_anchor_v1"?{data:{id:anchor,anchor:true}}:{data:null,error:{code:"42501"}}}));
  await assert.rejects(()=>likeFirstMessage({type:"inbound_email",id:"12"},{rpc:async()=>({data:null,error:{message:"community_account_required"}})}),/community_account_required|\[object Object\]|undefined/);
});

test("the technical anchor is never a message, never a deleted message, and merges into the first real root", async () => {
  const {readDiscussionRoots,readDiscussionAnchor,mergeLikeAnchor}=await import("../src/lib/community/communityDiscussion2029.js");
  const mail={type:"inbound_email",id:"12"};
  const mine=extra=>({id:id(7),parent_id:null,status:"approved",deleted_at:null,thread_hidden_at:null,origin:"community_2029",
    target_type:"inbound_email",target_id:"12",research_state:"like_anchor",reactions:{community_likes:2},...extra});
  // Roots: the anchor is excluded even if a server filter were missing; a real root with the same target stays.
  const real=mine({id:id(8),research_state:"idea",body:"תגובה"});
  assert.deepEqual((await readDiscussionRoots(mail,fixture([mine(),real]))).ids,[id(8)]);
  assert.deepEqual((await readDiscussionRoots(mail,fixture([mine()]))).ids,[]);
  // The query itself asks the database to leave anchors out.
  const seen=[]; const spy=new Proxy({data:[],error:null},{get(v,k){ if(k==="then")return undefined; return k in v?v[k]:(...a)=>{seen.push([k,...a]);return spy;};}});
  await readDiscussionRoots(mail,{from:()=>spy});
  assert.ok(seen.some(c=>c[0]==="neq"&&c[1]==="research_state"&&c[2]==="like_anchor"));
  // The anchor reader returns only the exact live approved holder: id and reactions, nothing else (no body, no author).
  assert.deepEqual(await readDiscussionAnchor(mail,fixture([mine()])),{id:id(7),reactions:{community_likes:2}});
  for (const patch of [{research_state:"idea"},{deleted_at:"2026-12-19T00:00:00Z"},{thread_hidden_at:"2026-12-19T00:00:00Z"},
      {status:"pending"},{parent_id:id(9)},{target_id:"13"},{target_type:"channel_update"},{origin:"openweb"}])
    assert.equal(await readDiscussionAnchor(mail,fixture([mine(patch)])),null,JSON.stringify(patch));
  assert.equal(await readDiscussionAnchor(mail,{from:()=>({select:()=>{throw Error("x")}})}).catch(()=>"threw"),"threw");
  assert.equal(await readDiscussionAnchor({...mail,root:id(3)},fixture([mine()])),null);
  // A comment can never be threaded under the holder.
  const target={type:"inbound_email",id:"12"};
  await assert.rejects(submitDiscussion(target,{text:"x",parent:{id:id(9),isDeleted:false},root:id(7)},{...fixture([mine()]),rpc:async()=>({data:[id(7),id(9)],error:null})}));
  // Merge: the existing server function with the exact target; a failure or a missing function is quiet and reports false.
  const calls=[];
  assert.equal(await mergeLikeAnchor(mail,{rpc:async(n,a)=>{calls.push([n,a]);return {data:true,error:null};}}),true);
  assert.deepEqual(calls,[["community_anchor_merge_v1",{p_target_type:"inbound_email",p_target_id:"12"}]]);
  assert.equal(await mergeLikeAnchor(mail,{rpc:async()=>({data:false,error:null})}),false);
  assert.equal(await mergeLikeAnchor(mail,{rpc:async()=>({data:null,error:{code:"PGRST202"}})}),false);
  assert.equal(await mergeLikeAnchor(mail,{rpc:async()=>{throw Error("network")}}),false);
  assert.equal(await mergeLikeAnchor({...mail,root:id(3)},{rpc:async()=>{throw Error("not called")}}),false);
});
