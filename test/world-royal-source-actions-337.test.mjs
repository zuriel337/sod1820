import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";
import { createRequire } from "node:module";
import { messageTarget } from "../src/lib/research/worldReaderActions2029.js";
import { continueResearchPathContext } from "../src/lib/research/researchPathRuntime.js";
import { mergeResearchContext } from "../src/lib/research/researchContext.js";

test("World delegates to the personal action row and ResearchPath only on admitted, explicit clicks", async t => {
  const state = globalThis.__worldTest = { auth: {}, added: [], ctx: null };
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  t.after(() => { delete globalThis.__worldTest; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
  const mock = {
    "AuthContext.jsx": "export const useAuth=()=>globalThis.__worldTest.auth",
    "ResearchProvider.jsx": "export const useResearch=()=>globalThis.__worldTest.research",
    "Sod2029Shell.jsx": "export const use2029Shell=()=>({})",
    "PersonalSaveButton2029.jsx": "export default ()=>null",
    "NavigationIcon2029.jsx": "export default ()=>null",
    "FindingShare2029.jsx": "export default ()=>null",
  };
  const { outputFiles } = await build({
    entryPoints: ["src/components/research/WorldResearchActions2029.jsx"],
    write: false, bundle: true, platform: "node", format: "cjs", external: ["react"],
    define: { "import.meta.env": JSON.stringify({VITE_PUBLIC_READING_RELEASE:"public-reading-20261101"}), __SOD_2029_BUILD__:"true" },
    plugins: [{ name: "boundary", setup(b) {
      b.onResolve({filter:/\.jsx$/}, ({path}) => {
        const name = path.split("/").at(-1);
        return mock[name] ? {path:name,namespace:"mock"} : null;
      });
      b.onLoad({filter:/.*/,namespace:"mock"}, ({path}) => ({contents: mock[path]}));
    }}],
  });
  const mod = {exports:{}};
  new Function("module","require",outputFiles[0].text)(mod,createRequire(import.meta.url));
  const Actions = mod.exports.default;
  const ref = "channel_updates:60000000-0000-4000-8000-000000000001";
  const target = messageTarget(ref, {readingKind:"group",at:"2026-12-10T12:00:00Z"});
  state.research = {researchActionsAvailable:true, cart:[],
    addToResearch(entity) { state.added.push(entity); return true; },
    continueResearchPath(options) {
      const result = continueResearchPathContext(mergeResearchContext(state.ctx,options.context),options);
      state.ctx = result.context;
      return result;
    }};
  const mount = () => React.createElement(Actions, {target});
  let root;
  await act(async () => {root = Renderer.create(mount());});
  assert.equal(root.toJSON(), null);
  state.auth = {user:{id:"test"},verified:false};
  await act(async () => root.update(mount()));
  assert.equal(root.toJSON(), null);
  state.auth.verified = true;
  await act(async () => root.update(mount()));
  assert.equal(state.ctx, null);
  assert.equal(state.added.length, 0);
  const click = label => act(async () => root.root.findAllByType("button").find(b=>b.children.includes(label)).props.onClick());
  await click("למחקר");
  assert.equal(state.added[0].link,target.href);
  assert.equal(state.added[0].metadata.sourceRef,ref);
  assert.equal(state.ctx,null);
  await click("הוספת תחנה למסע");
  await click("הוספת תחנה למסע");
  assert.equal(state.ctx.journey.pendingSteps.length,1);
  assert.equal(state.ctx.journey.pendingSteps[0].href,target.href);
  state.research.researchActionsAvailable=false;
  await act(async () => root.update(mount()));
  assert.equal(root.toJSON(), null);
  await act(async () => root.unmount());
});
