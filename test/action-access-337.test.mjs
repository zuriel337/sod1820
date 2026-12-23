// Package 7a: one table for who may act. It must equal today's behaviour, agree with the server's own admission, and stay the only place.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import { readingPersonalResponse } from "../public-reading-deploy/personal-request.js";

async function load(release) {
  const out = await build({
    stdin: { contents: 'export * from "./src/lib/actionAccess2029.js"; export * from "./src/lib/publicLaunch2029.js"; export { publicReadingActionsLocked } from "./src/lib/publicReadingRelease2029.js";', resolveDir: process.cwd() },
    bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
    define: release ? {
      "import.meta.env": JSON.stringify({ VITE_PUBLIC_READING_RELEASE: "public-reading-20261101" }),
      __SOD_2029_BUILD__: "true", __SOD_PUBLIC_READING_PRODUCTION_ARTIFACT__: "true",
    } : { "import.meta.env": "{}" },
  });
  return import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
}
const live = await load(true), ID = "11111111-1111-4111-8111-111111111111";
const guest = { user: null, isAdmin: false, verified: false, loading: false };
const member = { user: { id: ID }, isAdmin: false, verified: true, loading: false };
const owner = { user: { id: ID }, isAdmin: true, verified: true, loading: false };
const ids = Object.keys(live.ACTION_ACCESS_2029);

test("today, on the live build: who may use each action", () => {
  const may = viewer => ids.filter(id => live.actionAccess2029(id, viewer).allowed);
  assert.deepEqual(may(guest), ["community.write"]);
  assert.deepEqual(may(member), ["personal.save", "personal.pin", "personal.notes", "personal.profile", "community.write"]);
  assert.deepEqual(may(owner), ids);
});

test("the table adds no rule of its own: every level is the existing owner's answer", async () => {
  for (const build of [live, await load(false)]) for (const viewer of [guest, member, owner, { ...member, verified: false }, { ...owner, loading: true }, {}]) {
    const admin = viewer.isAdmin === true, expected = {
      account: build.personalActionsLocked(viewer), community: build.communityActionsLocked(admin),
      launch: build.publicLaunchActionsLocked(admin), administrator: build.publicReadingActionsLocked(admin),
    };
    for (const id of ids) assert.equal(!build.actionAccess2029(id, viewer).allowed, expected[build.ACTION_ACCESS_2029[id].level], id);
  }
});

test("a closed action always says something, and sign-in is offered only when an account is what is missing", () => {
  for (const id of ids) {
    const state = live.actionAccess2029(id, guest);
    if (state.allowed) continue;
    assert.ok(state.message.trim(), id);
    assert.equal(state.next, live.ACTION_ACCESS_2029[id].level === "account" ? "sign_in" : null, id);
  }
  assert.equal(live.actionAccess2029("personal.save", { ...member, loading: true }).state, "loading");
});

test("an action that is not in the table is closed, to the administrator too", () => {
  for (const id of ["research.unknown", "toString", "__proto__", "", undefined]) assert.equal(live.actionAccess2029(id, owner).allowed, false, String(id));
});

const origin = "https://linswmnnkjxvweumprav.supabase.co";
const ask = async (rpc, body, uid) => {
  const req = new Request(`${origin}/rest/v1/rpc/${rpc}`, { method: "POST", headers: { Authorization: "Bearer token", "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const res = await readingPersonalResponse(req, { apiKey: "key", clientOrigin: "https://sod1820.co.il", verify: async () => uid, fetchImpl: async () => new Response("{}", { status: 200 }) });
  return res && res.status;
};
const ops = op => ({ p_expected_user_id: ID, p_batch_id: ID, p_expected_revision: 0, p_ops: [{ op_id: ID, ...op }] });

test("the server already admits a member to save, pin, add to research and keep a collection; only the screens hold them back", async () => {
  for (const op of [{ kind: "item_upsert", bucket: "library" }, { kind: "item_upsert", bucket: "pinned" }, { kind: "item_upsert", bucket: "cart" }, { kind: "collection_add" }, { kind: "collection_assign" }]) {
    assert.equal(await ask("research_state_apply_ops_v1", ops(op), ID), 200, op.kind);
    assert.equal(await ask("research_state_apply_ops_v1", ops(op), null), 403, op.kind);
    assert.equal(await ask("research_state_apply_ops_v1", { ...ops(op), p_expected_user_id: ID.replace(/1/g, "2") }, ID), 403, "another account");
  }
});

test("the saved research path has no member admission yet: opening it is a server step of package 7b", async () => {
  for (const rpc of ["fn_research_path_append_v1", "fn_research_path_fork_v1", "fn_research_path_resume_v1"]) assert.equal(await ask(rpc, {}, ID), null, rpc);
  assert.doesNotMatch(readFileSync("public-reading-deploy/transport.js", "utf8"), /fn_research_path/);
});

test("ZURIEL's decision of 23.12 is on record next to the present state", () => {
  const waiting = ids.filter(id => live.ACTION_ACCESS_2029[id].approved !== live.ACTION_ACCESS_2029[id].level);
  assert.deepEqual(waiting, ["books.save", "research.add", "research.collection", "research.path", "follow.other"]);
  for (const id of waiting) assert.equal(live.ACTION_ACCESS_2029[id].approved, "account");
});

// Screens that still write the rule themselves. The list may only shrink; a new screen asks actionAccess2029().
const OWN_RULE = [
  "src/components/ContactGateway.jsx", "src/components/PostFollowBox.jsx", "src/components/WatchButton.jsx",
  "src/components/community2029/CommunityLive2029.jsx", "src/components/community2029/LegacyOpenWebChat2029.jsx",
  "src/components/contributor2029/ContributorActionsController2029.jsx", "src/components/contributor2029/ContributorReadingController2029.jsx",
  "src/components/contributor2029/QuickProfileAvatar2029.jsx", "src/lib/research/ResearchProvider.jsx", "src/lib/research/postFollowOpenStore2029.js",
  "src/pages/Books2029Page.jsx", "src/pages/Calculator2029Page.jsx", "src/pages/CalculatorPro2029Page.jsx", "src/pages/CommunityCalculator2029Page.jsx",
  "src/pages/Els2029Page.jsx", "src/pages/Heichal2029Page.jsx", "src/pages/World2029Page.jsx",
];
test("no new screen decides for itself who may act", () => {
  const found = execFileSync("git", ["grep", "--untracked", "-lE", "public(Reading|Launch)ActionsLocked\\(", "--", "src"], { encoding: "utf8" }).trim().split("\n")
    .filter(file => !/\.test\.|src\/lib\/(actionAccess2029|publicLaunch2029|publicReadingRelease2029)\.js$/.test(file)).sort();
  assert.deepEqual(found, [...OWN_RULE].sort());
});
