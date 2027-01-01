// Proof that the check selector (scripts/select-checks-2029.mjs) leaves no hole: it may skip heavy checks only for allow-listed presentation, documentation and
// test files without security-relevant added lines; everything else runs them. Also pins that every gated job really gates every step after the selector.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { selectChecks, classify, readDiff, SAFE_PATH } from "../scripts/select-checks-2029.mjs";

const one = (path, added = "", extra = {}) => selectChecks({ event: "pull_request", files: [{ path, added }], ...extra });
const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8", maxBuffer: 1 << 28 }).split("\0").filter(Boolean);

test("a plain presentation, documentation or test change skips the heavy checks", () => {
  for (const p of ["src/components/experience2029/PostLatestUpdates2029.jsx", "src/pages/Home.jsx", "src/components/x/y.css", "docs/a.md", "README.md", "test/home-live-updates-2029.test.mjs", "public/img/a.webp"])
    assert.deepEqual([one(p, "const a = 1;\nreturn <div className=\"x\" />;").heavy, one(p).sql, one(p).perfcmp], [false, false, false], p);
});

test("independent oracle: no tracked file that is security-relevant, shared, executable-infrastructure or unknown can skip the heavy checks", () => {
  // Written separately from the selector on purpose: broader substrings, and "anything outside the presentation tree".
  const oracle = f => !/^docs\/.+\.md$|^[^/]+\.md$/.test(f) && (/(^|\/)(supabase|api|functions|scripts|public-reading-deploy|\.github|\.githooks|middleware|server)(\/|$)|\.sql$|package(-lock)?\.json$|vercel|\.env|(auth|rls|polic|permission|secret|login|session|password|token|admin|security|isolation|storage|consent|privacy|credential|migration)/i.test(f)
    || /^src\/(context|lib|hooks|utils|data|store|i18n|config)\//.test(f) || /^src\/[^/]+\.(jsx?|mjs|cjs)$/.test(f) || /^(index\.html|vite\.config|\.nvmrc|\.gitignore|CNAME)/.test(f));
  // docs/ markdown is inert; docs/ JSON is NOT (a component imports one into the shipped bundle), so it is outside the allow-list and runs the checks.
  const hole = tracked.filter(f => oracle(f) && !one(f, "").heavy);
  assert.deepEqual(hole, [], "a sensitive tracked file would skip the heavy checks");
  const unknownHole = tracked.filter(f => !SAFE_PATH.some(r => r.test(f)) && !one(f, "").heavy);
  assert.deepEqual(unknownHole, [], "a file outside the allow-list would skip the heavy checks");
  const safe = tracked.filter(f => !one(f, "").heavy);
  assert.ok(safe.length > 0 && safe.every(f => SAFE_PATH.some(r => r.test(f))), "only allow-listed files can be safe");
  console.log(`  tracked ${tracked.length} · skip-eligible ${safe.length} · always run ${tracked.length - safe.length}`);
});

test("one security-relevant line in an otherwise plain component runs the heavy checks", () => {
  const lines = ["import { supabase } from '../lib/supabaseClient'", "await supabase.from('x').select()", "x.rpc('f')", "const a = auth.user", "session.access_token", "localStorage.setItem('k', v)", "sessionStorage.clear()", "document.cookie = 'a=b'",
    "<div dangerouslySetInnerHTML={{__html:h}}/>", "el.innerHTML = h", "eval(s)", "new Function(s)", "new XMLHttpRequest()", "service_role", "navigator.serviceWorker.register('/sw.js')", "const password = p", "const token = t", "const secret = s", "const apikey = k", "w.postMessage(m)", "const m = await import('./authGate')"];
  for (const l of lines) assert.equal(one("src/components/A.jsx", "const ok = 1;\n" + l).heavy, true, l);
  assert.equal(one("src/components/A.jsx", "const author = post.author; const t = Array.from(a);").heavy, false, "ordinary words are not security APIs");
});

test("a sensitive name inside the allow-list, an unknown path, a mixed change, an empty diff and an unreadable diff all run the checks", () => {
  for (const p of ["src/components/auth/Login2029.jsx", "src/components/Admin2029.jsx", "src/components/PrivacyConsent.jsx", "src/components/AnalyticsBeacon.jsx", "test/auth-browser.test.mjs", "docs/security.md", "src/components/UploadPanel.jsx"]) assert.equal(one(p).heavy, true, p);
  assert.equal(one("docs/reviews/unified-performance-consolidation-20261031.json").heavy, true, "shipped data under docs/");
  for (const p of ["foo/bar.xyz", "src/lib/x.js", "src/context/AuthContext.jsx", "package.json", "package-lock.json", "vercel.json", "supabase/migrations/1.sql", ".github/workflows/a.yml", "scripts/a.mjs", "public-reading-deploy/x", "index.html", "src/main.jsx", "api/x.js", "Dockerfile"]) assert.equal(one(p).heavy, true, p);
  assert.equal(selectChecks({ files: [{ path: "docs/a.md" }, { path: "src/lib/x.js" }] }).heavy, true, "one risky file decides");
  assert.equal(selectChecks({ files: [] }).heavy, true, "no files: cannot classify");
  assert.equal(selectChecks({ files: null }).heavy, true, "no diff: cannot classify");
  assert.equal(selectChecks({ files: [{ path: "src/components/A.jsx", added: null }] }).heavy, true, "a source file whose lines could not be read");
});

test("security-sql-contracts runs for database, policy, SQL and unknown changes, not for a plain component or an unrelated library file", () => {
  for (const p of ["supabase/migrations/1.sql", "supabase/functions/x/index.ts", "test/rls-policy.test.mjs", "package.json", ".github/workflows/a.yml", "foo/bar.xyz", "scripts/a.mjs"]) assert.equal(one(p).sql, true, p);
  for (const p of ["src/components/A.jsx", "docs/a.md", "src/lib/format.js", "src/hooks/useThing.js"]) assert.equal(one(p, "const a=1").sql, false, p);
  assert.equal(one("src/lib/dbThing.js", "x").sql, false);
  assert.equal(one("src/lib/format.js", "x").heavy, true, "but a shared library still runs the browser gates");
});

test("schedule, dispatch and the full-ci label run everything; the detailed speed comparison only on its label or the periodic run", () => {
  assert.deepEqual(selectChecks({ event: "schedule" }), { heavy: true, sql: true, perfcmp: true, reason: "all: schedule" });
  assert.equal(selectChecks({ event: "workflow_dispatch" }).heavy, true);
  const full = one("docs/a.md", "", { labels: "x,full-ci" });
  assert.deepEqual([full.heavy, full.sql, full.perfcmp], [true, true, true]);
  assert.deepEqual([one("docs/a.md", "", { labels: "perf-compare" }).heavy, one("docs/a.md", "", { labels: "perf-compare" }).perfcmp], [false, true]);
  assert.equal(one("src/main.jsx").perfcmp, false, "a first-load change is covered by the exact shell comparison; the detail is the weekly review");
});

test("the real git diff is read: added lines are attributed to their file, deletions and renames cannot hide a file", () => {
  const d = mkdtempSync(join(tmpdir(), "sel-")); const g = (...a) => execFileSync("git", a, { cwd: d, encoding: "utf8" });
  g("init", "-q"); g("config", "user.email", "t@t"); g("config", "user.name", "t");
  mkdirSync(join(d, "src/components"), { recursive: true }); mkdirSync(join(d, "src/lib"), { recursive: true });
  writeFileSync(join(d, "src/components/A.jsx"), "const a = 1;\n"); writeFileSync(join(d, "src/lib/secret.js"), "x\n"); g("add", "."); g("commit", "-qm", "base"); const base = g("rev-parse", "HEAD").trim();
  writeFileSync(join(d, "src/components/A.jsx"), "const a = 1;\nlocalStorage.setItem('k','v');\n"); g("rm", "-q", "src/lib/secret.js"); g("add", "."); g("commit", "-qm", "pr");
  const run = (...a) => execFileSync("git", a, { cwd: d, encoding: "utf8" });
  const files = readDiff(base, run);
  assert.deepEqual(files.map(f => f.path).sort(), ["src/components/A.jsx", "src/lib/secret.js"]);
  assert.match(files.find(f => f.path === "src/components/A.jsx").added, /localStorage/);
  assert.equal(selectChecks({ files }).heavy, true);
});

// Every gated job must gate EVERY step after the selector, or a skipped selection would still run (or half-run) the heavy work.
const gatedJobs = [["live-contracts-2029.yml", "security-sql-contracts", "sql"], ["live-contracts-2029.yml", "marketing-browser-2029", "heavy"], ["live-contracts-2029.yml", "auth-browser-sign-in-2029", "heavy"],
  ["live-contracts-2029.yml", "auth-browser-reading-2029", "heavy"], ["live-contracts-2029.yml", "auth-browser-community-2029", "heavy"],
  ["2029-isolation-gate.yml", "hard-isolation", "heavy"], ["sitewide-statistics-2029.yml", "isolated-acceptance", "heavy"]];
function stepsOf(file, job) {
  const L = readFileSync(`.github/workflows/${file}`, "utf8").split("\n");
  const i = L.findIndex(l => l === `  ${job}:`); const j = L.findIndex((l, n) => n > i && /^  [A-Za-z0-9_-]+:\s*$/.test(l)); const end = j < 0 ? L.length : j;
  const s = L.findIndex((l, n) => n > i && n < end && l === "    steps:"); const cuts = [];
  for (let n = s + 1; n < end; n++) if (L[n].startsWith("      - ")) cuts.push(n);
  return cuts.map((c, k) => L.slice(c, cuts[k + 1] ?? end).join("\n"));
}
for (const [file, job, key] of gatedJobs) test(`${job}: the selector runs first (from the base commit) and every later step is gated on ${key}`, () => {
  const steps = stepsOf(file, job); const at = steps.findIndex(s => /id: select/.test(s));
  assert.ok(at === 1, "the selector is the second step, right after checkout: " + at);
  assert.match(steps[at], /git show "\$BASE_SHA:scripts\/select-checks-2029\.mjs"/, "the rule comes from the base commit, not from the pull request");
  assert.match(steps[at], /no selector on the base: running everything/, "no selector on the base: run everything");
  steps.slice(at + 1).forEach((s, n) => assert.match(s, new RegExp(`steps\\.select\\.outputs\\.${key} == 'true'`), `${job} step ${n + at + 2} is not gated:\n${s.slice(0, 160)}`));
  const text = readFileSync(`.github/workflows/${file}`, "utf8");
  assert.match(text, /schedule:\s*\n\s*- cron: '17 1 \* \* \*'/, "the periodic review runs the whole set daily");
});
test("required-now jobs carry no job-level condition (a skipped job counts as passed): selection is step-level only", () => {
  const t = readFileSync(".github/workflows/live-contracts-2029.yml", "utf8");
  for (const job of ["security-sql-contracts", "marketing-browser-2029", "auth-browser-sign-in-2029", "auth-browser-reading-2029", "auth-browser-community-2029", "perf-contracts-2029"]) {
    const i = t.indexOf(`\n  ${job}:\n`); const head = t.slice(i, t.indexOf("    steps:", i)); assert.doesNotMatch(head, /\n    if:/, job);
  }
});
test("classify names the reason", () => {
  assert.equal(classify("foo.xyz"), "unknown"); assert.equal(classify("src/components/AuthBox.jsx"), "sensitive-name"); assert.equal(classify("src/components/A.jsx", "supabase"), "sensitive-code"); assert.equal(classify("src/components/A.jsx", "x"), "safe");
});
