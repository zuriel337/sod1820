// Foundation 17: a browser test that no run names is a capability that can disappear without a word. Every one has a run, or a written reason.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { basename } from "node:path";

const root = new URL("../", import.meta.url), read = path => readFileSync(new URL(path, root), "utf8");
const registry = JSON.parse(read("test/browser-runs-337.json"));
const files = execFileSync("git", ["ls-files", "test"], { cwd: root, encoding: "utf8" }).split("\n").filter(file => /browser(\.test)?\.(mjs|cjs|py)$/.test(file));
const waiting = Object.values(registry.waiting).flatMap(group => group.files);
const named = [read("package.json"), ...readdirSync(new URL(".github/workflows/", root)).map(name => read(`.github/workflows/${name}`)),
  ...readdirSync(new URL("scripts/", root)).filter(name => name.endsWith(".mjs")).map(name => read(`scripts/${name}`))].join("\n");

test("every browser test has a run or a reason, and only one of them", () => {
  const listed = [...registry.weekly, ...waiting];
  assert.equal(new Set(listed).size, listed.length, "a file is listed twice");
  assert.deepEqual(listed.filter(file => !files.includes(file)), [], "listed, and not in the repository");
  assert.deepEqual(files.filter(file => !listed.includes(file) && !named.includes(basename(file))), [], "no run and no reason: name it in a workflow, or list it in test/browser-runs-337.json");
  for (const { why, files: group } of Object.values(registry.waiting)) assert.ok(why.length > 20 && group.length);
});

test("the waiting lists only shrink, and the weekly run really runs its list", () => {
  assert.ok(waiting.length <= 180, `${waiting.length} are waiting; there were 180`);
  assert.match(read(".github/workflows/perf-drift-2029.yml"), /node test\/helpers\/browserRuns337\.mjs/);
});

test("the weekly speed review measures the palace that is served, like the release build", () => {
  const drift = read(".github/workflows/perf-drift-2029.yml"), compare = drift.slice(drift.indexOf("Compare cold entry"));
  assert.match(compare.slice(0, 500), /VITE_ROYAL_FOUNDATION_PREVIEW: 'true'/);
});
