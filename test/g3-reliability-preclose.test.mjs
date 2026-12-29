// G3_RELIABILITY_PRECLOSE — focused contract + behaviour tests.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
  createRuntimeErrorCapture, RUNTIME_ERROR_LIMITS, installRuntimeErrorCapture, getSharedCapture,
  sanitizeText, sanitizeRoute, buildIncidentMeta, _resetSharedCaptureForTests,
} from "../src/lib/runtimeErrorCapture.js";
import { runCanary, readHeartbeat, canarySummaryMarkdown } from "../scripts/post-deploy-canary.mjs";
import { createHash } from "node:crypto";
import { REVIEW_PROJECT_ID } from "../public-reading-deploy/review-admission.js";
import { awaitRouting, resolveProduction, checkGate, CANARY_STATUS_CONTEXT } from "../scripts/release-canary-gate.mjs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const SHA = "a".repeat(40);
const ENV = { GH_TOKEN: "gh", GITHUB_REPOSITORY: "zuriel337/sod1820", SUPABASE_ANON_KEY: "anon" };

test("capture: dedupe, per-minute and per-session caps, never throws", () => {
  const got = []; let t = 1_000_000;
  const cap = createRuntimeErrorCapture((k, m) => got.push([k, m]), () => t);
  assert.equal(cap("window_error", "boom", { source: "a.js" }), true);
  assert.equal(cap("window_error", "boom", { source: "a.js" }), false);
  assert.equal(cap("window_error", "ResizeObserver loop limit exceeded"), false);
  cap("window_error", "e2"); cap("window_error", "e3");
  assert.equal(cap("window_error", "e4"), false, "per-minute cap");
  t += 61000;
  assert.equal(cap("window_error", "e4"), true);
  const many = []; let t2 = 0;
  const c2 = createRuntimeErrorCapture((k, m) => many.push(m), () => (t2 += 61000));
  for (let i = 0; i < 50; i++) c2("unhandled_rejection", "m" + i);
  assert.equal(many.length, RUNTIME_ERROR_LIMITS.perSession);
  assert.doesNotThrow(() => createRuntimeErrorCapture(() => { throw new Error("x"); })("window_error", "y"));
});

test("privacy: query/hash, emails, tokens, long numbers never leave the browser", () => {
  assert.equal(sanitizeRoute("https://sod1820.co.il/number/1237?email=a@b.com#x"), "/number/1237");
  assert.equal(sanitizeRoute("/p?q=secret"), "/p");
  const t = sanitizeText("fail https://x.co/a?token=abc mail me@x.com jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijkl id 1234567890 page?k=v&u=1");
  assert.ok(!/me@x|token=|eyJ|1234567890|k=v/.test(t), t);
  const m = buildIncidentMeta("e", { name: "N", source: "https://x/y.js?a=1", line: 3, evil: "PRIVATE", user: { email: "a@b.c" } });
  assert.deepEqual(Object.keys(m).sort(), ["line", "message", "name", "source"], "allowlist only");
  assert.equal(m.source, "/y.js");
  assert.ok(sanitizeText("x".repeat(5000)).length <= 240);
  assert.ok(buildIncidentMeta("e", { component_stack: "at A (https://x/y?z=1) ".repeat(200) }).component_stack.length <= 600);
});

test("one incident tree: window.error + unhandledrejection + ErrorBoundary share one capture and one surface", () => {
  _resetSharedCaptureForTests();
  const l = {}; const win = { location: { pathname: "/p", search: "?secret=1" }, addEventListener: (n, fn) => { l[n] = fn; } };
  const sent = [];
  const report = (...a) => sent.push(a);
  assert.equal(installRuntimeErrorCapture(report, win), true);
  assert.equal(installRuntimeErrorCapture(() => {}, win), false, "idempotent");
  l.error({ message: "bad", filename: "https://x/a.js?u=1", lineno: 1, colno: 2, error: new TypeError("bad") });
  l.error({ target: {} });
  l.unhandledrejection({ reason: new Error("rej") });
  getSharedCapture(report, win)("error_boundary", "boundary boom", { name: "Error", component_stack: "at X" });
  assert.deepEqual(sent.map((x) => [x[0], x[1], x[2]]),
    [["runtime_error", "/p", "window_error"], ["runtime_error", "/p", "unhandled_rejection"], ["runtime_error", "/p", "error_boundary"]]);
  assert.ok(sent.every((x) => !JSON.stringify(x[3]).includes("secret=1") && !JSON.stringify(x[3]).includes("u=1")));
  _resetSharedCaptureForTests();
});

test("wiring: boundary + window handlers go through track(); entries install once", () => {
  const tr = read("src/lib/tracking.js");
  assert.match(tr, /initRuntimeErrorCapture\s*=\s*\(\)\s*=>\s*installRuntimeErrorCapture\(track\)/);
  assert.match(tr, /reportRuntimeIncident\s*=.*getSharedCapture\(track\)/);
  // The 2029 boundary replaces the retired Legacy src/components/ErrorBoundary.jsx (and its assertions, dropped with it).
  const eb = read("src/components/experience2029/ErrorBoundary2029.jsx");
  assert.match(eb, /reportRuntimeIncident\("error_boundary"/);
  assert.ok(!/track\("runtime_error"/.test(eb), "boundary no longer bypasses the shared capture");
  assert.match(read("src/App2029.jsx"), /<ErrorBoundary2029 resetKey=\{pathname\}>/, "the Routes are wrapped by the boundary");
  assert.match(read("src/main2029.jsx"), /initRuntimeErrorCapture\(\)/);
});

test("migration: additive one-tree reliability + narrow public readers; no public write", () => {
  const mig = read("supabase/migrations/20260929170000_g3_reliability_preclose_v1.sql");
  assert.ok(!/create\s+table|cron\.schedule|drop\s+table|detect_suggestions/i.test(mig.replace(/^--.*$/gm, "")), "no new store/cron; detect_suggestions untouched");
  assert.match(mig, /perform public\.fn_reliability_watch\(\)/);
  assert.match(mig, /c_dead_man_minutes constant int := 90/);
  assert.match(mig, /p99\.9=17\.7m/);
  assert.match(mig, /surface not in \('runtime_error', 'canary'\)/);
  assert.match(mig, /fn_reliability_heartbeat_status/);
  assert.match(mig, /fn_release_canary_override_status/);
  assert.match(mig, /grant execute on function public\.fn_reliability_heartbeat_status\(\) to anon, authenticated, service_role/);
  assert.match(mig, /grant execute on function public\.fn_release_canary_override_status\(\) to anon, authenticated, service_role/);
  assert.match(mig, /revoke all on function public\.fn_release_canary_override\(text, int\) from public, anon, authenticated/);
  assert.ok(!/fn_release_canary_report|fn_release_canary_slot|fn_release_canary_gate\(/.test(mig), "no CI service-role report/gate RPCs");
  assert.match(mig, /github_status:sod1820\/post-deploy-canary/);
  assert.match(mig, /'release_canary_auto_rollback', false/);
});

test("canary: pass / non-200 / network failure", async () => {
  const wrap = (fn) => async (u) => { const r = await fn(u); return { status: r.status, text: async () => r.text }; };
  const ok = wrap(async (u) => ({ status: 200, text: u.endsWith("/") ? '<style data-royal-first-frame></style><div id="root"></div><script src="/assets/index-abc.js"></script>' : u.endsWith("sitemap.xml") ? "<urlset></urlset>" : "x".repeat(2000) }));
  assert.equal((await runCanary("https://e.test/", { fetchImpl: ok })).ok, true);
  const bad = wrap(async (u) => ({ status: u.endsWith("robots.txt") ? 500 : 200, text: (u.endsWith("/") ? '<style data-royal-first-frame></style><div id="root"></div><script src="/assets/i.js"></script>' : "x".repeat(2000)) }));
  assert.equal((await runCanary("https://e.test", { fetchImpl: bad })).ok, false);
  assert.equal((await runCanary("https://e.test", { fetchImpl: async () => { throw new Error("net"); } })).ok, false);
});
test("canary: future feature growth keeps the existing default request deadline at 15 seconds", async t => {
  const deadlines = [];
  t.mock.method(AbortSignal, "timeout", milliseconds => {
    deadlines.push(milliseconds);
    return new AbortController().signal;
  });
  const result = await runCanary("https://e.test", {
    fetchImpl: async url => ({ status: 200, text: async () => url.endsWith("/")
      ? '<style data-royal-first-frame></style><div id="root"></div><script src="/assets/index.js"></script>'
      : url.endsWith("sitemap.xml") ? "<urlset></urlset>" : "x".repeat(2000) }),
  });
  assert.equal(result.ok, true);
  assert.ok(deadlines.length >= 4, "exercise the real default through home, code, robots and XML");
  assert.ok(deadlines.every(milliseconds => milliseconds === 15000), "no timeout override or automatic budget rebasing");
});
test("heartbeat reader is public-read transport and fails closed on non-2xx", async () => {
  let seen;
  const out = await readHeartbeat({
    env: { SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon" },
    fetchImpl: async (u, o) => { seen = { u, o }; return { ok: true, status: 200, json: async () => ({ healthy: true, age_minutes: 3, max_age_minutes: 45 }) }; },
  });
  assert.equal(out.healthy, true);
  assert.match(seen.u, /rpc\/fn_reliability_heartbeat_status$/);
  assert.equal(seen.o.headers.apikey, "anon");
  await assert.rejects(() => readHeartbeat({ env: { SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon" }, fetchImpl: async () => ({ ok: false, status: 404 }) }), /non-2xx: 404/);
});

function gateFetch({ override = { allowed: false }, overrideStatus = 200, statuses = [], githubStatus = 200 } = {}) {
  return async (url) => {
    if (url.includes("fn_release_canary_override_status")) return { ok: overrideStatus >= 200 && overrideStatus < 300, status: overrideStatus, json: async () => override };
    if (url.includes("api.github.com")) return { ok: githubStatus >= 200 && githubStatus < 300, status: githubStatus, json: async () => statuses };
    throw new Error("unexpected URL " + url);
  };
}

test("release gate: exact-SHA GitHub status, bounded bootstrap, override, and fail-closed transport", async () => {
  assert.equal((await checkGate("", { env: ENV })).reason, "production_sha_missing_or_invalid");
  assert.equal((await checkGate(SHA, { env: { ...ENV, GH_TOKEN: "" } })).reason, "github_token_missing");
  assert.equal((await checkGate(SHA, { env: ENV, fetchImpl: gateFetch({ overrideStatus: 500 }) })).reason, "override_rpc_non_2xx_500");
  assert.equal((await checkGate(SHA, { env: ENV, allowBootstrap: true, fetchImpl: gateFetch({ overrideStatus: 404, statuses: [] }) })).reason, "bootstrap_no_prior_canary");
  const ov = await checkGate(SHA, { env: ENV, fetchImpl: gateFetch({ override: { allowed: true, reason: "human_gate_override" } }) });
  assert.equal(ov.allowed, true); assert.equal(ov.reason, "human_gate_override");
  const none = await checkGate(SHA, { env: ENV, fetchImpl: gateFetch({ statuses: [] }) });
  assert.equal(none.allowed, false); assert.equal(none.reason, "no_canary_evidence");
  const first = await checkGate(SHA, { env: ENV, allowBootstrap: true, fetchImpl: gateFetch({ statuses: [] }) });
  assert.equal(first.allowed, true); assert.equal(first.reason, "bootstrap_no_prior_canary");
  const failed = await checkGate(SHA, { env: ENV, allowBootstrap: true, fetchImpl: gateFetch({ statuses: [{ context: CANARY_STATUS_CONTEXT, state: "failure" }] }) });
  assert.equal(failed.allowed, false); assert.equal(failed.reason, "latest_canary_failure");
  const passed = await checkGate(SHA, { env: ENV, fetchImpl: gateFetch({ statuses: [{ context: CANARY_STATUS_CONTEXT, state: "success" }] }) });
  assert.equal(passed.allowed, true); assert.equal(passed.reason, "latest_canary_success");
});

test("workflows: exact-SHA commit status, sparse budget, no service-role CI secret", () => {
  const w = read(".github/workflows/post-deploy-canary.yml");
  assert.match(w, /cron: "17 1,7,13,19 \* \* \*"/);
  assert.match(w, /statuses: write/);
  assert.match(w, /sod1820\/post-deploy-canary/);
  assert.match(w, /steps\.target\.outputs\.sha/);
  assert.match(w, /COUNT=.*workflow_runs/);
  assert.match(w, /\[ "\$COUNT" -gt 4 \]/);
  assert.ok(!/SUPABASE_SERVICE_KEY|SUPABASE_SERVICE_ROLE_KEY/.test(w));
  assert.match(w, /continue-on-error: true/);
  assert.match(w, /Enforce canary outcome/);
  assert.match(w, /Re-confirm exact Production SHA after smoke/);
  assert.match(w, /steps\.target_post\.outcome/);
  assert.match(w, /Production SHA changed during canary/);
  assert.ok(w.includes('URL="https://sod1820.co.il"'));
  assert.ok(w.includes('CURRENT_PRODUCTION_SHA="$(resolve_latest_production_sha)"'));
  assert.ok(w.includes('if [ "$CURRENT_PRODUCTION_SHA" != "$SHA" ]; then'));
  assert.ok(!w.includes('SHA="$EVENT_SHA"; URL="$EVENT_URL"'), "protected unique deployment URL is not the canary target");


  const g = read(".github/workflows/release-visual-gate.yml");
  assert.match(g, /statuses: read/);
  assert.match(g, /scripts\/release-canary-gate\.mjs --production-sha/);
  assert.match(g, /github\.event\.pull_request\.base\.sha/);
  assert.match(g, /contents\/scripts\/release-canary-gate\.mjs\?ref=\$BASE_SHA/);
  assert.match(g, /--allow-bootstrap/);
  assert.match(g, /cannot resolve current successful Production deployment SHA/);
  assert.match(g, /HTTP 404/);
  assert.ok(!/SUPABASE_SERVICE_KEY|SUPABASE_SERVICE_ROLE_KEY/.test(g));
});

test("canary truth includes external health-watch heartbeat before GitHub status can pass", () => {
  const sc = read("scripts/post-deploy-canary.mjs");
  assert.match(sc, /fn_reliability_heartbeat_status/);
  assert.match(sc, /heartbeat\?\.healthy === true/);
  assert.match(sc, /name: "health_watch_heartbeat"/);
  assert.match(sc, /checks\.every\(\(c\) => c\.ok\)/);
  const wf = read(".github/workflows/post-deploy-canary.yml");
  assert.match(wf, /STATE="failure"/);
  assert.match(wf, /STATE="success"/);
  assert.match(wf, /statuses\/\$\{\{ steps\.target\.outputs\.sha \}\}/);
});

test("post-deploy evidence in one run: the guest check follows a successful Production canary, read-only, without secrets", () => {
  const w = read(".github/workflows/post-deploy-canary.yml");
  const job = w.slice(w.indexOf("\n  site-check:"));
  assert.match(job, /\n    needs: canary\n/);
  assert.match(job, /if: github\.event_name == 'deployment_status' && github\.event\.deployment_status\.state == 'success' && github\.event\.deployment\.environment == 'Production'/);
  assert.match(job, /permissions:\n      contents: read\n/);
  assert.match(job, /uses: \.\/\.github\/workflows\/site-check-2029\.yml/);
  assert.doesNotMatch(job, /secrets:/);
  assert.equal((w.match(/statuses\//g) || []).length, 1, "only the canary job writes the commit status");
  assert.match(w.slice(w.indexOf("\n  canary:"), w.indexOf("\n  site-check:")), /concurrency:\n      group: post-deploy-canary\n      cancel-in-progress: false/);
  const site = read(".github/workflows/site-check-2029.yml");
  assert.match(site, /\n  workflow_call:\n    inputs:\n      paths:/);
  assert.match(site, /\n  workflow_dispatch:\n/);
  assert.doesNotMatch(site, /:\s*write\b/);
});

test("canary run summary: the same checks as one table, escaped, with the full SHA and an overall verdict", () => {
  const md = canarySummaryMarkdown({ sha: "a".repeat(40), url: "https://sod1820.co.il", kind: "deploy", ok: false,
    checks: [{ name: "a|b", ok: true, detail: "x\ny" }, { name: "sitemap_part_2", ok: false, detail: "timeout" }],
    advisory: [{ name: "security_probe_denied", ok: false, detail: "report" }] });
  assert.ok(md.includes("a".repeat(40)));
  assert.match(md, /\| a\\\|b \| ok \| x y \|/);
  assert.match(md, /\| sitemap_part_2 \| \*\*FAIL\*\* \| timeout \|/);
  assert.match(md, /advisory · fail/);
  assert.match(md, /overall: \*\*FAIL\*\*/);
  assert.match(canarySummaryMarkdown({ sha: "b".repeat(40), url: "u", kind: "manual", ok: true, checks: [] }), /overall: \*\*PASS\*\*/);
});

function routedProduction({ rollback = true, change = () => {}, status = {}, missing = false } = {}) {
  const host = "sod1820-example-sod1820-s-projects.vercel.app";
  const creator = { login: "vercel[bot]" };
  const active = { id: 1, creator, environment: "Production", sha: SHA };
  const worker = JSON.stringify({ sourceSha: SHA });
  const seen = new Set();
  return resolveProduction({ env: ENV, fetchImpl: async (url, options) => {
    const u = new URL(url);
    assert.equal(options.redirect, "error");
    if (u.hostname === "api.github.com") {
      assert.equal(options.headers.Authorization, "Bearer gh");
      assert.equal(seen.size, 6);
      if (u.pathname.endsWith("/deployments")) return Response.json(missing ? [] : rollback
        ? [{ ...active, id: 2, sha: "b".repeat(40) }, active] : [active]);
      assert.ok(u.pathname.endsWith("/deployments/1/statuses"));
      return Response.json([{ creator, state: "success", environment_url: "https://" + host, ...status }]);
    }
    assert.deepEqual(options.headers, {});
    seen.add(u.origin + u.pathname);
    const m = { schema: 1, buildTarget: "2029", applicationSourceDirty: false, sourceSha: SHA,
      releaseProfile: "public-reading-20261101", publicCandidatePrepared: true,
      workerSha256: createHash("sha256").update(worker).digest("hex"),
      protectedReview: { schema: 1, mode: "public-production-candidate", branch: "main", host,
        projectId: REVIEW_PROJECT_ID, target: "production", sourceSha: SHA, deploymentId: "dpl_one",
        canonicalServingPrepared: true, indexingPrepared: true } };
    if (u.hostname === "www.sod1820.co.il") change(m.protectedReview, m);
    return u.pathname === "/sw.js" ? new Response(worker) : Response.json(m);
  } });
}

for (const rollback of [false, true]) test("exact served Production identity, rollback=" + rollback, async () => {
  assert.deepEqual(await routedProduction({ rollback }), { sourceSha: SHA, deploymentId: "dpl_one", githubId: 1 });
});
for (const [field, value] of Object.entries({ deploymentId: "dpl_other", projectId: "other",
  target: "preview", sourceSha: "b".repeat(40), host: "sod1820-other-sod1820-s-projects.vercel.app" })) {
  test("reject inconsistent alias " + field, () => assert.rejects(
    routedProduction({ change: p => { p[field] = value; } }), /invalid_production_receipt|aliases_disagree/));
}
test("reject changed worker bytes even at same SHA", () => assert.rejects(
  routedProduction({ change: (_, m) => { m.workerSha256 = "0".repeat(64); } }), /invalid_production_receipt/));
test("missing deployment cannot fall back to another green commit", () => assert.rejects(
  routedProduction({ missing: true }), /unconfirmed/));
for (const status of [{ state: "inactive" }, { state: "failure" }, { creator: { login: "other" } },
  { environment_url: "https://sod1820.co.il" }]) {
  test("require exact Vercel success " + JSON.stringify(status), () => assert.rejects(
    routedProduction({ status }), /not_successful|unconfirmed/));
}
const HOSTS = ["sod1820.co.il", "www.sod1820.co.il", "sod1820.vercel.app"], NEW = "sod1820-new-sod1820-s-projects.vercel.app", OLD = "sod1820-old-sod1820-s-projects.vercel.app";
// `moves[host]` is the second in which that host starts to serve the new deployment.
async function routing(moves, broken = () => false) {
  let clock = 0, reads = 0;
  const moved = await awaitRouting("https://" + NEW, { now: () => clock, sleep: async ms => { clock += ms; }, fetchImpl: async url => {
    const host = new URL(url).host; reads++;
    if (broken(host, clock)) throw Error("network");
    return Response.json({ protectedReview: { host: clock >= moves[host] * 1000 ? NEW : OLD } });
  } });
  return { moved, seconds: clock / 1000, reads };
}
test("after a deployment the canary waits for the domains, all three of them, and never past ten minutes", async () => {
  assert.deepEqual(await routing({ [HOSTS[0]]: 0, [HOSTS[1]]: 0, [HOSTS[2]]: 0 }), { moved: true, seconds: 0, reads: 3 }, "already moved: no wait");
  const late = await routing({ [HOSTS[0]]: 100, [HOSTS[1]]: 130, [HOSTS[2]]: 400 });
  assert.deepEqual([late.moved, late.seconds], [true, 420], "one host behind is not yet routed");
  assert.equal((await routing({ [HOSTS[0]]: 0, [HOSTS[1]]: 0, [HOSTS[2]]: 0 }, (host, clock) => clock < 60000)).moved, true, "a failed read is not an answer");
  const never = await routing({ [HOSTS[0]]: 0, [HOSTS[1]]: 0, [HOSTS[2]]: 9999 });
  assert.equal(never.moved, false); assert.ok(never.seconds <= 600 && never.reads <= 63, JSON.stringify(never));
});
test("the canary judges what the domains serve: the wait cannot pass, skip or fail it, and a deployment that is not served gets no status", () => {
  const w = read(".github/workflows/post-deploy-canary.yml"), wait = w.slice(w.indexOf("\n  routed:"), w.indexOf("\n  canary:")), canary = w.slice(w.indexOf("\n  canary:"), w.indexOf("\n  site-check:"));
  assert.match(wait, /--await-routing "\$EVENT_URL"/); assert.doesNotMatch(wait, /statuses|post-deploy-canary\.mjs|outputs/, "the wait holds no evidence");
  assert.match(canary, /needs: routed\n/); assert.match(canary, /if: \$\{\{ !cancelled\(\) && \(github\.event_name != 'deployment_status' \|\|/, "a skipped or failed wait does not skip the canary");
  assert.match(canary, /timeout-minutes: 5\n/);
  const other = canary.slice(canary.indexOf('if [ "$CURRENT_PRODUCTION_SHA" != "$SHA" ]; then'), canary.indexOf("          else\n"));
  assert.match(other, /SHA="\$CURRENT_PRODUCTION_SHA"/); assert.match(other, /is not evidence for \$SHA/);
  assert.match(read("scripts/post-deploy-canary.mjs"), /timeoutMs = 15000/);
});
test("both workflows recheck the whole identity, even on same-SHA redeploy", () => {
  for (const name of ["post-deploy-canary", "release-visual-gate"]) {
    const w = read(".github/workflows/" + name + ".yml");
    assert.equal(w.match(/node scripts\/release-canary-gate.mjs --resolve-production/g)?.length, 2);
    assert.ok(!w.includes("deployments?environment=Production"));
    assert.ok(w.includes(name === "post-deploy-canary" ? '"$CURRENT" != "$EXPECTED_IDENTITY"' : '"$AFTER" != "$IDENTITY"'));
  }
});
