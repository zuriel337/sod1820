import { stationsFromResearchContext, reopenAtStation } from "../journeys2029/journeyPath2029.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { admittedOccurrence, messageTarget, findingTarget, worldStation } from "./worldReaderActions2029.js";
import { continueResearchPathContext } from "./researchPathRuntime.js";
import { mergeResearchContext } from "./researchContext.js";

const id = "50000000-0000-4000-8000-000000000001";
const mid = "60000000-0000-4000-8000-000000000002";
const ref = "channel_updates:" + mid, at = "2026-12-05T03:04:05.000Z";
const source = { id: mid, status: "intake", channel: "torat-haremez", contributor_id: id, created_at: at, text: "admin-body" };
const item = { readingKind: "group", sourceGroup: {key:source.channel}, sourceRef: ref, creatorSlug: "writer", at, fullText: "message-body" };
const finding = { family: "research_object", sourceId: id, statement: "בדיקה", access: "public", status: "candidate",
  sourceRef: ref, canonicalFindingHref: "/world?finding=" + id + "#finding-" + id,
  recordedCalculation: { expression: "אב", value: 3, method: "ragil" } };

test("intake needs independent exact admission by source, time and group", async () => {
  const href = await admittedOccurrence(ref+"#trace", source, async (key, options) => {
    assert.deepEqual([key, options], [ref, {at}]);
    return item;
  });
  assert.equal(href, messageTarget(ref, item).href);
  for (const change of [{ sourceRef: ref+"x" }, { at: "2026-12-05T03:04:06Z" }, { creatorSlug: "" },
    { readingKind: "published" }, { sourceGroup: {key: "wrong"} }]) {
    assert.equal(await admittedOccurrence(ref, source, async () => ({ ...item, ...change })), null);
  }
  assert.equal(await admittedOccurrence(ref, source, async () => null), null);
  await assert.rejects(admittedOccurrence(ref, source, async () => { throw Error("offline"); }), /offline/);
});
test("private, expired, malformed and mismatched sources never issue a request", async () => {
  for (const change of [{ id }, { status: "private" }, { expires_at: at }, {expires_at: "invalid"}, { created_at: null }, {contributor_id: null}]) {
    assert.equal(await admittedOccurrence(ref, { ...source, ...change }, assert.fail, Date.parse(at)), null);
  }
  assert.equal(messageTarget(ref, {state:"access_filtered"}),null);
  assert.equal(messageTarget(ref, {...item,at:"bad"}),null);
  assert.equal(messageTarget(ref+"#extra", {state:"ready"}),null);
});
test("public target only, no arbitrary URL or private finding context", () => {
  assert.equal(findingTarget({...finding, access:"private"}),null);
  assert.equal(findingTarget({...finding, canonicalFindingHref:"/world?admin=1"}),null);
  for (const href of ["//invalid", "/world?admin=1", "/world?study=1", "/world?returnTo=x", "/worldX", "https://invalid/"]) {
    assert.equal(worldStation({...findingTarget(finding),href}),null);
  }
});
test("a finding and its exact source are distinct stations on the same ResearchPath", () => {
  const first = worldStation(findingTarget(finding));
  const second = worldStation(messageTarget(ref, item));
  let ctx = null;
  function add(options) {
    const result = continueResearchPathContext(mergeResearchContext(ctx, options.context), options);
    assert.ok(result.ok);
    ctx = result.context;
    return result.changed;
  }
  assert.equal(add(first),true);
  assert.equal(add(first),false);
  assert.equal(add(second),true);
  assert.equal(add(second),false);
  const [a,b] = ctx.journey.pendingSteps;
  assert.equal(ctx.journey.pendingSteps.length,2);
  assert.equal(a.station_key, "research_object:"+id);
  assert.deepEqual([a.selection.findingId,a.selection.sourceRef,a.selection.expression,a.selection.method,a.selection.resultValue],
    [id,ref,"אב","ragil",3]);
  assert.equal(b.selection.sourceRef,ref);
  assert.equal(b.href,second.href);
  assert.equal(b.selection.resultValue,null);
  const stations = stationsFromResearchContext(ctx);
  assert.deepEqual(stations.map(s => s.href), [first.href, second.href]);
  const back = reopenAtStation(stations[0], ctx);
  assert.equal(back.href, first.href);
  const { findingId, sourceRef, expression, method, resultValue, locator } = back.context.selection;
  assert.deepEqual([findingId, sourceRef, expression, method, resultValue, locator],
    [id, ref, "אב", "ragil", 3, "#finding-" + id]);
  const next = reopenAtStation(stations[1], back.context, { position: 1 });
  assert.equal(next.href, second.href);
  assert.equal(next.context.selection.sourceRef, ref);
  assert.equal(next.context.selection.findingId, null);
  assert.equal(next.context.selection.resultValue, null);
  assert.doesNotMatch(JSON.stringify(stations), /admin-body|message-body/);
  assert.doesNotMatch(JSON.stringify(ctx),/admin-body|message-body/);
});
test("number and phrase selections preserve method, spelling and return location", () => {
  for (const type of ["number","phrase"]) {
    const href="/world?view=explore&kind=languages#row";
    const step=worldStation({type,id:"76",label:"76",sourceRef:ref,href,expression:"אב",method:"ragil",resultValue:0});
    assert.equal(step.href,href);
    assert.equal(step.context.selection.resultValue,0);
    assert.equal(step.context.selection.locator,"#row");
  }
});
