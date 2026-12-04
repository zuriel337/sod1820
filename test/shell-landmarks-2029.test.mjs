// The shared system shell (ZURIEL, 4.12.2026; capability document 30: every site surface AND the shared shell). The shell is on every page and is not a route, so the
// action map records it once as `shell`: its RPCs and writes, and its LANDMARKS (what a visitor uses everywhere: the side navigation, the context panel on the
// left, the bottom bar, the "כאן" button, share, "עוד", the research feed, the assistant orb). What is locked is that each landmark exists and what it can do.
// Colour, shape, icon, composition and label text are free, and this test proves that too: a changed label is never a regression.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import React from "react";
import { JSDOM } from "jsdom";
import { build } from "esbuild";
import { createRoot } from "react-dom/client";
import { addMissing } from "../scripts/build-capability-baseline-2029.mjs";
import { DOMAINS, briefing, capabilityGate, domainsOfFiles, labelDrift, relevance, sectionSurface, surfaceRegressions } from "../scripts/lib/capabilityGate2029.mjs";

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const map = JSON.parse(read("docs/site-action-map-2029.json"));
const baseline = JSON.parse(read("scripts/capability-baseline-2029.json"));
const clone = o => JSON.parse(JSON.stringify(o));
const LANDMARKS = ["assistant-orb", "bottom-bar", "context-panel", "here-button", "living-ribbon", "more-button", "reading-rail", "research-feed-button", "share-button", "side-navigation", "surface-map-bar", "tool-dock-actions"];

test("1 the shell is mapped and baselined: every landmark the visitor uses on every page (the left panel, the bottom bar, the כאן button) is recorded", () => {
  assert.deepEqual(map.shell.landmarks, LANDMARKS);
  assert.deepEqual(baseline.sections.shell.landmarks, LANDMARKS);
  assert.deepEqual(sectionSurface(map, "shell").landmarks, LANDMARKS);
  assert.ok(map.shell.rpcs.length > 0 && map.shell.writes.length > 0, "the shell reaches RPCs and writes (the identity, the feed, the share credit): they are recorded");
  assert.deepEqual(surfaceRegressions(map, baseline), [], "the baseline is held by the current map, for EVERY section");
  assert.deepEqual(Object.keys(baseline.sections).sort(), ["admin", "auth", "books", "ciphers", "community", "gematria-numbers", "home", "other", "personal", "posts", "services", "shell", "world-library"]);
  for (const s of new Set(map.routes.map(r => r.section))) assert.ok(baseline.sections[s], `section ${s} of the action map has no baseline`);
  for (const f of ["SystemFrame2029", "SurfaceContextRail2029", "SystemToolDock2029"]) assert.ok(map.shell.files.some(x => x.includes(f)), f);
});

test("2 a landmark that disappears from the shell is a regression that names it; a retired landmark needs a decision row", () => {
  for (const gone of ["here-button", "bottom-bar", "context-panel"]) {
    const m = clone(map); m.shell.landmarks = m.shell.landmarks.filter(x => x !== gone);
    const reg = surfaceRegressions(m, baseline);
    assert.ok(reg.some(r => r.section === "shell" && r.kind === "landmarks" && r.item === gone), gone);
  }
  const m = clone(map); m.shell.landmarks = m.shell.landmarks.filter(x => x !== "share-button");
  const b = clone(baseline); b.retired = [{ section: "shell", kind: "landmarks", item: "share-button" }];
  assert.ok(surfaceRegressions(m, b).some(r => /בלי מזהה שורת יומן/.test(r.why || "")), "a retired entry without a log row id is not a decision");
  // a shell RPC or table write that disappears is caught like any route's
  const r = clone(map); r.shell.rpcs = r.shell.rpcs.slice(1);
  assert.ok(surfaceRegressions(r, baseline).some(x => x.section === "shell" && x.kind === "rpcs"));
});

test("3 artistic freedom: every label of the shell can change and nothing regresses; only a note reports it", () => {
  const m = clone(map); m.shell.buttons = m.shell.buttons.map((_, i) => `תווית חדשה ${i}`);
  assert.deepEqual(surfaceRegressions(m, baseline), []);
  assert.ok(labelDrift(m, baseline).some(d => d.section === "shell"));
  const g = capabilityGate("", { files: [], readFile: () => null, actionMap: m, baseline, failClosed: false, baseBaseline: baseline });
  assert.deepEqual(g.problems, []);
});

test("4 touching a shell file demands behavioural evidence that names the shell; a text-reading test and a test of something else are not evidence", () => {
  const files = ["src/components/experience2029/SurfaceContextRail2029.jsx", "src/components/experience2029/systemFrame2029-unified-bar.css"];
  assert.ok(Object.keys(domainsOfFiles(files, map)).includes("shell"), "design and buttons apply to these files too; they are judged by their own lines");
  assert.equal(DOMAINS.shell.min, "RENDER");
  const FS = {
    "test/s-struct.test.mjs": `import { readFileSync } from 'node:fs';\nconst s = readFileSync('src/components/experience2029/SystemFrame2029.jsx','utf8'); assert.match(s, /sod29-dock-here/); assert.ok(1);`,
    "test/s-render.test.mjs": `import { createRoot } from 'react-dom/client';\nconst r = createRoot(el); /* sod29-dock-here */ assert.ok(1); assert.ok(2);`,
    "test/s-other.test.mjs": `import { renderToStaticMarkup } from 'react-dom/server';\nimport F from '../src/components/Footer2029.jsx'; assert.ok(F);`,
  };
  const mine = g => ({ ...g, problems: g.problems.filter(p => p.includes(DOMAINS.shell.he)) });
  const run = (name, over = {}) => mine(capabilityGate(`שימור יכולות: shell · PRESERVED(${name})`, { files, readFile: f => FS[f] ?? null, actionMap: map, baseline, failClosed: true, claimedHead: "aaaaaaa", baseBaseline: baseline, rows: [],
    runProof: { head: "a".repeat(40), clean: true, local: { [name]: { head: "a".repeat(40), exit: 0 } }, checks: [], jobsOf: () => [] }, ...over }));
  assert.ok(run("test/s-struct.test.mjs").problems.some(p => /מעטפת המערכת.*STRUCTURAL/.test(p)), "reading the source is not behaviour");
  assert.ok(run("test/s-other.test.mjs").problems.some(p => /מעטפת המערכת.*לא מתייחסת למה ששונה/.test(p)), "a test of the footer does not prove the shell");
  assert.deepEqual(run("test/s-render.test.mjs").problems, [], "a render test that names a landmark and ran on the exact commit is evidence");
  assert.ok(capabilityGate("", { files, readFile: f => FS[f] ?? null, actionMap: map, baseline, failClosed: true, baseBaseline: baseline, rows: [] }).problems.some(p => /מעטפת המערכת.*חסרה שורת שימור יכולות/.test(p)), "no line, no pass");
});

test("5 every other surface of the action map is routed by the entry files of its routes; the evidence must exercise the touched route", () => {
  const posts = map.routes.find(r => r.section === "posts" && r.files.length);
  const f = posts.files[0];
  assert.ok(Object.keys(domainsOfFiles([f], map)).includes("surface"), `${f} is the entry of a posts route`);
  assert.ok(!Object.keys(domainsOfFiles([f])).includes("surface"), "without the action map nothing is guessed");
  // the surfaces the calibrated domains already own are not double counted
  assert.ok(!Object.keys(domainsOfFiles(map.routes.find(r => r.section === "home").files, map)).includes("surface"));
  const path = map.routes.find(r => r.section === "posts" && r.files.includes(f) && r.path.length > 1 && !r.path.includes(":"))?.path;
  if (path) {
    assert.equal(relevance({ domain: "surface", touched: [f], text: `await page.goto(base + '${path}')`, path: "test/x.browser.test.mjs", kind: "BROWSER", actionMap: map }).ok, true);
    assert.equal(relevance({ domain: "surface", touched: [f], text: "await page.goto(base + '/some/other/page')", path: "test/x.browser.test.mjs", kind: "BROWSER", actionMap: map }).ok, false);
  }
});

test("6 behaviour of the shell's action buttons in a DOM: a click runs the action, a disabled one does nothing, state is exposed", async () => {
  const dom = new JSDOM("<!doctype html><div id=root></div>", { pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { outputFiles } = await build({ entryPoints: ["src/components/experience2029/SystemToolDock2029.jsx"], bundle: true, write: false, format: "cjs", platform: "node", packages: "external", loader: { ".jsx": "jsx", ".css": "empty" }, jsx: "automatic", logLevel: "silent" });
  const mod = { exports: {} };
  vm.runInNewContext(outputFiles[0].text, { module: mod, exports: mod.exports, require: n => { if (n === "react" || n === "react/jsx-runtime") return createRequire(import.meta.url)(n); throw Error(`unexpected import ${n}`); }, console });
  const { SystemToolDockActions2029 } = mod.exports;
  const calls = [];
  const actions = [{ id: "open-tool", label: "פתח כלי", icon: "tools", expanded: false, controls: "panel-1" }, { id: "soon-tool", label: "בקרוב", icon: "tools", disabled: true, controls: "panel-2", expanded: true }];
  const root = createRoot(dom.window.document.getElementById("root"));
  await React.act(async () => { root.render(React.createElement("div", null, React.createElement(SystemToolDockActions2029, { actions, onInvoke: (a, el) => calls.push([a.id, el.tagName]) }))); });
  const [open, soon] = [...dom.window.document.querySelectorAll("button")];
  assert.equal(open.getAttribute("data-tool-action"), "open-tool");
  assert.equal(open.getAttribute("aria-label"), "פתח כלי");
  assert.equal(open.getAttribute("aria-expanded"), "false");
  assert.equal(open.getAttribute("aria-controls"), "panel-1");
  assert.equal(soon.disabled, true);
  assert.equal(soon.getAttribute("aria-expanded"), null, "a disabled action exposes no open state");
  assert.equal(soon.getAttribute("aria-controls"), null);
  await React.act(async () => { open.click(); soon.click(); });
  assert.deepEqual(calls, [["open-tool", "BUTTON"]], "the enabled action ran once with its own button; the disabled one did nothing");
  await React.act(async () => { root.unmount(); });
});

test("7 the baseline builder is add-only: it can introduce a missing section but never changes, trims or removes an existing one", () => {
  const opts = { workflows: {}, testFiles: [] };
  assert.deepEqual(addMissing(baseline, map, opts).added, [], "the committed baseline already holds every section");
  const partial = clone(baseline); delete partial.sections.posts; delete partial.evidence.posts;
  partial.sections.home.rpcs = partial.sections.home.rpcs.concat(["a_rpc_that_is_not_in_the_map"]);
  const out = addMissing(partial, map, opts);
  assert.deepEqual(out.added, ["posts"]);
  assert.deepEqual(out.baseline.sections.home, partial.sections.home, "an existing section is left exactly as it is, even when it differs from the map");
  assert.deepEqual(out.baseline.sections.posts.routes, sectionSurface(map, "posts").routes);
});

test("8 the declaration-time briefing tells the writer which shell landmarks and owners apply before work starts", () => {
  const [b] = briefing(["src/components/experience2029/SystemFrame2029.jsx"], { baseline, actionMap: map }).filter(x => x.id === "shell");
  assert.ok(b, "shell is briefed");
  assert.ok(b.owners.includes("canonical_ui_components_law"));
  assert.match(b.line, /שימור יכולות: shell · PRESERVED/);
  assert.equal(b.baseline.tests > 0, true);
});
