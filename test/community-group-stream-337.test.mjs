import test from "node:test";
import assert from "node:assert/strict";

import {worldChannelOccurrenceHref} from "../src/lib/research/worldContributorSourceLocator.js";
import {REALITY, realityItem, sourceReturnHref, readCommunityOccurrence, loadStreamPage, streamWindow, GROUP_REVIEW_ENTRY,groupReviewLocation,groupRowEligible,groupCursor,groupFocus,selectGroupRows} from "../src/lib/community/communityGroupStream2029.js";
import {communityStreamHref} from "../src/lib/community/communityStreamLocation2029.js";
import {groupRowToWorldUpdate} from "../src/lib/research/worldGroupSource.js";
const id="00000000-0000-4000-8000-000000000001";
const next="00000000-0000-4000-8000-000000000002";
const at="2026-11-24T18:52:39.000Z";
const row=(fields={})=>groupRowToWorldUpdate({id,body:"מספר 776",created_at:at,group_channel:"torat-haremez",
  contributor_slug:"shimon-haimov",contributor_name:"כותב לדוגמה",group_proof:true,proof_basis:"verified_phone_unique",...fields});

test("Community uses public projections only; every writer and date of a public source group belongs to it",()=>{
  assert.equal(groupRowEligible(row()),true);
  for (const invalid of [null,row({group_proof:false}),row({proof_basis:"unknown"}),row({group_channel:"reality-code"}),row({group_channel:null}),
    row({media_kind:"image",media_url:"https://example.org/private"}),{...row(),publicState:"private"}]) assert.equal(groupRowEligible(invalid),false);
  assert.equal(groupRowEligible(row({created_at:"2026-11-24T18:52:38Z"})),true);
  assert.equal(groupRowEligible(row({contributor_slug:"tzvi-opoc"})),true);
  assert.equal(groupRowEligible(row({group_channel:"gilui-yomi",contributor_slug:"yaniv-levi"})),true);
  assert.equal(groupRowEligible(row({group_channel:"ki-la-hamelucha-gematria",contributor_slug:"tzvi-opoc"})),true);
});

test("same words do not collapse distinct sources, pagination overlap never duplicates messages",()=>{
  const a=row(), b=row({id:next,created_at:"2026-12-01T01:00:00Z",group_channel:"gilui-yomi"});
  assert.deepEqual(selectGroupRows([a,b,a]),[b,a]);
  assert.deepEqual(selectGroupRows([a,b],"","776",true),[a,b]);
  assert.deepEqual(selectGroupRows([b,a],"torat-haremez","כותב"),[a]);
  assert.deepEqual(selectGroupRows([b,a],"","חסר"),[]);
  assert.deepEqual(selectGroupRows([row({id:next}),a]).map(x=>x.sourceRef),[a.sourceRef,"channel_updates:"+next]);
});

test("the strict timestamp cursor repeats a boundary and stops on a saturated tie",()=>{
  const page=Array(40).fill({created_at:at});
  const cursor=groupCursor(page,null);
  assert.equal(Date.parse(cursor),Date.parse(at)+1);
  assert.equal(groupCursor(page,cursor),"blocked");
  assert.equal(groupCursor(page.slice(1),cursor),null);
});

test("existing public Now and World locators are unchanged outside the isolated preview",()=>{
  const sourceRef="channel_updates:"+id;
  assert.match(worldChannelOccurrenceHref(sourceRef,{at,via:"now"}),/^\/world\?/);
  assert.deepEqual(groupFocus("#groups/"+id+"/"+Date.parse(at)),{sourceRef,at});
  for (const bad of ["#groups","#groups/bad/123","#groups/"+id+"/0","#groups/"+id+"/1234567890123/extra"]) assert.equal(groupFocus(bad),null);
});

test("the preview selection survives a fragment-free SSO round trip",()=>{
  const url=new URL("/community/chat"+GROUP_REVIEW_ENTRY,"https://example.org");
  const returned=new URL(url.pathname+url.search,url.origin);
  assert.equal(groupReviewLocation(url).groups,true);
  assert.equal(groupReviewLocation(returned).groups,true);
  assert.equal(groupReviewLocation(returned).restoreHash,true);
  assert.equal(groupReviewLocation({search:"?review=groups",hash:"#groups"}).restoreHash,false);
  for (const hash of ["#groups","#groups/"+id+"/"+Date.parse(at)]) {
    assert.equal(groupReviewLocation({hash,search:""}).groups,true);
    assert.equal(groupReviewLocation({hash,search:"?utm_source=mobile"}).groups,true);
  }
});

test("chat, archive and author destinations win over preview state",()=>{
  for (const key of ["q","sort","reply","thread","claim","member","memberCard","path","returnTo","unknown","review"]) {
    assert.equal(groupReviewLocation({search:"?review=groups&"+key+"=x",hash:"#groups"}).groups,false,key);
  }
  assert.equal(groupReviewLocation({search:"?review=groups",hash:"#legacy-chat"}).groups,false);
  assert.equal(groupReviewLocation({search:"?thread=x",hash:""}).showTabs,false);
  for (const search of ["","?sort=liked","?q=123","?utm_source=mobile","?__vercel_toolbar=1"]) {
    const route=groupReviewLocation({search,hash:""});
    assert.equal(route.groups,false);
    assert.equal(route.showTabs,true);
  }
});

const channelRow = (changes={})=>({
  id,channel:REALITY,created_at:at,text:"מספר 776",credit:"קרדיט מקורי",
  status:"live",page_only:false,group_source_intake_public:false,expires_at:null,...changes
});

test("Reality Code is a published source with its existing credit, never an inferred group identity or finding",()=>{
  const item=realityItem(channelRow({text:"776 example@test.org 0501234567",credit:"כותב example@test.org"}));
  assert.equal(item.sourceKind,"channel_update");
  assert.equal(item.sourceRef,"channel_updates:"+id);
  assert.equal(item.researchCount,0);
  assert.equal(item.creatorHref,undefined);
  assert.equal(item.sourceGroup,undefined);
  assert.equal(groupRowEligible(item),false);
  assert.doesNotMatch(JSON.stringify(item),/@|0501234567/);
  assert.equal(realityItem(channelRow({credit:null})).creator,"קוד המציאות");
  assert.equal(realityItem(channelRow({text:"",image_url:"https://invalid.example/x.png"})),null);
  const media=realityItem(channelRow({text:"",image_url:"https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/337/original.mp4"}));
  assert.equal(media.media.kind,"video");
  assert.equal(selectGroupRows([media],REALITY,"מקורי").length,1);
  assert.equal(selectGroupRows([item,item,row()],"" ).length,1);
  assert.equal(selectGroupRows([item],REALITY,"776").length,1);
  assert.equal(selectGroupRows([item],"torat-haremez").length,0);
});

test("channel admission rejects held, private, expired, missing and other sources",()=>{
  for(const changes of [{status:"private"},{status:"held"},{held_at:at},{privacy_scope:"private"},{page_only:true},
    {page_only:null},{channel:"gilui-yomi"},{channel:"or-geula"},{channel:"unknown"},{id:"broken"},
    {group_source_intake_public:true},{group_source_intake_public:null},{created_at:"bad"},{expires_at:at},{expires_at:"bad"}]) {
    assert.equal(realityItem(channelRow(changes), Date.parse(at)),null,JSON.stringify(changes));
  }
  const expired=realityItem(channelRow({expires_at:at}),Date.parse(at)-1);
  assert.equal(selectGroupRows([expired]).length,0);
});

// No other relation, full Now feed, product action or publication call is available here.
function reader(pages, groups=[], mail=[]) {
  const calls=[];
  return {calls, rpc:async (name,args)=>{
    if (name==="community_mail_arrivals_v1") { calls.mailArgs=[...(calls.mailArgs||[]),args]; return {data:mail.shift() || []}; }
    // Until the community reader is applied in the database, PostgREST answers PGRST202 and the World reader serves alone.
    if (name==="community_group_source_arrivals_v1") return {error:{code:"PGRST202"},status:404};
    assert.equal(name,"world_group_source_arrivals_v2");
    return {data:groups.shift() || []};
  },from(table) {
    if (table === "world_contributor_research_v1" || table === "research_objects") {
      return {select(){return this},eq(){return this},in(){return this},or(){return this},
        order(){return this},limit(){return {data:[]}}};
    }
    assert.equal(table,"channel_updates");
    const args=[];
    calls.push(args);
    return {
      select(fields){assert.doesNotMatch(fields,/ext_msg|sender|phone|chat_id/);return this},
      eq(...a){args.push(a);return this},or(a){args.push(a);return this},
      order(key,opts){args.push([key,opts.ascending]);return this},
      limit(n){args.push(n);const data=pages.shift();return data===null?{error:Error("offline")}:{data}}
    };
  }};
}

test("channel keyset crosses a full timestamp tie and keeps exact database precision",async()=>{
  const same="2026-11-25T00:00:00.123456+00:00";
  const batch=Array.from({length:41},(_,i)=>channelRow({id:id.slice(0,-3)+String(i+1).padStart(3,"0"),created_at:same}));
  const client=reader([batch.slice(0,40),batch.slice(40)]);
  let page=await loadStreamPage(client,{});
  assert.equal(streamWindow(page,REALITY).rows.length,40);
  page=await loadStreamPage(client,page);
  const view=streamWindow(page);
  assert.equal(view.rows.length,41);
  assert.deepEqual(view.more,[]);
  assert.equal(client.calls[1].includes("created_at.lt."+same+",and(created_at.eq."+same+",id.gt."+batch[39].id+")"),true);
  assert.deepEqual(client.calls[0].slice(-3),[["created_at",false],["id",true],40]);
  assert.ok(client.calls[0].some(a=>a[0]==="channel" && a[1]===REALITY));
});

test("combined stream holds the older tail until the other reader crosses its boundary",async()=>{
  const earlier=channelRow({id:next});
  const later=channelRow({created_at:"2026-12-11T06:00:00Z"});
  const raw=Array.from({length:40},(_,i)=>({id:id.slice(0,-3)+String(100+i),
    group_proof:true,proof_basis:"verified_phone_unique",group_channel:"torat-haremez",
    contributor_slug:"shimon-haimov",body:"776",created_at:new Date(Date.parse("2026-12-09T12:00Z")-i*1000).toISOString()}));
  const client=reader([[later,earlier]],[raw,[raw.at(-1)]]);
  let page=await loadStreamPage(client,{});
  const prefix=selectGroupRows(streamWindow(page).rows);
  assert.equal(prefix.length,40);
  assert.equal(prefix[0].sourceRef,"channel_updates:"+id);
  page=await loadStreamPage(client,page);
  const all=selectGroupRows(streamWindow(page).rows);
  assert.deepEqual(all.slice(0,prefix.length),prefix);
  assert.equal(all.length,42);
  assert.equal(client.calls.length,1);
});

test("failed channel read is retriable, and an empty read adds no fabricated rows",async()=>{
  const client=reader([null,[]]);
  const failed=await loadStreamPage(client,{});
  assert.equal(streamWindow(failed).failed,true);
  assert.deepEqual(streamWindow(failed).more,["channel"]);
  const page=await loadStreamPage(client,failed);
  assert.deepEqual(streamWindow(page),{rows:[],more:[],blocked:false,failed:false});
});

test("World return verifies channel, UUID and time, including after losing a fragment",async()=>{
  const item=realityItem(channelRow());
  const u=new URL(sourceReturnHref(item),"https://example.org");
  const focused=groupFocus(u.hash);
  assert.equal(focused.channel,REALITY);
  assert.equal(groupReviewLocation({search:u.search,hash:""}).streamHash,u.hash);
  assert.equal(groupReviewLocation({search:u.search,hash:"#groups"}).groups,false);
  assert.equal(groupReviewLocation({search:u.search+"&thread="+id,hash:u.hash}).groups,false);
  for(const changes of [{id:next},{created_at:"2026-11-24T18:52:40Z"},{page_only:true},{channel:"sod-hachashmal"}]){
    assert.equal(await readCommunityOccurrence(reader([[channelRow(changes)]]),focused),null);
  }
  assert.deepEqual(await readCommunityOccurrence(reader([[channelRow()]]),focused),item);
  const group=reader([[channelRow()]]);
  assert.equal(await readCommunityOccurrence(group,groupFocus("#groups/"+id+"/"+Date.parse(at))),null);
  assert.equal(group.calls.length,0);
});

test("a source and the World's admitted finding retain their own identity and link in one timeline", async () => {
  const source = row();
  const finding = {
    id:next, created_at:"2026-11-28T12:00:00Z", kind:"observation", statement:"ממצא ציבורי",
    source:"wa_channel", source_ref:source.sourceRef, contributor:"צבי", status:"approved",
    privacy_scope:"public", meta:{ext:{presentation:{statement_role:"research_statement"}}}
  };
  const publicReader = (change = {}, status = "live") => ({
    from(table) {
      const data = table === "world_contributor_research_v1" ? [{...finding,...change}]
        : table === "channel_updates" ? [{id, status, channel:"torat-haremez"}] : [];
      return {data, select(){return this},eq(){return this},in(){return this},or(){return this},
        order(){return this},limit(){return this}};
    },
  });
  const page = await loadStreamPage(publicReader(),{}, "research");
  const [research] = page.research.rows;
  assert.equal(research.href, "/world?finding=" + next);
  assert.equal(research.sourceRef,source.sourceRef);
  assert.ok(research.findingRef);
  assert.equal(research.creator,"צבי");
  assert.equal(research.creatorHref,undefined);
  assert.deepEqual(selectGroupRows([source,research,source,research]),[research,source]);
  assert.deepEqual(selectGroupRows([research,source],"research","צבי"),[research]);
  assert.deepEqual(selectGroupRows([research,source],"torat-haremez"),[source]);
  for (const client of [publicReader({privacy_scope:"private"}),publicReader({status:"candidate"}),
    publicReader({status:"held"}),publicReader({},"held"),publicReader({statement:"bad@example.org"})]) {
    const part = await loadStreamPage(client,{},"research");
    assert.deepEqual(part.research.rows,[]);
    assert.equal(part.research.failed,undefined);
  }
});

test("one chronological prefix respects the World cursor and keeps a failed reader retryable", () => {
  const item = realityItem(channelRow());
  const page = {groups:{rows:[]}, channel:{rows:[item]}, mail:{rows:[]}, research:{rows:[],cursor:{createdAt:at}}};
  assert.deepEqual(streamWindow(page).rows,[]);
  assert.deepEqual(streamWindow(page).more,["research"]);
  assert.deepEqual(streamWindow(page,REALITY).rows,[item]);
  assert.deepEqual(streamWindow({...page,research:{failed:true}}).more,["research"]);
  assert.deepEqual(streamWindow({...page,research:{rows:[]}}).rows,[item]);
  assert.equal(groupFocus("#groups/"+id+":bad/"+Date.parse(at)),null);
});

// Approved writers' mail joins the same stream (owner, 19.12): same keyset, same filters, parents shown from loaded rows.
const mailRow=(id,o={})=>({id,subject:"נושא",body:"גוף ההודעה",created_at:"2026-12-10T10:00:00.000000Z",contributor_slug:"zion-siboni",contributor_name:"ציון סיבוני",category:"gilui-yomi",parent_id:null,thread_key:"a".repeat(32),proof_basis:"verified_webhook",forwarded_by_name:null,...o});
test("mail rows join the one stream, keep their category, and thank-you replies are shown with their parent", async () => {
  const {mailRowEligible,loadStreamPage,streamWindow,selectGroupRows}=await import("../src/lib/community/communityGroupStream2029.js");
  const client=reader([[]],[[]],[[mailRow(2,{body:"תודה!",parent_id:1,created_at:"2026-12-10T11:00:00.000000Z"}),mailRow(1,{category:null,contributor_slug:"lior-shitrit",contributor_name:"ליאור שטרית"})]]);
  const page=await loadStreamPage(client,{});
  const rows=selectGroupRows(streamWindow(page).rows);
  assert.deepEqual(rows.map(r=>r.sourceRef),["inbound_emails:2","inbound_emails:1"]);
  assert.ok(rows.every(mailRowEligible));
  assert.equal(rows[0].parentRef,"inbound_emails:1");
  assert.equal(rows[0].fullText,"תודה!","a short reply is never filtered by value");
  assert.equal(selectGroupRows(rows,"gilui-yomi").length,1,"the internal category filter");
  assert.equal(selectGroupRows(rows,"mail").length,1,"uncategorised mail has its own source filter");
  assert.deepEqual(client.calls.mailArgs,[{p_limit:40,p_before:null}]);
});
test("a missing mail reader (before the SQL is applied) is an empty source, any other failure stays retriable", async () => {
  const {loadStreamPage,streamWindow}=await import("../src/lib/community/communityGroupStream2029.js");
  const missing={...reader([[]],[[]]),rpc:async name=>name==="community_mail_arrivals_v1"?{data:null,error:{code:"PGRST202"}}:{data:[]}};
  const ok=await loadStreamPage(missing,{});
  assert.equal(ok.mail.failed,undefined);
  const broken={...reader([[]],[[]]),rpc:async name=>name==="community_mail_arrivals_v1"?{data:null,error:{code:"500"}}:{data:[]}};
  const bad=await loadStreamPage(broken,{});
  assert.equal(bad.mail.failed,true);
  assert.equal(streamWindow(bad).failed,true);
});
test("a mail row cannot be forged into the stream and opens a discussion only through its numeric mail id", async () => {
  const {mailRowEligible}=await import("../src/lib/community/communityGroupStream2029.js");
  const {sourceSubject}=await import("../src/lib/community/communityDiscussion2029.js");
  const good={sourceKind:"mail_message",publicState:"community_mail_proven",sourceRef:"inbound_emails:12",fullText:"x",creator:"c",arrivalAt:"2026-12-10T10:00:00Z"};
  assert.deepEqual(sourceSubject(good),{type:"inbound_email",id:"12"});
  for (const bad of [{...good,publicState:"group_source_message_unverified"},{...good,sourceRef:"inbound_emails:x"},{...good,sourceRef:"channel_updates:12"},{...good,fullText:""},{...good,arrivalAt:"no"}]) {
    assert.equal(mailRowEligible(bad),false); assert.equal(sourceSubject(bad),null);
  }
});

test("reply context is a pure view-model: parent excerpt when loaded, thread fact otherwise, nothing for non-mail", async () => {
  const {replyContext}=await import("../src/lib/community/communityGroupStream2029.js");
  const parent={sourceRef:"inbound_emails:1",sourceKind:"mail_message",creator:"ציון",fullText:"x".repeat(200)};
  const reply={sourceKind:"mail_message",parentRef:"inbound_emails:1"};
  assert.deepEqual(replyContext(reply,new Map([[parent.sourceRef,parent]])),{parentRef:"inbound_emails:1",creator:"ציון",excerpt:"x".repeat(90)});
  assert.deepEqual(replyContext(reply,new Map()),{parentRef:"inbound_emails:1",creator:null,excerpt:null});
  assert.equal(replyContext({sourceKind:"group_message"},new Map()),null);
  assert.equal(replyContext({sourceKind:"mail_message"},new Map()),null);
});

test("every proven group message enters the community stream, unverified writers without a name; World and Now do not",async()=>{
  const row={id,group_proof:true,proof_basis:"unverified",group_channel:"torat-haremez",contributor_slug:null,contributor_name:null,
    body:"787",created_at:"2026-12-22T19:48:52+00:00",world_feed:false};
  assert.equal(groupRowToWorldUpdate(row),null);
  assert.equal(groupRowToWorldUpdate({...row,world_feed:true},{community:true}),null);
  assert.equal(groupRowToWorldUpdate({...row,group_proof:false},{community:true}),null);
  assert.equal(groupRowToWorldUpdate({...row,proof_basis:"guessed"},{community:true}),null);
  const item=groupRowToWorldUpdate(row,{community:true});
  assert.equal(groupRowEligible(item),true);
  assert.equal(item.creatorHref,null);
  assert.equal(item.creator,"כותב בקבוצה · זהות לא מאומתת");
  const calls=[];
  const client={rpc:async name=>{calls.push(name);return name==="community_group_source_arrivals_v1" ? {data:[row]} : {data:[]};},
    from(){return {select(){return this},eq(){return this},in(){return this},or(){return this},order(){return this},limit(){return {data:[]}}};}};
  const page=await loadStreamPage(client,{});
  assert.deepEqual(page.groups.rows.map(r=>r.sourceRef),["channel_updates:"+id]);
  assert.equal(calls.includes("world_group_source_arrivals_v2"),false);
});

test("a Now row opens in the community only when the stream holds it",()=>{
  const at="2026-12-22T19:48:52.000Z", stamp=Date.parse(at), base={sourceRef:"channel_updates:"+id,arrivalAt:at};
  assert.equal(communityStreamHref({...base,sourceKind:"channel_update",channel:REALITY}),"/community/chat#groups/reality-code/"+id+"/"+stamp);
  assert.equal(communityStreamHref({...base,sourceKind:"channel_update",channel:REALITY,href:"/post/1"}),null);
  assert.equal(communityStreamHref({...base,sourceKind:"channel_update",channel:"gilui-yomi"}),null);
  assert.equal(communityStreamHref({...base,sourceKind:"group_message",sourceGroup:{key:"gilui-yomi"}}),"/community/chat#groups/"+id+"/"+stamp);
  assert.equal(communityStreamHref({...base,sourceKind:"group_message",sourceGroup:{key:"torat-haremez"},creatorSlug:"tzvi-opoc"}),"/community/chat#groups/"+id+"/"+stamp);
  assert.equal(communityStreamHref({sourceKind:"group_message"}),null);
});

test("on a computer the Or HaGeula column stands beside the tabs and the chat, so the chat opens in the first screen", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../src/components/community2029/communityGroupStream2029.css", import.meta.url), "utf8");
  assert.match(css, /@media\(min-width:1000px\)\{\.sod29-content:has\(>\.group-tabs\)>\.og29-slot\{grid-row:1\/span 2\}\}/);
});
