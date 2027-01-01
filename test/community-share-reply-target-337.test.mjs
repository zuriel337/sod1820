// 337 (30.12.2026): sharing a link into the community keeps the message the person was answering. Run: node --test test/community-share-reply-target-337.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { communityShareDraft } from "../src/lib/community/communityShareHandoff.js";
import { loadCommunityDraft, COMMUNITY_DRAFT_CACHE } from "../src/lib/community/communityDraft.js";

const memory = () => { const map = new Map(); return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k), map }; };
const user = { loading: false, user: { id: "u1" }, verified: true };
const LINK = "https://sod1820.co.il/number/358", NOW = Date.UTC(2026, 11, 30);
const TARGET = { id: "7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09", parentId: "1b2c3d4e-5f60-4718-8a9b-0c1d2e3f4a5b" };
const key = COMMUNITY_DRAFT_CACHE + "user:u1";
const seed = (storage, draft) => storage.setItem(key, JSON.stringify({ version: 1, updatedAt: NOW, hadAttachments: false, ...draft }));

test("an existing reply draft keeps its target when a new link is added", () => {
  const storage = memory(); seed(storage, { body: "מסכים איתך", reply: TARGET });
  assert.deepEqual(communityShareDraft({ auth: user, href: LINK, storage, now: NOW }), { ok: true });
  const saved = loadCommunityDraft(storage, "user:u1", NOW).value;
  assert.equal(saved.body, `מסכים איתך\n${LINK}`);
  assert.deepEqual(saved.reply, TARGET);
});
test("the same link a second time changes nothing and still keeps the target", () => {
  const storage = memory(); seed(storage, { body: `מסכים איתך\n${LINK}`, reply: TARGET });
  assert.deepEqual(communityShareDraft({ auth: user, href: LINK, storage, now: NOW }), { ok: true, kept: true });
  assert.deepEqual(loadCommunityDraft(storage, "user:u1", NOW).value.reply, TARGET);
});
test("a plain draft has no target and gets none; an empty draft starts with the link only", () => {
  const plain = memory(); seed(plain, { body: "מחשבה שלי", reply: null });
  communityShareDraft({ auth: user, href: LINK, storage: plain, now: NOW });
  assert.equal(loadCommunityDraft(plain, "user:u1", NOW).value.reply, null);
  const empty = memory();
  communityShareDraft({ auth: user, href: LINK, storage: empty, now: NOW });
  const value = loadCommunityDraft(empty, "user:u1", NOW).value;
  assert.equal(value.body, LINK); assert.equal(value.reply, null);
});
test("a reply-only draft (no text yet) keeps its target when the link is added", () => {
  const storage = memory(); seed(storage, { body: "", reply: TARGET });
  communityShareDraft({ auth: user, href: LINK, storage, now: NOW });
  const value = loadCommunityDraft(storage, "user:u1", NOW).value;
  assert.equal(value.body, LINK); assert.deepEqual(value.reply, TARGET);
});
test("the composer restores the target and names whom the person answers", () => {
  const hook = readFileSync(new URL("../src/components/community2029/useCommunityDraft2029.js", import.meta.url), "utf8");
  const composer = readFileSync(new URL("../src/components/community2029/CommunityLive2029.jsx", import.meta.url), "utf8");
  assert.match(hook, /cached\.reply \? \{ \.\.\.cached\.reply, authorName: "ההודעה הקודמת", draftRestoring: true \}/);
  assert.match(composer, /תשובה ל\{replyTo\.authorName\}/);
});
