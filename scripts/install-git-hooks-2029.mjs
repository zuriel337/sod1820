#!/usr/bin/env node
// Closure-gate hooks for every agent that installs this repository (ZURIEL 2.12.2026: "complete the enforcement acceptance, Codex included").
// Claude sessions get core.hooksPath from their session-start hook; Codex and any other clone get it from `npm install` through the "prepare" script.
// Idempotent and never fatal: it exits 0 whatever happens, so an install, a CI run or a Vercel build can never fail because of it.
//   - not a git work tree (a Vercel build container, a tarball): does nothing;
//   - no .githooks directory with the gate hooks: does nothing;
//   - core.hooksPath already .githooks: does nothing;
//   - core.hooksPath set to something else (the person's own hooks): LEAVES IT and says so (it is not ours to overwrite);
//   - otherwise: git config --local core.hooksPath .githooks.
// It sets only the path. It does not turn enforcement on (that is git config closure-gate.enforce, a separate decision of ZURIEL).
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

export function installHooks({ cwd = process.cwd() } = {}) {
  let root;
  try { if (git(cwd, "rev-parse", "--is-inside-work-tree") !== "true") return { changed: false, reason: "not-a-work-tree" }; root = git(cwd, "rev-parse", "--show-toplevel"); }
  catch { return { changed: false, reason: "not-a-git-repository" }; }
  if (!existsSync(join(root, ".githooks", "pre-commit")) || !existsSync(join(root, ".githooks", "pre-push"))) return { changed: false, reason: "no-gate-hooks" };
  let current = "";
  try { current = git(root, "config", "--local", "--get", "core.hooksPath"); } catch { current = ""; }
  if (current === ".githooks") return { changed: false, reason: "already-installed" };
  if (current) return { changed: false, reason: "another-hooks-path", current };
  try { git(root, "config", "--local", "core.hooksPath", ".githooks"); return { changed: true, reason: "installed" }; }
  catch { return { changed: false, reason: "config-failed" }; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const r = installHooks();
    if (r.changed) console.log("closure gate hooks: core.hooksPath=.githooks (report mode; enforcement is a separate setting)");
    else if (r.reason === "another-hooks-path") console.log(`closure gate hooks: core.hooksPath is already set to ${r.current}; left as it is. To use the gate: git config core.hooksPath .githooks`);
  } catch { /* never fatal */ }
  process.exit(0);
}
