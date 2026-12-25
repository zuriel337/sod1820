#!/usr/bin/env node
// ELS gate scope (ZURIEL 1.12.2026: speed first, same reliability of findings). One read-only decision per run:
//   full  - a change the browser scenarios exercise: all three native shards, as before;
//   frame - only the shared frame changed: the full-frame native scenarios in one job (the focused frame check);
//   core  - only server, SQL, migration, document or static-test changes: the core contracts job alone.
// The core contracts job runs in every mode; the truth guarantees (canonical verifier, census, SQL) live there.
// Which files count is read from this workflow's own pull_request path filter, so there is one list to maintain.
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const WORKFLOW = ".github/workflows/els-core-compatibility-gate.yml";
export const FRAME_FILES = Object.freeze(["src/components/experience2029/SystemFrame2029.jsx"]);
// Inside the gate's paths, these reach the browser scenarios (the native suite renders the application from src/ with the
// built engine page); everything else in the gate's paths is checked by the core job only.
const BROWSER = [/^src\//, /^public\//, /^tools\/els\//, /^package-lock\.json$/, /^\.nvmrc$/, /^\.github\/workflows\/els-core-compatibility-gate\.yml$/,
  /^scripts\/els-browser-shards\.mjs$/, /^scripts\/els-gate-scope\.mjs$/, /^test\/els-native-ui-browser\.test\.mjs$/, /^test\/els-browser-cutover\.test\.mjs$/,
  /^test\/els-saved-discovery-browser\.test\.mjs$/, /^test\/els-discovery-structures-browser\.test\.mjs$/, /^test\/els-fable-public\.browser\.mjs$/, /^test\/cipher-save-reopen-337\.browser\.mjs$/,
  /^test\/fixtures\//];

export function globToRegExp(glob) {
  let out = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") { out += glob[i + 2] === "/" ? "(?:.*/)?" : ".*"; i += glob[i + 2] === "/" ? 2 : 1; }
    else if (c === "*") out += "[^/]*";
    else if (c === "?") out += "[^/]";
    else out += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${out}$`);
}

export function gatePaths(workflowText) {
  const lines = workflowText.split("\n"), paths = [];
  const start = lines.findIndex((line) => /^ {4}paths:\s*$/.test(line));
  if (start < 0) throw new Error("the gate's pull_request paths filter was not found");
  for (const line of lines.slice(start + 1)) {
    if (/^ {6}#/.test(line)) continue;
    const m = /^ {6}- '([^']+)'\s*$/.exec(line);
    if (!m) break;
    paths.push(m[1]);
  }
  if (!paths.length) throw new Error("empty paths filter");
  return paths;
}

export function classify(changed, paths) {
  const patterns = paths.map(globToRegExp);
  const relevant = changed.filter((file) => patterns.some((re) => re.test(file)));
  if (!relevant.length) return { scope: "full", relevant, reason: "no gate path matched (manual run or unknown diff): run everything" };
  if (relevant.every((file) => FRAME_FILES.includes(file))) return { scope: "frame", relevant, reason: "only the shared frame changed" };
  const browser = relevant.filter((file) => !FRAME_FILES.includes(file) && BROWSER.some((re) => re.test(file)));
  if (browser.length) return { scope: "full", relevant, reason: `browser-facing change: ${browser.slice(0, 5).join(", ")}` };
  return { scope: "core", relevant, reason: "server, SQL, document or static-test change only" };
}

export function main({ env = process.env, git = (args) => execFileSync("git", args).toString() } = {}) {
  const requested = String(env.ELS_SCOPE_INPUT || "").trim();
  let result;
  if (env.GITHUB_EVENT_NAME !== "pull_request") {
    result = { scope: ["full", "frame", "core"].includes(requested) ? requested : "full", relevant: [], reason: `manual run (${requested || "full"})` };
  } else {
    const parents = git(["rev-list", "--parents", "-n", "1", "HEAD"]).trim().split(/\s+/).slice(1);
    const changed = parents.length ? git(["diff", "--no-renames", "--name-only", parents[0], "HEAD"]).split("\n").filter(Boolean) : [];
    result = changed.length ? classify(changed, gatePaths(readFileSync(WORKFLOW, "utf8")))
      : { scope: "full", relevant: [], reason: "no parent diff (fetch-depth: 2 required): run everything" };
  }
  console.log(`els-gate-scope: ${result.scope} (${result.reason})`);
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `scope=${result.scope}\n`);
  if (env.GITHUB_STEP_SUMMARY) {
    try { appendFileSync(env.GITHUB_STEP_SUMMARY, `### ELS gate scope\n\n**${result.scope}** · ${result.reason}\n`); } catch {}
  }
  return result;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main();
