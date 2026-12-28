// Packages 7a and 7b: one table for who may act. It must equal the behaviour of the live build, agree with the server's own admission, and stay the only place.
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
  assert.deepEqual(may(guest), ["community.write", "community.react"]);
  assert.deepEqual(may(member), ["personal.save", "personal.pin", "personal.notes", "personal.profile", "books.save", "research.add", "research.collection", "research.path", "els.search", "calculator.save", "community.write", "community.react"]);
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

test("a member who may save from the calculator is not given the AI analysis with it", () => {
  assert.equal(live.actionAccess2029("calculator.assist", member).allowed, false);
  const page = readFileSync(new URL("../src/pages/CalculatorPro2029Page.jsx", import.meta.url), "utf8");
  for (const part of ["CalculatorAiAnalysis2029", "CalculatorNameAnalysis2029"]) {
    const at = page.lastIndexOf(`<${part}`);
    assert.match(page.slice(page.lastIndexOf("{canonicalSelection", at), at), /!assistLocked/, part);
  }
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

test("the server already admits a member to save, pin, add to research and keep a collection, and refuses everyone else", async () => {
  for (const op of [{ kind: "item_upsert", bucket: "library" }, { kind: "item_upsert", bucket: "pinned" }, { kind: "item_upsert", bucket: "cart" }, { kind: "collection_add" }, { kind: "collection_assign" }]) {
    assert.equal(await ask("research_state_apply_ops_v1", ops(op), ID), 200, op.kind);
    assert.equal(await ask("research_state_apply_ops_v1", ops(op), null), 403, op.kind);
    assert.equal(await ask("research_state_apply_ops_v1", { ...ops(op), p_expected_user_id: ID.replace(/1/g, "2") }, ID), 403, "another account");
  }
});

test("a member saves, resumes and forks a private path; the body can name neither another account nor an unknown field", async () => {
  const parts = { p_identity_metadata: {}, p_provenance: {}, p_representation: {} }, step = { entity_type: "number", entity_ref: "424" };
  const calls = {
    fn_research_path_append_v1: { ...parts, p_path_id: null, p_steps: [step], p_expected_revision_no: null, p_save_key: "k" },
    fn_research_path_resume_v1: { p_path_id: null },
    fn_research_path_list_v1: { p_limit: 24, p_offset: 0 },
    fn_research_path_fork_v1: { ...parts, p_parent_path_id: ID, p_parent_revision_id: ID, p_branch_point_step_index: 0, p_branch_steps: [step], p_fork_key: "k" },
  };
  for (const [rpc, body] of Object.entries(calls)) {
    assert.equal(await ask(rpc, body, ID), 200, rpc);
    assert.equal(await ask(rpc, body, null), 403, "guest " + rpc);
    assert.equal(await ask(rpc, { ...body, p_user_id: ID }, ID), 403, "unknown field " + rpc);
  }
  const append = extra => ask("fn_research_path_append_v1", { ...calls.fn_research_path_append_v1, ...extra }, ID);
  assert.equal(await append({ p_steps: Array(100).fill({ ...step, reason: "x".repeat(2000) }) }), 200, "a long path");
  for (const bad of [{ p_steps: [] }, { p_steps: Array(101).fill(step) }, { p_steps: [1] }, { p_path_id: "x" }, { p_save_key: "" }, { p_expected_revision_no: 0 }, { p_steps: [{ reason: "x".repeat(500000) }] }])
    assert.equal(await append(bad), 403, JSON.stringify(bad).slice(0, 60));
  for (const bad of [{ p_limit: "24" }, { p_limit: -1 }, { p_offset: 10001 }, { p_limit: 1.5 }]) assert.equal(await ask("fn_research_path_list_v1", bad, ID), 403, JSON.stringify(bad));
  // 14a brings eight more functions. Only the reader's own list passes here; publishing, the library and the administrator's decision stay outside until they are approved.
  for (const rpc of ["save_revision", "restore", "revisions", "publish", "hide", "moderate", "fork_public"]) assert.notEqual(await ask(`fn_research_path_${rpc}_v1`, {}, ID), 200, rpc);
  assert.equal(await ask("research_state_apply_ops_v1", { ...ops({ kind: "collection_add" }), p_ops: [{ kind: "collection_add", op_id: ID, note: "x".repeat(70000) }] }, ID), 403, "the other limits stay");
});

test("what ZURIEL decided on 23.12 and is still closed stays on record", () => {
  const waiting = ids.filter(id => live.ACTION_ACCESS_2029[id].approved !== live.ACTION_ACCESS_2029[id].level);
  assert.deepEqual(waiting, ["follow.other"]);
  for (const id of waiting) assert.equal(live.ACTION_ACCESS_2029[id].approved, "account");
});

// Screens that still write the rule themselves. The list may only shrink; a new screen asks actionAccess2029().
const OWN_RULE = [
  "src/components/WatchButton.jsx",   // pinned byte for byte to its last approved version (world-gallery-entry-follow-chain-2029)
  "src/components/contributor2029/ContributorActionsController2029.jsx",   // waits for the researcher page
  "src/lib/research/ResearchProvider.jsx", "src/lib/research/postFollowOpenStore2029.js",
  "src/pages/World2029Page.jsx",
];
test("no new screen decides for itself who may act", () => {
  const found = execFileSync("git", ["grep", "--untracked", "-lE", "public(Reading|Launch)ActionsLocked\\(", "--", "src"], { encoding: "utf8" }).trim().split("\n")
    .filter(file => !/\.test\.|src\/lib\/(actionAccess2029|publicLaunch2029|publicReadingRelease2029)\.js$/.test(file)).sort();
  assert.deepEqual(found, [...OWN_RULE].sort());
});
