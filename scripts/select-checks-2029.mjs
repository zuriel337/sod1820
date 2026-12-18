// ONE selector for every heavy CI check (development-period policy, ZURIEL 18.12.2026). Fail-safe by construction: a change skips the heavy checks only if
// EVERY changed file is on the allow-list of presentation / documentation / test files AND no added line in a source file touches a security-relevant API.
// Anything else - an unknown path, a shared library, a dependency, a workflow, a migration, a sensitive name, a missing diff - runs the checks.
// Outputs (also $GITHUB_OUTPUT): heavy (browser security, auth, isolation, marketing, statistics), sql (security-sql-contracts), perfcmp (detailed speed comparison).
//   env: EVENT, BASE_SHA, LABELS.  Non-pull_request events (schedule, dispatch) run everything, which is the periodic review.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

// 1. The ONLY paths that may skip heavy checks. Everything not listed here is "unknown" and runs them.
export const SAFE_PATH = [
  /^docs\/.+\.md$/, /^[^/]+\.md$/, /^tests?\//,
  /^src\/components\/.+\.(jsx|js|css)$/, /^src\/pages\/.+\.(jsx|css)$/, /^src\/.+\.css$/,
  /^public\/.+\.(png|jpe?g|webp|avif|svg|gif|ico|woff2?)$/,
];
// 2. Even inside the allow-list, a name that says security, identity, permission, storage, measurement or marketing runs them.
export const SENSITIVE_NAME = /(auth|session|login|sign-?in|sign-?up|password|passwd|token|credential|secret|permission|polic(y|ies)|privacy|consent|\brls\b|rls[-_.]|role|admin|security|isolation|storage|upload|\btus\b|payment|billing|cookie|worker|pixel|adsense|analytics|marketing|measure|visit|supabase|\.sql$|migration|control|private|journey)/i;
// 3. An added line in a source file that touches an API with security meaning runs them.
export const SENSITIVE_CODE = /\bsupabase\b|\.rpc\(|\bauth\b|\bsession\b|localStorage|sessionStorage|document\.cookie|dangerouslySetInnerHTML|\binnerHTML\b|\beval\(|new Function\(|XMLHttpRequest|service[_-]?role|navigator\.serviceWorker|\bpassword\b|\btoken\b|\bsecret\b|\bapikey\b|postMessage|\bimport\s*\(\s*["'`][^)]*(auth|supabase|session)/i;
// 4. security-sql-contracts: only database, policy and SQL-test changes, or anything not known to be unrelated to the database.
const NOT_SQL = [/^src\/(lib|hooks|context|utils|data|store)\//, /^public\//];
const SQL_PATH = /^supabase\/|\.sql$|(^|\/)[^/]*(sql|rls|polic|migration|permission|security)[^/]*$|^package(-lock)?\.json$|^\.github\//i;

const isCode = f => /\.(jsx?|mjs|cjs|tsx?)$/.test(f);
export const classify = (file, addedLines = "") => {
  if (!SAFE_PATH.some(r => r.test(file))) return "unknown";
  if (SENSITIVE_NAME.test(file)) return "sensitive-name";
  if (isCode(file) && SENSITIVE_CODE.test(addedLines)) return "sensitive-code";
  return "safe";
};

// files: [{ path, added }]  (added = text of the added lines; null/undefined when the diff could not be read -> treated as sensitive for source files)
export function selectChecks({ event = "pull_request", labels = "", files = null } = {}) {
  const wanted = String(labels).split(",").map(x => x.trim());
  if (event !== "pull_request" || wanted.includes("full-ci") || !Array.isArray(files) || !files.length)
    return { heavy: true, sql: true, perfcmp: event !== "pull_request" || wanted.includes("full-ci") || wanted.includes("perf-compare"), reason: "all: " + (event !== "pull_request" ? event : !Array.isArray(files) || !files.length ? "no readable diff" : "full-ci") };
  const classes = files.map(f => classify(f.path, f.added == null ? (isCode(f.path) ? "supabase" : "") : f.added));
  const heavy = classes.some(c => c !== "safe");
  const sql = files.some(f => !NOT_SQL.some(r => r.test(f.path)) && (SQL_PATH.test(f.path) || !SAFE_PATH.some(r => r.test(f.path))));
  return { heavy, sql, perfcmp: wanted.includes("perf-compare"), reason: heavy ? "run: " + [...new Set(classes.filter(c => c !== "safe"))].join(",") : "skip: only presentation, documentation and test files without security-relevant lines" };
}

export function readDiff(base, run = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) {
  const names = run("diff", "--name-only", "--no-renames", "-z", base, "HEAD").split("\0").filter(Boolean);
  const patch = run("diff", "-U0", "--no-renames", base, "HEAD");
  const added = new Map(); let cur = null;
  for (const line of patch.split("\n")) {
    const m = /^\+\+\+ b\/(.+)$/.exec(line);
    if (m) { cur = m[1]; if (!added.has(cur)) added.set(cur, []); } else if (/^\+\+\+ /.test(line)) cur = null;
    else if (cur && line.startsWith("+")) added.get(cur).push(line.slice(1));
  }
  return names.map(path => ({ path, added: added.has(path) ? added.get(path).join("\n") : "" }));
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const { EVENT = "pull_request", BASE_SHA, LABELS = "" } = process.env;
  let files = null;
  if (EVENT === "pull_request" && BASE_SHA) { try { files = readDiff(BASE_SHA); } catch (e) { console.log("diff unreadable, running everything: " + String(e.message).split("\n")[0]); } }
  const r = selectChecks({ event: EVENT, labels: LABELS, files });
  console.log(JSON.stringify({ ...r, files: files?.length ?? null }));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `heavy=${r.heavy}\nsql=${r.sql}\nperfcmp=${r.perfcmp}\n`);
}
