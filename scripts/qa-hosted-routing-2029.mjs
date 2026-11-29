import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { startFixture } from "../test/helpers/authBrowserFixture.mjs";
import { createHostedQaRouting, createHostedQaAccountRouting } from "./qa-hosted-target-2029.mjs";

const ACCEPTANCE_HEAD = "17be24b76ba8bb44b7122ac26b05edf8f48da8d3";
const browserRequestUrl = "https://linswmnnkjxvweumprav.supabase.co/auth/v1/settings";

function routingConfig({ env, fetchImpl }) {
  return {
    targets: {
      browser: env.SOD1820_QA_BROWSER_UPSTREAM, worker: env.SOD1820_QA_WORKER_UPSTREAM,
      server: env.SOD1820_QA_SUPABASE_ORIGIN,
    },
    anon: env.SOD1820_QA_PUBLISHABLE_KEY, fetchImpl,
  };
}

function exactArtifact(env) {
  if (!env.SOD1820_QA_ARTIFACT_ROOT) throw new Error("qa_artifact_root_required");
  const artifactRoot = resolve(env.SOD1820_QA_ARTIFACT_ROOT);
  const metadata = JSON.parse(readFileSync(resolve(artifactRoot, "public-reading-deploy/dist/public-reading-artifact.json"), "utf8"));
  assert.equal(metadata.sourceSha, ACCEPTANCE_HEAD, "wrong QA artifact");
  assert.equal(metadata.sourceDirty, false, "QA requires a clean artifact");
  assert.equal(metadata.cutoverAuthorized, false, "QA requires a dormant artifact");

  return artifactRoot;
}

export async function verifyHostedQaRouting({ env = process.env, fetchImpl, onePageView = false } = {}) {
  const router = createHostedQaRouting({ ...routingConfig({ env, fetchImpl }), onePageView });
  const artifactRoot = exactArtifact(env);
  const { chromium, devices } = createRequire(import.meta.url)("playwright");
  const fixture = await startFixture({ artifactRoot, deploymentCsp: true, hostedQa: router.handle });
  let browser;
  try {
    browser = await chromium.launch({
      ...(env.CHROMIUM_PATH ? { executablePath: env.CHROMIUM_PATH } : {}),
      args: fixture.chromiumArgs, env: fixture.browserEnv,
    });
    const context = await browser.newContext({ ...devices["Pixel 7"], ignoreHTTPSErrors: true });
    await context.addCookies([{ name:"vb", value:"browser", domain:"sod1820.co.il", path:"/", secure:true }]);
    const page = await context.newPage();
    const fromWorker = page.context().waitForEvent("request", {
      predicate: request => Boolean(request.serviceWorker()) && request.method() === "POST"
        && new URL(request.url()).pathname === "/rest/v1/rpc/ingest_event",
      timeout: 40000,
    });
    // Attach the rejection handler before navigating so failures during startup
    // cannot leave an unhandled pending listener.
    const workerEvidence = fromWorker.then(() => true, () => false);
    await page.goto(fixture.origin + "/number/533", { waitUntil:"domcontentloaded" });
    await page.waitForFunction(() => navigator.serviceWorker.controller && document.querySelector("#root")?.children.length);
    assert.equal(await workerEvidence, true, "no real worker measurement observed");
    const status = await page.evaluate(url => fetch(url).then(response => response.status), browserRequestUrl);
    assert.equal(status, 200, "the browser did not round-trip through the QA router");
    if (onePageView) {
      for (let attempt = 0; attempt < 60 && !router.forwarded.some(row => row.session); attempt++) {
        await new Promise(resolve => setTimeout(resolve, 250));
      }
      const receipts = router.forwarded.filter(row => row.session);
      assert.equal(receipts.length, 1, "exactly one page-view request must reach QA");
      assert.equal(receipts[0].status, 204, "QA ingest_event did not accept the request");
      if (env.SOD1820_QA_VERIFY_RECEIPTS === "true") {
        assert.equal(await router.verifyStoredPageView(), 1, "expected one persisted QA page view");
        return { persistedPageViews: 1 };
      }
      return { pageViewSession: receipts[0].session };
    }
    assert.ok(router.blocked.some(row => row.path === "/rest/v1/rpc/ingest_event"));
    assert.ok(router.forwarded.length > 0 && router.forwarded.every(row =>
      row.path === "/auth/v1/settings" && row.origin === env.SOD1820_QA_SUPABASE_ORIGIN));
    return { workerWritesBlocked: router.blocked.filter(row => row.method === "POST").length,
      qaReads: router.forwarded.length };
  } finally {
    await browser?.close();
    await fixture.close();
  }
}

export async function verifyHostedQaLogin({ env = process.env, fetchImpl } = {}) {
  const account = { id: env.SOD1820_QA_USER_ID, email: env.SOD1820_QA_EMAIL, password: env.SOD1820_QA_PASSWORD };
  const router = createHostedQaAccountRouting({ ...routingConfig({ env, fetchImpl }), account });
  const artifactRoot = exactArtifact(env);
  const { chromium, devices } = createRequire(import.meta.url)("playwright");
  const fixture = await startFixture({ artifactRoot, deploymentCsp: true, hostedQa: router.handle });
  let browser;
  try {
    browser = await chromium.launch({
      ...(env.CHROMIUM_PATH ? { executablePath: env.CHROMIUM_PATH } : {}),
      args: fixture.chromiumArgs, env: fixture.browserEnv,
    });
    const context = await browser.newContext({ ...devices["Pixel 7"], ignoreHTTPSErrors: true, locale: "he-IL" });
    const page = await context.newPage();
    await page.goto(fixture.origin + "/login?returnTo=%2Flogin", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "כניסה עם סיסמה", exact: true }).click({ timeout: 25000 });
    await page.getByRole("textbox", { name: "כתובת מייל" }).fill(account.email);
    await page.getByLabel("סיסמה", { exact: true }).fill(account.password);
    await page.getByRole("button", { name: /כניסה לחשבון/ }).click();
    const identity = () => page.waitForFunction(id =>
      JSON.parse(localStorage.getItem("sb-linswmnnkjxvweumprav-auth-token") || "null")?.user?.id === id,
    account.id, { timeout: 25000 });
    await identity();
    await page.reload({ waitUntil: "domcontentloaded" });
    await identity();
    await page.locator('[data-auth-state="signed-in"]').waitFor({ timeout: 25000 });
    assert.ok(router.evidence.login, "expected actual QA Auth login");
  } finally {
    await browser?.close();
    await fixture.close();
  }
}
