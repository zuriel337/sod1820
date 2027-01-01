// Branching (י6) on the live build, with the real provider: what waits is saved first, a failure makes no branch, a retry makes no second one,
// and what one account chose never leaves under another.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const outfile = resolve(`.test-research-path-branch-${process.pid}.mjs`);
const stub = {
  "react-router-dom": "export const useLocation=()=>globalThis.__branch.location;",
  "AuthContext.jsx": "export const useAuth=()=>globalThis.__branch.auth;",
  "auth.js": "export const getCloudResearch=async()=>({cart:[],saved:[],pinned:[],history:[],collections:[],journeys:[],context:null,revision:0});export const applyCloudResearchOps=async()=>{throw new Error('offline')};",
  "tracking.js": "export const trackResearch=()=>{};",
  "supabase.js": "export const SUPABASE_URL='https://fixture.invalid';export const SUPABASE_ANON='x';export const signalAiBehavior=()=>{};export const supabase={rpc:(...a)=>globalThis.__branch.rpc(...a)};",
  "events.js": "export const isBot=()=>false;export const emit=()=>{};",
  "eventBus.js": "export const EVENTS=new Proxy({}, {get:(_,k)=>k});export const emit=()=>{};",
  "siteActivity2029.js": "export const recordSiteActivity=()=>{};",
};
await build({ entryPoints: ["src/lib/research/ResearchProvider.jsx"], bundle: true, platform: "node", format: "esm", outfile, external: ["react", "react/jsx-runtime"], logLevel: "silent",
  define: { "import.meta.env": JSON.stringify({ VITE_PUBLIC_READING_RELEASE: "public-reading-20261101" }), __SOD_2029_BUILD__: "true", __SOD_PUBLIC_READING_PRODUCTION_ARTIFACT__: "true" },
  plugins: [{ name: "boundary", setup(b) {
    b.onResolve({ filter: /(react-router-dom|AuthContext\.jsx|\/auth\.js|tracking\.js|\/supabase\.js|eventBus\.js|\/events\.js|siteActivity2029\.js)$/ }, args => {
      const key = args.path === "react-router-dom" ? args.path : args.path.split("/").at(-1);
      return stub[key] ? { path: key, namespace: "stub" } : null; });
    b.onLoad({ filter: /.*/, namespace: "stub" }, args => ({ contents: stub[args.path], loader: "js" }));
  } }] });
const { default: Provider, useResearch } = await import(pathToFileURL(outfile));
after(async () => { await rm(outfile, { force: true }); delete globalThis.__branch; });

class Memory { data = new Map(); getItem(k) { return this.data.get(k) ?? null; } setItem(k, v) { this.data.set(k, String(v)); } removeItem(k) { this.data.delete(k); } }
const path_id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", revision_id = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const page = n => ({ subject: { id: String(n), type: "number", label: String(n), href: `/number/${n}` }, lens: "number", returnTo: null });
const wait = ms => act(async () => { await new Promise(done => setTimeout(done, ms)); });
async function open(auth) {
  globalThis.localStorage = new Memory(); globalThis.sessionStorage = new Memory();
  globalThis.window = { addEventListener() {}, removeEventListener() {}, location: { origin: "https://fixture.invalid" } };
  globalThis.document = { querySelectorAll: () => [] };
  const f = globalThis.__branch = { auth: { loading: false, isAdmin: false, verified: Boolean(auth), user: auth }, location: { pathname: "/number/424", search: "", hash: "" }, calls: [], saved: null,
    lose: 0, down: false, hold: null, branches: new Map(),
    rpc: async (name, args) => { const who = f.auth.user?.id; f.calls.push([name.replace(/^fn_research_path_|_v1$/g, ""), args, who]);
      if (f.hold) await f.hold;
      if (f.down) return { data: null, error: { code: "network", message: "offline" } };
      let data = structuredClone(f.saved) || { ok: false, error: "not_found" };
      if (name.endsWith("append_v1")) { f.saved = { ok: true, path_id, revision_id, revision_no: (f.saved?.revision_no || 0) + 1, steps: [...(f.saved?.steps || []), ...args.p_steps].map((s, step_index) => ({ ...s, step_index })), representation: args.p_representation }; data = structuredClone(f.saved); }
      if (name.endsWith("fork_v1")) { // as the server: one key, one branch
        if (!f.branches.has(args.p_fork_key)) f.branches.set(args.p_fork_key, { ok: true, path_id: `cccccccc-cccc-4ccc-8ccc-ccccccccccc${f.branches.size}`, revision_id, revision_no: 1,
          steps: [...f.saved.steps.slice(0, args.p_branch_point_step_index + 1), ...args.p_branch_steps].map((s, step_index) => ({ ...s, step_index })), representation: args.p_representation });
        data = structuredClone(f.branches.get(args.p_fork_key));
        if (f.lose-- > 0) return { data: null, error: { code: "network", message: "lost" } }; }
      return { data, error: null }; } };
  const Probe = () => { f.latest = useResearch(); return null; };
  f.tree = () => React.createElement(Provider, null, React.createElement(Probe));
  await act(async () => { f.root = Renderer.create(f.tree()); });
  return f;
}
const anna = { id: "11111111-1111-4111-8111-111111111111" }, ben = { id: "22222222-2222-4222-8222-222222222222" };
const names = f => f.calls.map(([name]) => name);
const choose = (f, n) => act(async () => { f.latest.updateResearchContext(page(n)); assert.equal(f.latest.continueResearchPath({ surface: "number" }).ok, true); });
const branch = async (f, options) => { let result; await act(async () => { result = await f.latest.forkResearchPath({ surface: "number", ...options }); }); return result; };
// A saved path of two stations, and a third one that still waits.
async function started(auth = anna) {
  const f = await open(auth);
  await act(async () => { f.latest.setResearchContext(page(1)); f.latest.continueResearchPath({ surface: "number" }); });
  await choose(f, 2);
  await wait(50);
  await act(async () => { await f.latest.retryPathSave(); });
  assert.equal(f.saved.steps.length, 2);
  await choose(f, 3);
  f.calls.length = 0;
  return f;
}

test("what waits is saved first, and the branch opens from the saved path", async () => {
  const f = await started();
  await act(async () => { f.latest.updateResearchContext({ ...page(358), selection: { expression: "משיח", method: "רגיל", resultValue: 358, focusKind: "expression" } }); });
  const result = await branch(f);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.deepEqual(names(f), ["append", "fork"]);
  assert.deepEqual(f.saved.steps.map(s => s.entity_ref), ["1", "2", "3"], "the path it left keeps every station");
  assert.equal(f.calls[1][1].p_branch_point_step_index, 2);
  assert.equal(f.calls[1][1].p_branch_steps[0].representation.method_version, "1");
  const { journey } = f.latest.context;
  assert.deepEqual([journey.id, journey.position, journey.pendingSteps.length, journey.lastSavedStep.entity_ref], [result.path_id, 3, 0, "358"]);
  await act(async () => f.root.unmount());
});

test("when the waiting stations cannot be saved there is no branch, the reason is said, and nothing is lost", async () => {
  const f = await started();
  f.down = true;
  assert.deepEqual(await branch(f), { ok: false, error: "pending_not_saved" });
  assert.equal(names(f).includes("fork"), false);
  assert.equal(f.latest.pathResume.error, "pending_not_saved");
  assert.deepEqual(f.latest.context.journey.pendingSteps.map(s => s.entity_ref), ["3"]);
  f.down = false;
  assert.equal((await branch(f)).ok, true);
  const keys = f.calls.filter(([name]) => name === "append").map(([, args]) => args.p_append_key);
  assert.equal(new Set(keys).size, 1, "the same stations go again with the same key");
  assert.equal(f.branches.size, 1);
  await act(async () => f.root.unmount());
});

test("a branch whose answer was lost is the same branch when the reader asks again", async () => {
  const f = await started();
  f.lose = 1;
  assert.equal((await branch(f)).ok, false);
  assert.equal(f.latest.context.journey.id, path_id, "the reader stays on their path");
  const again = await branch(f);
  assert.equal(again.ok, true); assert.equal(f.branches.size, 1);
  assert.equal(names(f).filter(name => name === "append").length, 1, "the stations are not saved twice");
  await act(async () => f.root.unmount());
});

test("a station chosen while the branch is being made waits in the branch", async () => {
  const f = await started();
  await act(async () => { await f.latest.retryPathSave(); });
  let answer; f.hold = new Promise(done => { answer = done; });
  let result;
  await act(async () => { result = f.latest.forkResearchPath({ surface: "number" }); await new Promise(done => setTimeout(done, 20)); });
  await choose(f, 4);
  await act(async () => { f.hold = null; answer(); result = await result; });
  assert.equal(result.ok, true);
  const { journey } = f.latest.context;
  assert.equal(journey.id, result.path_id);
  assert.deepEqual(journey.pendingSteps.map(s => [s.entity_ref, s.step_index]), [["4", result.steps.length]]);
  await act(async () => f.root.unmount());
});

for (const [what, next] of [["signs out", null], ["changes account", ben]]) test(`a reader who ${what} between the waiting and the branch leaves nothing under another account`, async () => {
  const f = await started();
  let answer; f.hold = new Promise(done => { answer = done; });
  let result;
  await act(async () => { result = f.latest.forkResearchPath({ surface: "number" }); await new Promise(done => setTimeout(done, 20)); });
  await act(async () => { f.auth = { loading: false, isAdmin: false, verified: Boolean(next), user: next }; f.root.update(f.tree()); });
  await act(async () => { f.hold = null; answer(); result = await result; });
  assert.deepEqual([result.ok, result.error], [false, "session_unavailable"]);
  await wait(4400);
  assert.equal(f.branches.size, 0, "no branch");
  assert.deepEqual(f.calls.filter(([name, , who]) => name !== "resume" && who !== anna.id), [], "nothing was written as anyone else");
  assert.equal(JSON.stringify(f.latest.context?.journey?.pendingSteps || []).includes('"3"'), false, "the next reader does not see the stations");
  await act(async () => f.root.unmount());
});
