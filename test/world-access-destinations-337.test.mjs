import test from "node:test";
import assert from "node:assert/strict";
import { getPublicResearchClient } from "../src/lib/research/researchViewMode.js";
import { fetchAccessPage } from "../src/lib/research/worldAccessReader2029.js";
import { worldExactSourceHref } from "../src/lib/research/worldExactSource2029.js";

const id = n => "10000000-0000-4000-8000-" + String(n).padStart(12,"0");
const ref = n => "channel_updates:" + id(n);
const candidate = (n,patch={}) => ({id:id(n+100),source:"channel_updates",source_ref:ref(n),
  statement:"תוכן מועמד אינו ראוי להצגה", privacy_scope:"public", status:"candidate",kind:"observation", ...patch});
const message = (n,patch={}) => ({id:id(n),channel:"torat-haremez",text:"הודעת מקור",page_only:false,
  created_at:"2026-08-04T18:50:31Z",status:"live",expires_at:null,...patch});

// Intercept only the reader client in this test. No session, real token or network.
function fixture(t, tables) {
  const client = getPublicResearchClient();
  t.mock.method(client,"rpc",async()=>({data:[]}));
  t.mock.method(client,"from", table=>{
    let rows=tables[table] || [];
    const request = {
      select(){return request;}, order(){return request;}, abortSignal(){return request;},
      range(a,b){rows=rows.slice(a,b+1);return request;},
      eq(k,v){rows=rows.filter(r=>String(r[k])===String(v));return request;},
      neq(k,v){rows=rows.filter(r=>r[k]!==v);return request;},
      in(k,ids){rows=rows.filter(r=>ids.includes(r[k]));return request;},
      or(clause){
        assert.match(clause,/^expires_at.is.null,expires_at.gt\./);
        rows=rows.filter(r=>!r.expires_at || Date.parse(r.expires_at)>Date.now());return request;
      },
      then(accept){return accept({data:rows,count:rows.length});}
    };
    return request;
  });
}
test("held candidate opens its independently readable source without projecting a finding",async t=>{
  fixture(t,{research_objects:[candidate(1)],channel_updates:[message(1)]});
  for(const admin of [false,true]){
    const {items:[card]}=await fetchAccessPage("research",0,admin);
    assert.equal(card.href,worldExactSourceHref(ref(1)));
    assert.match(card.action,/הודעת המקור/);
    assert.match(card.note,/טרם אומת/);
    assert.equal(Boolean(card.reviewHref),admin);
    assert.ok(!card.research && !card.source && !JSON.stringify(card).includes(candidate(1).statement));
  }
});
test("an eligible sibling does not unlock private, scoped, expired, outside or unavailable material",async t=>{
  fixture(t,{
    research_objects:[candidate(1),candidate(1,{id:id(102),meta:{personal_scope:"person_only"}}),
      candidate(3),candidate(4),candidate(5),candidate(6),candidate(7),candidate(8),
      candidate(1,{id:id(109),source_ref:ref(1)+"#other"}),candidate(1,{id:id(110),privacy_scope:"private"})],
    channel_updates:[message(1),message(3,{page_only:true}),message(4,{channel:"or-geula"}),
      message(5,{expires_at:"2023-01-01T00:00:00Z"}),message(6,{status:"draft"}),message(7,{text:""})]
  });
  const {items}=await fetchAccessPage("research",0,false);
  assert.equal(items.length,9);
  assert.ok(items[0].href);
  for(const item of items.slice(1))assert.ok(item.gap && !item.href && !item.reviewHref && !item.source);
});
test("a verified channel exit uses the occurrence UUID, never embeds excluded media or trusts the asset alone",async t=>{
  const media="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/fixture.mp4";
  const asset=n=>({public_id:String(n).padStart(32,"0"),video_kind:"selfhost",media_url:media,
    primary_source_type:"channel_update",primary_source_id:id(n)});
  const channel=(n,changes)=>message(n,{channel:"or-geula",image_url:media,...changes});
  fixture(t,{video_media_assets_v1:[1,2,3,4,5].map(asset),channel_updates:[channel(1),channel(2,{page_only:true}),
    channel(3,{image_url:media.replace("fixture","another")}),channel(4,{status:"draft"}),message(5,{image_url:media})]});
  const {items}=await fetchAccessPage("video",0,false);
  assert.equal(items[0].href,"/or-geula/video/"+id(1));
  assert.ok(!items[0].video && !JSON.stringify(items[0]).includes(media));
  for(const item of items.slice(1,4))assert.ok(item.gap && !item.href);
  assert.equal(items[4].href,"/video/"+asset(5).public_id);
  assert.equal(items[4].video.media_url,media);
});
