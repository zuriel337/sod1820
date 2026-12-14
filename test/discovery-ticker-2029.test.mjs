import test, { after } from "node:test";
import assert from "node:assert/strict";
import { rm, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";

// "העת הזאת" (6.12.2026 discovery of post 5107): the ticker shows ONLY the 776 and 1335 scenes (never the 612/216 date reading), the חשך ואור/ישראל = 541 join belongs to the
// SAME scene as חשך ואור = 776, methods stay named, and the axis goes through the one existing public Timeline. Nothing is computed here: the values are registered quotes.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const outfile = resolve(`.test-discovery-${process.pid}.mjs`);
await build({ entryPoints: ["src/components/experience2029/DiscoverySection2029.jsx"], bundle: true, platform: "node", format: "esm", outfile, packages: "external",
  loader: { ".css": "empty", ".js": "jsx" }, define: { "import.meta.env": "{}" }, jsx: "automatic" });
const mod = await import(pathToFileURL(outfile));
after(async () => { await rm(outfile, { force: true }); });
const { default: Section } = mod;
const { DISCOVERY_SCENES, DISCOVERY_AXIS, DISCOVERY_ORBIT } = await import("../src/components/experience2029/discoveryScenes2029.js");
const { MemoryRouter } = await import("react-router-dom");

const text = node => Array.isArray(node) ? node.map(text).join(" ") : typeof node === "string" ? node : (node?.children || []).map(text).join(" ");
const mount = async () => { let root; await act(async () => { root = Renderer.create(React.createElement(MemoryRouter, null, React.createElement(Section))); }); return root; };

test("ticker scenes: 776 four ways plus the name Jacob-Esau, and 1335; no 612/216 scene; methods named", () => {
  assert.deepEqual(DISCOVERY_SCENES.map(scene => scene.value), [776, 776, 776, 776, 776, 1335]);
  assert.ok(DISCOVERY_SCENES.every(scene => scene.words.every(word => word.method === "רגיל" || word.method === "מסתתר")));
  assert.ok(!DISCOVERY_SCENES.some(scene => [612, 216].includes(scene.value) || scene.words.some(word => [612, 216].includes(word.value))));
  const hidden = id => DISCOVERY_SCENES.find(scene => scene.id === id).words[0].method;
  assert.equal(hidden("right-vs-left"), "מסתתר"); assert.equal(hidden("messiah-coming"), "רגיל"); assert.equal(hidden("darkness-light"), "מסתתר");
  assert.equal(hidden("year-havaya"), "רגיל"); assert.equal(hidden("jacob-esau"), "מסתתר"); assert.equal(hidden("right-vs-left-year"), "רגיל");
});

test("the 541 join is part of the חשך ואור scene, not a scene of its own", () => {
  const scene = DISCOVERY_SCENES.find(item => item.id === "darkness-light");
  assert.deepEqual(scene.join.words.map(word => [word.text, word.value, word.method]), [["חשך ואור", 541, "רגיל"], ["ישראל", 541, "רגיל"]]);
  assert.equal(DISCOVERY_SCENES.filter(item => item.value === 541).length, 0);
});

test("1335 carries the Daniel verse; the public front has no system disclaimer; the orbit is the date reading", () => {
  const scene = DISCOVERY_SCENES.find(item => item.value === 1335);
  assert.match(scene.hint, /אשרי המחכה/);
  for (const text of [scene.hint, DISCOVERY_ORBIT.line, ...DISCOVERY_SCENES.flatMap(item => [item.hint || "", item.credit || ""])]) assert.doesNotMatch(text, /לא חיזוי|נקלט|במאגר/);
  assert.deepEqual([DISCOVERY_ORBIT.from, DISCOVERY_ORBIT.to, DISCOVERY_ORBIT.word], [612, 216, "גבורה"]);
});

test("rendered ticker: a non-regular method is named in a quiet line under the equation, the regular one is never named", async () => {
  const root = await mount();
  try {
    const next = root.root.find(node => node.props["aria-label"] === "הגילוי הבא");
    const methods = [];
    for (let i = 0; i < DISCOVERY_SCENES.length; i += 1) {
      const small = root.root.findAll(node => node.type === "small" && node.props.className === "dt29-method");
      methods.push(small.map(node => text(node.children)));
      const shown = text(root.toJSON());
      assert.doesNotMatch(shown, /לא חיזוי|נקלט|במאגר|\(רגיל\)|\(מסתתר\)/);
      await act(async () => { next.props.onClick(); });
    }
    assert.deepEqual(methods, [["מסתתר"], [], ["מסתתר"], [], ["מסתתר"], []]);
  } finally { await act(async () => { root.unmount(); }); }
});

test("axis keeps reality time apart from knowledge time and marks one current row", () => {
  assert.deepEqual(DISCOVERY_AXIS.map(row => row.temporalRole), ["published", "discovered", "occurred"]);
  assert.equal(DISCOVERY_AXIS.filter(row => row.current).length, 1);
});

test("rendered: front card + the existing public timeline + the first scene; the buttons move the ticker; links point at the unit", async () => {
  const root = await mount();
  try {
  const all = text(root.toJSON());
  assert.match(all, /עלה בידי — סוד ההיפוך/);
  assert.match(all, /612/); assert.match(all, /216/);
  const timeline = root.root.findAll(node => node.props["data-experience-capability"] === "public-timeline");
  assert.equal(timeline.length, 1);
  assert.match(all, /אתה נמצא כאן/);
  const ticker = () => root.root.find(node => node.props["data-discovery-ticker"] !== undefined).props["data-discovery-ticker"];
  assert.equal(ticker(), "right-vs-left");
  const next = root.root.find(node => node.props["aria-label"] === "הגילוי הבא");
  await act(async () => { next.props.onClick(); });
  assert.equal(ticker(), "messiah-coming");
  const prev = root.root.find(node => node.props["aria-label"] === "הגילוי הקודם");
  await act(async () => { prev.props.onClick(); prev.props.onClick(); });
  assert.equal(ticker(), "right-vs-left-year");
  const links = root.root.findAllByType("a").map(node => node.props.href).filter(Boolean);
  assert.ok(links.some(href => /yamin-smol-flip-612-216-20261206/.test(href)));
  assert.ok(links.some(href => /yamin-smol-yaniv-776-1335-20261206/.test(href)));
  } finally { await act(async () => { root.unmount(); }); }
});

test("the section stays out of the shell: only HomeLiving's own lazy chunk imports it", async () => {
  const home = await readFile("src/components/experience2029/HomeLiving2029.jsx", "utf8");
  assert.match(home, /const DiscoverySection2029 = lazy\(\(\) => import\("\.\/DiscoverySection2029\.jsx"\)\)/);
  assert.doesNotMatch(home, /import [^;]*Discovery[^;]*from/);
  const composition = await readFile("src/components/experience2029/HomeComposition2029.jsx", "utf8");
  assert.doesNotMatch(composition, /Discovery(Section|Ticker|Axis)2029/);
});

test("the front card no longer carries the rotating 612/216 orbit (ZURIEL 7.12.2026): no ring, no orbiting numbers, the text stays", async () => {
  const fs = await import("node:fs");
  const jsx = fs.readFileSync(new URL("../src/components/experience2029/DiscoveryAxis2029.jsx", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../src/components/experience2029/discoveryTicker2029.css", import.meta.url), "utf8");
  assert.doesNotMatch(jsx, /da29-orbit|da29-ring|<b className="da29-/);
  assert.doesNotMatch(css, /da29-ring|da29-orbit|da29-turn/);
  assert.match(jsx, /orbit\.headline/);
});

import { discoveryScenes2029 } from "../src/components/experience2029/discoveryScenes2029.js";

test("only admitted, distinct stream rows with an exact target and publication time reach either discovery surface", () => {
  const row = {sourceRef:"gallery_images:9013cfb2-55d0-4513-b971-f30902330f5e",sourceKind:"gallery_update",
    publicState:"published_gallery_update",primaryValue:16,relatedValues:[16,160,1600],label:"משפחה",
    streamAddedAt:"2026-12-14T10:00:00Z",occurredAt:"2026-12-12",mediaHref:"https://example.org/image",
    href:"/world?view=gallery&gallery=89&image=9013cfb2-55d0-4513-b971-f30902330f5e#gallery-source-9013cfb2-55d0-4513-b971-f30902330f5e"};
  const post = {id:"post:5164",sourceRef:"posts:5164",sourceKind:"post",publicState:"published_source_representation",
    sourcePublishedAt:"2026-12-13",postHref:"/post/serbia-factory-explosion-baric-ezekiel"};
  const read = (items,posts=[]) => discoveryScenes2029({discoveryItems:items},posts,Date.parse("2026-12-14T15:00:00Z"));
  const [first] = read([row,row],[post]);
  assert.equal(first.at,row.streamAddedAt);
  assert.equal(first.story,post.postHref);
  assert.deepEqual(first.numbers,[16,160,1600]);
  assert.equal(first.href,row.href);
  assert.equal(read([row,row]).length,1);
  assert.ok(!read([row],[{...post,publicState:"private"}])[0].story);
  for (const patch of [{sourceKind:"channel_update"},{publicState:"private"},{href:null},{mediaHref:null},{streamAddedAt:null},{streamAddedAt:"2027-01-01"}])
    assert.deepEqual(read([{...row,...patch}],[post]),[]);
  const code = {...post,id:"post:123",sourceRef:"posts:123",postHref:"/post/example",label:"קוד",tags:["קוד המציאות","26"]};
  assert.equal(read([row],[code,code]).length,2);
  assert.equal(read([row],[code])[1].code,true);
});

test("Haet expiry, edits and priority share one source identity, even while paused", () => {
  const now = Date.parse("2026-12-14T10:00:00Z");
  const notice = {id:"channel_updates:one",headline:"עדכון",notice:true,priority:90,at:new Date(now).toISOString()};
  const read = (rows,at) => discoveryScenes2029({haet:{rows}},[],at);
  for(const hours of [24,48,168]) {
    const until=now+hours*3600000;
    const row={...notice,expires:new Date(until).toISOString()};
    assert.equal(read([row,row],until-1).length,1);
    assert.equal(read([row],until).length,0);
    assert.equal(read([{...row,headline:"נערך",expires:new Date(until+1000).toISOString()}],until)[0].headline,"נערך");
  }
  assert.equal(read([{...notice,id:"two",priority:5},notice],now+1e9)[0].id,notice.id);
  assert.equal(read([],now).length,0);
  assert.equal(read([{...notice,expires:"bad"}],now).length,0);
});
test("Haet groups require the admitted public occurrence, retain exact lineage and stay unverified",()=>{
  const item={sourceKind:"group_message",publicState:"group_source_message_unverified",label:"העת הזאת",sourceRef:"channel_updates:12",
    at:"2026-01-01",href:"/world#group-source-12",stateLabel:"טרם נבדקה"};
  assert.equal(discoveryScenes2029({},[item,item])[0].context,item.stateLabel);
  assert.deepEqual(discoveryScenes2029({},[{...item,publicState:"hidden"}]),[]);
});

test("Haet history advances past the first page and refuses a stalled or failed cursor", async () => {
  const { readDiscoveryPages } = await import("../src/lib/research/systemFeedPublicSources2029.js");
  const query = source => () => ({ range: (from,to) => ({data:source.slice(from,to+1)}) });
  const all = Array.from({length:126},(_,id)=>({id}));
  for (const size of [12,40,120]) assert.deepEqual(await readDiscoveryPages(query(all),null,size),all);
  await assert.rejects(readDiscoveryPages(()=>({range:()=>({data:all})}),null,126),/did not advance/);
  await assert.rejects(readDiscoveryPages(()=>({range:()=>({error:Error("denied")})}),null,40),/denied/);
  await assert.rejects(readDiscoveryPages(query(all),AbortSignal.abort(),40),/abort/i);
});
