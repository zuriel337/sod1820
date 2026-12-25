// One comment system for the whole palace (ZURIEL 24.12.2026): places are recognised for reading, and that alone. Anchors and writing are separate permissions.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLACE_TYPES, PLACE_WRITE, placeSubject, placeWritable, ensureLikeAnchor, mergeLikeAnchor, readDiscussionAnchor, readDiscussionRoots, submitDiscussion, resolveDiscussion } from "../src/lib/community/communityDiscussion2029.js";

const spy = () => { const calls = []; const chain = new Proxy(() => chain, { get: (_, k) => k === "then" ? undefined : (...a) => { calls.push([String(k), a]); return k === "limit" || k === "range" ? Promise.resolve({ data: [], error: null }) : chain; } });
  return { calls, rpc: async (...a) => { calls.push(["rpc", a]); return { data: null, error: null }; }, from: (...a) => { calls.push(["from", a]); return chain; } }; };

test("a place is recognised by its own public address shape, never by an inherited name", () => {
  assert.deepEqual(PLACE_TYPES, ["number", "post", "topic", "book", "journey"]);
  for (const [t, id] of [["number", "358"], ["post", "5147"], ["topic", "1237"], ["book", "ahavat-torah"], ["journey", "משיח-358"], ["journey", "משיח-358#st-358-sefer"]]) assert.deepEqual(placeSubject(t, id), { type: t, id }, t + id);
  for (const [t, id] of [["number", "0"], ["number", "358#a"], ["number", "12345678"], ["book", "a#b"], ["topic", "a/b"], ["journey", "a#b#c"], ["journey", "#b"], ["journey", "a#"], ["life", "1"], ["home", "community"],
    ["constructor", "1"], ["toString", "1"], ["__proto__", "1"], ["hasOwnProperty", "1"]]) assert.equal(placeSubject(t, id), null, t + id);
});

test("a place is written to only where the one table says so, and none may hold an anchor", async () => {
  for (const t of PLACE_TYPES) { assert.equal(PLACE_WRITE[t], ["number", "post", "topic"].includes(t), t); assert.equal(placeWritable(t), PLACE_WRITE[t], t); }
  assert.equal(placeWritable("constructor"), false);
  for (const target of PLACE_TYPES.map(t => placeSubject(t, t === "journey" ? "x#st-1" : t === "book" || t === "topic" ? "x" : "358"))) {
    const c = spy();
    await assert.rejects(() => ensureLikeAnchor(target, c), /unknown subject/);
    assert.equal(await mergeLikeAnchor(target, c), false);
    assert.equal(await readDiscussionAnchor(target, c), null);
    if (placeWritable(target.type)) { assert.deepEqual(c.calls, []); continue; }
    await assert.rejects(() => submitDiscussion(target, { text: "תגובה" }, c), /place writing is not enabled/);
    await assert.rejects(() => submitDiscussion(target, { text: "תגובה", parent: { id: "11111111-1111-4111-8111-111111111111" }, root: "22222222-2222-4222-8222-222222222222" }, c), /place writing is not enabled/);
    assert.deepEqual(c.calls, [], "nothing is asked of the server for a place the client may not touch");
  }
});

test("a place room reads its roots by the exact place and never by a source id", async () => {
  const c = spy();
  const target = placeSubject("number", "358");
  assert.equal(await resolveDiscussion(target, c), target);
  const out = await readDiscussionRoots(target, c);
  assert.deepEqual(out, { ids: [], more: false });
  const eq = c.calls.filter(x => x[0] === "eq").map(x => x[1].join("="));
  assert.ok(eq.includes("target_type=number") && eq.includes("target_id=358") && eq.includes("origin=community_2029"), eq.join(","));
  await assert.rejects(() => readDiscussionRoots({ type: "number", id: "358#a" }, spy()), /unknown subject/);
});

test("source messages keep their rules: an anchor is still available, one discussion per message, an unknown type is refused", async () => {
  const c = { rpc: async () => ({ data: { id: "33333333-3333-4333-8333-333333333333", anchor: true }, error: null }) };
  assert.deepEqual(await ensureLikeAnchor({ type: "inbound_email", id: "12" }, c), { id: "33333333-3333-4333-8333-333333333333", anchor: true });
  await assert.rejects(() => submitDiscussion({ type: "life", id: "x" }, { text: "x" }, spy()), /unknown subject/);
  const src = readFileSync(new URL("../src/lib/community/communityDiscussion2029.js", import.meta.url), "utf8");
  assert.match(src, /__proto__: null/);
  assert.match(src, /!isPlace\(target\) && \(await readDiscussionRoots/);
});
