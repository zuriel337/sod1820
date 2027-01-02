// 337 · the cipher as a writing place in the ONE comment room (plan #cipher-first-tasks). Done when: a guest reads and is asked to sign in, a member writes,
// and a hidden (not public) cipher hides the discussion. Nothing is applied in the database; the client stays closed until ONE reviewed commit flips it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cipherCommentGate, cipherWriteOpen } from "../src/lib/community/cipherCommentGate2029.js";
import { PLACE_RULES, PLACE_WRITE, placeContributionDecision } from "../src/lib/community/placeContributionPolicy2029.js";
import { cipherSubject, submitDiscussion } from "../src/lib/community/communityDiscussion2029.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const ID = "7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09";
const item = { id: ID, slug: "pub", tier: "library" };
const OPEN = { ...PLACE_RULES, cipher: { ...PLACE_RULES.cipher, write: true } };
const member = { loading: false, verified: true, user: { id: "u1", is_anonymous: false } };
const body = extra => ({ p_intent: "תגובה", p_origin: "community_2029", p_body: "שלום", p_target_type: "els", p_target_id: ID, p_parent_id: null, p_title: null, p_gematria_claim: null, p_image_url: null, p_author_name: null, ...extra });

test("gate: a hidden cipher hides the whole discussion, for everyone", () => {
  for (const auth of [member, { loading: false, user: null }, { loading: true }])
    assert.deepEqual(cipherCommentGate({ item: null, auth, rules: OPEN }), { state: "hidden", write: false });
  assert.equal(cipherCommentGate({ item: {}, auth: member, rules: OPEN }).state, "hidden", "an item with no id is not a cipher");
});

test("gate: a guest (no account, or an anonymous session) reads and is asked to sign in; nobody writes while waiting for the account", () => {
  assert.deepEqual(cipherCommentGate({ item, auth: { loading: false, user: null }, rules: OPEN }), { state: "guest", write: false });
  assert.deepEqual(cipherCommentGate({ item, auth: { loading: false, verified: true, user: { id: "a", is_anonymous: true } }, rules: OPEN }), { state: "guest", write: false });
  assert.deepEqual(cipherCommentGate({ item, auth: { loading: true, user: null }, rules: OPEN }), { state: "waiting", write: false });
  assert.deepEqual(cipherCommentGate({ item, auth: { loading: false, verified: false, user: { id: "u1", is_anonymous: false } }, rules: OPEN }), { state: "waiting", write: false });
});

test("gate: a member writes only when the cipher entry is open; closed by default", () => {
  assert.equal(cipherWriteOpen(), false);
  assert.deepEqual(cipherCommentGate({ item, auth: member }), { state: "member", write: false });
  assert.deepEqual(cipherCommentGate({ item, auth: member, rules: OPEN }), { state: "member", write: true });
  assert.equal(PLACE_RULES.cipher.write, false, "flipping this is ONE reviewed commit after the server guard is applied and verified");
  assert.ok(Object.isFrozen(PLACE_RULES.cipher));
});

test("worker policy: closed until opened; open admits ONLY a plain comment or its answer with a UUID id", () => {
  const D = (b, rules = PLACE_RULES, uid = "11111111-1111-4111-8111-111111111111") => placeContributionDecision(b, uid, { ...rules, write: PLACE_WRITE }).ok;
  assert.equal(D(body()), false, "closed by default");
  assert.equal(D(body(), OPEN), true);
  assert.equal(D(body({ p_parent_id: "99999999-9999-4999-8999-999999999999" }), OPEN), true);
  for (const bad of [{ p_intent: "תצפית" }, { p_intent: "קשר" }, { p_intent: "גימטריה", p_gematria_claim: { value: 1, claim: "א", method: "רגיל" } },
    { p_image_url: "https://x/y.png" }, { p_author_name: "x" }, { p_title: "t" }, { p_target_id: "pub" }, { p_target_id: ID + "0" }, { p_body: "  " }, { p_origin: "els" }])
    assert.equal(D(body(bad), OPEN), false, JSON.stringify(bad));
  assert.equal(D(body({ p_target_type: "els", extra: 1 }), OPEN), false, "exact key set");
});

test("the table of places is unchanged: a cipher is not a PLACE_WRITE type and the two old doors still decide as before", () => {
  assert.deepEqual({ ...PLACE_WRITE }, { number: true, post: true, topic: true, book: false, journey: false });
  const D = b => placeContributionDecision(b, null, { ...PLACE_RULES, write: PLACE_WRITE });
  assert.equal(D(body({ p_target_type: "home", p_target_id: "community" })).route, "chat");
  assert.equal(D(body({ p_target_type: "post", p_target_id: "5147" })).route, "post");
});

test("client: writing into a cipher refuses while closed, before any network", async () => {
  await assert.rejects(submitDiscussion(cipherSubject(ID, "pub"), { text: "שלום" }, {}), /cipher writing is not enabled/);
});

test("component: guest sees the sign-in link, a hidden cipher renders nothing, reading stays open", () => {
  const c = read("src/components/community2029/CommunityDiscussion2029.jsx");
  assert.match(c, /cipherCommentGate\(\{item,auth\}\)/);
  assert.match(c, /if \(gate\.state === "hidden"\) return null;/);
  assert.match(c, /readPublicCipherTarget\(cipher\.id,cipher\.slug\)/, "the library is asked again; router state is never trusted");
  assert.match(c, /gate\?\.state === "guest"[\s\S]{0,160}התחברות כדי להגיב/);
  assert.match(c, /const writable = [^\n]*\(!gate \|\| gate\.write\)/);
  assert.match(c, /if \(cipher && !source && !finding && !catalog\) return <CipherRoom/);
});

test("proposed SQL: review-only, exact md5 preconditions, no grant, no row changes, rollback restores", () => {
  const dir = "supabase/proposed/cipher-place-guard-337-20270102/";
  const sql = read(dir + "PROPOSAL.sql"), back = read(dir + "ROLLBACK.sql");
  assert.match(sql, /^-- REVIEW ONLY, NOT APPLIED\./);
  for (const h of ["0d6fb20904fc3a51903b61f256f73307", "6bd429bebcb24d25134533271bf3ce54"]) { assert.ok(sql.includes(h), h); assert.ok(back.includes(h), h); }
  assert.doesNotMatch(sql.replace(/^--.*$/gm, ""), /\b(grant|revoke|insert|update|delete|drop|alter|truncate)\b/i);
  assert.match(sql, /e\.status = 'published' and e\.visibility = 'public'/);
  assert.match(sql, /NEW\.target_type = 'els' and NEW\.intent <> 'תגובה'/);
  assert.equal((sql.match(/^BEGIN;$/gm) || []).length, 1); assert.equal((sql.match(/^COMMIT;$/gm) || []).length, 1);
  assert.ok(read(dir + "verify-realpg.sh").includes("PROPOSAL.sql"));
});

test("composer: the shared discussion's own writer is used; without it the Post comment path is unchanged", () => {
  const c = read("src/components/experience2029/PostCommentComposer2029.jsx");
  assert.match(c, /\{ postId, onDone, onCancel, publish \}/);
  assert.match(c, /publish \? publish\(body\) : addContribution\(\{ intent: "תגובה", origin: POST_COMMENT_ORIGIN, body, targetType: "post", targetId: postId \}\)/);
  assert.match(read("src/components/community2029/CommunityDiscussion2029.jsx"), /publish=\{text=>submitDiscussion\(/, "the discussion passes it");
});

test("proposed read-privacy SQL: only restricts reading els rows, judged at read time, exact policy precondition, rollback restores", () => {
  const dir = "supabase/proposed/cipher-place-guard-337-20270102/";
  const sql = read(dir + "PROPOSAL-read-privacy.sql"), back = read(dir + "ROLLBACK-read-privacy.sql");
  assert.match(sql, /^-- REVIEW ONLY, NOT APPLIED\./);
  assert.ok(sql.includes("((status = 'approved'::text) OR (author_user_id = auth.uid()))"), "exact live policy text as precondition");
  assert.match(sql, /case when target_type = 'els' then public\.community_cipher_public_v1\(target_id\) else true end/);
  assert.match(sql, /e\.status = 'published' and e\.visibility = 'public'/);
  assert.doesNotMatch(sql.replace(/^--.*$/gm, ""), /\b(grant|revoke|insert|update|delete|drop|truncate)\b/i, "no data change, no grant");
  assert.match(back, /drop function public\.community_cipher_public_v1/);
  assert.equal((sql.match(/^BEGIN;$/gm) || []).length, 1);
});

test("proposed write SQL also keeps cipher roots out of the chat feed (exactly two lists, exact md5)", () => {
  const sql = read("supabase/proposed/cipher-place-guard-337-20270102/PROPOSAL.sql");
  assert.ok(sql.includes("c0d5fc0564aee2f00ad6e7dc46462160"));
  assert.match(sql, /feed replacement must touch exactly two lists/);
});
