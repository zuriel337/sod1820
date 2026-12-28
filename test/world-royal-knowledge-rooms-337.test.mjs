import test from "node:test";
import assert from "node:assert/strict";
import { worldReadingLinks, publicCatalogDoors, worldSeriesDoors, selectionSource, returningFromFinding, worldMapLinks } from "../src/lib/research/worldCapabilityNavigation2029.js";
import { CONTENT_SERIES_2029 } from "../src/lib/research/contentSeries2029Identity.js";
import { resolveWorldLandingView, resolveWorldKnowledgeKind } from "../src/lib/research/worldLandingNavigation.js";

const origin = "https://example.org";
const address = href => new URL(href, origin);
const id = "11111111-2222-4333-8444-555555555555";
test("the catalogue stays separate from the role-gated capability map", () => {
  assert.deepEqual(worldMapLinks({admin:false}), []);
  const doors = publicCatalogDoors({verse:"פסוקים",research:"מחקרים",series:"סדרות"});
  assert.deepEqual(doors.map(x=>address(x.href).searchParams.get("family")), ["verse","research","series"]);
  for (const {href} of doors) {
    assert.equal(address(href).searchParams.get("view"), "access");
    assert.equal(address(href).searchParams.has("admin"), false);
  }
});
test("spelling, Hebrew marks, Russian and query separators survive exact reader links", () => {
  for (const label of ["נצחון","мессия","כָּבוֹד","A & #?","42&admin=1"]) {
    const links = worldReadingLinks({ label, type:"phrase",findingId:id }, {publicReading:true});
    const bridge = links.find(x=>x.href.includes("languageQuery"));
    assert.deepEqual(links.filter(x=>x.languageSearch), [bridge]);
    assert.equal(resolveWorldLandingView(address(bridge.href)), "explore");
    assert.equal(resolveWorldKnowledgeKind(address(bridge.href).search), "languages");
    assert.equal(address(bridge.href).searchParams.get("languageQuery"),label);
    assert.equal(links.filter(x=>address(x.href).searchParams.get("q")===label).length,2);
    assert.ok(links.some(x=>x.href==="/languages"));
    assert.ok(links.some(x=>x.href==="/world?finding="+id+"#finding-"+id));
    assert.ok(links.every(x=>!address(x.href).searchParams.has("admin")));
  }
});
test("a number is not a translation or an authority for a finding", () => {
  const links=worldReadingLinks({type:"number",label:"76",findingId:"76&admin=1"});
  assert.ok(links.every(x=>!/[?&](?:languageQuery|finding|admin)=/.test(x.href)));
  assert.ok(!links.some(x=>x.href==="/languages"));
});
test("source categories retain their own identity apart from the five content series", () => {
  const rows=worldSeriesDoors({publicReading:true});
  assert.equal(new Set(rows.map(x=>x.href)).size,rows.length);
  assert.deepEqual(rows.map(x=>address(x.href).searchParams.get("series")).filter(Boolean),CONTENT_SERIES_2029.map(s=>s.key));
  assert.ok(rows.some(x=>x.href==="/world?room=series"));
  assert.ok(rows.some(x=>x.href==="/world?room=river"));
  for (const f of CONTENT_SERIES_2029.flatMap(s=>s.families||[])) {
    const hit = rows.find(x=>address(x.href).searchParams.get("category")===f.category && f.category);
    if (f.category && f.key!=="language-paths") assert.ok(hit);
    else assert.equal(hit,undefined);
  }
  assert.deepEqual(worldSeriesDoors({}),[]);
});
test("an exact source keeps its occurrence and cannot point at a sibling or an admin path", () => {
  const sourceRef = "channel_updates:"+id;
  const sourceHref="/world?view=sources&read=message&sourceRef="+encodeURIComponent(sourceRef)+"&at=2026-12-26#source-occurrence-"+id;
  assert.deepEqual(selectionSource({sourceRef,sourceHref},origin),{external:false,href:sourceHref});
  assert.equal(selectionSource({sourceRef:"channel_updates:other",sourceHref},origin),null);
  for (const href of ["//evil.test","javascript:alert(1)","/world?admin=1","/world?study=1","https://x:y@invalid/","https://[","/\\unsafe","bogus"]) {
    assert.equal(selectionSource({sourceHref:href},origin),null);
  }
});
test("opening the source lands above the focused finding, without changing its occurrence or permission scope", () => {
  const sourceRef = "channel_updates:" + id;
  const path = "/world?view=sources&read=message&sourceRef=" + encodeURIComponent(sourceRef) + "&at=2026-12-26&via=zvi";
  const sourceHref = path + "&focusedFinding=" + id + "#source-finding-" + id;
  assert.equal(selectionSource({sourceRef,sourceHref},origin).href,path+"&focusedFinding="+id+"#source-occurrence-"+id);
  assert.equal(selectionSource({sourceRef,sourceHref:path+"&sourceRef=other"},origin),null);
  assert.equal(selectionSource({sourceHref},origin),null);
});

test("only the exact public finding return opens the parent message before its footer", () => {
  const href = "/world?finding=" + id;
  assert.ok(returningFromFinding(href+"#finding-"+id,id));
  for (const other of [null,"/world?finding=76",href+"&admin=1",href+"&study=1",href+"&finding=2",origin+href]) {
    assert.equal(returningFromFinding(other,id),false);
  }
});

import { ZVI_READINGS, readZviLens2029 } from "../src/lib/research/worldRealm2029.js";
import { METHODS, normalizeForCalc } from "../src/lib/gematria.js";

test("Zvi reading lenses preserve distinct spellings and are references to two existing findings each", () => {
  assert.equal(new Set(ZVI_READINGS.map(l => l.id)).size, ZVI_READINGS.length);
  for (const lens of ZVI_READINGS) {
    assert.equal(new Set(lens.proofs.map(p => p.id)).size, 2);
    assert.ok(lens.proofs.every(p => /^[a-f0-9]{64}$/.test(p.digest)));
  }
  const regular = METHODS.find(m => m.key === "רגיל");
  const calculate = text => regular.fn(normalizeForCalc(text));
  const measured = Object.fromEntries(ZVI_READINGS.filter(l => l.values).map(l => [l.id, l.lines.map((text, i) => METHODS.find(m => m.key === (l.methods?.[i] ?? "רגיל")).fn(normalizeForCalc(text)))]));
  assert.deepEqual(measured, { mercy:[1032,1032], light:[232,232], creation:[913,913], crown:[786,786,786], dawn:[232,238,238], palm:[878,884], rachel:[305,305], moon:[610,610], order:[98,98], horn:[580,586], names:[200,300,322] });
  assert.equal(calculate("לשון זהורית וחי"), 1038);
});

test("a repeated source counts once, a missing or changed companion cannot supply its interpretation", async () => {
  const lens = { proofs: [{ id:"a", digest:"ref\na" }, { id:"b", digest:"ref\nb" }] };
  const fingerprint = s => s;
  const read = (id, options) => {
    assert.equal(options.cache, false);
    return { sourceId:id, sourceContributor:{}, exactSourceHref:"/world?view=sources", canonicalFindingHref:"/world?finding="+id,
      sourceRef:"ref", originalStatement:id };
  };
  const both = await readZviLens2029(lens, read, fingerprint, origin);
  assert.equal(both.complete, true);
  assert.equal(both.sources.length, 1);
  assert.equal(both.rows.length, 2);
  for (const patch of [null, { sourceContributor:null }, { sourceRef:"other" }, { originalStatement:"changed" }, { exactSourceHref:null }, {sourceLocatorMissing:true}]) {
    const partial = await readZviLens2029(lens, (id, opts) => id === "a" ? read(id,opts) : patch && {...read(id,opts),...patch}, fingerprint, origin);
    assert.equal(partial.complete, false);
    assert.deepEqual(partial.rows.map(x => x.row.sourceId), ["a"]);
  }
});


test("one public message, five steps with bounded continuation and distinct methods", () => {
  const steps = ZVI_READINGS.filter(l => l.station);
  assert.deepEqual(steps.map(l => l.station), [1,2,3,4,5]);
  assert.deepEqual(steps.map(l => l.id), ["mercy","light","creation","crown","dawn"]);
  for (const [i, lens] of steps.entries()) assert.equal(lens.continuation, steps[i + 1]?.id);
  assert.equal(new Set(steps.flatMap(l => l.proofs.map(p => p.id))).size,10);
});

test("the Zvi source opens at the message while keeping the selected finding below it", async () => {
  const sourceRef = "channel_updates:" + id;
  const path = "/world?view=sources&read=message&sourceRef=" + encodeURIComponent(sourceRef) + "&focusedFinding=" + id + "&via=zvi";
  const row = { sourceRef, sourceId:id, originalStatement:"text", sourceContributor:{}, canonicalFindingHref:"/world?finding="+id };
  const lens = { proofs:[{id, digest:"digest", label:"source"}] };
  const examine = href => readZviLens2029(lens, () => ({...row,exactSourceHref:href}), () => "digest", origin);
  const result = await examine(path + "#source-finding-" + id);
  assert.equal(result.sources[0].sourceHref, path + "#source-occurrence-" + id);
  assert.equal(result.rows[0].row.canonicalFindingHref,row.canonicalFindingHref);
  for (const href of [path+"&sourceRef=other",path+"&admin=1",path+"&study=1","https://outside.example/test"]) {
    assert.equal((await examine(href)).complete,false);
  }
});

import { contributorReadingMap, readingHref, readingPosition, readEditorialFindings } from "../src/lib/research/worldResearcherReading2029.js";

test("a writer with no curated path borrows only their admitted topics, retaining each public URL", () => {
  const material = ["topic:a", "topic:b"].map(id => ({ id, type:"topics", title:"זהות", value:76, href:"/topic/" + id.slice(6) }));
  const map = contributorReadingMap({ identity:{slug:"other"}, items:[...material, {id:"topic:c",type:"topics"}] });
  assert.equal(map.leaves.length,2);
  assert.deepEqual(map.leaves.flatMap(item => item.topics), material);
  assert.equal(map.readings.length,0);
  assert.equal(readingPosition(map, "?folio=w11-16").missing,true);
  const url = readingHref("/community/researcher/other","topics","topic:b");
  assert.equal(readingPosition(map, url.slice(url.indexOf("?"))).page.topics[0],material[1]);
  assert.equal(readingPosition(map, "?path=other&folio=topic:b").missing,true);
});

test("a lens and an equal value cannot open a missing case or borrow another author's source", () => {
  const map = contributorReadingMap({ identity:{slug:"tzvi-opoc"}, items:[{id:"finding:x",type:"findings",title:"בדיקה",href:"/world",value:1032}] });
  assert.equal(map.leaves.length,0);
  assert.equal(readingPosition(map,"?folio=w11-16&reading=mercy").missing,true);
  assert.equal(readingPosition(map,"?path=space").missing,true);
  assert.equal(map.initial.id,"finding:x");
});

test("opening a finding requires its exact source, identity, credit and reader to agree", async () => {
  const page = { sources:[{sourceRef:"a"}], claims:["correct","wrong","no_source","other_id","no_credit","error"] };
  const found = await readEditorialFindings(page, async id => {
    if(id === "error") throw new Error("unavailable");
    return {sourceId:id === "other_id" ? "different" : id, sourceRef:id === "wrong" ? "b" : "a",
      sourceContributor:id !== "no_credit", canonicalFindingHref:"/world", exactSourceHref:"/world", sourceLocatorMissing:id === "no_source"};
  });
  assert.deepEqual(found.map(row => row.sourceId),["correct"]);
});

import { readingEchoes, readResearchStory, readingSourceHref } from "../src/lib/research/worldResearcherReading2029.js";
import { sourcePassageDigest } from "../src/lib/research/contributorSourcePassages.js";

test("another author uses the same reading template, with exact dated witnesses and no borrowed links", async () => {
  const source = (id, text) => ({ type: "sources", id: "channel_updates:"+id, sourceRef: "channel_updates:"+id,
    group: { source: { text } }, href: "/world?source="+id });
  const a = source("one", "בוקר"), b = source("two", "לילה");
  const entry = { id:"chapter", name:"זמן", paths:["time"], refs:["one","two"] };
  const proof = await sourcePassageDigest(a.id+"\nבוקר\n"+b.id+"\nלילה");
  const catalogue = new Map([["other", { slug:"other", paths:{time:"זמן"}, readings:[], leaves:[entry],
    stories:{ chapter:{proof,story:"מתי",lines:["טוב"],next:["withdrawn"]} } }]]);
  const resolve = items => contributorReadingMap({items,identity:{slug:"other"}}, catalogue);
  const map = resolve([b,a]);
  assert.deepEqual(map.first.connections, []);
  const open = page => readResearchStory(page, sourcePassageDigest, {METHODS,normalizeForCalc});
  assert.equal((await open(map.first)).lines[0].value, 17);
  assert.equal(resolve([a]).leaves.length, 0);
  assert.equal(resolve([{...a,sourceRef:b.id},b]).leaves.length, 0);
  assert.equal(await open(resolve([source("one","בקר"), b]).first), null);
  assert.equal(await open(resolve([{...a,mediaUrl:"changed"}, b]).first), null);
  assert.equal(readingPosition(map, "?path=missing&folio=chapter").page, undefined);
  assert.equal(contributorReadingMap({items:[a,b],identity:{slug:"different"}}, catalogue).leaves.length, 0);
});

test("a textual echo requires whole words in an admitted message, never a bare value", () => {
  const item = (id,text) => ({id:"channel_updates:"+id,sourceRef:"channel_updates:"+id,href:"/world",type:"sources",group:{source:{text}}});
  const a=item("one","זית"), b=item("two","עלה זַיִת, היום");
  const echoes = readingEchoes([a,b,b,item("c","זיתים"),item("d","417"),{...item("e","זית"),href:null}],
    {sources:[a],story:{cues:["זית","417"]}});
  assert.deepEqual(echoes,[{item:b,cue:"זית"}]);
});

test("the four unresolved phrases stay distinct from the verified anchor and the alternate spelling", () => {
  for (const [phrase,target,regular] of [["האר פניך ונושעה",417,803],["לא בחיל ולא בכח כי אם ברוחי",417,445],
    ["כי אני יהוה אלהיך מחזיק ימינך",448,478],["ביום ההוא יהיה יהוה אחד ושמו אחד",173,509]]) {
    assert.equal(METHODS.find(x=>x.key==="רגיל").fn(normalizeForCalc(phrase)),regular);
    assert.equal(METHODS.some(m=>m.fn(normalizeForCalc(phrase))===target),false);
  }
});

test("a public letter has its own exact reader and never borrows the timestamp of a group arrival", () => {
  const sourceRef = "channel_updates:" + id;
  const source = {id:sourceRef,sourceRef,type:"sources",href:"/world?view=sources",date:"2026-01-13T08:30:00Z"};
  const url = new URL(readingSourceHref(source), "https://test.invalid");
  assert.equal(url.searchParams.get("sourceRef"),sourceRef);
  assert.equal(url.searchParams.get("read"),"message");
  assert.equal(url.searchParams.has("at"), false);
  assert.equal(readingSourceHref({...source,readingKind:"group"}),source.href);
  assert.equal(readingSourceHref({...source,href:null}),null);
});

test("method readings only reference their own admitted pages and photos, and honor spelling and calculation method", async () => {
  const a = {id:"channel_updates:one",sourceRef:"channel_updates:one",type:"sources",href:"/world",mediaType:"image",
    group:{source:{text:"איור"}},mediaUrl:"https://example.invalid/one.jpg"};
  const proof = await sourcePassageDigest(a.id+"\nאיור\n"+a.mediaUrl);
  const entry = {id:"proof",methodGroup:"שמות",name:"דגל",refs:["one"],paths:["names"]};
  const story = {story:"שמות האותיות",proof,next:["missing"],plate:"צילום מתוך המקור",
    lines:["דגל",["דגל",590,"במכתב","מילוי"],["משה",102,"חילוף","אתבש"]]};
  const catalogue = new Map([["other",{slug:"other",first:"proof",paths:{names:"שמות"},leaves:[entry],stories:{proof:story}}]]);
  const get = (items,slug="other")=>contributorReadingMap({items,identity:{slug}},catalogue);
  const map=get([a]);
  assert.equal(map.methods[0].pages[0],map.first);
  assert.equal(map.methods[0].pages[0].connections.length,0);
  for (const result of [get([]),get([a],"elsewhere"),get([{...a,href:null}]),get([{...a,sourceRef:"changed"}])])
    assert.deepEqual(result.methods,[]);
  const resolve = page=>readResearchStory(page,sourcePassageDigest,{METHODS,normalizeForCalc});
  const result = await resolve(map.first);
  assert.equal(result.plate.item,a);
  assert.deepEqual(result.lines.map(x=>[x.method,x.value]),[["רגיל",37],["מילוי",591],["אתבש",102]]);
  assert.equal(result.lines[1].claim,590);
  assert.equal(await resolve(get([{...a,mediaUrl:a.mediaUrl+"?v=2"}]).first),null);
  assert.equal(await resolve({...map.first,story:{...story,lines:[["דגל",590,"מקור","unknown"]]}}),null);
});

test("the same author can use a succession of prefixes or a spelled-out name, with different results", () => {
  const value = phrase=>METHODS.find(x=>x.key==="רגיל").fn(normalizeForCalc(phrase));
  assert.equal(value("א אל אלה אלהי אלהים"),200);
  assert.equal(value("אלף למד הי יוד מם"),300);
  assert.equal(value("אלהים"),86);
  assert.equal(value("יוד הי ויו הי")+value("אלף דלת נון יוד"),value("הנערה הזאת"));
  assert.equal(value("לב")*4,value("בינוני"));
  assert.equal(value("בינוני")*8,value("בעזרת השם"));
  assert.equal(value("אב הרחמן"),306);
  assert.equal(value("תפוח בדבש"),802);
  assert.equal(value("כי אמרו"),277);
});

test("the verse spelling is evidence independent of the reported incident", () => {
  const regular = word=>METHODS.find(x=>x.key==="רגיל").fn(normalizeForCalc(word));
  assert.equal(regular("גדול יהוה ומהלל מאד ולגדלתו אין חקר"),1073);
  assert.equal(regular("גדול יהוה ומהלל מאד ולגדולתו אין חקר"),1079);
  assert.equal(regular("לא אירא רע כי אתה עמדי"),1073);
  assert.equal(regular("ומוראכם וחתכם"),787);
  assert.equal(regular("בטח אל יהוה")*10,regular("עצרת"));
});

test("method tours use the admitted identities, never a label or an out-of-scope folio", () => {
  const one={id:"a",readings:[]}, two={id:"b",readings:[]}, other={id:"c",readings:[]};
  const group={name:"אותיות",pages:[two,one]};
  const map={leaves:[one,other,two],first:one,methods:[group],paths:[{id:"letters",leaves:[one]}]};
  const route=new URL(readingHref("/community/researcher/another",null,two.id,null,true),origin);
  const selected=readingPosition(map,route.search);
  assert.equal(selected.method,group);
  assert.equal(selected.page,two);
  assert.equal(selected.walk[1],one);
  assert.equal(readingPosition(map,"?folio=b").walk,map.leaves);
  for(const query of ["?via=method","?via=method&folio=c","?via=method&path=letters&folio=a"])
    assert.equal(readingPosition(map,query).missing,true);
  assert.equal(readingPosition({...map,methods:[]},route.search).page,undefined);
  assert.equal(readingPosition({...map,methods:[]},'?folio=c').page,other);
});
