import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, mkdtempSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Object3D, Vector3, Matrix3, CubicBezierCurve3 } from "three";
import {
  compileMistaterSceneV1, resolveSceneSocketWorld, resolveSceneWorldPosition, resolveSceneSocketNormalWorld,
  resolveSceneWorldMatrix, resolveSceneConnectorCurve, SCENE_V1_TRANSFORM_CONVENTION,
} from "../src/lib/spatial/semanticSceneCompiler.js";
import { evaluateS4Capability, isLowPowerContext } from "../src/lib/spatial/gpuCapability.js";

const trace = () => ({
  input: "התגלות",
  steps: [{
    word: "התגלות",
    pairs: [
      { difference: 395, left_value: 5, right_value: 400 }, { difference: 397, left_value: 400, right_value: 3 },
      { difference: 27, left_value: 3, right_value: 30 }, { difference: 24, left_value: 30, right_value: 6 },
      { difference: 394, left_value: 6, right_value: 400 },
    ],
    letter_values: [5, 400, 3, 30, 6, 400], word_subtotal: 1237,
  }],
  result: 1237, method_key: "מסתתר", trace_kind: "ADJACENT_DIFFERENCE",
  verification: { parity: true, trace_value: 1237, canonical_value: 1237 },
  provenance: { engine: "gematria", function: "fn_misratar", method_version: 1 },
});
const compile = () => compileMistaterSceneV1({ expression: "התגלות", methodTrace: trace() });
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

// Transform the compiled scene (parents + letters) with non-trivial TRS to exercise the resolver.
function transformed() {
  const s = compile();
  const word = s.nodes.find((n) => n.kind === "word_group");
  word.transform = { position: { x: 30, y: -12, z: 7 }, rotation: { x: 0.3, y: -0.7, z: 1.1 }, scale: { x: 1.5, y: 0.8, z: 2 } };
  s.nodes.filter((n) => n.kind === "letter_anchor").forEach((n, i) => {
    n.transform = { ...n.transform, rotation: { x: 0.1 * i, y: 0.2, z: -0.15 * i }, scale: { x: 1, y: 1.2, z: 0.9 } };
  });
  return s;
}

function threeWorld(scene, nodeId) {
  const byId = new Map(scene.nodes.map((n) => [n.id, n]));
  const objs = new Map(scene.nodes.map((n) => {
    const o = new Object3D();
    o.position.set(n.transform.position.x, n.transform.position.y, n.transform.position.z);
    o.rotation.set(n.transform.rotation.x, n.transform.rotation.y, n.transform.rotation.z, "XYZ");
    o.scale.set(n.transform.scale.x, n.transform.scale.y, n.transform.scale.z);
    return [n.id, o];
  }));
  scene.nodes.forEach((n) => { if (n.parent) objs.get(n.parent).add(objs.get(n.id)); });
  objs.get(scene.subjectId).updateMatrixWorld(true);
  return { obj: objs.get(nodeId), byId };
}

test("convention is explicit and matches Three XYZ Euler / T*R*S", () => {
  assert.equal(SCENE_V1_TRANSFORM_CONVENTION.rotation.euler, "XYZ");
  assert.equal(compile().layout.transformConvention.local, "T*R*S");
});

test("full TRS world matrix + socket world/normal parity with an independent Three.js hierarchy", () => {
  const s = transformed();
  s.nodes.forEach((n) => {
    const { obj } = threeWorld(s, n.id);
    const m = resolveSceneWorldMatrix(s, n.id);
    obj.matrixWorld.elements.forEach((v, i) => near(v, m[i], 1e-9));
    const w = resolveSceneWorldPosition(s, n.id);
    near(w.x, obj.matrixWorld.elements[12]); near(w.y, obj.matrixWorld.elements[13]); near(w.z, obj.matrixWorld.elements[14]);
    (n.sockets || []).forEach((sock) => {
      const ref = { node: n.id, socket: sock.id };
      const expected = new Vector3(sock.position.x, sock.position.y, sock.position.z).applyMatrix4(obj.matrixWorld);
      const got = resolveSceneSocketWorld(s, ref);
      near(got.x, expected.x, 1e-7); near(got.y, expected.y, 1e-7); near(got.z, expected.z, 1e-7);
      // normal = inverse-transpose direction, unit length
      const nrm = resolveSceneSocketNormalWorld(s, ref);
      near(Math.hypot(nrm.x, nrm.y, nrm.z), 1);
      const en = new Vector3(sock.normal.x, sock.normal.y, sock.normal.z).applyMatrix3(new Matrix3().getNormalMatrix(obj.matrixWorld)).normalize();
      near(nrm.x, en.x, 1e-7); near(nrm.y, en.y, 1e-7); near(nrm.z, en.z, 1e-7);
    });
  });
});

test("sockets carry unit outward normals; M0 (identity) world positions unchanged", () => {
  const s = compile();
  s.nodes.filter((n) => n.kind === "letter_anchor").forEach((n) => {
    const inn = n.sockets.find((x) => x.role === "tension_in"), out = n.sockets.find((x) => x.role === "tension_out");
    assert.deepEqual(inn.normal, { x: 1, y: 0, z: 0 });
    assert.deepEqual(out.normal, { x: -1, y: 0, z: 0 });
    assert.ok(n.bounds.depth > 0);
  });
  const c = s.connectors[0];
  const a = resolveSceneSocketWorld(s, c.from);
  const w = resolveSceneWorldPosition(s, c.from.node);
  assert.equal(a.x - w.x, -s.layout.constants.letterWidth / 2);
  // out normal points toward the neighbour (-x) and the neighbour's in-normal points back at us (+x)
  assert.ok(resolveSceneSocketNormalWorld(s, c.from).x < 0 && resolveSceneSocketNormalWorld(s, c.to).x > 0);
});

test("connector curve: endpoints == socket world positions (also under transformed parents); 6 nodes / 5 connectors", () => {
  for (const s of [compile(), transformed()]) {
    assert.equal(s.nodes.filter((n) => n.kind === "letter_anchor").length, 6);
    assert.equal(s.connectors.length, 5);
    s.connectors.forEach((c) => {
      const { points } = resolveSceneConnectorCurve(s, c);
      const a = resolveSceneSocketWorld(s, c.from), b = resolveSceneSocketWorld(s, c.to);
      assert.deepEqual(points[0], a); assert.deepEqual(points[3], b);
      const bez = new CubicBezierCurve3(...points.map((p) => new Vector3(p.x, p.y, p.z)));
      near(bez.getPoint(0).distanceTo(new Vector3(a.x, a.y, a.z)), 0); near(bez.getPoint(1).distanceTo(new Vector3(b.x, b.y, b.z)), 0);
    });
  }
  // tangent leaves along the socket normal (+ lift axis): handle direction dot normal > 0
  const s = compile();
  const c = s.connectors[0];
  const { points } = resolveSceneConnectorCurve(s, c);
  assert.ok(points[1].x < points[0].x && points[2].x > points[3].x);
  assert.ok(points[1].y > points[0].y);
});

test("S2 and S4 consume the SAME scene.v1: identity passes through the lazy boundary untouched", () => {
  const stage = readFileSync(new URL("../src/components/gematria2029/SpatialMethodStage2029.jsx", import.meta.url), "utf8");
  assert.match(stage, /<MistaterScene3D scene=\{scene\}/);
  assert.match(stage, /lazy\(\(\) => import\("\.\/MistaterScene3D2029\.jsx"\)\)/);
  const r3f = readFileSync(new URL("../src/components/gematria2029/MistaterScene3D2029.jsx", import.meta.url), "utf8");
  assert.match(r3f, /data-scene-id=\{scene\.scene_id\}/);
  assert.match(r3f, /data-projection-signature=\{scene\.projection_signature\}/);
  assert.equal(/compileMistater|fetch\(|supabase/i.test(r3f), false);
});

test("R3F renderer performs no pair arithmetic and no duplicate Mistater semantics", () => {
  const r3f = readFileSync(new URL("../src/components/gematria2029/MistaterScene3D2029.jsx", import.meta.url), "utf8");
  const code = r3f.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  assert.equal(/left_value|right_value|leftValue|rightValue|word_subtotal|letter_values|\.pairs\b|\.steps\b/.test(code), false);
  assert.equal(/difference\s*[-+*]|[-+*]\s*difference|Math\.abs\(/.test(code), false);
  assert.match(code, /resolveSceneTraceValue/);
  assert.match(code, /resolveSceneConnectorCurve/);
});

// 3D entry points still require React.lazy. Internal static edges are a closed allowlist inside
// the 3D boundary; they share the existing Mistater controls and materials without exposing them to S2.
const scene = (filename) => "components/gematria2029/" + filename + ".jsx";
const s4EntryPoints = [
  "components/books2029/AhavatTorahSpatialScene2029.jsx",
  "components/books2029/SeferYetzirahScene2029.jsx",
  "components/books2029/yetzirahModels/YetzirahModelCanvas.jsx",
  "components/experience2029/BirthMapScene3D2029.jsx",
  "components/experience2029/GlyphVolume2029.jsx",
  "components/gauges2029/StagesHall3D2029.jsx",
  ...["ConvergenceScene3D2029", "CubeScene3D2029", "IcosaScene3D2029", "MistaterScene3D2029", "StructureScene3D2029"].map(scene),
];
// The royal books (2029) draw with three.js alone, without React: a scene is opened by `import()` inside its own component, only when the visitor asks to
// walk or when the hall stands, and the parts of the walk know each other inside one folder. No page and no list may import them.
const royal = "components/books2029/royal/";
// The methods laboratory of the Hall is a private room that stands on the same walk: its bodies and its palace use the one stone and the one light.
const lab = "components/heichal/methods/", royalScenes = new Map([
  [royal + "hallScene2029.js", { opens: [royal + "RoyalHall2029.jsx"], inside: [] }],
  [lab + "labBodies.js", { opens: [lab + "Chamber.jsx", lab + "Entrance.jsx"], inside: [] }],
  [lab + "palaceScene.js", { opens: [], inside: [lab + "PalaceScene.jsx"] }],
  [lab + "chamberScene.js", { opens: [], inside: [lab + "labBodies.js"] }],
  [royal + "walk/walkScene.js", { opens: [royal + "walk/RoyalGate2029.jsx"], inside: [], lab: [lab + "labBodies.js"] }],
  [royal + "walk/models.js", { opens: [], inside: [royal + "walk/walkScene.js"] }],
  [royal + "walk/matter.js", { opens: [], inside: [royal + "walk/models.js", royal + "walk/walkScene.js"], lab: [lab + "chamberScene.js", lab + "labBodies.js", lab + "palaceScene.js"] }],
  // the gematria take-apart: three alone, drawn only inside TakeApart2029, which its door opens with React.lazy
  ["components/gematria2029/takeApartScene.js", { opens: [], inside: ["components/gematria2029/TakeApart2029.jsx"] }],
]);
const researchScenes = ["ConvergenceScene3D2029", "CubeScene3D2029", "IcosaScene3D2029", "StructureScene3D2029"];
const s4SharedEdge = new Map([
  [scene("MistaterScene3D2029"), [...researchScenes, "RoyalSpatialMaterials2029"].map(scene)],
  [scene("RoyalSpatialMaterials2029"), [...researchScenes.map(scene), "components/gauges2029/StagesHall3D2029.jsx"]],
  [scene("ConvergenceScene3D2029"), ["CubeScene3D2029", "IcosaScene3D2029", "StructureScene3D2029"].map(scene)],
  [scene("StructureScene3D2029"), ["CubeScene3D2029", "IcosaScene3D2029"].map(scene)],
]);
const statsHall = "components/stats2029/activityHallScene2029.js";
const palaceNav = "components/palaceNav2029/", palaceScene = palaceNav + "palaceScene2029.js";

test("lazy boundary: three/@react-three stays inside the closed S4 graph and default S2 never touches WebGL", async () => {
  const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const root = new URL("../src/", import.meta.url).pathname;
  const sources = walk(root).filter((f) => /\.(jsx?|mjs)$/.test(f)).map((f) => ({ rel: f.slice(root.length), text: readFileSync(f, "utf8") }));
  const gpuModules = [...s4EntryPoints, scene("RoyalSpatialMaterials2029")].sort();
  const offenders = sources
    .filter(({ text }) => /from\s+["'](three|three\/[^"']*|@react-three\/[^"']*)["']|import\(["']three/.test(text))
    .map(({ rel }) => rel).sort();
  assert.deepEqual(offenders, [...gpuModules, ...royalScenes.keys(), statsHall, palaceScene].sort());
  // The activity hall of /stats: the scene is a static part of its own component only, and that component is opened by one lazy import, on a press.
  const naming = file => sources.filter(({ rel, text }) => rel !== file && text.includes(`/${file.split("/").pop()}"`)).map(({ rel }) => rel);
  assert.deepEqual(naming(statsHall), ["components/stats2029/ActivityHall2029.jsx"]);
  assert.deepEqual(naming("components/stats2029/ActivityHall2029.jsx"), ["pages/Stats2029Page.jsx"]);
  const statsPage = sources.find(({ rel }) => rel === "pages/Stats2029Page.jsx").text;
  assert.match(statsPage, /const ActivityHall = lazy\(\(\) => import\("\.\.\/components\/stats2029\/ActivityHall2029\.jsx"\)\)/);
  assert.match(statsPage, /\{open \? <ErrorBoundary2029[^\n]*<ActivityHall /);
  // The map of the palace: the scene is a static part of its own component only; that component is asked for by the map, and the map by a press on the thread.
  assert.deepEqual(naming(palaceScene), [palaceNav + "PalaceScene2029.jsx"]);
  assert.deepEqual(naming(palaceNav + "PalaceScene2029.jsx"), [palaceNav + "PalaceMap2029.jsx"]);
  const source = name => sources.find(({ rel }) => rel === palaceNav + name).text;
  assert.match(source("PalaceMap2029.jsx"), /\bimport\("\.\/PalaceScene2029\.jsx"\)/);
  assert.match(source("PalaceThread2029.jsx"), /\bimport\("\.\/PalaceOver2029\.jsx"\)/);
  for (const [file, part] of [["PalaceMap2029.jsx", "PalaceScene2029"], ["PalaceThread2029.jsx", "PalaceOver2029"]]) assert.doesNotMatch(source(file), new RegExp(`\\bfrom\\s*"[^"]*${part}`));
  // the take-apart scene lives with the calculator: its importers are looked for in all of the source, not in one folder
  const home = (mod) => mod.startsWith(lab) ? lab : mod.startsWith("components/gematria2029/") ? "" : royal;
  for (const [mod, { opens, inside, lab: rooms }] of royalScenes) {
    const spec = `["'][^"']*\\/${mod.split("/").pop().replace(/\./g, "\\.")}["']`, refs = (edge) => sources.filter(({ rel, text }) => rel !== mod && rel.startsWith(home(mod)) && edge.test(text)).map(({ rel }) => rel).sort();
    assert.deepEqual(refs(new RegExp(`\\bfrom\\s*${spec}|(?:^|\\n)\\s*import\\s*${spec}`)), inside, `${mod}: static edges stay inside the walk`);
    if (rooms) assert.deepEqual(sources.filter(({ rel, text }) => rel.startsWith(lab) && text.includes(`/${mod.split("/").slice(-2).join("/")}"`)).map(({ rel }) => rel).sort(), rooms, `${mod}: only the laboratory's own scenes share it`);
    assert.deepEqual(refs(new RegExp(`\\bimport\\(\\s*${spec}\\s*\\)`)), opens, `${mod}: opened only by its own component, on demand`);
  }
  for (const mod of gpuModules) {
    const name = mod.split("/").pop().replace(/\./g, "\\.");
    const spec = `["'][^"']*\\/${name}["']`;
    const staticEdge = new RegExp(`(?:^|\\n)\\s*(?:import|export)\\b[^;'"]*?\\bfrom\\s*${spec}|(?:^|\\n)\\s*import\\s*${spec}`);
    const lazyEdge = new RegExp(`\\blazy\\(\\s*\\(\\s*\\)\\s*=>\\s*import\\(\\s*${spec}\\s*\\)`);
    const anyRef = new RegExp(spec);
    const others = sources.filter(({ rel }) => rel !== mod);
    const refs = others.filter(({ text }) => anyRef.test(text)).map(({ rel }) => rel);
    const staticRefs = others.filter(({ text }) => staticEdge.test(text)).map(({ rel }) => rel);
    const lazyRefs = others.filter(({ text }) => lazyEdge.test(text)).map(({ rel }) => rel);
    assert.deepEqual(staticRefs.sort(), (s4SharedEdge.get(mod) || []).slice().sort(), `${mod}: static edges must stay inside S4`);
    assert.deepEqual(refs.sort(), [...new Set([...staticRefs,...lazyRefs])].sort(), `${mod}: unregistered edge`);
    assert.equal(lazyRefs.length > 0, s4EntryPoints.includes(mod), `${mod}: expected a lazy entry only for a scene`);
  }
  const cap = readFileSync(new URL("../src/lib/spatial/gpuCapability.js", import.meta.url), "utf8");
  assert.equal(/from\s+["']three/.test(cap), false);

  const cache = new URL("../node_modules/.cache/", import.meta.url).pathname;
  mkdirSync(cache, { recursive: true });
  const dir = mkdtempSync(join(cache, "scene-v1-m1-"));
  await build({
    configFile: false, logLevel: "silent", root: dir,
    build: {
      ssr: new URL("../src/components/gematria2029/SpatialMethodStage2029.jsx", import.meta.url).pathname,
      outDir: dir, emptyOutDir: false, minify: false,
      rollupOptions: { external: ["react", "react-dom"], output: { format: "esm", entryFileNames: "stage.mjs" } },
    },
  });
  const entry = readFileSync(join(dir, "stage.mjs"), "utf8");
  assert.equal(/from\s+["'](three|@react-three)/.test(entry), false);
  const { default: Stage } = await import(pathToFileURL(join(dir, "stage.mjs")).href);
  const html = renderToStaticMarkup(React.createElement(Stage, { expression: "התגלות", methodKey: "מסתתר", trace: trace(), expectedValue: 1237 }));
  assert.equal(/<canvas|data-renderer="r3f"/.test(html), false);
  assert.match(html, /data-depth="S2"/);
  assert.match(html, /data-s4-action="deepen"[^>]*>תלת־ממד</);
  assert.equal((html.match(/data-connector-id=/g) || []).length, 5);
  // fallback truth/actions preserved in S2: values + actions identical
  [395, 397, 27, 24, 394, 1237].forEach((n) => assert.ok(html.includes(`>${n}<`)));
  const withActions = renderToStaticMarkup(React.createElement(Stage, { expression: "התגלות", methodKey: "מסתתר", trace: trace(), expectedValue: 1237, onRazielAction() {}, onOpenHeichal() {} }));
  assert.match(withActions, /data-icon-shape="spark"/); assert.match(withActions, /data-icon-shape="heichal"/);
  assert.match(withActions, /רזיאל/); assert.match(withActions, /פתח בהיכל/);
});

test("S4 capability gate: SSR, low-power and no-WebGL fall back to S2; healthy context passes", () => {
  assert.deepEqual(evaluateS4Capability(), { ok: false, reason: "ssr" });
  assert.equal(isLowPowerContext({ connection: { saveData: true } }), true);
  assert.equal(isLowPowerContext({ deviceMemory: 1 }), true);
  assert.equal(isLowPowerContext({ deviceMemory: 8, hardwareConcurrency: 8 }), false);
  const docWith = (gl) => ({ createElement: () => ({ getContext: () => gl }) });
  assert.deepEqual(evaluateS4Capability({ nav: { deviceMemory: 1 }, doc: docWith({}) }), { ok: false, reason: "low_power" });
  assert.deepEqual(evaluateS4Capability({ nav: {}, doc: docWith(null) }), { ok: false, reason: "no_webgl" });
  assert.deepEqual(evaluateS4Capability({ nav: {}, doc: docWith({ getExtension: () => null }) }), { ok: true });
});

test("S4 renderer wiring: error boundary, context-loss fallback, DPR cap, controls, no extra deps", () => {
  const r3f = readFileSync(new URL("../src/components/gematria2029/MistaterScene3D2029.jsx", import.meta.url), "utf8");
  assert.match(r3f, /webglcontextlost/);
  assert.match(r3f, /dpr=\{\[1, 2\]\}/);
  assert.match(r3f, /OrbitControls/);
  assert.match(r3f, /boxGeometry/); assert.match(r3f, /tubeGeometry/);
  const stage = readFileSync(new URL("../src/components/gematria2029/SpatialMethodStage2029.jsx", import.meta.url), "utf8");
  assert.match(stage, /S4ErrorBoundary/); assert.match(stage, /data-s4-action="return"/);
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.dependencies.three, "0.186.0"); assert.equal(pkg.dependencies["@react-three/fiber"], "9.8.0");
  assert.equal(Object.keys(pkg.dependencies).some((k) => /drei|postprocessing/.test(k)), false);
});
