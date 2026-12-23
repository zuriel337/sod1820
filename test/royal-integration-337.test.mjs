import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {royalPanes,matchingPanel,panelLocation,panelAt,royalView} from "../src/lib/research/royalSelection2029.js";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("calculator panel returns retain the native address, foreign fragments and every research mode",()=>{
  const entry={pathname:"/gematria",search:"?q=358",hash:""};
  for (const {key} of royalPanes){
    const next=panelLocation(entry,key);
    assert.equal(panelAt(next.hash),key);
    assert.equal(next.search,entry.search);
    assert.equal(next.pathname,entry.pathname);
    assert.equal(panelLocation({...entry,hash:"#existing"},key).hash,"#existing");
  }
  for(const id of ["revelation","space","ledger","tiles","classic"])assert.equal(royalView(id),id);
});
test("a panel cannot carry a previous expression, method or result forward",()=>{
  const current={expression:"משיח",methodKey:"regular",resultValue:358};
  const panel={...current,tab:"calc"};
  assert.ok(matchingPanel(current,panel));
  for(const diff of [{previewOnly:true},{expression:"אחר"},{methodKey:"other"},{resultValue:0}])
    assert.ok(!matchingPanel({...current,...diff},panel));
});
test("number page receives Fusion only, not the calculator panel implementation",()=>{
  const number=["pages/Number2029Page.jsx","components/number2029/NumberCore2029.jsx","components/number2029/NumberDrawer2029.jsx"]
    .map(name=>read("src/"+name)).join("\n");
  assert.doesNotMatch(number,/RoyalMethods2029|RoyalProduct2029|royalSelection2029|data-rf-look/);
  assert.match(number,/!compact && ROYAL_SHELL_PREVIEW && <FusionDial number=\{root\}/);
  const art=read("src/components/number2029/RoyalHeroArt2029.jsx");
  assert.match(art,/Number.isSafeInteger/);
  assert.match(art,/dial846\(\) : fusionSky/);
  assert.doesNotMatch(art,/fetch\(|\.rpc\(|\bwindow\./);
});
test("v14 stays inside the local sandbox with network and native form delivery disabled",()=>{
  const lab=read("public/royal337/heichal-v14.html");
  assert.match(lab,/default-src 'none'/);
  assert.match(lab,/form-action 'none'/);
  const page=read("src/pages/Heichal2029Page.jsx");
  assert.match(page,/sandbox="allow-scripts allow-forms"/);
  assert.match(page,/event.source!==frame.current\?\.contentWindow/);
  assert.match(page,/event.origin!=="null"/);
});

import {researchReturnTargets,buildExactReturnPatch} from "../src/lib/research/researchContext.js";
test("Here exposes only distinct verified stations via the principal's existing view cache",()=>{
  const at=(href,viewEntry)=>({href,dimensions:{viewEntry}});
  const origin=at("/number/358?focus=משיח","a"),lab=at("/?royal-room=heichal&lab=gematria","b");
  const route="/number/136", current={returnTo:lab};
  const entries={a:{href:origin.href,previous:null},b:{href:lab.href,previous:origin}};
  const views={read:(k,id)=>k==="via" && entries[id]};
  assert.deepEqual(researchReturnTargets(current,route,views),{previous:lab,source:origin});
  assert.deepEqual(researchReturnTargets(current,route),{previous:lab,source:null});
  assert.deepEqual(researchReturnTargets({returnTo:origin},lab.href,views),{previous:origin,source:null});
  assert.equal(buildExactReturnPatch(current,lab).returnTo,null);
  entries.c={href:route,previous:lab};
  const stops=researchReturnTargets({returnTo:at(route,"c")},"/world",views);
  assert.equal(stops.previous.href,route);
  assert.equal(stops.source,origin);
  assert.deepEqual(stops.stations,[lab]);
  entries.a.previous=lab;
  assert.equal(researchReturnTargets(current,route,views).source,null);
  delete entries.a;
  assert.equal(researchReturnTargets(current,route,views).source,null);
  entries.b.href="/other";
  assert.equal(researchReturnTargets(current,route,views).source,null);
});
test("Here rejects external, ambiguous, protected and self return addresses",()=>{
  for (const href of ["//elsewhere","https://example.org","/\\other","/%2Fhost","/x/../%2fhost","/x%0a","/admin","/2029/control","/x/../auth","/a/..//evil","/number/136","/%zz"])
    assert.deepEqual(researchReturnTargets({returnTo:{href}},"/number/136"),{previous:null,source:null},href);
  for (const href of ["/topic/a#topic-source-x","/post/abc#record","/world?focus=context","/gematria?q=משיח","/els"])
    assert.equal(researchReturnTargets({returnTo:{href}},"/number/136").previous.href,href);
});
test("the World of a context returns by subject, because all its stations share one address",()=>{
  const href="/world?focus=context", at=(id,rest)=>({href,label:id,subject:{type:"number",id},...rest});
  const from=at("1820",{dimensions:{viewEntry:"a"}}), number={href:"/number/358"};
  const views={read:(k,id)=>k==="via" && id==="a" && {href,previous:number}};
  assert.deepEqual(researchReturnTargets({subject:{type:"number",id:"26"},returnTo:from},href,views),{previous:from,source:null});
  assert.equal(researchReturnTargets({subject:{type:"number",id:1820},returnTo:from},href,views).previous,null,"the same subject is not a station back");
  assert.equal(researchReturnTargets({subject:{type:"number",id:"26"},returnTo:{href}},href).previous,null,"an unknown subject is not guessed");
  assert.equal(researchReturnTargets({subject:{type:"number",id:"26"},returnTo:{...from,href:"/topic/98"}},"/topic/98").previous,null,"elsewhere the address is the station");
});
test("the read-only review is guest-only and has no writing, AI or personal path UI",()=>{
  const shell=read("src/components/experience2029/SystemFrame2029.jsx");
  const here=read("src/components/experience2029/SurfaceContextRail2029.jsx").split("function RoyalHere(")[1];
  const flags = read("src/lib/publicLaunch2029.js");
  assert.match(shell,/OWNER_REVIEW as HERE_REVIEW .*from "\.\.\/\.\.\/lib\/publicLaunch2029\.js"/);
  const guard = flags.slice(flags.indexOf("export const OWNER_REVIEW"));
  assert.match(guard,/VITE_ROYAL_FOUNDATION_PREVIEW === "true"[\s\S]*VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW === "true"[\s\S]*VITE_ROYAL_HERE_REVIEW === "owner-only"/);
  assert.match(guard,/includes\(window.location.hostname\)/);
  assert.match(shell,/const PreviewHall = .*OWNER_HALL .*React\.lazy/);
  assert.match(shell,/const hall = OWNER_HALL && royalShell && location.pathname === "\/"/);
  assert.match(shell,/const reviewHere = HERE_REVIEW && !authLoading && !user && surface !== "control";/);
  assert.match(shell,/const razielLocked = contextLocked \|\| razielFeature.loading \|\| razielFeature.blocked/);
  assert.match(here,/const canJump = !review && !journeyLocked && research.researchActionsAvailable/);
  assert.match(here,/resolveJourneySourceReturn\(point, async args=>\{/);
  assert.match(here,/return fetchTopicSourceContext\(args\)/);
  assert.match(here,/research.openResearchPathStep/);
  assert.doesNotMatch(here,/openRaziel|localStorage|sessionStorage|\.save|supabase|fetch\(/);
});

test("a selected number uses one focused return route, and the dock does not depend on the motion render callback",()=>{
  const frame=read("src/components/experience2029/SystemFrame2029.jsx");
  assert.match(frame,/fromNumber \? homeNav\.map.*world\?focus=context/);
  assert.doesNotMatch(frame.slice(frame.indexOf("const openGimatria"),frame.indexOf("const openRaziel = useCallback")),/motion\.hall/);
  assert.equal(frame.match(/<FocusLine /g)?.length,1);
  const skin=read("src/components/experience2029/RoyalMotion2029.jsx");
  assert.match(skin,/!item.locked && branches/);
  assert.match(skin,/branch\?\.key===route.key/);
  assert.match(skin,/!x.locked/);
});
test("v14 receives a display label, rejects unverified regions and never accepts the default demonstration before acknowledgement",()=>{
  const host=read("src/pages/Heichal2029Page.jsx");
  assert.match(host,/label:methodLabel\(source.key\)/);
  assert.match(host,/d\.cutContribution!==cut\.cutValue/);
  assert.match(host,/JSON.stringify\(ids\)!==JSON.stringify\(d.ids8\)/);
  assert.ok(host.indexOf('if(transfer.current==="pending")return')<host.indexOf('view?.remember("heichal"'));
  const lab=read("public/royal337/heichal-v14.html");
  assert.match(lab,/label.trim\(\)===seed.label/);
  assert.match(lab,/ids.every\(Number.isSafeInteger\)/);
  assert.match(lab,/b.textContent.trim\(\)===seed.cutLabel/);
});

test("Now retains a single canonical feed, separate from presentation and future metrics",()=>{
  const frame=read("src/components/experience2029/SystemFrame2029.jsx");
  const skin=read("src/components/experience2029/RoyalMotion2029.jsx");
  const now=frame.slice(frame.indexOf("if (transientKind === TRANSIENT.ATTENTION) return <PanelShell"),frame.indexOf("if (transientKind === TRANSIENT.MORE) {"));
  assert.match(now,/AttentionProjection[^\n]*feed=\{feed\}/);
  assert.doesNotMatch(now,/symbol=|data-rs-symbol/);
  assert.equal(frame.match(/useSystemFeed2029\(/g)?.length,1);
  assert.match(skin,/'data-rs-metric-scope':metricScope/);
  assert.doesNotMatch(skin,/fetch\(|supabase|useSystemFeed2029|NowPublications2029/);
});
test("shell search keeps the original text, IME composition and the existing reader",()=>{
  const search=read("src/components/experience2029/SiteSearch2029.jsx");
  assert.match(search,/dir=\{royal && query \? "auto" : undefined\}/);
  assert.match(search,/onCompositionStart=/);
  assert.match(search,/onCompositionEnd=/);
  assert.match(search,/reader = fetchSiteSearch2029/);
  assert.match(search,/value=\{query\}/);
});

import { diamondKey, diamondView, diamondCommand } from "../src/lib/research/calculatorDiamond2029.js";
import { computeComposite } from "../src/lib/research/compositeMethods.js";
import { CLIENT_GEMATRIA_METHODS } from "../src/lib/research/gematriaCalculationContract.js";

function projectDiamond(text = "משיח", point = null, value = computeComposite(diamondKey,text).sum) {
  const rows = CLIENT_GEMATRIA_METHODS.map(({key,fn}) => ({m:key,v:fn(text)}));
  return diamondView(text,value,rows,point,{},false);
}
test("source A reads both canonical triangles and rejects a mismatched profile",()=>{
  const pair=projectDiamond();
  assert.deepEqual(pair.halves.map(h=>h.x.whole),[1088,702]);
  assert.equal(projectDiamond("משיח",null,1789),null);
  assert.equal(pair.halves[0].x.line.at(-1).rowValue,358);
  assert.equal(pair.halves[1].x.line[0].rowValue,358);
  assert.equal(projectDiamond("משיח",diamondCommand(pair,"middle:0")).focus.cutAmount,716);
  assert.equal(projectDiamond("משיח",diamondCommand(pair,"middleCell:0")).focus.cutAmount,80);
});
test("the five v14 masks support either half, both halves, split view and exact replay",()=>{
  for(const [side,expected] of [[0,300],[1,10],[2,310]]){
    const pair=projectDiamond("משיח",diamondCommand(projectDiamond(),"scope:"+side));
    for(let i=0;i<5;i++){
      const select=diamondCommand(pair,"set:"+i);
      const next=projectDiamond("משיח",select);
      assert.ok(next.focus.ids.length);
      assert.deepEqual(projectDiamond("משיח",JSON.parse(JSON.stringify(select))).focus,next.focus);
      assert.deepEqual(projectDiamond("משיח",diamondCommand(next,"split")).focus,next.focus);
      if(i===4)assert.equal(next.focus.cutAmount,expected);
    }
  }
});
test("row, column and repeated letters retain their own cell identities",()=>{
  const pair=projectDiamond();
  assert.equal(projectDiamond("משיח",diamondCommand(pair,"row:1",0)).focus.cutAmount,340);
  const column=projectDiamond("משיח",diamondCommand(pair,"col:0"));
  assert.equal(column.focus.ids.length,8);
  const repeated=projectDiamond("שמש");
  const first=projectDiamond("שמש",diamondCommand(repeated,"cell:0",0));
  const second=projectDiamond("שמש",diamondCommand(first,"cell:1",0));
  assert.equal(second.focus.cutAmount,600);
  assert.deepEqual(second.focus.ids,["0:0","0:1"]);
  assert.equal(projectDiamond("שמש",diamondCommand(second,"cell:0",0)).focus.cutAmount,300);
});
