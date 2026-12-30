#!/usr/bin/env node
// G3_RELIABILITY_PRECLOSE — deploy_on_request preflight.
// Exact-SHA canary truth is the latest GitHub commit status with context sod1820/post-deploy-canary.
// Supabase is read-only here and is consulted only for a bounded Human-Gate override status.
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { servedSourceSha } from "./post-deploy-canary.mjs";
import { REVIEW_PROJECT_ID, PRODUCTION_REVIEW_BRANCH } from "../public-reading-deploy/review-admission.js";
import { readFileSync } from "node:fs";

export const CANARY_STATUS_CONTEXT = "sod1820/post-deploy-canary";
const DEFAULT_REPO = "zuriel337/sod1820";
const DEFAULT_SUPABASE_URL = "https://linswmnnkjxvweumprav.supabase.co";
const SHA_RE = /^[0-9a-f]{40}$/;

// Deployment history is evidence, not routing truth. A rollback can leave two successes.
const PUBLIC_HOSTS = ["sod1820.co.il", "www.sod1820.co.il", "sod1820.vercel.app"];

export async function resolveProduction({ fetchImpl = fetch, env = process.env } = {}) {
  const token = env.GH_TOKEN || env.GITHUB_TOKEN;
  if (!token || env.GITHUB_REPOSITORY !== DEFAULT_REPO) throw Error("production_repository_invalid");
  async function get(url, headers = {}) {
    const res = await fetchImpl(url, {
      headers, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (res.status !== 200) throw Error("production_read_failed_" + res.status);
    return res;
  }
  const nonce = Date.now();
  const aliases = await Promise.all(PUBLIC_HOSTS.map(async (host) => {
    const read = path => get("https://" + host + "/" + path + "?production_identity=" + nonce);
    const [m, worker] = await Promise.all([
      read("public-reading-artifact.json").then(r => r.json()),
      read("sw.js").then(r => r.arrayBuffer()),
    ]);
    const p = m.protectedReview;
    if (m.schema !== 1 || m.applicationSourceDirty !== false || m.buildTarget !== "2029" ||
        m.releaseProfile !== "public-reading-20261101" || m.publicCandidatePrepared !== true ||
        p?.schema !== 1 || p.mode !== "public-production-candidate" || p.target !== "production" ||
        p.projectId !== REVIEW_PROJECT_ID || p.branch !== PRODUCTION_REVIEW_BRANCH ||
        p.canonicalServingPrepared !== true || p.indexingPrepared !== true ||
        typeof p.host !== "string" || !/^sod1820-[a-z0-9]+-sod1820-s-projects\.vercel\.app$/.test(p.host) ||
        typeof p.deploymentId !== "string" || !/^dpl_[A-Za-z0-9]+$/.test(p.deploymentId) ||
        !SHA_RE.test(p.sourceSha) || p.sourceSha !== m.sourceSha ||
        servedSourceSha(Buffer.from(worker)) !== p.sourceSha ||
        createHash("sha256").update(Buffer.from(worker)).digest("hex") !== m.workerSha256)
      throw Error("invalid_production_receipt_" + host);
    return p;
  }));
  const { sourceSha, deploymentId, host } = aliases[0];
  if (aliases.some(p => p.sourceSha !== sourceSha || p.deploymentId !== deploymentId || p.host !== host))
    throw Error("production_aliases_disagree");

  const github = path => get("https://api.github.com/repos/" + DEFAULT_REPO + "/deployments" + path,
    { Authorization: "Bearer " + token }).then(r => r.json());
  const rows = await github("?environment=Production&per_page=20");
  for (const row of rows) {
    if (row.sha !== sourceSha || row.environment !== "Production" || row.creator?.login !== "vercel[bot]" ||
        !Number.isSafeInteger(row.id)) continue;
    const [latest] = await github("/" + row.id + "/statuses?per_page=1");
    if (latest?.environment_url !== "https://" + host) continue;
    if (latest.state !== "success" || latest.creator?.login !== "vercel[bot]")
      throw Error("active_deployment_not_successful");
    return { sourceSha, deploymentId, githubId: row.id };
  }
  throw Error("active_deployment_unconfirmed");
}

// A deployment is ready before the domains are moved to it. This waits, up to `limitMs`, until every public host serves the deployment at
// `deploymentUrl` (its own host, so a second deployment of the same commit is told apart). It reads one small file per host and decides nothing:
// false means the time ended first, and the canary then judges what the domains serve.
export async function awaitRouting(deploymentUrl, { fetchImpl = fetch, limitMs = 600000, everyMs = 30000, now = Date.now, sleep = ms => new Promise(done => setTimeout(done, ms)) } = {}) {
  const wanted = new URL(deploymentUrl).host, until = now() + limitMs;
  const served = async host => {
    try {
      const res = await fetchImpl("https://" + host + "/public-reading-artifact.json?production_identity=" + now(), { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000) });
      return res.status === 200 ? (await res.json()).protectedReview?.host : null;
    } catch { return null; }
  };
  for (;;) {
    if ((await Promise.all(PUBLIC_HOSTS.map(served))).every(host => host === wanted)) return true;
    if (now() + everyMs > until) return false;
    await sleep(everyMs);
  }
}

function publicAnon(env) {
  if (env.SUPABASE_ANON_KEY) return env.SUPABASE_ANON_KEY;
  try {
    const src = readFileSync(new URL("../src/lib/supabase.js", import.meta.url), "utf8");
    return (src.match(/export const SUPABASE_ANON = '([^']+)'/) || [])[1] || "";
  } catch { return ""; }
}

async function readOverride({ fetchImpl, env }) {
  const base = String(env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, "");
  const key = publicAnon(env);
  if (!key) return { transport_ok: false, status: 0, allowed: false };
  const res = await fetchImpl(`${base}/rest/v1/rpc/fn_release_canary_override_status`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!res.ok) return { transport_ok: false, status: res.status, allowed: false };
  const out = await res.json();
  return { transport_ok: true, status: res.status, allowed: out?.allowed === true, detail: out };
}

export async function checkGate(productionSha, { fetchImpl = fetch, env = process.env, allowBootstrap = false } = {}) {
  if (!SHA_RE.test(String(productionSha || ""))) return { allowed: false, reason: "production_sha_missing_or_invalid" };
  const token = env.GH_TOKEN || env.GITHUB_TOKEN;
  if (!token) return { allowed: false, reason: "github_token_missing" };

  const override = await readOverride({ fetchImpl, env });
  if (!override.transport_ok) {
    if (!(allowBootstrap && override.status === 404)) {
      return { allowed: false, reason: `override_rpc_non_2xx_${override.status}` };
    }
  } else if (override.allowed) {
    return { allowed: true, reason: "human_gate_override", override: override.detail };
  }

  const repoName = env.GITHUB_REPOSITORY || DEFAULT_REPO;
  const res = await fetchImpl(`https://api.github.com/repos/${repoName}/commits/${productionSha}/statuses?per_page=100`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "sod1820-release-gate",
    },
  });
  if (!res.ok) return { allowed: false, reason: `github_status_non_2xx_${res.status}` };
  const statuses = await res.json();
  const latest = Array.isArray(statuses) ? statuses.find((s) => s?.context === CANARY_STATUS_CONTEXT) : null;
  if (!latest) {
    if (allowBootstrap) return { allowed: true, reason: "bootstrap_no_prior_canary", bootstrap: true };
    return { allowed: false, reason: "no_canary_evidence" };
  }
  if (latest.state !== "success") return { allowed: false, reason: `latest_canary_${latest.state || "unknown"}`, latest };
  return { allowed: true, reason: "latest_canary_success", latest };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === "--resolve-production") {
    const { sourceSha, deploymentId, githubId } = await resolveProduction();
    console.log(sourceSha, deploymentId, githubId);
  } else if (process.argv[2] === "--await-routing") {
    const routed = await awaitRouting(process.argv[3]);
    console.log(routed ? "The domains serve this deployment." : "::warning::The domains did not move to this deployment while the run waited.");
  } else {
    const i = process.argv.indexOf("--production-sha");
    const sha = i > 0 ? process.argv[i + 1] : null;
    const allowBootstrap = process.argv.includes("--allow-bootstrap");
    const r = await checkGate(sha, { allowBootstrap });
    console.log(JSON.stringify(r, null, 2));
    process.exit(r.allowed ? 0 : 1);
  }
}
