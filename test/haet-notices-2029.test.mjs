import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { projectHaetNotices, fetchSystemFeedPublicSources2029 } from "../src/lib/research/systemFeedPublicSources2029.js";

const row = { id: "10000000-0000-4000-8000-000000000001", text: "הודעה מהמערכת", status: "live",
  channel: "site-news", source: "admin", page_only: false, created_at: "2026-01-01T00:00:00Z", expires_at: null };
test("only current public admin notices reach the strip, with no private fields or unsafe destinations", () => {
  const now = Date.parse("2026-01-02T00:00:00Z");
  for (const patch of [{status:"hidden"}, {page_only:true}, {source:"intake"}, {channel:"or-geula"},
    {created_at:"2026-01-03"}, {expires_at:new Date(now).toISOString()}, {expires_at:"invalid"}]) {
    assert.deepEqual(projectHaetNotices([{...row,...patch}], now), []);
  }
  assert.deepEqual(projectHaetNotices([{...row, link_url:"https://example.com/", metadata:"private"}, row], now),
    [{id:"channel:"+row.id, headline:row.text, href:null, expires:Date.parse("2026-01-08T00:00:00Z")}]);
  assert.equal(projectHaetNotices([{...row,link_url:"/number/16"}],now)[0].href,"/number/16");
});

test("one bounded public query for the strip, ordered by priority and scoped to owner messages", async () => {
  const reads = [];
  const client = createClient("https://example.invalid", "fixture", {global:{fetch:async (url, init)=>{
    if (!String(url).includes("/channel_updates")) return Response.json([]);
    if (!new URL(url).searchParams.has("ext_msg_id")) return Response.json([]);
    reads.push({url:new URL(url),method:init.method});
    return Response.json([{...row,created_at:new Date(Date.now()-10000).toISOString()}]);
  }}});
  const result = await fetchSystemFeedPublicSources2029({client,siteUpdatesOnly:true,includeNotices:true});
  assert.equal(result.notices[0].headline,row.text);
  assert.equal(result.discoveryItems.length,0);
  assert.equal(reads.length,1);
  assert.equal(reads[0].method,"GET");
  const q=reads[0].url.searchParams;
  assert.equal(q.get("topics"),"cs.{העת הזאת}");
  assert.equal(q.get("ext_msg_id"),"like.haet337:%");
  assert.equal(q.get("channel"),"eq.site-news");
  assert.equal(q.get("source"),"eq.admin");
  assert.equal(q.get("status"),"eq.live");
  assert.equal(q.get("page_only"),"eq.false");
  assert.equal(q.get("limit"),"12");
  assert.equal(q.get("order"),"priority.desc,created_at.desc,id.desc");
  assert.doesNotMatch(q.get("select"),/ext_msg_id|metadata|contributor/);
});

import { weeklyUpdates2029, discoveryScenes2029 } from "../src/components/experience2029/discoveryScenes2029.js";
import { feedHref } from "../src/lib/systemFeed2029.js";

test("seven days from proof, independent of technical edits and event dates", () => {
  const now = Date.parse("2026-12-15T12:00Z");
  const ago = days => new Date(now - days*86400000).toISOString();
  const post = {kind:"source",id:"post:5112",sourceRef:"posts:5112",label:"טיסה",href:"/post/flight",sourceKind:"post",
    publicState:"published_source_representation",sourcePublishedAt:ago(6),sourceUpdatedAt:ago(0)};
  const read = patch => weeklyUpdates2029([{...post,...patch}],feedHref,now);
  assert.equal(read({}).length,1);
  for (const days of [7,8,-1]) assert.equal(read({sourcePublishedAt:ago(days)}).length,0);
  assert.equal(read({sourcePublishedAt:ago(8),sourceUpdate:{at:ago(2)}}).length,1);
  assert.equal(read({publicState:"private"}).length,0);
  assert.equal(read({expiresAt:ago(0)}).length,0);
  assert.equal(weeklyUpdates2029([post,post],feedHref,now).length,1);
  assert.equal(projectHaetNotices([{...row,created_at:ago(8)}],now).length,0);
  assert.equal(projectHaetNotices([{...row,created_at:ago(1),expires_at:ago(-1)}],now)[0].expires,Date.parse(ago(-1)));
  const gallery = {kind:"source",id:"gallery:16",sourceKind:"gallery_update",sourceRef:"gallery_images:9013cfb2-55d0-4513-b971-f30902330f5e",
    publicState:"published_gallery_update",mediaHref:"/media/a.webp",href:"/world?view=gallery&item=16",primaryValue:16,
    relatedValues:[16,160,1600],label:"משפחה",streamAddedAt:ago(1),occurredAt:ago(50)};
  const [family]=discoveryScenes2029({discoveryItems:[gallery]},[],now);
  assert.equal(family.mediaHref,gallery.mediaHref);
  assert.ok(family.family);
  assert.equal(weeklyUpdates2029([gallery],feedHref,now)[0].value,16);
});

import { tickerCopy2029 } from "../src/components/experience2029/discoveryScenes2029.js";
test("crane replaces the seal only on the precise system notice and a changed message never inherits its translation", () => {
  const scene = { id:"channel:"+row.id, headline:"אתם עוד לא רואים הכול, אבל מתחת לפני השטח מתרחשת כאן בנייה מסיבית" };
  assert.equal(tickerCopy2029(scene,false).art,"crane");
  assert.equal(tickerCopy2029(scene,true).lang,"en");
  assert.equal(tickerCopy2029({...scene,id:"posts:1"},true).art,null);
  const edit = {...scene,headline:scene.headline+"!"};
  assert.equal(tickerCopy2029(edit,true).text,edit.headline);
  assert.equal(tickerCopy2029({...scene,headline:"כאן נבנית מערכת חדשה לחקר הצופן התנ״כי"},false).art,"matrix");
  assert.equal(tickerCopy2029({...scene,headline:"הירשמו לעדכונים, הרבה הפתעות בדרך!"},true).art,"invite");
});
