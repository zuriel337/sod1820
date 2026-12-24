import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classify, gatePaths, globToRegExp, main, WORKFLOW, FRAME_FILES } from "../scripts/els-gate-scope.mjs";

const workflow = readFileSync(new URL(`../${WORKFLOW}`, import.meta.url), "utf8");
const paths = gatePaths(workflow);

test("globs follow the workflow filter: ** spans zero or more directories, * stays inside one", () => {
  assert.ok(globToRegExp("src/lib/**/els*.js").test("src/lib/elsMatrices.js"));
  assert.ok(globToRegExp("src/lib/**/els*.js").test("src/lib/research/elsSavedDiscovery.js"));
  assert.ok(!globToRegExp("test/els-*.test.mjs").test("test/els-a/b.test.mjs"));
  assert.ok(globToRegExp("tools/els/**").test("tools/els/build.py"));
});

test("only the shared frame runs the focused frame check; any other browser-facing ELS change runs every shard", () => {
  assert.equal(classify([...FRAME_FILES], paths).scope, "frame");
  assert.equal(classify([...FRAME_FILES, "src/pages/World2029Page.jsx"], paths).scope, "frame", "files outside the gate do not widen the run");
  for (const file of ["src/pages/Els2029Page.jsx", "public/tzofen.html", "tools/els/build.py", "src/components/TzofenEmbed.jsx",
    "src/lib/elsMatrices.js", "src/lib/presentation/tanakhReferenceParts.js", "public/els-dynamic-lexicon-v1.gz64.txt",
    "test/els-native-ui-browser.test.mjs", "package-lock.json", WORKFLOW])
    assert.equal(classify([...FRAME_FILES, file], paths).scope, "full", file);
});

test("server, SQL and static-test changes run the core contracts only; an unknown diff runs everything", () => {
  for (const file of ["supabase/migrations/20260930123615_g3_els_verify_batch_v1.sql", "supabase/functions/els-search-bridge/index.ts",
    "test/els-verify-batch.test.mjs", "scripts/run-els-publication-tiers-sql-test.sh"])
    assert.equal(classify([file], paths).scope, "core", file);
  assert.equal(classify([], paths).scope, "full");
  assert.equal(classify(["README.md"], paths).scope, "full");
});

test("the engine's build input and output and the ELS modules start the gate; tests no workflow runs do not", () => {
  for (const file of ["src/lib/presentation/tanakhReferenceParts.js", "public/els-dynamic-lexicon-v1.gz64.txt", "src/lib/research/canonicalEls.js",
    "src/components/experience2029/ElsOperationMeter2029.jsx", "supabase/functions/_shared/elsRazielOccurrenceContext.js"])
    assert.ok(paths.map(globToRegExp).some((re) => re.test(file)), file);
  assert.ok(!paths.includes("test/els-*.test.mjs"));
});

test("a manual run takes the requested scope, a pull request decides from its own diff", () => {
  assert.equal(main({ env: { GITHUB_EVENT_NAME: "workflow_dispatch", ELS_SCOPE_INPUT: "frame" } }).scope, "frame");
  assert.equal(main({ env: { GITHUB_EVENT_NAME: "workflow_dispatch", ELS_SCOPE_INPUT: "bogus" } }).scope, "full");
  const git = (args) => args[0] === "rev-list" ? "c p1 p2\n" : `${FRAME_FILES[0]}\n`;
  assert.equal(main({ env: { GITHUB_EVENT_NAME: "pull_request" }, git }).scope, "frame");
});

test("wiring: shards need full, the frame job needs frame, the final check follows the scope, every job has a timeout", () => {
  for (const n of [1, 2, 3]) assert.match(workflow, new RegExp(`  els-browser-${n}:\\n    needs: els-scope\\n    if: needs\\.els-scope\\.outputs\\.scope == 'full'\\n`));
  assert.match(workflow, /  els-browser-frame:\n    needs: els-scope\n    if: needs\.els-scope\.outputs\.scope == 'frame'\n/);
  assert.match(workflow, /node scripts\/els-browser-shards\.mjs verify-frame els-reports/);
  assert.match(workflow, /git diff --exit-code -- public\/tzofen\.html public\/els-dynamic-lexicon-v1\.gz64\.txt/);
  assert.match(workflow, /  els-cipher-save:\n    needs: els-scope\n    if: needs\.els-scope\.outputs\.scope == 'full'\n/);
  assert.match(workflow, /full\) [^\n]*test "\$CIPHER_SAVE_RESULT" = success/, "the final check requires the cipher save run");
  const jobs = workflow.slice(workflow.indexOf("\njobs:")).split(/\n  (?=[a-z0-9-]+:\n)/).slice(1);
  assert.equal(jobs.length, 8);
  for (const job of jobs) assert.match(job, /\n    timeout-minutes: \d+\n/, job.split("\n")[0]);
});
