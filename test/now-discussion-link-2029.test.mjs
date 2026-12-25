import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nowDiscussionSubjectKey, resolveNowDiscussionHref, clearNowDiscussionCache } from "../src/lib/nowDiscussionLink2029.js";

const ID = "30000000-0000-4000-8000-000000000001", ROOT = "40000000-0000-4000-8000-000000000009", ROOT2 = "40000000-0000-4000-8000-000000000008";
const msg = { id: "m", item: { sourceKind: "channel_update", sourceRef: `channel_updates:${ID}`, id: `channel:${ID}` } };
const api = ({ ids = [ROOT], fail = false, group = undefined } = {}) => {
  const calls = { resolve: 0, roots: 0 };
  return { calls, placeSubject: (type, id) => ({ type, id }), sourceSubject: () => ({ type: "channel_update", id: ID, group }),
    resolveDiscussion: async target => { calls.resolve++; return target; },
    readDiscussionRoots: async () => { calls.roots++; if (fail) throw new Error("offline"); return { ids, more: false }; } };
};

test("only a source message and a published post can have a discussion subject; nothing else is looked up", () => {
  assert.equal(nowDiscussionSubjectKey(msg), "source");
  assert.equal(nowDiscussionSubjectKey({ item: { sourceKind: "post", id: "post:12" } }), "post");
  for (const item of [{ sourceKind: "gallery_update", id: "gallery:1" }, { sourceKind: "public_cipher", id: "cipher:x" }, { sourceKind: "post", id: "post:x" }, { sourceKind: "channel_update", sourceRef: "other:1" }, { sourceKind: "community_thread", id: "community:x" }])
    assert.equal(nowDiscussionSubjectKey({ item }), null);
});

test("the link is the canonical thread address of the NEWEST existing root, and only when one exists", async () => {
  clearNowDiscussionCache();
  assert.equal(await resolveNowDiscussionHref(msg, { discussion: api({ ids: [ROOT, ROOT2] }), client: {} }), `/community/chat?thread=${ROOT}`);
  clearNowDiscussionCache();
  assert.equal(await resolveNowDiscussionHref(msg, { discussion: api({ ids: [] }), client: {} }), null);
});

test("a failed read shows nothing, and the same subject is asked once while the answer is fresh", async () => {
  clearNowDiscussionCache();
  const bad = api({ fail: true });
  assert.equal(await resolveNowDiscussionHref(msg, { discussion: bad, client: {}, now: 1000 }), null);
  clearNowDiscussionCache();
  const good = api();
  const [a, b] = await Promise.all([1, 2].map(() => resolveNowDiscussionHref(msg, { discussion: good, client: {}, now: 5000 })));
  assert.equal(a, b);
  assert.equal(good.calls.roots, 1, "two openings share one read");
  await resolveNowDiscussionHref(msg, { discussion: good, client: {}, now: 5000 + 60_000 });
  assert.equal(good.calls.roots, 1, "fresh within two minutes");
  await resolveNowDiscussionHref(msg, { discussion: good, client: {}, now: 5000 + 130_000 });
  assert.equal(good.calls.roots, 2, "asked again after expiry");
});

test("the one historical mapped discussion is not looked up again (it is already the row itself)", async () => {
  clearNowDiscussionCache();
  const mapped = api({ group: "gilui-yomi" });
  assert.equal(await resolveNowDiscussionHref(msg, { discussion: mapped, client: {} }), null);
  assert.equal(mapped.calls.roots, 0);
});

test("the check runs after an opened row is drawn, lazily, and never in the list", () => {
  const row = readFileSync(new URL("../src/components/experience2029/NowDiscussionLink2029.jsx", import.meta.url), "utf8");
  assert.match(row, /requestIdleCallback/);
  assert.match(row, /if \(!href\) return null/);
  const host = readFileSync(new URL("../src/components/experience2029/NowPublications2029.jsx", import.meta.url), "utf8");
  assert.match(host, /React\.lazy\(\(\) => import\("\.\/NowDiscussionLink2029\.jsx"\)\)/);
  assert.doesNotMatch(host, /^import .*communityDiscussion2029/m);
  const lib = readFileSync(new URL("../src/lib/nowDiscussionLink2029.js", import.meta.url), "utf8");
  assert.doesNotMatch(lib, /^import /m, "the lib has no static import: the discussion mechanism loads on demand");
});
