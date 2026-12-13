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
  const src=readFileSync(new URL("../src/components/research/WorldAccess2029.jsx", import.meta.url),"utf8");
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
