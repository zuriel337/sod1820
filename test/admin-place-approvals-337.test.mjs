// "כאן · קהילה אחת" (ZURIEL 25.12.2026, 337): the administrator's waiting list. The same row is approved, never copied; a failed read is not an empty list.
import test from "node:test";
import assert from "node:assert/strict";
import { approvePlaceRow, hidePlaceRow, placeApprovalRow, readPlaceApprovals } from "../src/lib/admin2029/placeApprovals2029.js";
import { frontTiles, pendingApprovals, readAdminFront } from "../src/lib/admin2029/adminFront2029.js";

const raw = over => ({ id: "10000000-0000-4000-8000-000000000001", origin: "community_2029", status: "pending", deleted_at: null, thread_hidden_at: null, target_type: "number", target_id: "358",
  intent: "תצפית", author_name: "נועה", title: null, body: "רמז לבדיקה", image_url: null, gematria_claim: null, created_at: "2026-12-25T15:00:00Z", ...over });
const client = (answer, calls = []) => { const chain = { rpc: (...a) => (calls.push(["rpc", ...a]), chain), select: (...a) => (calls.push(["select", ...a]), chain), eq: (...a) => (calls.push(["eq", ...a]), chain),
  in: (...a) => (calls.push(["in", ...a]), Promise.resolve(answer)) }; return chain; };

test("one waiting contribution reads in the reader's words, with the page it was written in", () => {
  assert.deepEqual([placeApprovalRow(raw()).kind, placeApprovalRow(raw()).where, placeApprovalRow(raw()).href], ["רמז", "המספר 358", "/number/358"]);
  assert.equal(placeApprovalRow(raw({ target_type: "topic", target_id: "geula" })).href, "/topic/geula");
  assert.equal(placeApprovalRow(raw({ target_type: "post", target_id: "5144" })).href, null, "a post is stored by its number; no guessed address");
  const gem = placeApprovalRow(raw({ intent: "גימטריה", gematria_claim: { value: 358, claim: "נחש", method: "רגיל" } }));
  assert.equal(gem.kind, "גימטריה"); assert.equal(gem.gematria.value, 358);
  const image = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/community/a/b.png";
  assert.equal(placeApprovalRow(raw({ intent: "מקור", image_url: image })).kind, "תמונה");
  assert.equal(placeApprovalRow(raw({ intent: "מקור", image_url: "https://example.com/x.png" })).image, null, "a foreign address is never loaded");
});

test("only what waits in a place of the site is listed", () => {
  for (const over of [{ status: "approved" }, { origin: "openweb" }, { deleted_at: "2026-12-25" }, { thread_hidden_at: "2026-12-25" }, { target_type: null, target_id: null }, { target_type: "home", target_id: "community" }, { target_type: "book", target_id: "x" }])
    assert.equal(placeApprovalRow(raw(over)), null, JSON.stringify(over));
});

test("the reader is the existing administrator function, oldest first, and a failure is not an empty list", async () => {
  const calls = [], rows = [raw({ id: "b", created_at: "2026-12-25T16:00:00Z" }), raw({ id: "a" })];
  assert.deepEqual((await readPlaceApprovals(client({ data: rows, error: null }, calls))).map(r => r.id), ["a", "b"]);
  assert.equal(calls[0][1], "admin_pending_contributions"); assert.deepEqual(calls.find(c => c[0] === "eq").slice(1), ["origin", "community_2029"]); assert.deepEqual(calls.find(c => c[0] === "in").slice(1), ["target_type", ["number", "post", "topic"]]);
  await assert.rejects(readPlaceApprovals(client({ data: null, error: { message: "not authorized" } })));
  await assert.rejects(readPlaceApprovals(client({ data: null, error: null })));
});

test("approval publishes the same row and never copies it; hiding deletes nothing", async () => {
  const sent = []; const write = async (...a) => { sent.push(a); };
  await approvePlaceRow("x", write); await hidePlaceRow("y", write);
  assert.deepEqual(sent, [["x", { canonical: false, project: false }], ["y", "hidden"]]);
});

test("the front counts what waits, and an unread list stays unread", async () => {
  assert.equal(pendingApprovals({ counters: { hints_pending: 1 } }, [], [1, 2]).total, 3);
  assert.equal(pendingApprovals(null, null, null).total, null);
  const tile = front => frontTiles(front).find(t => t.id === "approvals");
  assert.match(tile(await readAdminFront({ readPlaceApprovals: async () => [1, 2] }, { today: "2026-12-25" })).note, /תרומות מכאן 2/);
  assert.equal(tile(await readAdminFront({ readPlaceApprovals: async () => { throw new Error("x"); } }, { today: "2026-12-25" })).value, null);
});
