import { test } from "node:test";
import assert from "node:assert/strict";
import { worldItemTarget, worldNodeLocation, worldResearchAccess } from "../src/lib/research/worldLandingNavigation.js";
import { readWorldWindow } from "../src/lib/research/entityGraphFinding.js";
import { buildWorldContextualProminence } from "../src/lib/research/worldContextualProminence.js";
import { readFileSync } from "node:fs";

const id = i => "3871a4f0-c245-4fae-a019-" + String(i).padStart(12, "0");
const from = { type: "number", id: id(0), label: "76" };
const graphRow = (to, i) => ({ id: "edge" + i, projection: { relations: [{
  id: id(i), fromNodeId: from.id, toNodeId: to.id, from, to, relationType: "related",
}] } });
const items = Array.from({length: 41}, (_, i) => graphRow({ type: "number", id: id(i+1), label: String(i+100) }, i));
const data = { identity: { nodeId: from.id }, graph: { relations: items } };

test("Every relationship can be inspected past seven and eighteen, default bundle still bounded", () => {
  const result = buildWorldContextualProminence(data, {}, { allLoaded: true });
  assert.equal(result.items.length, 41);
  assert.equal(buildWorldContextualProminence(data).items.length, 7);
  assert.deepEqual(result.items.map(r => worldItemTarget(r, data).number).sort(),
    items.map(r => r.projection.relations[0].to.label).sort());
});

test("Continuation is determined on raw rows, preserves ties and exact multiples", async () => {
  const calls = [];
  const q = { order(field){ assert.equal(field, "id");return this; },
    range(i,j){calls.push([i,j]); return { data: items.slice(0,40).slice(i,j+1) };} };
  const first = { pages:1,more:new Set() };
  assert.equal((await readWorldWindow(q,20,first,"relations")).data.length,20);
  assert.ok(first.more.has("relations"));
  const all = { pages:3,more:new Set() };
  assert.equal((await readWorldWindow(q,20,all,"relations")).data.length,40);
  assert.equal(all.more.size,0);
  assert.deepEqual(calls,[[0,20],[0,20],[20,40]]);
  await assert.rejects(readWorldWindow({order(){},range(){return {error:new Error("denied")};}},20,first,"media"),/denied/);
});

test("Topic, research, verse and exact media keep source-native IDs", () => {
  const verse = { type: "verse", ref: "בראשית 1:1", text: "בראשית" };
  const media = { galleryImageId:id(4),nodeId:id(3) };
  const ctx = {...data, sources:[verse], topics:{ rows:[{ id:id(5),slug:"one" }] }, media:{items:[media]}};
  assert.deepEqual(worldItemTarget({ id:"topic:"+id(5) },ctx),{href:"/topic/one"});
  assert.deepEqual(worldItemTarget({ id:"research:"+id(4) },ctx),{finding:id(4)});
  assert.deepEqual(worldItemTarget({ sourceRef: verse.ref },ctx),{verse});
  assert.deepEqual(worldItemTarget(graphRow({id:id(3),type:"image"},3),ctx),{media});
  assert.equal(worldItemTarget({id:"unknown"},ctx),null);
  assert.equal(worldItemTarget(items[0],{}),null);
  assert.equal(worldNodeLocation("../../admin"),null);
});

test("Private, ineligible and unresolved source rows fail closed", async () => {
  const model = {id:id(7),privacy_scope:"public",status:"approved",statement:"אור",source_ref:"channel_updates:"+id(8)};
  const client = {from(){return this},select(){return this},eq(){return this},in(){return {data:[{id:id(8),channel:"main"}]}}};
  const gaps = await worldResearchAccess([model,{...model,id:id(9),privacy_scope:"private"},
    {...model,id:id(10),source_ref:"channel_updates:"+id(11)},{...model,id:id(12),status:"candidate"}],client);
  assert.deepEqual([...gaps.keys()],[id(9),id(10),id(12)]);
});

test("All 15 public families and separate session-only controls are present", () => {
  const ui=readFileSync(new URL("../src/components/research/WorldAccess2029.jsx", import.meta.url),"utf8");
  assert.match(ui,/worldAccessReader2029/);
  assert.doesNotMatch(ui,/\.from\(["']/);
  const src=readFileSync(new URL("../src/lib/research/worldAccessReader2029.js", import.meta.url),"utf8");
  for(const key of "number expression verse entity contributor post message image video cipher research topic event convergence series".split(" ")) assert.ok(src.includes('case "' +key+ '":'),key);
  assert.match(src,/privileged && !admin/);
  assert.match(src,/researchReaderForMode\(PROJECTOR_MODE.ADMIN_ALL\) : getPublicResearchClient/);
  assert.doesNotMatch(src,/\.(insert|delete|upsert|update)\(/);
});

import { worldActionLabel, worldRegularTrace, worldSourceExcerpt, worldVerseLocation } from "../src/lib/research/worldLandingNavigation.js";
import { calcGem } from "../src/lib/gematriaCore.js";
import { verseIdentity } from "../src/lib/research/tanakhVerseIdentity.js";

test("The stored Hebrew spelling, verse separator and exact numerical anchor agree", () => {
  const verse = "ויאמר יהוה אל יהושע לאמר";
  const trace = worldRegularTrace(verse,976,calcGem);
  assert.equal(trace.match,true);
  assert.deepEqual(trace.words.map(w => w.value),[257,26,31,391,271]);
  assert.equal(worldRegularTrace("מזבח הזהב",76,calcGem).match,true);
  assert.deepEqual(worldRegularTrace("תשרי+תשרי",1820,calcGem).words.map(w=>w.value),[910,910]);
  const hosea = "ימאסם אלהי כי לא שמעו לו ויהיו נדדים בגוים ס";
  assert.equal(worldRegularTrace(hosea,976,calcGem).match,true);
  assert.equal(worldRegularTrace(hosea.slice(0,-2),976,calcGem).match,false);
  assert.equal(worldRegularTrace(verse,null,calcGem).match,null);
  assert.equal(worldRegularTrace("",0,calcGem),null);
});
test("The reading action identifies a verse, not just its numerical value",()=>{
  const first = verseIdentity({book:"יהושע",chapter:4,verse:15});
  const second = verseIdentity({book:"ישעיהו",chapter:14,verse:14});
  assert.equal(worldVerseLocation(first),"/world?view=access&family=verse&book=5&chapter=4&verse=15");
  assert.notEqual(worldVerseLocation(first),worldVerseLocation(second));
  assert.equal(worldVerseLocation(null),null);
  assert.equal(worldActionLabel({verse:first}),"לקריאה בפרק");
  assert.equal(worldActionLabel({ref:"channel_updates:"+id(5)}),"להודעת המקור");
  assert.equal(worldActionLabel({number:"760"}),"למספר 760");
});

test("Quote the actual wording near the finding or identify the message opening", () => {
  const words = "נוסח קודם ".repeat(42) + "מזבח הזהב" + " המשך".repeat(55);
  const excerpt = worldSourceExcerpt(words, "מזבח הזהב");
  assert.equal(excerpt.exact, true);
  assert.ok(excerpt.quote.includes("מזבח הזהב") && words.includes(excerpt.quote.slice(1, -1)));
  assert.equal(worldSourceExcerpt(words, "מזבח זהב").exact, false);
  assert.equal(worldSourceExcerpt(null, "מזבח הזהב"), null);
});

import {
  readWorldStudyRows, resolveWorldItem, studyCalculation, studyVerseIdentity, worldStudyHref
} from "../src/lib/research/worldLandingNavigation.js";
import { replayWorldArithmeticExpression as replay } from "../src/lib/research/worldLegacyReplayProjection.js";
import { hebrewNumeral } from "../src/lib/gematria.js";
import { normalizeResearchContext } from "../src/lib/research/researchContext.js";

const occurrenceId = id(201);
const sourceRef = "channel_updates:" + occurrenceId;
const selected = { id:id(1), source_ref:sourceRef + "#1" };
const runStudy = (terms, statement, value, kind = "fact") =>
  studyCalculation({statement, value, kind}, {calcGem, replay, terms});

test("A selected research object opens a study by UUID, never by text or value", async () => {
  assert.equal(worldStudyHref(id(1)+"&admin=1"), null);
  const target = await resolveWorldItem({id:"research:"+id(1)}, {research:{rows:[selected]}}, {admin:true});
  assert.equal(target.href, "/world?admin=1&study=1&finding=" + id(1));
  assert.equal(target.href.includes(occurrenceId), false);
});

test("Arithmetic checks operands without treating numeric equality as interpretation", () => {
  const result = runStudy(["אב"],"3+3=6",6);
  assert.deepEqual(result.operands,[3,3]);
  assert.equal(result.expression,"אב+אב");
  assert.equal(result.method,"ragil");
  assert.equal(result.matches,true);
  assert.equal(runStudy(["אג"],"3+3=6",6).expression,null);
  assert.equal(runStudy(["אב"],"3+3=7",7).matches,false);
  assert.equal(runStudy(["אב"],"3+3=6",5).matches,false);
  assert.equal(runStudy(["אב"],"קשר",3,"hypothesis"),null);
  assert.equal(runStudy(["אב","ג"],"קשר",6,"relation"),null);
});

test("Literal summands require explicit addition and a disagreement is retained", () => {
  const sum = runStudy(["א","אב"],"א + אב = 9",9);
  assert.equal(sum.expression,"א+אב");
  assert.equal(sum.value,4);
  assert.equal(sum.matches,false);
  assert.equal(runStudy(["א","אב"],"מילים",9),null);
  assert.equal(runStudy(["א-ב"],"ציטוט",3).expression,"א-ב");
});

test("Only an exact book and canonical ordinals can request a Scripture row", () => {
  const verse = t => studyVerseIdentity(t, verseIdentity, calcGem, hebrewNumeral);
  assert.equal(verse("בראשית א,א").verseIdentity,verse("בראשית 1:1").verseIdentity);
  assert.equal(verse("תהילים א,ב").verseIdentity,verse("תהלים 1:2").verseIdentity);
  assert.equal(verse("בראשית אב,א"), null);
  assert.equal(verse("שם מומצא א,א"), null);
  assert.equal(verse("123"), null);
});

function studyReader(overrides = {}) {
  const calls = [];
  const pages = Array.from({length:100},(_,i)=>({id:id(i+1),source_ref:sourceRef+"#"+(i+1)}));
  const options = {
    id:selected.id, signal:new AbortController().signal, expectedRef:selected.source_ref,
    occurrence:async (_,id)=>({id}), excluded:item=>item.excluded,
    client:{from(table) {
      assert.equal(table,"research_objects");
      let data = [selected];
      return {
        select(){return this;}, eq(){return this;}, order(){return this;},
        or(filter){assert.equal(filter,"source_ref.eq."+sourceRef+",source_ref.like."+sourceRef+"#*");return this;},
        range(first,last){
          calls.push([first,last]);
          data = first ? [selected,{id:id(102),source_ref:sourceRef},{id:id(103),source_ref:sourceRef+"x"},
            {id:id(104),source_ref:sourceRef,excluded:true}] : pages;
          return this;
        },
        abortSignal(){return {data};},
      };
    }},
    ...overrides,
  };
  return {read:()=>readWorldStudyRows(options),calls};
}

test("One exact occurrence across pages, with fragments, exclusions and stable row IDs", async () => {
  const {read,calls}=studyReader();
  const result=await read();
  assert.deepEqual(calls,[[0,99],[100,199]]);
  assert.equal(result.rows.length,101);
  assert.equal(result.source.id,occurrenceId);
  assert.equal(result.rows.at(-1).id,id(102));
});
test("Source substitution, missing permissions or a blocked record fail before sibling reads", async () => {
  for (const guard of [{expectedRef:sourceRef+"#2"},{occurrence:async()=>null},
    {occurrence:async()=>({id:id(99)})},{excluded:()=>true},
    {occurrence:async()=>({id:occurrenceId,excluded:true})}]) {
    const {read,calls}=studyReader(guard);
    await assert.rejects(read(),/study_unavailable/);
    assert.equal(calls.length,0);
  }
});
test("ResearchContext round trip retains the exact return, subject, calculation and locator", () => {
  const href=worldStudyHref(selected.id)+"&studyTop=392#world-heichal-"+selected.id+"-study";
  const selection={sourceRef:selected.source_ref, findingId:selected.id,expression:"אב+אב",
    method:"ragil",resultValue:6,locator:href.split("#")[1]};
  const context=normalizeResearchContext({subject:{id:selected.id,type:"research_object",label:"ממצא",href},
    selection,lens:"heichal",returnTo:{href,lens:"world"}});
  assert.equal(context.returnTo.href,href);
  for (const [key,value] of Object.entries(selection)) assert.equal(context.selection[key],value);
});

import { worldReviewFilter, worldAccessLocation, worldAccessWindow, readWorldPageWithRetry, worldSourceDestination } from "../src/lib/research/worldLandingNavigation.js";

test("restricted lookup accepts an exact identity or value and does not accept message text", () => {
  const ref = "channel_updates:"+id(1);
  assert.deepEqual(worldReviewFilter("records",ref),{type:"source", value:ref});
  assert.deepEqual(worldReviewFilter("raw",id(2)),{type:"id", value:id(2)});
  assert.deepEqual(worldReviewFilter("relations","01268"),{type:"number", value:"1268"});
  for (const q of [ref+"#*",ref+",value.eq.1","-1","טקסט פרטי"]) assert.equal(worldReviewFilter("records",q), null);
  assert.equal(worldReviewFilter("raw","1268"),null);
  assert.equal(new URL(worldAccessLocation("records",3,ref),"https://example.test").searchParams.get("q"),ref);
  assert.deepEqual(worldAccessWindow(2,24),[48,71]);
  for (const n of [-1,1.2,Number.MAX_SAFE_INTEGER]) assert.throws(() => worldAccessWindow(n,24));
});

test("source targets require a matching admission and an internal destination", () => {
  const ref="posts:123", destination="/post/example";
  assert.equal(worldSourceDestination(ref,{ref,destination}),destination);
  assert.equal(worldSourceDestination(ref,{ref:"posts:12",destination}),null);
  for (const target of ["//elsewhere","/\\elsewhere","https://elsewhere"]) {
    assert.equal(worldSourceDestination(ref,{ref,destination:target}),null);
  }
});

test("retry one transient read only, without replaying denied or abandoned reads", async () => {
  for (const status of [500,503,403,401,undefined]) {
    let calls=0;
    const read=async () => { if (++calls===1) throw Object.assign(Error("unavailable"),{status}); return 24; };
    if (status>=500) assert.equal(await readWorldPageWithRetry(read,undefined,1),24);
    else await assert.rejects(readWorldPageWithRetry(read,undefined,1),/unavailable/);
    assert.equal(calls,status>=500 ? 2 : 1);
  }
  const ac=new AbortController();
  ac.abort();
  let attempted=false;
  await assert.rejects(readWorldPageWithRetry(() => {attempted=true;},ac.signal));
  assert.equal(attempted,false);
});

import { worldReadableSource, worldLandingViewLocation as switchView } from "../src/lib/research/worldLandingNavigation.js";
test("only canonical references request evidence and a new view clears the previous study", () => {
  for (const ref of ["channel_updates:"+id(1), "posts:13", "gallery_images:"+id(2)]) assert.ok(worldReadableSource(ref));
  for (const ref of [null, "posts:0", "gallery_images:123", "channel_updates:any"]) assert.equal(worldReadableSource(ref),false);
  assert.equal(switchView("start","?finding="+id(1)+"&study=1&studyTop=200"),"/world");
});

test("the World follows the public video reader's choice of post without borrowing the former media", async () => {
  const { videoCards } = await import("../src/lib/research/worldAccessReader2029.js");
  const id = "ffaf0dfdb83b187c8e401d93306b0f07", canonical = "5286aaad1304bff3a6f1241b55673cf8";
  const row = { public_id:id, primary_source_type:"post", primary_source_id:"5107", title:"old title",
    media_url:"https://example.org/old", poster_url:"https://example.org/poster" };
  const identity = { public_id:canonical, primary_source_type:"post", primary_source_id:"5162" };
  const source = { id:5162, slug:"government-38-sworn-in-hints-20261210", tags:[], title:"GOV38", source:"ai", wp_id:37082 };
  const batch = { from(){return this}, select(){return this}, in(){return this}, or(){return this}, data:[] };
  const project = async read => (await videoCards(batch, [row], undefined, read))(row);
  const card = await project(async (table, params) => {
    if (table === "video_media_assets_v1") {
      assert.equal(params.public_id, "eq." + canonical);
      return [identity];
    }
    assert.equal(table, "posts");
    assert.equal(params.id, "eq.5162");
    assert.ok(params.or);
    return [source];
  });
  assert.equal(card.id, id);
  assert.equal(card.href, "/post/" + source.slug);
  assert.equal(card.title, source.title);
  assert.doesNotMatch(JSON.stringify(card), /old title|example\.org|5107/);
  for (const rows of [[], [{...source, id:5107}]]) {
    const held = await project(async table => table === "video_media_assets_v1" ? [identity] : rows);
    assert.ok(held.gap && !held.href && !held.poster && !held.video);
  }
  assert.ok((await project(async () => {throw Error("offline")})).retry);
  await assert.rejects(project(async () => {throw new DOMException("stop","AbortError")}), { name:"AbortError" });
});
