// Manual community verification (ZURIEL, 6.12.2026): the ✓ mark and the admin toggle. The SQL is a proposal (supabase/proposed/community-account-trust-20261206/PROPOSAL.sql);
// deployed before the SQL, every caller degrades to "no mark / feature not active yet" (PGRST202 / 404).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readVerifiedCommunityIds, readPostCommunityComments } from "../src/components/experience2029/postComments2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const UID = "11111111-1111-4111-8111-111111111111", OTHER = "22222222-2222-4222-8222-222222222222";

test("post comments: the verified ids come from the public RPC and mark only those writers", async () => {
  const rows = [
    { id: "a", parent_id: null, author_name: "ורד", author_user_id: UID, body: "תגובה ראשונה", status: "approved", created_at: "2026-12-01T10:00:00Z" },
    { id: "b", parent_id: null, author_name: "דן", author_user_id: OTHER, body: "תגובה שנייה", status: "approved", created_at: "2026-12-01T11:00:00Z" },
    { id: "c", parent_id: null, author_name: "אורח", author_user_id: null, body: "תגובה שלישית", status: "approved", created_at: "2026-12-01T12:00:00Z" }];
  const calls = [];
  const client = {
    from: () => { const q = { select: () => q, eq: () => q, order: () => q, limit: async () => ({ data: rows, error: null }) }; return q; },
    rpc: async name => { calls.push(name); return { data: [UID], error: null }; },
  };
  const out = await readPostCommunityComments(5107, client);
  assert.deepEqual(calls, ["community_verified_user_ids_v1"]);
  assert.deepEqual(out.map(r => [r.id, Boolean(r.verified)]), [["c:a", true], ["c:b", false], ["c:c", false]]);
});

test("post comments: with the SQL not applied (PGRST202 / 404 / thrown) there is no mark and the comments still load", async () => {
  for (const reply of [{ data: null, error: { code: "PGRST202", message: "Could not find the function" } }, { data: null, error: { status: 404 } }, "throw"]) {
    const client = { rpc: async () => { if (reply === "throw") throw new Error("down"); return reply; } };
    assert.equal((await readVerifiedCommunityIds(client)).size, 0);
  }
});

test("the community page and the public RPC call degrade the same way (no ids, no mark)", () => {
  const lib = read("src/lib/community/communityPresence.js");
  assert.match(lib, /rpc\("community_verified_user_ids_v1"\)/);
  assert.match(lib, /if \(error \|\| !Array\.isArray\(data\)\) return \[\];[^\n]*PGRST202/);
  const page = read("src/components/community2029/CommunityLive2029.jsx");
  assert.match(page, /verifiedIdsHolder\.current\.has\(accountId\)/);
  assert.match(page, /nameSuffix=\{isStaff \? <span className="sod29-community-staff-chip"[^>]*>צוות<\/span> : isVerified \? <VerifiedMark2029 \/> : null\}/);
  assert.match(read("public-reading-deploy/transport.js"), /"community_verified_user_ids_v1"/);
});

test("the mark is presentation only: accessible name, no data of its own", () => {
  const mark = read("src/components/community2029/VerifiedMark2029.jsx");
  assert.match(mark, /role="img" aria-label="משתמש מאומת"/);
  assert.doesNotMatch(mark, /supabase|rpc\(|fetch\(/);
  assert.match(read("src/components/experience2029/PostComments2029.jsx"), /comment\.verified \? <VerifiedMark2029 className="sod29-post-comment-verified" \/> : null/);
});

test("admin users screen: verify / revoke through the two admin RPCs; a missing RPC says the feature is not active; roles are never changed here", () => {
  const api = read("src/lib/supabaseApi2029.js");
  assert.match(api, /rpc\('admin_community_verification_v1'\)/);
  assert.match(api, /rpc\('admin_set_community_verified_v1', \{ p_email: email, p_verified: Boolean\(verified\), p_note: note \}\)/);
  assert.match(api, /PGRST202/);
  assert.match(api, /available: false/);
  const gate = read("src/components/admin2029/AdminGateUsers2029.jsx");
  assert.match(gate, /data-community-verify=/);
  assert.match(gate, /<Reading label=\{`מעדכן אימות/);                  // Operation Visibility Law: the action shows its live stage and seconds
  assert.match(gate, /verification\.data\?\.available/);               // no buttons while the SQL is not applied
  assert.doesNotMatch(gate, /set_user_role|update_user_role|\.from\("users"\)/);
});
