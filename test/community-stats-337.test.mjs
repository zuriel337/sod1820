import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { communityBaseline as base, communityLifetime, communityMetrics, readNewMessageCount } from "../src/lib/community/communityStats2029.js";
import { discoveryTotals } from "../src/lib/research/discoveryCenter2029.js";

const proof = { version:1, source:base.source, after:base.countedAt, first_publications:2 };
const week = { version:1, state:"measured", hours:168, threshold:{events:10,sessions:5},
  sections:[{section:"world",views:1700},{section:"community",views:42,sessions:31}], added:{community_messages:13} };
const stats = { writers_with_public_material:15, ciphers_public:55, research_public:89, replies:21 };

test("337 • exact verified OpenWeb snapshot and microsecond boundary", () => {
  const raw = readFileSync(new URL("../src/lib/community/communityPublicStats2029.json", import.meta.url));
  assert.equal(createHash("sha1").update("blob " + raw.length + "\0").update(raw).digest("hex"),"629c3b6fa3eb501ebd4b3c2d9be363ff433eefe8");
  assert.equal(base.kind,"verified_snapshot");
  assert.equal(base.messages,134856);
  assert.equal(communityLifetime({community_publications:proof}),134858);
  assert.equal(communityLifetime({community_publications:{...proof, first_publications:0}}),134856);
});

test("337 • never add rolling snapshots, imports, duplicate responses, stale counts or failures", () => {
  const old = communityLifetime({community_publications:proof});
  assert.equal(communityLifetime({ ...week, community_messages_total:174, contributions:22 }),null);
  assert.equal(communityLifetime(null, old),old);
  for (const override of [{},{version:2},{source:"openweb"},{after:"2026-10-31T07:40:40.267Z"},
    ...[0,1,-3,NaN,1.7,Number.MAX_SAFE_INTEGER,"6",null,true].map(first_publications => ({first_publications}))]) {
    assert.equal(communityLifetime({community_publications:{...proof,...override}},old),old);
  }
  assert.equal(communityLifetime({community_publications:{...proof, first_publications:3}},old),old+1);
});

test("337 • one weekly section from TI, site totals from D1, discoveries distinct from attachments", () => {
  const feed = {world_activity:{items:[], periods:{week:{discovery:0,attachment:70}}}};
  const metrics = communityMetrics({week,stats,feed});
  assert.deepEqual(metrics, {views:42,added:13,writers:15,ciphers:55,research:89,replies:21,discoveries:0,attachments:70});
  for (const {key,value} of discoveryTotals(stats)) assert.equal(metrics[key],value);
  assert.equal(communityMetrics({stats:{replies:0}}).replies,0);
  assert.equal(communityMetrics({stats:{replies:true}}).replies,null);
  assert.equal(communityMetrics({feed:{world_activity:{items:[], periods:{week:{attachment:70}}}}}).discoveries,null);
  assert.ok(Object.values(communityMetrics({})).every(value => value === null));
});

test("337 • no inferred entrances, per-message views or off-window section totals", () => {
  for (const override of [{version:2},{state:"refreshing"},{hours:720},{threshold:null},{threshold:{events:43}},
    {sections:[]},{sections:[week.sections[1],week.sections[1]]},{sections:[{section:"community",views:"42"}]}]) {
    assert.equal(communityMetrics({week:{...week,...override}}).views,null);
  }
  assert.equal(communityMetrics({week:{...week,hours:24}}).added,null);
});

test("337 • the counter keeps the snapshot until community_new_message_count_v1 exists, and never shows a broken value", async () => {
  const answer = reply => readNewMessageCount({ rpc: async name => { assert.equal(name, "community_new_message_count_v1"); return reply; } });
  assert.equal(await answer({ data: null, error: { code: "PGRST202" } }), null);
  assert.equal(await answer({ data: 41, error: null }), 41);
  assert.equal(await answer({ data: "41", error: null }), 41);
  for (const data of [null, -1, 1.5, "x"]) assert.equal(await answer({ data, error: null }), null);
});
