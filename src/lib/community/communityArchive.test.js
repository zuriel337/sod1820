import test from "node:test";
import assert from "node:assert/strict";
import { PROFILE_BASELINES, VERIFIED_ARCHIVE_PROFILES, communityAuthorIdentity, compareCommunityLikedRows, decodeCommunityText, fetchCommunityArchivePage, fetchCommunityReply, fetchCommunityReplies, fetchCommunityMessagePath, fetchCommunityReplyCounts, fetchCommunityThread, fetchPublicAuthorActivityPage, searchCommunityMessages, fetchCommunityAuthorSummary, legacyLikeCount, normalizeCommunityRow, normalizeCommunityThreadFocus, communityFeedReplyCounts, resetCommunityFeedFieldsForTest } from "./communityArchive.js";

test("most-loved projection combines historical and current thumbs-up counts with stable ties", () => {
  const row = (id, day, reactions, isDeleted = false) => ({ id, createdAt: `2026-10-${day}T12:00:00Z`, reactions, isDeleted });
  const source = [row("a", "30", {}), row("b", "28", { likes: 12 }), row("c", "27", { likes: 10, "👍": ["one", "two", "three"] }),
    row("d", "29", { "👍": ["one"], "🔥": Array(30).fill("other") }), row("e", "30", { likes: -50 }),
    row("f", "30", { likes: "not a count" }), row("g", "30", { likes: 900 }, true), row("h", "28", { likes: "12" })];
  const original = JSON.stringify(source);
  const ranked = [...source].sort(compareCommunityLikedRows);
  assert.deepEqual(ranked.map(item => item.id), ["c", "h", "b", "d", "g", "f", "e", "a"]);
  assert.equal(JSON.stringify(source), original, "view ranking does not mutate the paginated source");
  const nextPage = row("next", "01", { likes: 100 });
  assert.equal([...source, nextPage].sort(compareCommunityLikedRows)[0].id, "next", "newly loaded older messages can rise to the top");
  assert.equal([{ ...source[1], reactions: { likes: 14 } }, source[2]].sort(compareCommunityLikedRows)[0].id, "b", "refreshed public counts can change ranking");
});

test("preserves the five user-authorized profile like baselines", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(PROFILE_BASELINES).map(([name, value]) => [name, value.likesLabel])), {
    "תורה תמימה": "648",
    "גרין רז": "427",
    "אביזוהר בן חיים": "2.9K",
    "אמילי": "22.9K",
    "שינשין": "20.3K",
  });
  assert.equal(PROFILE_BASELINES["תורה תמימה"].isPrivate, true);
  assert.equal(PROFILE_BASELINES["שינשין"].isPrivate, true);
  assert.equal(VERIFIED_ARCHIVE_PROFILES["f499536a-e993-4a7d-8706-a2e69337c320"].sourceUserId, "u_zawiGiUO");
  assert.equal(VERIFIED_ARCHIVE_PROFILES["e7581ab5-8c15-4832-b602-f361e41ff373"].likesLabel, "22.9K");
  assert.match(VERIFIED_ARCHIVE_PROFILES["e7581ab5-8c15-4832-b602-f361e41ff373"].publicBio, /מנהלת.*כעשור/);
  assert.equal(VERIFIED_ARCHIVE_PROFILES["19936860-6b35-4386-bc44-113289858ff0"].accountUserId, "b6ce542a-2b07-4749-8aba-532c886f6de7");
  assert.equal(VERIFIED_ARCHIVE_PROFILES["4cd9c034-0464-4600-a35d-7156f0584d9b"].accountUserId, "02a0d207-0136-4beb-a34d-8ff57d10cd85");
});

test("adds the immutable imported likes baseline to new canonical reactions", () => {
  assert.equal(legacyLikeCount({ likes: 12, "👍": ["u1", "u2"] }), 14);
  assert.equal(legacyLikeCount({ likes: 0, "👍": ["u1"] }), 1);
  assert.equal(legacyLikeCount({}), 0);
});

test("normalizes an archive message without exposing identity fields", () => {
  const row = normalizeCommunityRow({
    id: "m1",
    parent_id: "p1",
    body: "שלום &#34;עולם&#34;",
    author_name: null,
    contributor: { id: "c1", display_name: "אמילי", avatar_url: "https://example.com/a.jpg" },
    reactions: { likes: 3 },
    created_at: "2026-09-22T18:32:59Z",
  });
  assert.equal(row.authorName, "אמילי");
  assert.equal(row.authorKey, "c1");
  assert.equal(row.parentId, "p1");
  assert.equal(row.body, decodeCommunityText("שלום &#34;עולם&#34;"));
  assert.deepEqual(Object.keys(row).sort(), ["authorKey", "authorName", "authorUserId", "avatarUrl", "body", "createdAt", "editedAt", "isDeleted", "id", "linkedUserId", "origin", "parentId", "reactions", "targetId", "targetType", "title"].sort());
  assert.equal(row.authorUserId, null);
  assert.equal(row.linkedUserId, null);
});

test("a signed-in message uses the account identity even when a new contributor row exists", () => {
  const row = normalizeCommunityRow({
    id: "new-message", author_name: "sod1820", author_user_id: "02a0d207-0136-4beb-a34d-8ff57d10cd85",
    author_contributor_id: "fc0451e9-2dc8-4ac2-b54c-6b9ae88102bf", body: "בדיקה", origin: "community_2029",
  });
  assert.equal(row.authorKey, "user:02a0d207-0136-4beb-a34d-8ff57d10cd85");
  const identity = communityAuthorIdentity(row.authorKey);
  assert.deepEqual(identity.accountIds, ["02a0d207-0136-4beb-a34d-8ff57d10cd85"]);
  assert.deepEqual(identity.contributorIds, ["4cd9c034-0464-4600-a35d-7156f0584d9b"]);
  const other = communityAuthorIdentity("4cd9c034-0464-4600-a35d-7156f0584d9b");
  assert.deepEqual(other.accountIds, ["02a0d207-0136-4beb-a34d-8ff57d10cd85"]);
  assert.deepEqual(other.contributorIds, ["4cd9c034-0464-4600-a35d-7156f0584d9b"]);
  const second = communityAuthorIdentity("19936860-6b35-4386-bc44-113289858ff0");
  assert.deepEqual(second.accountIds, ["b6ce542a-2b07-4749-8aba-532c886f6de7"]);
  assert.deepEqual(communityAuthorIdentity("user:b6ce542a-2b07-4749-8aba-532c886f6de7").contributorIds, ["19936860-6b35-4386-bc44-113289858ff0"]);
  assert.deepEqual(communityAuthorIdentity("user:36f5cb84-71c3-4977-a2c7-d6413e973443").contributorIds, ["4a6ae4d2-5372-4b7b-8e3b-3a230dc1a291"], "only the verified Person alias is linked");
});

test("Emily exact historical and new posts open one account (ZURIEL, 8.11.2026)", () => {
  const contributor = "e7581ab5-8c15-4832-b602-f361e41ff373";
  const account = "5516d596-46d3-486d-a9c7-a35b36bc3755";
  const old = normalizeCommunityRow({ id: "emily-archive", origin: "openweb", author_name: "אמילי",
    author_contributor_id: contributor, body: "פרסום מקורי" });
  const current = normalizeCommunityRow({ id: "emily-new", origin: "community_2029", author_name: "אמילי",
    author_user_id: account, body: "פרסום חדש" });
  assert.equal(old.authorKey, `user:${account}`);
  assert.equal(current.authorKey, old.authorKey);
  const identity = communityAuthorIdentity(old.authorKey);
  assert.deepEqual(identity.contributorIds, [contributor]);
  assert.equal(identity.verifiedOwner, true);
  assert.deepEqual(communityAuthorIdentity(contributor).accountIds, [account]);
  assert.equal(communityAuthorIdentity(contributor).verifiedOwner, true);
  assert.equal(VERIFIED_ARCHIVE_PROFILES[contributor].accountUserId, account);
});

test("Shinshin exact historical and new posts open one account (ZURIEL, 8.11.2026)", () => {
  const contributor = "f499536a-e993-4a7d-8706-a2e69337c320";
  const account = "771dbcbd-82ab-42a8-84eb-b8043464626e";
  const old = normalizeCommunityRow({ id: "shinshin-archive", origin: "openweb", author_name: "שינשין",
    author_contributor_id: contributor, body: "פרסום מקורי" });
  const current = normalizeCommunityRow({ id: "shinshin-new", origin: "community_2029", author_name: "שינשין",
    author_user_id: account, body: "פרסום חדש" });
  assert.equal(old.authorKey, `user:${account}`);
  assert.equal(current.authorKey, old.authorKey);
  const identity = communityAuthorIdentity(old.authorKey);
  assert.deepEqual(identity.contributorIds, [contributor]);
  assert.equal(identity.verifiedOwner, true);
  assert.deepEqual(communityAuthorIdentity(contributor).accountIds, [account]);
  assert.equal(communityAuthorIdentity(contributor).verifiedOwner, true);
  assert.equal(VERIFIED_ARCHIVE_PROFILES[contributor].accountUserId, account);
});

test("Torah Tamima exact historical and new posts open one account; older Google login remains separate", () => {
  const contributor = "1f95f46b-b18b-480b-a2d2-8a9ce90eb194";
  const account = "365fb241-77ed-4a9d-98ab-4e30ab53c093";
  const old = normalizeCommunityRow({ id: "archive", origin: "openweb", author_name: "תורה תמימה",
    author_contributor_id: contributor, body: "פרסום מקורי" });
  const current = normalizeCommunityRow({ id: "new", origin: "community_2029", author_name: "תורה תמימה",
    author_user_id: account, body: "פרסום חדש" });
  const another = normalizeCommunityRow({ id: "not-the-reviewed-account", author_name: "תורה תמימה",
    author_user_id: "793dc271-2194-4110-b5ff-d2422d6f1c85", body: "חשבון קודם" });
  assert.equal(old.authorKey, `user:${account}`);
  assert.equal(current.authorKey, old.authorKey);
  assert.equal(old.linkedUserId, account);
  assert.equal(another.authorKey, "user:793dc271-2194-4110-b5ff-d2422d6f1c85");
  assert.deepEqual(communityAuthorIdentity(old.authorKey).contributorIds, [contributor]);
  assert.deepEqual(communityAuthorIdentity(contributor).accountIds, [account]);
  assert.equal(VERIFIED_ARCHIVE_PROFILES[contributor].accountUserId, account);
});

test("same display name never makes an unlinked message part of a known author profile", () => {
  const unlinked = normalizeCommunityRow({ id: "m2", author_name: "אמילי", body: "שלום", reactions: {} });
  assert.equal(unlinked.authorKey, null);
  const signedIn = normalizeCommunityRow({ id: "m3", author_name: "אמילי", author_user_id: "b6ce542a-2b07-4749-8aba-532c886f6de7", body: "שלום" });
  assert.equal(signedIn.authorKey, "user:b6ce542a-2b07-4749-8aba-532c886f6de7");
  assert.notEqual(signedIn.authorKey, "e7581ab5-8c15-4832-b602-f361e41ff373");
});

test("the chat pages roots and fetches approved direct replies in reading order", async () => {
  const parentId = "94970bb8-f12a-43b5-b1a8-5898e7e6cc57";
  const childId = "d69c5c78-fc0c-4f2c-9da5-620d426d84ed";
  const requests = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(input.url || input);
    if (url.pathname.includes("/rpc/")) return new Response(JSON.stringify({ code: "PGRST202" }), { status: 404, headers: { "content-type": "application/json" } });
    requests.push(url);
    const isRoot = url.searchParams.get("parent_id") === "is.null";
    const isReply = url.searchParams.get("parent_id") === `eq.${parentId}`;
    const isCount = url.searchParams.get("parent_id")?.startsWith("in.");
    const rows = isRoot ? [{ id: parentId, parent_id: null, body: "", created_at: "2026-09-22T00:00:00Z" }]
      : isReply ? [{ id: childId, parent_id: parentId, body: "תגובה", created_at: "2026-09-22T01:00:00Z" }]
        : isCount ? [{ id: childId, parent_id: parentId }] : [];
    return new Response(JSON.stringify(rows), { status: 200, headers: { "content-type": "application/json", "content-range": `0-${rows.length - 1}/${rows.length}` } });
  };
  try {
    const roots = await fetchCommunityArchivePage({ limit: 5 });
    const replies = await fetchCommunityReplies(parentId, { limit: 5 });
    const counts = await fetchCommunityReplyCounts([parentId]);
    assert.equal(roots.rows.length, 1);
    assert.equal(roots.rows[0].parentId, null);
    assert.equal(roots.rows[0].body, ""); // keeps an approved empty parent as context for visible replies
    assert.equal(replies.rows[0].parentId, parentId);
    assert.equal(replies.count, 1);
    assert.equal(counts[parentId], 1);
    assert.match(requests[1].searchParams.get("order"), /created_at\.asc,id\.asc/);
    assert.ok(requests[1].searchParams.getAll("body").includes("neq."));
    assert.ok(requests.every((url) => url.searchParams.get("status") === "eq.approved"));
  } finally { globalThis.fetch = previousFetch; }
});

test("an exact personal reply link reads only an approved public root and its requested child", async () => {
  const rootId = "94970bb8-f12a-43b5-b1a8-5898e7e6cc57";
  const replyId = "d69c5c78-fc0c-4f2c-9da5-620d426d84ed";
  assert.deepEqual(normalizeCommunityThreadFocus({ threadId: rootId, replyId, path: `${rootId},${replyId}` }), { threadId: rootId, replyId, path: [rootId, replyId] });
  assert.equal(normalizeCommunityThreadFocus({ threadId: "not-a-uuid", replyId }), null);
  const requests = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(input.url || input);
    if (url.pathname.includes("/rpc/")) return new Response(JSON.stringify({ code: "PGRST202" }), { status: 404, headers: { "content-type": "application/json" } });
    requests.push(url);
    const isReply = url.searchParams.get("parent_id") === `eq.${rootId}`;
    const row = isReply
      ? { id: replyId, parent_id: rootId, body: "תגובה ישנה", origin: "openweb", created_at: "2016-03-08T00:00:00Z" }
      : { id: rootId, parent_id: null, body: "פוסט ישן", origin: "openweb", created_at: "2016-03-07T00:00:00Z" };
    return new Response(JSON.stringify(row), { status: 200, headers: { "content-type": "application/vnd.pgrst.object+json" } });
  };
  try {
    const root = await fetchCommunityThread(rootId);
    const reply = await fetchCommunityReply(rootId, replyId);
    assert.equal(root.id, rootId); assert.equal(root.origin, "openweb");
    assert.equal(reply.id, replyId); assert.equal(reply.parentId, rootId);
    assert.ok(requests.every((url) => url.searchParams.get("status") === "eq.approved"));
    assert.ok(requests.every((url) => url.searchParams.get("origin") === "in.(openweb,community_2029)"));
    assert.equal(requests[0].searchParams.get("parent_id"), "is.null");
  } finally { globalThis.fetch = previousFetch; }
});

test("a public author page with no count header keeps its messages and an unknown total", async () => {
  const previousFetch = globalThis.fetch;
  const requests = [];
  let unknownRange = false;
  globalThis.fetch = async (input) => {
    const url = new URL(input.url || input); requests.push(url);
    const rows = url.pathname.endsWith("/contributors") ? { user_id: null }
      : [{ id: "message-ref", author_name: "שם ציבורי", body: "הודעה", origin: "openweb" }];
    return new Response(JSON.stringify(rows), { headers: { "content-type": "application/json", ...(unknownRange ? { "content-range": "0-0/*" } : {}) } });
  };
  try {
    const page = await fetchPublicAuthorActivityPage("d2c3b4a5-6e7f-4890-9a1b-2c3d4e5f6071", { filter: "chat", limit: 20 });
    assert.equal(page.count, null); assert.equal(page.rows[0].id, "message-ref"); assert.equal(page.nextOffset, 1);
    assert.equal(requests[1].searchParams.get("status"), "eq.approved");
    assert.equal(requests[1].searchParams.get("origin"), "in.(openweb,community_2029)");
    unknownRange = true;
    assert.equal((await fetchPublicAuthorActivityPage("d2c3b4a5-6e7f-4890-9a1b-2c3d4e5f6071", { filter: "chat", limit: 20 })).count, null);
  } finally { globalThis.fetch = previousFetch; }
});

test("a tombstone retains only thread identity/time and strips author, text, media and reactions", () => {
  const row = normalizeCommunityRow({ id: "removed", parent_id: "parent", origin: "openweb", is_deleted: true,
    body: "PRIVATE-BODY", title: "PRIVATE-TITLE", author_name: "PRIVATE-NAME", author_user_id: "PRIVATE-ACCOUNT",
    author_contributor_id: "PRIVATE-SOURCE", contributor: { id: "PRIVATE-SOURCE", user_id: "PRIVATE-ACCOUNT", avatar_url: "PRIVATE-IMAGE" },
    reactions: { likes: 999 }, created_at: "2016-03-08", edited_at: "2026-10-26" });
  assert.equal(row.id, "removed"); assert.equal(row.parentId, "parent"); assert.equal(row.isDeleted, true);
  assert.equal(row.createdAt, "2016-03-08");
  assert.doesNotMatch(JSON.stringify(row), /PRIVATE|999/);
  assert.equal(normalizeCommunityRow({ id: "removed", deleted_at: "2026-10-26", body: "PRIVATE-BODY" }).body, "");
});

test("canonical feed/reply readers request only public message fields and preserve tombstones", async () => {
  const previousFetch = globalThis.fetch, requests = [];
  const id = "94970bb8-f12a-43b5-b1a8-5898e7e6cc57";
  globalThis.fetch = async input => {
    const url = new URL(input.url || input); requests.push(url);
    const data = url.pathname.endsWith("community_reply_counts") ? [{ parent_id: id, reply_count: "2" }]
      : [{ id, parent_id: null, origin: "openweb", is_deleted: true, created_at: "2016-03-08", total_count: "1",
           contributor_user_id: "PRIVATE-ACCOUNT", contributor_avatar_url: "PRIVATE-AVATAR" }];
    return new Response(JSON.stringify(data), { headers: { "content-type": "application/json" } });
  };
  try {
    const feed = await fetchCommunityArchivePage();
    const replies = await fetchCommunityReplies(id);
    const counts = await fetchCommunityReplyCounts([id]);
    assert.equal(feed.rows[0].isDeleted, true); assert.equal(feed.count, 1);
    assert.equal(replies.rows[0].isDeleted, true); assert.equal(replies.count, 1);
    assert.equal(counts[id], 2);
    assert.equal(requests.length, 3, "one public RPC per operation; no fallback on a valid result");
    for (const request of requests.slice(0, 2)) {
      assert.doesNotMatch(request.searchParams.get("select"), /contributor_(user|avatar|display)/);
      assert.match(request.searchParams.get("select"), /is_deleted/);
    }
    assert.doesNotMatch(JSON.stringify(feed), /PRIVATE/);
  } finally { globalThis.fetch = previousFetch; }
});

test("canonical exact context matches the requested root/child and never falls back on absent or denied content", async () => {
  const root = "94970bb8-f12a-43b5-b1a8-5898e7e6cc57", child = "d69c5c78-fc0c-4f2c-9da5-620d426d84ed";
  let rows = [{ id: root, parent_id: null, origin: "openweb", is_deleted: true }, { id: child, parent_id: root, origin: "openweb", body: "visible child" }];
  let error = null;
  const client = { rpc() { return { select() { return Promise.resolve({ data: rows, error }); } }; },
    from() { throw new Error("must not widen an authoritative RPC result"); } };
  assert.equal((await fetchCommunityThread(root, { client })).isDeleted, true);
  assert.equal((await fetchCommunityReply(root, child, { client })).body, "visible child");
  assert.equal(await fetchCommunityReply(child, root, { client }), null);
  rows = [];
  assert.equal(await fetchCommunityThread(root, { client }), null);
  error = { code: "42501", message: "denied" };
  await assert.rejects(fetchCommunityThread(root, { client }), value => value.code === "42501");
});

test("public activity reuses the bounded likes scan, counts Israel posting days and excludes private activity", async () => {
  const calls = [], rows = [{ id: "one", created_at: "2026-10-26T19:00:00Z", reactions: { likes: 2 } },
    { id: "two", created_at: "2026-10-26T22:30:00Z", reactions: { likes: 3 } }];
  const client = { from(table) { if (table === "contributors") return { select() { return this; }, eq() { return this; }, async limit() { return { data: [], error: null }; } }; assert.equal(table, "research_contributions"); const b = {};
    for (const method of ["select", "eq", "in", "is", "not", "neq", "or", "order"]) b[method] = (...args) => { calls.push([method, ...args]); return b; };
    b.limit = async () => ({ data: rows.slice(0, 1), error: null });
    b.range = async () => { calls.push(["range"]); return { data: rows, error: null }; }; return b; } };
  const result = await fetchCommunityAuthorSummary("4cd9c034-0464-4600-a35d-7156f0584d9b", { client });
  assert.equal(result.archiveLikes, 5);
  assert.deepEqual(result.publicActivity, { version: "public-chat-summary-v1", scope: "public_chat_only", complete: true,
    activeDays: 2, lastPublicActivityAt: rows[1].created_at });
  assert.equal(calls.filter(c => c[0] === "range").length, 1, "no extra activity query or per-message request");
  assert.ok(calls.some(c => c[0] === "eq" && c[1] === "status" && c[2] === "approved"));
  assert.ok(calls.some(c => c[0] === "not" && c[1] === "body"));
  assert.ok(calls.some(c => c[0] === "is" && c[1] === "deleted_at" && c[2] === null));
  assert.ok(calls.some(c => c[0] === "is" && c[1] === "thread_hidden_at" && c[2] === null));
  assert.ok(calls.some(c => c[0] === "in" && c[1] === "origin" && c[2].includes("openweb")));
});

test("empty public history is measured zero; invalid or truncated activity never manufactures a complete total", async () => {
  for (const kind of ["empty", "invalid", "truncated"]) {
    let pages = 0;
    const client = { from() { const b = {}; for (const method of ["select", "eq", "in", "is", "not", "neq", "or", "order"]) b[method] = () => b;
      b.limit = async () => ({ data: [], error: null });
      b.range = async () => { pages++; return { data: kind === "empty" ? [] : kind === "invalid" ? [{ created_at: "bad", reactions: {} }]
        : Array.from({ length: 500 }, () => ({ created_at: "2026-10-26T19:00:00Z", reactions: {} })), error: null }; }; return b; } };
    const result = await fetchCommunityAuthorSummary("4cd9c034-0464-4600-a35d-7156f0584d9b", { client });
    if (kind === "empty") { assert.equal(result.publicActivity.activeDays, 0); assert.equal(result.publicActivity.complete, true); }
    if (kind === "invalid") { assert.equal(result.publicActivity.activeDays, null); assert.equal(result.publicActivity.complete, false); }
    if (kind === "truncated") { assert.equal(result.archiveLikes, null); assert.equal(result.publicActivity, undefined); assert.equal(pages, 10); }
  }
});

test("malformed or cyclic exact focus never degrades to a different public conversation", () => {
  const root = "11111111-1111-4111-8111-111111111111", child = "22222222-2222-4222-8222-222222222222";
  for (const focus of [
    { threadId: root, replyId: "missing" },
    { threadId: root, replyId: child, path: `${root},private,${child}` },
    { threadId: root, replyId: child, path: `${child},${root}` },
    { threadId: root, replyId: child, path: `${root},${root},${child}` },
    { threadId: root, path: `${root},` },
    { replyId: child },
  ]) assert.equal(normalizeCommunityThreadFocus(focus), null);
  assert.deepEqual(normalizeCommunityThreadFocus({ threadId: root, path: `${root},${child}` }), { threadId: root, replyId: child, path: [root, child] });
});
test("an injected public reader remains the reader for paginated replies and counts", async () => {
  const ids = Array.from({ length: 201 }, (_, n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`);
  const calls = [];
  const client = { rpc(name, args) {
    calls.push({ name, args });
    const result = { data: name === "community_reply_counts" ? args.p_ids.map(parent_id => ({ parent_id, reply_count: 0 })) : [], error: null };
    return { select: async () => result, then: (resolve, reject) => Promise.resolve(result).then(resolve, reject) };
  }, from() { throw new Error("an authoritative empty public RPC must not fall back"); } };
  assert.deepEqual((await fetchCommunityArchivePage({ client })).rows, []);
  assert.deepEqual((await fetchCommunityReplies(ids[0], { client, limit: 2 })).rows, []);
  const counts = await fetchCommunityReplyCounts(ids, { client });
  assert.equal(Object.keys(counts).length, 201);
  assert.deepEqual(calls.filter(call => call.name === "community_reply_counts").map(call => call.args.p_ids.length), [200, 1]);
});


test('repeatable Community likes add to imported and per-identity likes without replacing either baseline',()=>{
 assert.equal(legacyLikeCount({likes:7,'👍':['one'],community_likes:3}),11);
 assert.equal(legacyLikeCount({likes:7,'👍':['one'],community_likes:-3}),8);
});


const rpcClient = (handler) => ({ rpc: (name, args) => ({ select: async () => handler(name, args) }) });

test("corpus search sends the trimmed query and pages to the server, returning roots and replies with the first-page total", async () => {
  const calls = [];
  const row = (id, parent, body, total) => ({ id, parent_id: parent, author_name: "כותב", body, origin: "community_2029", created_at: "2026-10-01T00:00:00Z", is_deleted: false, total_count: total });
  const client = rpcClient((name, args) => { calls.push([name, args]); return { data: [row("a", null, "שלום עולם", 479), row("b", "a", "שלום לכולם", 479)], error: null }; });
  const first = await searchCommunityMessages("  שלום  ", { client });
  assert.deepEqual(calls[0], ["community_search", { p_query: "שלום", p_offset: 0, p_limit: 20 }]);
  assert.deepEqual(first.rows.map(item => [item.id, item.parentId]), [["a", null], ["b", "a"]]);
  assert.equal(first.count, 479); assert.equal(first.nextOffset, 2);
  const second = await searchCommunityMessages("שלום", { offset: 20, limit: 20, client });
  assert.equal(second.count, null, "total is only reported on the first page");
  assert.equal(second.nextOffset, 22);
  assert.equal(calls[1][1].p_offset, 20);
});

test("corpus search never calls the server for queries outside the supported length and reports an undeployed function as null", async () => {
  let called = 0;
  const client = rpcClient(() => { called += 1; return { data: [], error: null }; });
  for (const text of ["", " ", "א", " ב ", "x".repeat(81)]) assert.deepEqual(await searchCommunityMessages(text, { client }), { rows: [], count: 0, nextOffset: 0 });
  assert.equal(called, 0);
  assert.equal((await searchCommunityMessages("שלום", { client: rpcClient(() => ({ data: null, error: { code: "PGRST202" } })) })), null);
  assert.equal((await searchCommunityMessages("שלום", { client: rpcClient(() => ({ data: null, error: { code: "42883" } })) })), null);
  await assert.rejects(searchCommunityMessages("שלום", { client: rpcClient(() => ({ data: null, error: { code: "57014", message: "timeout" } })) }));
  const none = await searchCommunityMessages("לא קיים", { client: rpcClient(() => ({ data: [], error: null })) });
  assert.deepEqual(none, { rows: [], count: 0, nextOffset: 0 });
});

test("corpus search drops tombstones and rows without displayable text", async () => {
  const client = rpcClient(() => ({ data: [{ id: "x", is_deleted: true, created_at: "2026-10-01T00:00:00Z", total_count: 2 }, { id: "y", parent_id: null, body: "", title: "", author_name: "ג", created_at: "2026-10-01T00:00:00Z", total_count: 2 }, { id: "z", parent_id: null, body: "טקסט", author_name: "ד", created_at: "2026-10-01T00:00:00Z", total_count: 2 }], error: null }));
  const page = await searchCommunityMessages("טקסט", { client });
  assert.deepEqual(page.rows.map(item => item.id), ["z"]);
  assert.equal(page.nextOffset, 3, "offset advances by what the server returned so paging cannot repeat rows");
});

test("a search hit opens its thread only through a fully public root-to-reply path", async () => {
  const [root, mid, leaf] = ["94970bb8-f12a-43b5-b1a8-5898e7e6cc57", "d69c5c78-fc0c-4f2c-9da5-620d426d84ed", "0f0c2b1e-6b0a-4b2a-8a39-3a1f6b6c9d10"];
  const chain = [{ id: root, parent_id: null }, { id: mid, parent_id: root }, { id: leaf, parent_id: mid }];
  assert.deepEqual(await fetchCommunityMessagePath(leaf, { client: rpcClient(() => ({ data: chain, error: null })) }), [root, mid, leaf]);
  assert.equal(await fetchCommunityMessagePath(leaf, { client: rpcClient(() => ({ data: chain.slice(1), error: null })) }), null, "a chain whose root is hidden is not openable");
  assert.equal(await fetchCommunityMessagePath(leaf, { client: rpcClient(() => ({ data: [], error: null })) }), null);
  assert.equal(await fetchCommunityMessagePath(leaf, { client: rpcClient(() => ({ data: [chain[0], chain[2]], error: null })) }), null, "a broken parent link is not openable");
  assert.equal(await fetchCommunityMessagePath("not-a-uuid", { client: rpcClient(() => { throw new Error("must not call"); }) }), null);
});

test("Esther26 is the public name for old and new posts under one reviewed owner", () => {
  const contributor = "99bcfb38-85be-4f38-89f0-7886f2f179e6", account = "9196e2b4-6473-4d44-9bad-913a4e4c4865";
  const old = normalizeCommunityRow({ id: "esther-legacy", origin: "openweb", author_name: "Esther26",
    author_contributor_id: contributor, body: "הודעה ישנה" });
  const current = normalizeCommunityRow({ id: "esther-new", origin: "community_2029", author_name: "Esther Gem",
    author_user_id: account, body: "הודעה חדשה" });
  assert.equal(old.authorKey, `user:${account}`);
  assert.equal(current.authorKey, old.authorKey);
  assert.equal(old.authorName, "Esther26");
  assert.equal(current.authorName, "Esther26");
  assert.equal(old.linkedUserId, account);
  assert.deepEqual(communityAuthorIdentity(old.authorKey).contributorIds, [contributor]);
  assert.deepEqual(communityAuthorIdentity(contributor).accountIds, [account]);
  assert.equal(communityAuthorIdentity(contributor).verifiedOwner, true);
  assert.equal(VERIFIED_ARCHIVE_PROFILES[contributor].accountUserId, account);
  assert.equal(VERIFIED_ARCHIVE_PROFILES[`user:${account}`].name, "Esther26");
});

// ZURIEL 16.11.2026 (Community layout shifts): the feed page carries each root's public reply count so the replies control is known
// at the first paint. Before the database carries the column, or where a worker refuses the selection, the same page is read without it.
const FEED_ROOT = id => ({ id, parent_id: null, author_name: "א", body: "שורש", origin: "community_2029", created_at: "2026-11-16T10:00:00Z", is_deleted: false, total_count: 2 });
const feedClient = answer => {
  const calls = [];
  return { calls, rpc(name, args) { return { select: async fields => { calls.push({ name, args, fields }); return answer(fields, calls.length, name); } }; },
    from() { throw new Error("the feed RPC answered; no table fallback"); } };
};
const ROOT_A = "00000000-0000-4000-8000-00000000a001", ROOT_B = "00000000-0000-4000-8000-00000000b002";
test("the feed page asks for reply_count and returns the counts with the rows", async () => {
  resetCommunityFeedFieldsForTest();
  const client = feedClient(() => ({ data: [{ ...FEED_ROOT(ROOT_A), reply_count: 3 }, { ...FEED_ROOT(ROOT_B), reply_count: "0" }], error: null, status: 200 }));
  const page = await fetchCommunityArchivePage({ client });
  assert.equal(client.calls.length, 1);
  assert.equal(client.calls[0].name, "community_feed_page_v2");
  assert.ok(client.calls[0].fields.endsWith(",total_count,reply_count"), client.calls[0].fields);
  assert.deepEqual(page.replyCounts, { [ROOT_A]: 3, [ROOT_B]: 0 });
  assert.deepEqual(page.rows.map(row => row.id), [ROOT_A, ROOT_B]);
  assert.equal(page.count, 2);
});
for (const [label, refusal] of [["the wrapper is not there yet (PGRST202)", { error: { code: "PGRST202", message: "Could not find the function public.community_feed_page_v2" }, status: 404 }],
  ["a column the database does not have (42703)", { error: { code: "42703", message: "column community_feed_page_v2.reply_count does not exist" }, status: 400 }],
  ["a worker that does not admit the selection (403)", { error: { error: "public_reading_denied" }, status: 403 }]]) {
  test(`the feed page falls back once to the same read without counts: ${label}`, async () => {
    resetCommunityFeedFieldsForTest();
    const client = feedClient((fields, n, name) => name === "community_feed_page_v2" ? { data: null, ...refusal } : { data: [FEED_ROOT(ROOT_A)], error: null, status: 200 });
    const first = await fetchCommunityArchivePage({ client });
    assert.deepEqual(first.rows.map(row => row.id), [ROOT_A]);
    assert.equal(first.replyCounts, null, "counts stay unknown, as before");
    assert.deepEqual(client.calls.map(call => [call.name, call.fields.includes("reply_count")]), [["community_feed_page_v2", true], ["community_feed_page", false]]);
    await fetchCommunityArchivePage({ client, offset: 40 });
    assert.deepEqual(client.calls.map(call => call.name), ["community_feed_page_v2", "community_feed_page", "community_feed_page"], "asked once per page session");
  });
}
test("any other feed failure is still a failure (no silent second read)", async () => {
  resetCommunityFeedFieldsForTest();
  const client = feedClient(() => ({ data: null, error: { code: "57014", message: "canceling statement due to statement timeout" }, status: 500 }));
  await assert.rejects(fetchCommunityArchivePage({ client }), error => error.code === "57014");
  assert.equal(client.calls.length, 1);
  resetCommunityFeedFieldsForTest();
});
test("only valid counts of real roots are kept", () => {
  assert.deepEqual(communityFeedReplyCounts([{ id: ROOT_A, reply_count: "2" }, { id: ROOT_B, reply_count: -1 }, { id: "not-a-uuid", reply_count: 4 }, { id: ROOT_B }]), { [ROOT_A]: 2 });
  assert.equal(communityFeedReplyCounts([{ id: ROOT_A }]), null);
  assert.equal(communityFeedReplyCounts([]), null);
});
