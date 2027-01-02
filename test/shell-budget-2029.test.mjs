import test from "node:test";
import assert from "node:assert/strict";
import { compareShell, compareSamples, verifyRounds, WEEKLY_TIME_TOLERANCE, staticImports, validateHistory, measureBuild, GUARDED_SOURCES } from "../scripts/test-2029-shell-budget.mjs";

// The ratchet itself (scripts/test-2029-shell-budget.mjs): what counts as a static import, how a raise is caught, what is measured.
test("static imports: default/named/side-effect/CSS/multi-line/export-from count; lazy, dynamic and commented imports do not", () => {
  const src = `import React, { useState } from "react";
import "./frame.css";
import {
  a,
  b,
} from "../lib/multi.js";
export { x } from './reexport.js';
// import Commented from "./commented.js";
/* import Block from "./block.js"; */
const Lazy = React.lazy(() => import("./Lazy.jsx"));
const later = () => import("./later.js");
const s = "import fake from './string.js'";`;
  assert.deepEqual(staticImports(src), ["../lib/multi.js", "./frame.css", "./reexport.js", "react"]);
});

const entry = (by, metrics, staticImports, reason = "a reason long enough") => ({ date: "2026-11-16", by, reason, metrics, staticImports });
const base = { eagerJsGzip: 100, frameJsGzip: 50 };
const imports = { "src/App2029.jsx": ["react"] };

test("history: a lowering by the ratchet passes; a raise or a new static import without a ZURIEL decision fails", () => {
  const ok = { metrics: { eagerJsGzip: 90, frameJsGzip: 50 }, staticImports: imports, history: [entry("CLAUDE", base, imports), entry("ratchet", { eagerJsGzip: 90, frameJsGzip: 50 }, imports)] };
  assert.doesNotThrow(() => validateHistory(ok));
  const raised = { metrics: { eagerJsGzip: 120, frameJsGzip: 50 }, staticImports: imports, history: [entry("CLAUDE", base, imports), entry("ratchet", { eagerJsGzip: 120, frameJsGzip: 50 }, imports)] };
  assert.throws(() => validateHistory(raised), /without a ZURIEL decision/);
  const more = { "src/App2029.jsx": ["react", "./heavy.js"] };
  const added = { metrics: base, staticImports: more, history: [entry("CLAUDE", base, imports), entry("CLAUDE", base, more)] };
  assert.throws(() => validateHistory(added), /src\/App2029\.jsx -> \.\/heavy\.js/);
  const decided = { metrics: { eagerJsGzip: 120, frameJsGzip: 50 }, staticImports: imports, history: [entry("CLAUDE", base, imports), entry("ZURIEL", { eagerJsGzip: 120, frameJsGzip: 50 }, imports, "approved: new frame capability")] };
  assert.doesNotThrow(() => validateHistory(decided));
  const noReason = { ...decided, history: [decided.history[0], { ...decided.history[1], reason: "ok" }] };
  assert.throws(() => validateHistory(noReason), /needs its reason/);
});

test("history: the numbers must be the last history entry (a raise cannot be made by editing only the numbers)", () => {
  const edited = { metrics: { eagerJsGzip: 200, frameJsGzip: 50 }, staticImports: imports, history: [entry("CLAUDE", base, imports)] };
  assert.throws(() => validateHistory(edited), /must equal the last history entry/);
});

test("measure: eager closure, the frame closure beyond it and the frame's own CSS", () => {
  const manifest = {
    "2029.html": { file: "assets/entry.js", isEntry: true, imports: ["_shared.js"], css: ["assets/entry.css"], dynamicImports: ["src/Page.jsx"] },
    "_shared.js": { file: "assets/shared.js" },
    "src/Page.jsx": { file: "assets/page.js", imports: ["_shell.js", "_shared.js"] },
    "_shell.js": { file: "assets/shell.js", name: "Sod2029Shell", imports: ["_icon.js", "_shared.js"], css: ["assets/shell.css"] },
    "_icon.js": { file: "assets/icon.js", css: ["assets/entry.css"] },
  };
  const sizes = { "assets/entry.js": 10, "assets/shared.js": 5, "assets/shell.js": 30, "assets/icon.js": 3, "assets/shell.css": 7, "assets/entry.css": 100 };
  assert.deepEqual(measureBuild(manifest, { sizeOf: (f) => sizes[f] }), { eagerJsFiles: 2, eagerJsGzip: 15, frameJsFiles: 2, frameJsGzip: 33, frameCssGzip: 7 });
});

test("the guarded sources are the always-loaded entry, app, frame and its eager providers", () => {
  for (const file of ["src/main2029.jsx", "src/App2029.jsx", "src/components/experience2029/SystemFrame2029.jsx", "src/lib/supabase.js"]) assert.ok(GUARDED_SOURCES.includes(file), file);
});

// ZURIEL 17.11.2026: the same guard on the artifact that is really published (public-reading-deploy/dist), always enforced.
test("the release profile: its own baseline and history under the same rules, always enforced, and run by the release build on its own output", async () => {
  const { profileBaseline, validateHistory: validate, PROFILES } = await import("../scripts/test-2029-shell-budget.mjs");
  const { readFileSync } = await import("node:fs");
  const file = JSON.parse(readFileSync(new URL("../scripts/2029-shell-budget-baseline.json", import.meta.url), "utf8"));
  const release = profileBaseline(file, "public-reading");
  validate(release);
  assert.deepEqual(Object.keys(release.metrics).sort(), Object.keys(file.metrics).sort(), "the same five numbers as the default build");
  assert.equal(PROFILES["public-reading"].enforceAlways, true, "VITE_* values of the production build never switch the release check off");
  assert.equal(PROFILES["public-reading"].dist, "public-reading-deploy/dist");
  const raised = structuredClone(file);
  raised.profiles["public-reading"].history.push({ date: "2026-11-18", by: "ratchet", reason: "x", metrics: { ...release.metrics, eagerJsGzip: release.metrics.eagerJsGzip + 1 } });
  raised.profiles["public-reading"].metrics = raised.profiles["public-reading"].history.at(-1).metrics;
  assert.throws(() => validate(profileBaseline(raised, "public-reading")), /without a ZURIEL decision/, "a raise of the release numbers is a ZURIEL decision too");
  assert.throws(() => profileBaseline(file, "nope"), /missing/);
  const gate = readFileSync(new URL("../scripts/test-2029-shell-budget.mjs", import.meta.url), "utf8");
  assert.match(gate, /const enforceBytes = profile\.enforceAlways \|\| !flagged\.length/, "enforcement does not depend on VITE_* for the release profile");
  const build = readFileSync(new URL("../scripts/build-public-reading-production.mjs", import.meta.url), "utf8");
  assert.match(build, /spawnSync\(process\.execPath, \[resolve\(root, "scripts\/test-2029-shell-budget\.mjs"\), "--profile", "public-reading", "--dist", output\]/);
  assert.match(build, /if \(budget\.status !== 0\) throw new Error\("public_reading_shell_budget_failed"\)/, "a grown release artifact fails its own build");
});

test("actual merge base prevents spending unused budget", () => {
  const base = { eagerJsFiles: 3, frameJsFiles: 2, eagerJsGzip: 500, frameJsGzip: 400, frameCssGzip: 300 };
  compareShell(base, { ...base, frameJsGzip: 390 });
  for (const key of Object.keys(base)) {
    const slack = /Files$/.test(key) ? 0 : Math.max(64, Math.floor(base[key] * 0.001));
    compareShell(base, { ...base, [key]: base[key] + slack });
    assert.throws(() => compareShell(base, { ...base, [key]: base[key] + slack + 1 }), /grew/);
  }
});

test("a second interleaved round distinguishes timing noise from confirmed slowdowns", () => {
  const before = Array.from({length:5}, () => ({ primary_ms: 50, action_ms: 100, bytesReady: 4000, bytesWindow: 5000, journeyBytes: 7000 }));
  const equal = { before, after: before };
  verifyRounds([equal]);
  assert.throws(() => verifyRounds([{ before, after: [] }]), /incomplete/);
  for (const key of Object.keys(before[0])) {
    const step = /_ms$/.test(key) ? 1 : 65;   // one millisecond, or one byte past the tolerance
    const bad = { before, after: before.map((r,i) => i<3 ? r : {...r,[key]: r[key]+step}) };
    assert.throws(() => verifyRounds([bad]), /confirmation required/);
    assert.throws(() => verifyRounds([bad,bad]), /confirmed regression/);
    verifyRounds([bad,equal]);
    assert.throws(() => verifyRounds([{ before, after: before.map(r => ({...r,[key]:null})) }]), /missing/);
  }
});

test("the paired browser comparison allows max(64B, 0.1%) for bytes only, and still reports it", () => {
  const rows = (over = {}) => Array.from({length:5}, () => ({ primary_ms: 5300, action_ms: 100, bytesReady: 60_000, bytesWindow: 949_755, journeyBytes: 1_140_844, ...over }));
  const round = over => ({ before: rows(), after: rows(over) });
  for (const [key, slack] of [["bytesReady", 64], ["bytesWindow", 949], ["journeyBytes", 1140]]) {
    const base = rows()[0][key], inside = round({ [key]: base + slack }), past = round({ [key]: base + slack + 1 });
    assert.deepEqual(compareSamples(inside.before, inside.after).tolerated, [key + ".median", key + ".p75"]);
    verifyRounds([inside]);
    assert.throws(() => verifyRounds([past, past]), /confirmed regression/);
  }
  for (const key of ["primary_ms", "action_ms"]) {
    const slower = round({ [key]: rows()[0][key] + 1 });
    assert.deepEqual(compareSamples(slower.before, slower.after).tolerated, []);
    assert.throws(() => verifyRounds([slower, slower]), /confirmed regression/);
  }
});

import { speedImpact } from "../scripts/closure-gate-2029.mjs";
test("unclassified changes and shared code require all consumers, independently of actor", () => {
  const files = ["src/lib/readDedupe.js"];
  const impact = 'SPEED_2029 {"screens":"all","primary":"post","action":"read","reads":"gallery","cache":"public","deferred":"tools","measurement":"cold and return"}';
  assert.throws(() => speedImpact(files, ""), /missing/);
  assert.throws(() => speedImpact(files, impact.replace("all", "home")), /requires all/);
  assert.equal(speedImpact(files, impact).screens, "all");
  assert.equal(speedImpact(["AGENTS.md"], "").toString(), "docs");
  assert.equal(speedImpact(["docs/x.md", "test/a.test.mjs", ".github/workflows/w.yml", "README.md"], ""), "not-shipped", "nothing shipped: no declaration");
  assert.throws(() => speedImpact(["docs/x.md", "src/a.jsx"], ""), /missing/, "one shipped file brings the declaration back");
  assert.throws(() => speedImpact(["scripts/build-public-reading-production.mjs"], ""), /missing/, "build tooling can change the artifact");
});

test("the frame can parse Number addresses without loading the method resolver", async () => {
  const { readFileSync } = await import("node:fs");
  const provider = readFileSync(new URL("../src/lib/research/ResearchProvider.jsx", import.meta.url), "utf8");
  assert.ok(!staticImports(provider).includes("./numberExpressionFocus.js"));
  const address = await import("../src/lib/research/numberPageAddress.js");
  const focus = await import("../src/lib/research/numberExpressionFocus.js");
  assert.equal(address.parseNumberExpressionFocus, focus.parseNumberExpressionFocus);
  assert.deepEqual(address.parseNumberExpressionFocus("?focus=אור&method=רגיל&cross=טוב"),
    {expression:"אור", method:"רגיל", crossingPartner:"טוב", explicit:true});
  assert.equal(address.parseNumberExpressionFocus("?focus=dna&method=מילוי").legacySection, "convergence");
});

test("simple gallery links retain the exact public locator without importing the research graph", async () => {
  const { readFileSync } = await import("node:fs");
  const topic = await import("../src/lib/research/topicSourceContext.js");
  const href = await import("../src/lib/research/gallerySourceHref2029.js");
  assert.equal(topic.gallerySourceHref2029, href.gallerySourceHref2029);
  for (const reader of ["systemFeedPublicSources2029","homeLiving2029Readers","homeTreasureGematria2029","numberWorldMaterialReader"]) {
    const imports = staticImports(readFileSync(new URL("../src/lib/research/" + reader + ".js", import.meta.url), "utf8"));
    assert.ok(imports.includes("./gallerySourceHref2029.js"));
    assert.ok(!imports.includes("./topicSourceContext.js"));
  }
  const id = "11111111-1111-4111-8111-111111111111";
  assert.equal(href.gallerySourceHref2029(42, id), `/world?view=gallery&gallery=42&image=${id}#gallery-source-${id}`);
  assert.equal(href.gallerySourceHref2029(42, "../private"), null);
});

test("guest capture recovers a missing compositor frame only on the same masked surface", async t => {
  const { captureGuestEvidence } = await import("../tests/fixtures/check-site-visual-receipt.cjs");
  const { mkdtemp, rm, readFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const dir = await mkdtemp(tmpdir() + "/speed-proof-");
  t.after(() => rm(dir, { recursive:true, force:true }));
  const context = {file:"post-opening.png", surface:"/post/example", action:"opening"};
  const missing = new Error("Protocol error (Page.captureScreenshot): Unable to capture screenshot");
  let attempts = 0, path = context.surface;
  const masked = { getAttribute: async () => "light" };
  const page = { viewportSize: () => ({width:390,height:844}), url: () => "http://127.0.0.1:4173" + path, locator: () => masked,
    evaluate: async () => {}, screenshot: async ({ mask }) => {
      assert.equal(mask[0], masked);
      if (++attempts === 1) throw missing;
      return Buffer.from("frame");
    } };
  await captureGuestEvidence(page, context, dir);
  assert.equal(JSON.parse(await readFile(dir + "/post-opening.json")).attempts, 2);
  attempts = 0;
  page.screenshot = async () => { attempts++; throw missing; };
  await assert.rejects(captureGuestEvidence(page, context, dir), missing);
  assert.equal(attempts, 2);
  page.evaluate = async () => { path = "/another"; };
  await assert.rejects(captureGuestEvidence(page, context, dir), missing);
  assert.equal(attempts, 3);
});

test("the weekly timing tolerance is the larger of 5% and 20ms, and only when asked for", () => {
  const rows = (ms, bytes = 100000) => Array.from({ length: 5 }, () => ({ primary_ms: ms, action_ms: ms, bytesReady: bytes, bytesWindow: bytes, journeyBytes: bytes }));
  const weekly = { timeTolerance: WEEKLY_TIME_TOLERANCE };
  // Without it a single millisecond is a regression, as on every pull request.
  assert.ok(compareSamples(rows(25), rows(26)).regressions.includes("primary_ms.median"));
  // 20ms floor on a short timing, 5% on a long one: the edge is tolerated, one millisecond more is not.
  for (const [before, edge] of [[25, 45], [1000, 1050], [5000, 5250]]) {
    assert.deepEqual(compareSamples(rows(before), rows(edge), weekly).regressions, []);
    assert.ok(compareSamples(rows(before), rows(edge), weekly).tolerated.includes("primary_ms.p75"));
    assert.ok(compareSamples(rows(before), rows(edge + 1), weekly).regressions.includes("primary_ms.median"));
  }
  // Bytes keep their own rule.
  assert.ok(compareSamples(rows(1000, 100000), rows(1000, 101000), weekly).regressions.includes("bytesReady.median"));
  const slow = { before: rows(1000), after: rows(1200) };
  assert.throws(() => verifyRounds([slow, slow], weekly), /confirmed regression/);
});
