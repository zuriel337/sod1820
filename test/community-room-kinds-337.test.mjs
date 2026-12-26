// «כאן · קהילה אחת» (ZURIEL 25.12.2026, 337): the room shows ONE record in its kind (hint, insight, source note, connection, gematria, cipher, picture), with credit,
// date and «נכתב ב…», from the same research_contributions row. Display only: writing stays closed (PLACE_WRITE, transport and server guard are not touched here).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FORUM_CONTRIB_INTENTS, INTENTS, intentMeta } from "../src/lib/contributions.js";
import { PLACE_WRITE, ROOM_KIND_LABEL, ROOM_ROW_LIMIT, readPlaceRows, roomGematria, roomImageUrl, roomKindLabel, roomRow } from "../src/lib/community/communityDiscussion2029.js";

const outfile = resolve(`.test-room-kinds-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../src/components/community2029/UnifiedCommentRoom2029.jsx", import.meta.url).pathname], bundle: true, format: "esm", platform: "node", outfile,
  external: ["react", "react-dom"], loader: { ".css": "empty" }, jsx: "automatic", logLevel: "silent", define: { "import.meta.env": "{}" } });
const { default: Room } = await import(pathToFileURL(outfile).href);
rmSync(outfile, { force: true });
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const html = rows => renderToStaticMarkup(React.createElement(Room, { place: { type: "post", id: "5147" }, rows }));

const id = n => "22222222-2222-4222-8222-" + String(n).padStart(12, "0");
const IMG = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/sod1820/community/a.png";
const place = { type: "post", id: "5147" };
const base = { id: id(1), parent_id: null, origin: "community_2029", status: "approved", deleted_at: null, thread_hidden_at: null, research_state: "discussion",
  target_type: "post", target_id: "5147", intent: "תצפית", author_name: "נועה", body: "רמז לגבי הפסוק", title: null, image_url: null, gematria_claim: null,
  reactions: { "👍": ["a", "b"], likes: 1 }, created_at: "2026-12-25T10:00:00Z" };

test("the three accepted-but-unlisted kinds are named; the forum's own filter list is unchanged", () => {
  for (const key of ["צופן", "גימטריה", "קשר"]) { assert.ok(INTENTS.some(i => i.key === key), key); assert.equal(intentMeta(key).label, key); assert.notEqual(intentMeta(key).emoji, "•"); }
  assert.deepEqual(FORUM_CONTRIB_INTENTS, ["חידוש", "השערה", "תצפית", "מקור", "שאלה", "תיקון"]);
  assert.equal(INTENTS.find(i => i.key === "תגובה").live, true);
});

test("the reader's word for each stored kind: «רמז» labels «תצפית», «תובנה» labels «חידוש», «תיעוד» labels «מקור»; a plain comment has none", () => {
  assert.equal(roomKindLabel("תצפית"), "רמז");
  assert.equal(roomKindLabel("חידוש"), "תובנה");
  assert.equal(roomKindLabel("מקור"), "תיעוד");
  assert.equal(roomKindLabel("קשר"), "קשר");
  assert.equal(roomKindLabel("גימטריה"), "גימטריה");
  assert.equal(roomKindLabel("תגובה"), null);
  for (const bad of [undefined, null, 5, "", "constructor", "toString", "__proto__"]) assert.equal(roomKindLabel(bad), null, String(bad));
  assert.ok(Object.isFrozen(ROOM_KIND_LABEL));
});

test("a picture is shown only as a public object of this project's Storage over https", () => {
  assert.equal(roomImageUrl(IMG), IMG);
  for (const bad of ["http://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/a.png", "https://example.com/storage/v1/object/public/a.png",
    "https://user:pw@linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/a.png", "https://linswmnnkjxvweumprav.supabase.co:8443/storage/v1/object/public/a.png",
    "https://linswmnnkjxvweumprav.supabase.co/rest/v1/x", "https://linswmnnkjxvweumprav.supabase.co.evil.com/storage/v1/object/public/a.png",
    "javascript:alert(1)", "data:image/png;base64,AAAA", "/storage/v1/object/public/a.png", "", "  ", null, undefined, 7, "x".repeat(2100)]) assert.equal(roomImageUrl(bad), null, String(bad).slice(0, 40));
});

test("a gematria is a number and a line a reader can read, nothing else", () => {
  assert.deepEqual(roomGematria({ value: 358, claim: "משיח = נחש", method: "מספר הכרחי" }), { value: 358, claim: "משיח = נחש", method: "מספר הכרחי" });
  assert.deepEqual(roomGematria({ value: "x", claim: "טענה" }), { value: null, claim: "טענה", method: null });
  assert.equal(roomGematria({ value: -1 }), null);
  assert.equal(roomGematria({ value: 3.5 }), null);
  for (const bad of [null, undefined, [], "358", 358, {}]) assert.equal(roomGematria(bad), null);
});

test("one record, one row: kind, credit, date, likes from the same row; the technical fields never travel", () => {
  const row = roomRow({ ...base, sender_jid: "972500000000@s.whatsapp.net", author_user_id: "u1", contact_phone: "050" }, place);
  assert.deepEqual(Object.keys(row).sort(), ["at", "author", "from", "gematria", "id", "image", "kind", "likes", "parentId", "text", "title"]);
  assert.equal(row.kind, "רמז"); assert.equal(row.author, "נועה"); assert.equal(row.at, base.created_at); assert.equal(row.likes, 3);
  assert.equal(row.from, undefined, "a row written in this very place has no «written in»");
  assert.doesNotMatch(JSON.stringify(row), /972500|whatsapp|050|u1/);
  const plain = roomRow({ ...base, intent: "תגובה" }, place);
  assert.equal(plain.kind, null);
});

test("«נכתב ב…» comes from the same row's own place and the caller's exact link; with no link builder nothing is invented", () => {
  const elsewhere = { ...base, target_type: "number", target_id: "358" };
  const ref = t => t.type === "number" ? { id: "number:" + t.id, label: "מספר " + t.id, href: "/number/" + t.id + "#ucr-" + t.rowId } : null;
  assert.deepEqual(roomRow(elsewhere, place, ref).from, { id: "number:358", label: "מספר 358", href: "/number/358#ucr-" + base.id });
  assert.equal(roomRow(elsewhere, place).from, undefined);
  assert.equal(roomRow(elsewhere, place, () => null).from, undefined);
  assert.equal(roomRow(elsewhere, place, () => ({ id: "x", label: 5, href: "/x" })).from, undefined);
});

test("only an approved, undeleted, unhidden record of the community origin is shown; a like-holder and an empty record are not", () => {
  for (const change of [{ status: "pending" }, { status: "rejected" }, { deleted_at: "2026-12-25T00:00:00Z" }, { thread_hidden_at: "2026-12-25T00:00:00Z" },
    { research_state: "like_anchor" }, { origin: "els" }, { origin: "zuriel_manual" }, { id: "not-a-uuid" }, { body: " ", title: null, image_url: null, gematria_claim: null },
    { body: null, image_url: "https://example.com/a.png" }]) assert.equal(roomRow({ ...base, ...change }, place), null, JSON.stringify(change));
  assert.ok(roomRow({ ...base, id: id(2), body: null, image_url: IMG }, place), "a picture alone is a record");
  assert.equal(roomRow({ ...base, id: id(3), parent_id: "nope" }, place).parentId, null);
});

test("readPlaceRows asks for approved rows of exactly this place, newest first and bounded, and maps them", async () => {
  const calls = [];
  const q = data => new Proxy({}, { get: (_, key) => key === "then" ? (res => res({ data, error: null })) : (...args) => { calls.push([key, ...args]); return q(data); } });
  const rows = await readPlaceRows(place, { from: name => { calls.push(["from", name]); return q([base, { ...base, id: id(9), status: "pending" }]); } });
  assert.equal(rows.length, 1); assert.equal(rows[0].kind, "רמז");
  const has = (...c) => calls.some(x => x.length === c.length && x.every((v, i) => v === c[i]));
  assert.ok(has("from", "research_contributions") && has("eq", "status", "approved") && has("eq", "target_type", "post") && has("eq", "target_id", "5147") && has("eq", "origin", "community_2029"));
  assert.ok(has("is", "deleted_at", null) && has("is", "thread_hidden_at", null) && has("limit", ROOM_ROW_LIMIT));
  const select = calls.find(x => x[0] === "select")[1];
  for (const col of ["intent", "title", "body", "image_url", "gematria_claim", "created_at", "author_name"]) assert.match(select, new RegExp("\\b" + col + "\\b"));
  assert.doesNotMatch(select, /sender_jid|phone|email|author_user_id/);
  await assert.rejects(() => readPlaceRows({ type: "life", id: "1" }, {}), /unknown place/);
  await assert.rejects(() => readPlaceRows(place, { from: () => ({ select: () => ({ eq: function eq() { return this; }, is() { return this; }, order() { return this; }, limit: async () => ({ data: null, error: new Error("down") }) }) }) }), /down/);
});

test("the room draws the kind, the title, the gematria and the picture in the same flat row, and keeps the owner's name out", () => {
  const out = html([
    { id: "a", author: "נועה", text: "שלום", at: new Date().toISOString() },
    { id: "b", author: "אורי", text: "רמז לגבי הפסוק", kind: "רמז", title: "כותרת", gematria: { value: 358, claim: "משיח = נחש", method: "מספר הכרחי" }, image: IMG },
    { id: "c", author: "צוריאל", text: "x", kind: "תיעוד" }]);
  assert.equal((out.match(/class="ucr-kind"/g) || []).length, 2, "a plain comment has no kind line");
  assert.match(out, /<p class="ucr-kind" data-kind="רמז">רמז<\/p>/);
  assert.match(out, /class="ucr-title"[^>]*>כותרת</);
  assert.match(out, /<b class="ucr-gem-n">358<\/b><span>משיח = נחש<\/span><small>מספר הכרחי<\/small>/);
  assert.match(out, new RegExp('<a class="ucr-img" href="' + IMG.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '" target="_blank" rel="noopener noreferrer"><img src="' + IMG.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(out, /loading="lazy"/);
  assert.doesNotMatch(out, /צוריאל/);
  assert.match(out, /מערכת כי לה׳ המלוכה/);
});

test("the room's projection only reads; where writing is open is the one shared table", () => {
  assert.deepEqual(Object.keys(PLACE_WRITE).filter(type => PLACE_WRITE[type]), ["number", "post", "topic"]);
  assert.doesNotMatch(read("src/lib/community/communityDiscussion2029.js").split("// ── Room projection")[1], /addContribution|\.insert\(|\.rpc\(|\.update\(|\.upsert\(|\.delete\(/);
  assert.doesNotMatch(read("src/components/community2029/UnifiedCommentRoom2029.jsx"), /dangerouslySetInnerHTML|<script/);
});
