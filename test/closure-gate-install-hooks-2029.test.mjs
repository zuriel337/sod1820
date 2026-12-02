// The closure-gate hooks reach Codex and every other clone through `npm install` ("prepare"), without ever failing an install and without touching anyone's own hooks.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installHooks } from "../scripts/install-git-hooks-2029.mjs";

const SCRIPT = new URL("../scripts/install-git-hooks-2029.mjs", import.meta.url).pathname;
const repo = ({ hooks = true } = {}) => {
  const dir = mkdtempSync(join(tmpdir(), "hooks-"));
  execFileSync("git", ["init", "-q", dir]);
  if (hooks) { mkdirSync(join(dir, ".githooks")); writeFileSync(join(dir, ".githooks", "pre-commit"), "#!/bin/sh\n"); writeFileSync(join(dir, ".githooks", "pre-push"), "#!/bin/sh\n"); }
  return dir;
};
const hooksPath = dir => { try { return execFileSync("git", ["config", "--local", "--get", "core.hooksPath"], { cwd: dir, encoding: "utf8" }).trim(); } catch { return ""; } };

test("a clone with the gate hooks gets core.hooksPath=.githooks once, and only the path (never enforcement)", () => {
  const dir = repo();
  assert.deepEqual(installHooks({ cwd: dir }), { changed: true, reason: "installed" });
  assert.equal(hooksPath(dir), ".githooks");
  assert.deepEqual(installHooks({ cwd: dir }), { changed: false, reason: "already-installed" });
  const enforce = spawnSync("git", ["config", "--local", "--get", "closure-gate.enforce"], { cwd: dir, encoding: "utf8" });
  assert.equal(enforce.stdout.trim(), "", "enforcement is a separate decision");
});

test("another hooks path is the person's own: it is left alone and reported", () => {
  const dir = repo();
  execFileSync("git", ["config", "--local", "core.hooksPath", ".my-hooks"], { cwd: dir });
  assert.deepEqual(installHooks({ cwd: dir }), { changed: false, reason: "another-hooks-path", current: ".my-hooks" });
  assert.equal(hooksPath(dir), ".my-hooks");
});

test("nothing to do, and no failure, where there is no work tree or no gate hooks", () => {
  assert.equal(installHooks({ cwd: mkdtempSync(join(tmpdir(), "nogit-")) }).changed, false);
  assert.deepEqual(installHooks({ cwd: repo({ hooks: false }) }), { changed: false, reason: "no-gate-hooks" });
});

test("the command always exits 0 (an install must never fail because of it) and prints one line only when it acts or leaves another path", () => {
  const dir = repo();
  const a = spawnSync("node", [SCRIPT], { cwd: dir, encoding: "utf8" });
  assert.equal(a.status, 0); assert.match(a.stdout, /core\.hooksPath=\.githooks/);
  const b = spawnSync("node", [SCRIPT], { cwd: dir, encoding: "utf8" });
  assert.equal(b.status, 0); assert.equal(b.stdout, "");
  const none = spawnSync("node", [SCRIPT], { cwd: mkdtempSync(join(tmpdir(), "nogit-")), encoding: "utf8" });
  assert.equal(none.status, 0); assert.equal(none.stdout, "");
});

test("wiring: package.json prepare runs the installer; the CI required job (npm ci --ignore-scripts) is unaffected by design", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.scripts.prepare, "node scripts/install-git-hooks-2029.mjs");
  const lock = readFileSync(new URL("../.github/workflows/legacy-production-lock.yml", import.meta.url), "utf8");
  assert.match(lock, /npm ci --ignore-scripts/);
  assert.match(lock, /closure-gate-install-hooks-2029\.test\.mjs/, "the existing required check runs this test");
});
