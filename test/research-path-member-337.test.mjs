// Package 12.6 on the live build, with the real provider: a member's started path saves itself; reading saves and reads nothing.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const outfile = resolve(`.test-research-path-member-${process.pid}.mjs`);
const stub = {
  "react-router-dom": "export const useLocation=()=>globalThis.__member.location;",
  "AuthContext.jsx": "export const useAuth=()=>globalThis.__member.auth;",
  "auth.js": "export const getCloudResearch=async()=>({cart:[],saved:[],pinned:[],history:[],collections:[],journeys:[],context:null,revision:0});export const applyCloudResearchOps=async()=>{throw new Error('offline')};",
  "tracking.js": "export const trackResearch=()=>{};",
  "supabase.js": "export const SUPABASE_URL='https://fixture.invalid';export const SUPABASE_ANON='x';export const signalAiBehavior=()=>{};export const supabase={rpc:(...a)=>globalThis.__member.rpc(...a)};",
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
after(async () => { await rm(outfile, { force: true }); delete globalThis.__member; });

class Memory { data = new Map(); getItem(k) { return this.data.get(k) ?? null; } setItem(k, v) { this.data.set(k, String(v)); } removeItem(k) { this.data.delete(k); } }
const path_id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", revision_id = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const page = n => ({ subject: { id: String(n), type: "number", label: String(n), href: `/number/${n}` }, lens: "number", returnTo: null });
const wait = ms => act(async () => { await new Promise(done => setTimeout(done, ms)); });
async function open(auth) {
  globalThis.localStorage = new Memory(); globalThis.sessionStorage = new Memory();
  globalThis.window = { addEventListener() {}, removeEventListener() {}, location: { origin: "https://fixture.invalid" } };
  globalThis.document = { querySelectorAll: () => [] };
  const f = globalThis.__member = { auth: { loading: false, isAdmin: false, verified: Boolean(auth), user: auth }, location: { pathname: "/number/424", search: "", hash: "" }, calls: [], saved: null,
    rpc: async (name, args) => { f.calls.push([name, args]);
      if (name.endsWith("append_v1")) f.saved = { ok: true, path_id, revision_id, revision_no: (f.saved?.revision_no || 0) + 1, steps: [...(f.saved?.steps || []), ...args.p_steps], representation: args.p_representation };
      return { data: structuredClone(f.saved) || { ok: false, error: "not_found" }, error: null }; } };
  const Probe = () => { f.latest = useResearch(); return null; };
  await act(async () => { f.root = Renderer.create(React.createElement(Provider, null, React.createElement(Probe))); });
  return f;
}

test("a member: reading calls nothing, a started path saves itself, and resuming keeps the reader's language", async () => {
  const f = await open({ id: "11111111-1111-4111-8111-111111111111" });
  await act(async () => { f.latest.setResearchContext(page(424)); });
  await wait(50);
  assert.deepEqual(f.calls, [], "no path is read or written by reading a page");
  await act(async () => { assert.equal(f.latest.continueResearchPath({ surface: "number", stationKey: "studio:424", treeEdge: "edge-1" }).ok, true); });
  await act(async () => { f.latest.updateResearchContext(page(500)); });
  assert.notEqual(f.latest.pathSave, "saved");
  await wait(4400);
  assert.equal(f.latest.pathSave, "saved");
  const sent = f.calls.filter(([name]) => name.endsWith("append_v1"));
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0][1].p_steps.map(step => [step.entity_ref, step.station_key, step.tree_edge]), [["424", "studio:424", "edge-1"]], "the page that is only open is not a step");
  assert.equal(sent[0][1].p_representation.href, "/number/424");
  assert.equal(f.latest.context.subject.id, "500", "the reader stays where they are");
  await act(async () => { f.latest.updateResearchContext({ locale: "en" }); });
  await act(async () => { assert.equal((await f.latest.resumeResearchPath(path_id)).ok, true); });
  assert.equal(f.latest.context.subject.id, "424");
  assert.equal(f.latest.context.locale, "en");
  await act(async () => f.root.unmount());
});

test("a guest's path stays on the device", async () => {
  const f = await open(null);
  await act(async () => { f.latest.setResearchContext(page(424)); f.latest.continueResearchPath({ surface: "number" }); });
  await wait(4400);
  assert.deepEqual(f.calls, []);
  await act(async () => { assert.equal((await f.latest.saveCurrentResearchPath()).error, "authentication_required"); });
  await act(async () => f.root.unmount());
});
