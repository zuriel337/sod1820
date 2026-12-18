// Development-period test policy (ZURIEL, 18.12.2026): decides which heavy CI checks a pull request needs. Reads EVENT, BASE_SHA and LABELS from the
// environment, writes `heavy` and `perfcmp` to $GITHUB_OUTPUT. The rule is a pure function so it can be tested (test/select-heavy-checks-2029.test.mjs).
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

// Security, privacy, permissions, storage, the deployed artifact, workflows and dependencies are never skipped.
export const HEAVY = [
  /^supabase\//, /^public-reading-deploy\//, /^\.github\//, /^package(-lock)?\.json$/, /^vercel[^/]*\.json$/, /^index\.html$/, /^public\//, /^vite\.config/,
  /^scripts\/(build|select-heavy)/, /^tests?\/[^/]*(auth|session|login|isolation|permission|rls|security|privacy|marketing|pixel|adsense|measure|visit)/i,
  /^src\/(context|lib\/(supabase|auth|storage))/i, /^src\/.*(auth|session|login|permission|privacy|consent|marketing|pixel|adsense|analytics|measurement|visit|sw|worker)/i,
];
// Changes that can move the first load: the entry, the frame, the shell, the build, the dependencies.
export const PERF = [
  /^src\/(main|index)\./, /^src\/.*(Shell|SystemFrame|Frame2029)/, /^src\/.*\.css$/, /^package(-lock)?\.json$/, /^vite\.config/, /^index\.html$/, /^public-reading-deploy\//, /^scripts\/build/,
];

export function selectHeavy({ event = "pull_request", labels = "", files = [] } = {}) {
  const wanted = String(labels).split(",").map(x => x.trim());
  const always = event !== "pull_request" || wanted.includes("full-ci");
  return {
    heavy: always || files.some(f => HEAVY.some(r => r.test(f))),
    perfcmp: always || wanted.includes("perf-compare") || files.some(f => PERF.some(r => r.test(f))),
  };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const { EVENT, BASE_SHA, LABELS } = process.env;
  let files = [];
  if (EVENT === "pull_request") files = execFileSync("git", ["diff", "--name-only", "--no-renames", "-z", BASE_SHA, "HEAD"], { encoding: "utf8" }).split("\0").filter(Boolean);
  const r = selectHeavy({ event: EVENT, labels: LABELS, files });
  console.log(JSON.stringify({ ...r, files: files.length }));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `heavy=${r.heavy}\nperfcmp=${r.perfcmp}\n`);
}
