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
