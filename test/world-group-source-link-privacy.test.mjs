import test from "node:test";
import assert from "node:assert/strict";
import { redactGroupText } from "../src/lib/research/worldGroupSource.js";
import { readWorldChannelOccurrence } from "../src/lib/research/worldChannelOccurrence2029.js";
import { worldChannelOccurrenceHref } from "../src/lib/research/worldContributorSourceLocator.js";

for (const url of [
  "https://sod1820.co.il/world#access_token=synthetic-token",
  "https://sod1820.co.il/number/1820?x=owner%40example.invalid",
  "https://sod1820.co.il/world#owner@example.invalid",
  "https://sod1820.co.il/2029/me/research",
  "https://sod1820.co.il:8443/world",
]) test("public source link admission must not preserve a private destination or embedded contact: " + url.split(/[?#]/)[0], () => {
  const text = redactGroupText("מקור " + url);
  assert.equal(text, "מקור [קישור]");
});

test("ordinary public source links and calendar dates survive without exposing nearby contact details", () => {
  const text = redactGroupText("4.11.2026 https://sod1820.co.il/number/1820?method=regular https://youtu.be/public-video-abc?t=4 owner@example.invalid +972-50-123-4567");
  assert.ok(text.includes("4.11.2026"));
  assert.ok(text.includes("https://sod1820.co.il/number/1820?method=regular"));
  assert.ok(text.includes("https://youtu.be/public-video-abc?t=4"));
  assert.ok(!text.includes("owner@example.invalid")); assert.ok(!text.includes("123-4567"));
});

test("an exact group permalink needs public proof of both identity and publication time and cannot fall back to private data", async () => {
  const id = "3728b380-eecb-4c8c-9d33-76e05f522531";
  const sourceRef = `channel_updates:${id}`;
  const at = "2026-11-29T10:56:06.000Z";
  const calls = [];
  let groupProof = true;
  const client = {
    from() { throw new Error("group reading cannot use the raw channel table"); },
    async rpc(name, args) {
      calls.push([name, args]);
      return { data: [{ id, created_at: at, group_proof: groupProof, proof_basis: "verified_phone_unique",
        contributor_slug: "tzvi-opoc", group_channel: "torat-haremez", body: "הודעת בדיקה sender@example.invalid" }], error: null };
    },
  };
  const item = await readWorldChannelOccurrence(sourceRef, { at, client });
  assert.equal(item.sourceRef, sourceRef);
  assert.equal(item.at, at);
  assert.equal(item.fullText.includes("sender@example.invalid"), false);
  assert.deepEqual(calls, [["world_group_source_arrivals_v2", { p_limit: 40, p_before: "2026-11-29T10:56:06.001Z" }]]);
  assert.equal(await readWorldChannelOccurrence(sourceRef, { at: "2026-11-29T10:56:05.000Z", client }), null);
  groupProof = false;
  assert.equal(await readWorldChannelOccurrence(sourceRef, { at, client }), null);
  assert.match(worldChannelOccurrenceHref(sourceRef, { at, via: "zvi" }), new RegExp(`#source-occurrence-${id}$`));
});

test("an exact channel lookup is by UUID and drops a private row even if an unexpected client returned it", async () => {
  const id = "cd3fd885-cd5e-410e-8b00-a8faf3a73984";
  const sourceRef = `channel_updates:${id}`;
  const calls = [];
  let status = "private";
  const client = { from(table) {
    calls.push(table);
    return { select: () => ({ eq: (key, value) => {
      calls.push([key, value]);
      return { data: [{ id, status, text: "טקסט מקור", credit: "קרדיט שמור" }], error: null };
    } }) };
  } };
  assert.equal(await readWorldChannelOccurrence(sourceRef, { client }), null);
  assert.deepEqual(calls, ["channel_updates", ["id", id]]);
  status = "live";
  const item = await readWorldChannelOccurrence(sourceRef, { client });
  assert.equal(item.fullText, "טקסט מקור");
  assert.equal(item.creator, "קרדיט שמור");
  assert.equal(item.attributionPending, true);
});
