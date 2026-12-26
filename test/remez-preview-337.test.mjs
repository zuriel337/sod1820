// קהילת הרמז (preview scope of the chat, 337, 26.12.2026): the same chat component over the same threads, the feed read from the places of the site.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { REMEZ_SCOPE_PARAM, remezScopeOf, withRemezScope } from "../src/lib/community/communityRemezScope2029.js";
import { fetchRemezArchivePage, placeLinks } from "../src/lib/community/communityRemezFeed2029.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const ID = "0f0e0d0c-0b0a-4908-8706-050403020100";
const raw = (over = {}) => ({ id: ID, parent_id: null, author_name: "חבר", author_user_id: null, title: null, body: "תגובה במקום", reactions: { community_likes: 2 }, origin: "community_2029",
  target_type: "post", target_id: "5147", created_at: "2026-12-16T21:09:24Z", edited_at: null, author_contributor_id: null, contributor: null, ...over });
function client(tables) {
  const calls = [];
  const make = table => { const chain = { then: (ok, no) => Promise.resolve({ data: tables[table], error: tables[table] instanceof Error ? tables[table] : null, count: Array.isArray(tables[table]) ? tables[table].length : null }).then(ok, no) };
    for (const m of ["select", "eq", "in", "is", "not", "neq", "or", "order", "range"]) chain[m] = (...args) => { calls.push([table, m, ...args]); return chain; }; return chain; };
  return { from: table => make(table), calls };
}

test("the scope is one parameter and nothing else", () => {
  assert.equal(REMEZ_SCOPE_PARAM, "scope");
  assert.equal(remezScopeOf(new URLSearchParams("scope=remez")), true);
  for (const other of ["", "scope=classic", "scope=", "scope=REMEZ", "x=remez"]) assert.equal(remezScopeOf(new URLSearchParams(other)), false, other);
  assert.equal(remezScopeOf(null), false);
  assert.equal(withRemezScope("thread=a&scope=remez", false).toString(), "thread=a");
  assert.equal(withRemezScope("thread=a", true).toString(), "thread=a&scope=remez");
});

test("the feed reads only approved, undeleted, unhidden ROOTS of the places, public client, newest first", async () => {
  const c = client({ research_contributions: [raw()], posts: [{ id: 5147, slug: "my-post", title: "הפוסט שלי", source: "site", wp_id: null, link: null }] });
  const page = await fetchRemezArchivePage({ client: c, limit: 40 });
  const has = (m, ...a) => c.calls.some(call => call[0] === "research_contributions" && call[1] === m && a.every((x, i) => JSON.stringify(call[2 + i]) === JSON.stringify(x)));
  assert.ok(has("eq", "origin", "community_2029") && has("in", "target_type", ["number", "post", "topic", "book", "journey"]) && has("eq", "status", "approved"));
  assert.ok(has("is", "deleted_at", null) && has("is", "thread_hidden_at", null) && has("is", "parent_id", null));
  assert.ok(has("order", "created_at", { ascending: false }));
  assert.equal(page.rows.length, 1); assert.equal(page.rows[0].id, ID); assert.equal(page.rows[0].parentId, null);
  assert.equal(page.nextOffset, 1); assert.equal(page.count, 1);
});

test("the page has the chat's own row shape: replies, likes and the author come from the same normalised row", async () => {
  const page = await fetchRemezArchivePage({ client: client({ research_contributions: [raw()], posts: [] }) });
  const row = page.rows[0];
  assert.equal(row.authorName, "חבר"); assert.deepEqual(row.reactions, { community_likes: 2 }); assert.equal(row.targetType, "post"); assert.equal(row.targetId, "5147");
  assert.ok(!JSON.stringify(row).match(/sender_jid|phone/));
});

test("each row carries its source: a number, a topic and a book link to their pages, a post to its public address, a journey to none", async () => {
  const rows = [raw({ id: "a", target_type: "number", target_id: "358" }), raw({ id: "b", target_type: "topic", target_id: "tiferet" }), raw({ id: "c", target_type: "book", target_id: "ahavat-torah" }), raw({ id: "d", target_type: "journey", target_id: "j#s1" }), raw({ id: "e" })]
    .map(r => ({ id: r.id, parentId: null, targetType: r.target_type, targetId: r.target_id }));
  const out = await placeLinks(rows, { client: client({ posts: [{ id: 5147, slug: "my-post", title: "הפוסט שלי", source: "site", wp_id: null, link: null }] }) });
  const by = Object.fromEntries(out.map(r => [r.id, r.postLink]));
  assert.equal(by.a.href, "/number/358"); assert.equal(by.a.label, "דף המספר");
  assert.equal(by.b.href, "/topic/tiferet"); assert.equal(by.c.href, "/book/ahavat-torah");
  assert.equal(by.d, undefined, "no public route for a journey yet, so no guessed link");
  assert.ok(by.e?.href.includes("my-post") && by.e.title === "הפוסט שלי" && by.e.label === "הפוסט");
});

test("a failed post lookup never breaks the feed: the rows show without that link", async () => {
  const rows = [{ id: "e", parentId: null, targetType: "post", targetId: "5147" }];
  const broken = { from: () => ({ select: () => ({ in: () => ({ or: () => Promise.reject(Error("down")) }) }) }) };
  const out = await placeLinks(rows, { client: broken });
  assert.equal(out.length, 1); assert.equal(out[0].postLink, undefined);
});

test("a failed read is a failure, not an empty success", async () => {
  await assert.rejects(fetchRemezArchivePage({ client: client({ research_contributions: new Error("x") }) }));
});

test("wiring: the chat component takes the scope only in the preview build, loads the reader lazily, and the classic chat is untouched", () => {
  const live = read("src/components/community2029/CommunityLive2029.jsx");
  assert.match(live, /const remez = import\.meta\.env\.VITE_REMEZ_PREVIEW === "true" && remezScopeOf\(params\)/);
  assert.match(live, /import\.meta\.env\.VITE_REMEZ_PREVIEW === "true" && remez\s*\n?\s*\? import\("\.\.\/\.\.\/lib\/community\/communityRemezFeed2029\.js"\)/);
  assert.ok(!/^import .*communityRemezFeed2029/m.test(live), "the reader is never a static import");
  assert.match(live, /: fetchCommunityArchivePage\(args\)/, "without the scope it is the classic reader");
  assert.match(live, /row\.postLink \? <p className="sod29-community-from-post"><Link to=\{row\.postLink\.href\}>מתוך הפוסט:/, "the classic label stays the post label, byte for byte");
  const build = read("preview-community-gateway-337/build.mjs");
  assert.match(build, /VITE_REMEZ_PREVIEW": '"true"'/);
  for (const file of ["scripts/build-public-reading-production.mjs", "public-reading-deploy/vercel.json", "vercel.json"]) assert.ok(!/VITE_REMEZ_PREVIEW/.test(read(file)), file + " must not carry the preview flag");
});

test("no second thread infrastructure: the reader reads and labels only", () => {
  const source = read("src/lib/community/communityRemezFeed2029.js").replace(/\/\/.*$/gm, "");
  assert.ok(!/\.rpc\(|\.insert\(|\.upsert\(|\.update\(|\.delete\(|localStorage|sessionStorage|createContext/.test(source));
});
