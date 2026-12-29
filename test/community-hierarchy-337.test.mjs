// The hierarchy of the two communities (ZURIEL 26.12.2026, 337): one thread infrastructure, two doors; one shared reader. Nothing here is a second store.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COMMUNITIES, REMEZ_OPEN, communityEntry, communityOf, discussionHref, doorOf } from "../src/lib/community/communityHierarchy2029.js";
import { communityThreadHref } from "../src/lib/community/hereCommunity2029.js";
import { RECENT_MAX, groupShare, placeShare, placeSource, readRecentShares } from "../src/lib/community/communityRecent2029.js";

const ID = "0f0e0d0c-0b0a-4908-8706-050403020100";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const row = (over = {}) => ({ id: ID, parent_id: null, origin: "community_2029", target_type: "post", target_id: "5147", status: "approved", deleted_at: null, thread_hidden_at: null, research_state: "discussion",
  intent: "תגובה", author_name: "חבר", title: null, body: "תגובה במקום", image_url: null, gematria_claim: null, reactions: {}, created_at: "2026-12-26T08:00:00Z", ...over });

test("the shipped state: the door of קהילת הרמז is closed", () => { assert.equal(REMEZ_OPEN, false); assert.equal(communityEntry().id, "classic"); });

test("which community a thing belongs to", () => {
  for (const type of ["number", "post", "topic", "book", "journey"]) assert.equal(communityOf({ target_type: type }), "remez", type);
  for (const type of ["channel_update", "research_object", "els", "inbound_email"]) assert.equal(communityOf({ type }), "remez", type);
  for (const sourceKind of ["group_message", "channel_update", "mail_message", "world_finding"]) assert.equal(communityOf({ sourceKind }), "remez", sourceKind);
  assert.equal(communityOf({ target_type: "home", target_id: "community" }), "classic", "the chat room itself stays the chat");
  for (const nothing of [undefined, null, {}, { target_type: null }, { type: "constructor" }, { type: "toString" }, { sourceKind: "other" }]) assert.equal(communityOf(nothing), "classic");
});

test("closed: every thread opens in the classic chat, at the exact thread", () => {
  for (const subject of [undefined, { type: "post" }, { target_type: "number" }, { sourceKind: "group_message" }]) assert.equal(discussionHref(ID, subject), "/community/chat?thread=" + ID);
  assert.equal(communityThreadHref(ID), "/community/chat?thread=" + ID, "without a subject it is exactly what it always was");
  assert.equal(communityThreadHref(ID, { type: "post" }), "/community/chat?thread=" + ID);
  assert.equal(doorOf({ type: "post" }).name, "צ׳אט הקהילה", "the label says where the link really leads");
});

test("open: a discussion of the site opens in קהילת הרמז, the chat stays the chat", () => {
  const open = { open: true };
  assert.equal(discussionHref(ID, { type: "post" }, open), "/community?view=stream&thread=" + ID);
  assert.equal(discussionHref(ID, { sourceKind: "group_message" }, open), "/community?view=stream&thread=" + ID);
  assert.equal(discussionHref(ID, { target_type: "home" }, open), "/community/chat?thread=" + ID);
  assert.equal(discussionHref(ID, undefined, open), "/community/chat?thread=" + ID);
  assert.equal(doorOf({ type: "number" }, open), COMMUNITIES.remez);
  assert.equal(communityEntry(open).path, "/community?view=stream");
  assert.equal(discussionHref("a b&c", { type: "post" }, open), "/community?view=stream&thread=a%20b%26c", "the id is encoded");
});

test("a place has a label, and a link only where the route exists", () => {
  assert.deepEqual(placeSource("number", "358"), { kind: "place", type: "number", id: "358", label: "דף המספר 358", href: "/number/358" });
  assert.equal(placeSource("topic", "tiferet").href, "/topic/tiferet");
  assert.equal(placeSource("book", "ahavat-torah").href, "/book/ahavat-torah");
  assert.equal(placeSource("post", "5147").href, null, "no slug, no guessed link");
  assert.equal(placeSource("post", "5147", { 5147: "my-post" }).href, "/post/my-post");
  assert.equal(placeSource("journey", "x#st-1").href, null, "no public route yet");
});

test("a share is the same row and the same identity, with its source and its thread", () => {
  const share = placeShare(row({ target_type: "number", target_id: "358" }), {});
  assert.equal(share.id, ID); assert.equal(share.author, "חבר"); assert.equal(share.text, "תגובה במקום");
  assert.equal(share.source.href, "/number/358"); assert.equal(share.community, "remez"); assert.equal(share.threadHref, "/community/chat?thread=" + ID);
  assert.equal(placeShare(row({ parent_id: "11111111-1111-4111-8111-111111111111" }), {}), null, "a reply is not a share of its own");
  assert.equal(placeShare(row({ status: "pending" }), {}), null);
  assert.equal(placeShare(row({ deleted_at: "2026-12-01T00:00:00Z" }), {}), null);
  assert.equal(placeShare(row({ thread_hidden_at: "2026-12-01T00:00:00Z" }), {}), null);
  assert.equal(placeShare(row({ origin: "openweb" }), {}), null, "only the origin of the places");
  assert.equal(placeShare(row({ research_state: "like_anchor" }), {}), null, "a like-holder is never a share");
  assert.ok(!JSON.stringify(share).match(/sender_jid|phone|@/), "no private identifier");
});

test("a group arrival carries its source label and no author", () => {
  const item = { sourceKind: "group_message", sourceRef: "channel_updates:77", arrivalAt: "2026-12-26T07:00:00Z", fullText: "x".repeat(900), sourceGroup: { key: "nonexistent" }, creator: { phone: "050" } };
  const share = groupShare(item);
  assert.equal(share.kind, "group"); assert.equal(share.author, null); assert.equal(share.community, "remez"); assert.equal(share.threadHref, null);
  assert.equal(share.text.length, 600, "clipped"); assert.ok(!JSON.stringify(share).includes("050"), "the creator is not carried");
});

// a chain that answers like the supabase client, recording the calls
function client(tables) {
  const calls = [];
  const make = table => { const chain = { then: (ok, no) => Promise.resolve(tables[table] instanceof Error ? { data: null, error: tables[table] } : { data: tables[table], error: null }).then(ok, no) };
    for (const m of ["select", "eq", "in", "is", "or", "order", "limit", "range"]) chain[m] = (...args) => { calls.push([table, m, ...args]); return chain; }; return chain; };
  return { from: table => make(table), calls };
}

test("the reader merges places and groups, newest first, one record once", async () => {
  const c = client({ research_contributions: [row({ id: "00000000-0000-4000-8000-000000000001", created_at: "2026-12-26T06:00:00Z", target_id: "5147" }), row({ id: "00000000-0000-4000-8000-000000000002", created_at: "2026-12-26T09:00:00Z", target_type: "number", target_id: "7" })], posts: [{ id: 5147, slug: "my-post" }] });
  const groups = Object.assign([{ id: "channel_updates:1", kind: "group", at: "2026-12-26T08:00:00Z", text: "ג", author: null, source: { label: "קבוצה" }, community: "remez", threadHref: null }], {});
  const out = await readRecentShares(c, { readers: { groups: async () => groups } });
  assert.deepEqual(out.items.map(i => i.id), ["00000000-0000-4000-8000-000000000002", "channel_updates:1", "00000000-0000-4000-8000-000000000001"]);
  assert.equal(out.items[2].source.href, "/post/my-post"); assert.deepEqual(out.failed, []);
  const dup = await readRecentShares(c, { includes: ["places"], readers: {} });
  assert.equal(dup.items.length, 2);
});

test("a failing source is reported and the others still answer; a partial one is reported too", async () => {
  const c = client({ research_contributions: [row()], posts: [] });
  const out = await readRecentShares(c, { readers: { groups: async () => { throw Error("down"); } } });
  assert.deepEqual(out.failed, ["groups"]); assert.equal(out.items.length, 1);
  const partial = await readRecentShares(c, { readers: { groups: async () => Object.assign([], { partial: true }) } });
  assert.deepEqual(partial.failed, ["groups"]);
  const bad = await readRecentShares(client({ research_contributions: new Error("x") }), { includes: ["places"] });
  assert.deepEqual(bad.failed, ["places"]); assert.deepEqual(bad.items, [], "an unanswered source is a failure, not an empty success");
});

test("the reader reads only: approved, undeleted, unhidden roots of the places; the limit is clamped", async () => {
  const c = client({ research_contributions: [row()], posts: [{ id: 5147, slug: "s" }] });
  await readRecentShares(c, { includes: ["places"], limit: 9999 });
  const called = c.calls.filter(call => call[0] === "research_contributions");
  const has = (m, ...a) => called.some(call => call[1] === m && a.every((x, i) => JSON.stringify(call[2 + i]) === JSON.stringify(x)));
  assert.ok(has("eq", "status", "approved") && has("is", "deleted_at", null) && has("is", "thread_hidden_at", null) && has("is", "parent_id", null) && has("eq", "origin", "community_2029"));
  assert.ok(has("limit", RECENT_MAX), "clamped to the maximum");
  assert.ok(has("in", "target_type", ["number", "post", "topic", "book", "journey"]));
});

test("no second thread infrastructure: the new modules read, route and label only", () => {
  for (const file of ["src/lib/community/communityHierarchy2029.js", "src/lib/community/communityRecent2029.js"]) {
    const source = read(file);
    assert.ok(!/\.rpc\(|\.insert\(|\.upsert\(|\.update\(|\.delete\(|localStorage|sessionStorage|createContext|new Map\(\)/.test(source.replace(/\/\/.*$/gm, "")), file + " must not write, cache or keep a store");
  }
});

test("the shell and the entry never import the hierarchy or the reader statically", () => {
  for (const file of ["src/components/experience2029/SystemFrame2029.jsx", "src/components/experience2029/Sod2029Shell.jsx", "src/main.jsx", "src/App.jsx"]) {
    let source = ""; try { source = read(file); } catch { continue; }
    assert.ok(!/communityHierarchy2029|communityRecent2029/.test(source), file);
  }
});

test("wiring: the room of a place opens each thread through the door that belongs to it", () => {
  const room = read("src/components/experience2029/HereCommunity2029.jsx");
  assert.match(room, /communityThreadHref\(row\.id, \{ type: place\.type \}\)/);
  assert.match(room, /doorOf\(\{ type: place\.type \}\)\.name/);
  assert.match(room, /communityEntry\(\)\.path/);
  assert.ok(!room.includes(">גם בקהילת הרמז<") && !room.includes(">לקהילת הרמז<"), "no fixed promise of a door that is closed");
  assert.match(read("src/lib/community/hereCommunity2029.js"), /communityThreadHref = \(id, subject, options\) => discussionHref\(id, subject, options\)/);
});

test("the shared reader pages the place roots with an offset, and a post link shows its title only for a post the public may read (337, 29.12.2026)", async () => {
  const { readPlaceRows } = await import("../src/lib/community/communityRecent2029.js");
  const calls = [];
  const make = table => { const chain = { then: (ok, no) => Promise.resolve({ data: table === "posts" ? [{ id: 5147, slug: "my-post", title: " הפוסט שלי ", source: "site", wp_id: null, link: null }] : [{ id: "a", target_type: "post", target_id: "5147" }], error: null }).then(ok, no) };
    for (const m of ["select", "eq", "in", "is", "or", "order", "limit", "range"]) chain[m] = (...args) => { calls.push([table, m, ...args]); return chain; }; return chain; };
  const first = await readPlaceRows({ from: make }, { limit: 12 });
  assert.ok(calls.some(c => c[0] === "research_contributions" && c[1] === "limit" && c[2] === 12), "the first page is a plain limit, as before");
  assert.ok(!calls.some(c => c[1] === "range"));
  assert.deepEqual(first.slugs, { 5147: "my-post" }); assert.deepEqual(first.titles, { 5147: "הפוסט שלי" });
  assert.ok(calls.some(c => c[0] === "posts" && c[1] === "or"), "the post read goes through the public-post boundary");
  calls.length = 0;
  await readPlaceRows({ from: make }, { limit: 12, offset: 24 });
  assert.ok(calls.some(c => c[1] === "range" && c[2] === 24 && c[3] === 35), "a later page is a range");
});
