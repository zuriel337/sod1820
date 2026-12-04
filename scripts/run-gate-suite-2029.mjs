#!/usr/bin/env node
// Runs EXACTLY the gate suite that CI runs: the `node --test ...` list of the `legacy-production-lock` step that starts with test/closure-gate-2029.test.mjs.
// One source (the workflow file): a preflight receipt of this command therefore says "the CI gate suite passed on this head, locally", not "three tests I picked".
// `--list` prints the files and runs nothing. No retry, no skip, no filter.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export function gateSuiteFiles(workflowText) {
  const line = String(workflowText).split("\n").map(l => l.trim()).find(l => /^run:\s*node --test test\/closure-gate-2029\.test\.mjs\b/.test(l));
  if (!line) return null;
  return line.replace(/^run:\s*node --test\s+/, "").split(/\s+/).filter(f => /^test\/[\w./-]+\.(mjs|cjs|js)$/.test(f));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const files = gateSuiteFiles(readFileSync(join(root, ".github/workflows/legacy-production-lock.yml"), "utf8"));
  if (!files || files.length < 10) { console.error("the gate suite list was not found in .github/workflows/legacy-production-lock.yml: nothing was run"); process.exit(2); }
  if (process.argv.includes("--list")) { console.log(files.join("\n")); process.exit(0); }
  process.exit(spawnSync("node", ["--test", ...files], { cwd: root, stdio: "inherit" }).status ?? 124);
}
