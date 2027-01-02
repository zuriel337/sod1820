// The studio branches only from what was really saved (י6): with the real component, a change that was not saved offers no branch at all.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import Renderer, { act } from "react-test-renderer";
import { makeStation, royalContinueId } from "../src/lib/journeys2029/journeyModel2029.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const outfile = resolve(`.test-journeys-studio-fork-${process.pid}.mjs`);
await build({ entryPoints: ["src/components/journeys2029/JourneysApp2029.jsx"], bundle: true, platform: "node", format: "esm", outfile, jsx: "automatic",
  external: ["react", "react/jsx-runtime"], logLevel: "silent", define: { "import.meta.env": "{}" },
  plugins: [{ name: "boundary", setup(b) { // the drawings, the sheets and the World are not what is tested
    b.onResolve({ filter: /(\.css|RoyalSheet2029\.jsx|ElsOperationMeter2029\.jsx|StationArt2029\.jsx|Steps2029\.jsx|JourneyGrove2029\.jsx)$/ }, args => ({ path: args.path, namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export default () => null;", loader: "js" }));
  } }] });
const { default: JourneysApp } = await import(pathToFileURL(outfile));
after(() => rm(outfile, { force: true }));

const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const stations = [makeStation({ type: "number", ref: "358", label: "358" }), makeStation({ type: "number", ref: "424", label: "424" })];
async function studio(path = id) {
  const f = { forks: [], saves: 0, revision: 1, fail: false, hold: null };
  const answer = () => ({ ok: true, path_id: id, revision_no: f.revision, revision_id: `revision-${f.revision}`, steps: stations, representation: { label: "מסע" } });
  const save = async () => { f.saves += 1; if (f.hold) await f.hold; if (f.fail) return { ok: false, error: "network" }; f.revision += 1; return answer(); };
  const store = { mode: "remote", latest: async () => answer(), list: async () => ({ items: [] }), save, create: save,
    fork: async (...args) => { f.forks.push(args.slice(0, 3)); return { ok: true, path_id: "branch" }; } };
  const props = { store, engine: {}, go: () => {}, signedIn: true, sources: { royalJourneys: async () => ({ items: [{ slug: "one", title: "אחד", stations }] }) } };
  await act(async () => { f.root = Renderer.create(React.createElement(JourneysApp, { pathname: `/2029/journeys/studio/${encodeURIComponent(path)}`, ...props })); });
  const buttons = name => f.root.root.findAll(n => n.type === "button" && [].concat(n.props.children).join("") === name);
  await act(async () => { f.root.root.findAll(n => n.type === "button" && n.props["aria-expanded"] === false)[1]?.props.onClick(); });
  return Object.assign(f, {
    branch: () => buttons("פיצול מכאן")[0],
    change: () => act(async () => { f.root.root.findByProps({ "aria-label": "שם המסע" }).props.onChange({ target: { value: "שם חדש" } }); }),
    save: () => act(async () => { buttons("שמירה")[0].props.onClick(); await new Promise(done => setTimeout(done, 5)); }),
    press: () => act(async () => { await buttons("פיצול מכאן")[0].props.onClick(); }),
    close: () => act(async () => f.root.unmount()),
  });
}

test("a change that was not saved offers no branch; after the save the branch leaves from the new revision", async () => {
  const f = await studio();
  assert.ok(f.branch(), "a saved journey offers a branch");
  await f.change();
  assert.equal(f.branch(), undefined);
  await f.save();
  await f.press();
  assert.deepEqual(f.forks, [[id, "revision-2", 1]]);
  await f.close();
});

test("while the save is running, and when it failed, there is no branch", async () => {
  const f = await studio();
  await f.change();
  let done; f.hold = new Promise(go => { done = go; }); f.fail = true;
  await f.save();
  assert.equal(f.saves, 1); assert.equal(f.branch(), undefined, "still running");
  await act(async () => { done(); await new Promise(go => setTimeout(go, 5)); });
  assert.equal(f.branch(), undefined, "failed");
  assert.deepEqual(f.forks, []);
  await f.close();
});

test("a journey that was never saved offers a branch only after its first save, from the path that save made", async () => {
  const f = await studio(royalContinueId("one", stations[1].station_key));
  assert.equal(f.branch(), undefined);
  await f.save();
  await f.press();
  assert.deepEqual(f.forks, [[id, "revision-2", 1]]);
  await f.close();
});
