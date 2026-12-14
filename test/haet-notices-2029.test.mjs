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
    [{id:"channel:"+row.id, headline:row.text, href:null, expires:null}]);
  assert.equal(projectHaetNotices([{...row,link_url:"/number/16"}],now)[0].href,"/number/16");
});

test("one bounded public query for the strip, ordered by priority and scoped to owner messages", async () => {
  const reads = [];
  const client = createClient("https://example.invalid", "fixture", {global:{fetch:async (url, init)=>{
    if (!String(url).includes("/channel_updates")) return Response.json([]);
    reads.push({url:new URL(url),method:init.method});
    return Response.json([row]);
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
