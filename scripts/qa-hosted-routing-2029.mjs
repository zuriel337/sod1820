import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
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

function qaAccount(env, name = "") {
  const prefix = "SOD1820_QA_" + name;
  return { id: env[prefix + "USER_ID"], email: env[prefix + "EMAIL"], password: env[prefix + "PASSWORD"] };
}

async function withQaAccount({ env, fetchImpl, account, exercise }, run) {
  const router = createHostedQaAccountRouting({ ...routingConfig({ env, fetchImpl }), account, exercise });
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
    return await run?.({ page, router, origin: fixture.origin });
  } finally {
    await browser?.close();
    await fixture.close();
  }
}

export async function verifyHostedQaLogin({ env = process.env, fetchImpl } = {}) {
  await withQaAccount({ env, fetchImpl, account: qaAccount(env) });
}

export async function verifyHostedQaAccounts({ env = process.env, fetchImpl, report = () => {} } = {}) {
  const member = qaAccount(env);
  const peer = qaAccount(env, "PEER_");
  const admin = qaAccount(env, "ADMIN_");
  assert.equal(new Set([member.id, peer.id, admin.id]).size, 3, "distinct QA identities required");
  const marker = "QA337-" + randomUUID().replaceAll("-", "");
  const options = { env, fetchImpl };
  async function role(page, router, origin, expected) {
    await page.goto(origin + "/2029/control", { waitUntil: "domcontentloaded" });
    const adminView = page.locator('[data-admin-view="full-access"]');
    if (expected === "admin") {
      await adminView.waitFor({ timeout: 25000 });
      await page.getByRole("heading", { name: "Root traces", exact: true }).waitFor({ timeout: 25000 });
    } else {
      await page.getByRole("heading", { name: "מרכז הבקרה", exact: true }).waitFor({ timeout: 25000 });
      assert.equal(await adminView.count(), 0, "member reached the administrator view");
    }
    assert.equal(router.evidence.role, expected, "unexpected QA database role");
  }
  async function inbox({ page, origin }, message) {
    await page.goto(origin + "/2029/me/messages", { waitUntil: "domcontentloaded" });
    const thread = page.getByRole("button").filter({ hasText: message });
    await thread.click({ timeout: 25000 });
  }
  async function notes({ page, origin }) {
    await page.goto(origin + "/2029/me/notes", { waitUntil: "domcontentloaded" });
    const editor = page.getByRole("textbox", { name: "ההערות שלי" });
    const save = page.getByRole("button", { name: "שמירת הפנקס", exact: true });
    await editor.waitFor({ timeout: 25000 });
    assert.equal(await editor.inputValue(), "", "QA notes must be empty before saving");
    await editor.fill(marker);
    await save.click();
    await page.getByText("הפנקס נשמר בחשבון ✓", { exact: true }).waitFor();
    await page.reload({ waitUntil: "domcontentloaded" });
    await editor.waitFor({ timeout: 25000 });
    assert.equal(await editor.inputValue(), marker, "QA note did not persist");
    await editor.fill("");
    await save.click();
    await page.getByText("הפנקס נשמר בחשבון ✓", { exact: true }).waitFor();
    await page.reload({ waitUntil: "domcontentloaded" });
    await editor.waitFor({ timeout: 25000 });
    assert.equal(await editor.inputValue(), "", "QA notes cleanup did not persist");
  }

  await withQaAccount({ ...options, account: admin, exercise: { marker } }, async ({ page, router, origin }) => {
    await role(page, router, origin, "admin");
    report("PASS hosted QA administrator sign-in and control screen");
  });
  await withQaAccount({ ...options, account: member, exercise: { marker, peerId: peer.id, seedConversation: true } }, async session => {
    const { page, router, origin } = session;
    await role(page, router, origin, "user");
    report("PASS hosted QA member sign-in and administrator screen denial");
    report("CHECK hosted QA inbox and designated peer");
    const send = page.getByRole("button", { name: "שלח", exact: true });
    async function loadInbox() {
      const response = page.waitForResponse(response => new URL(response.url()).pathname === "/rest/v1/rpc/dm_inbox"
        && response.status() === 200, { timeout: 25000 }).then(response => response.json(), () => null);
      await page.goto(origin + "/2029/me/messages", { waitUntil: "domcontentloaded" });
      return response;
    }
    let inboxData = await loadInbox();
    assert.ok(inboxData, "QA inbox did not load");
    if (inboxData.length === 0) {
      await router.seedEmptyConversation();
      report("PASS initialized the empty QA conversation");
      inboxData = await loadInbox();
    }
    assert.equal(inboxData?.length, 1, "expected one conversation between QA accounts");
    assert.equal(inboxData[0].counterpart, peer.id, "wrong QA conversation");
    await page.getByRole("button").filter({ hasText: inboxData[0].last_body }).click({ timeout: 25000 });
    await page.getByRole("textbox", { name: "ההודעה שלך" }).fill(marker);
    await send.click();
    await page.getByText(marker, { exact: true }).waitFor({ timeout: 25000 });
    assert.equal(router.evidence.sent, true, "QA message send was not acknowledged");
    report("PASS hosted QA message sent from the member inbox");
  });
  await withQaAccount({ ...options, account: peer, exercise: { marker, peerId: member.id } }, async session => {
    const { page, router, origin } = session;
    await role(page, router, origin, "user");
    const unread = await router.notificationReceipt();
    assert.equal(unread.read, false, "new QA notification was already read");
    const markRead = page.waitForResponse(response => new URL(response.url()).pathname === "/rest/v1/user_notifications"
      && response.request().method() === "PATCH" && response.status() === 200, { timeout: 25000 });
    const marked = markRead.then(() => true, () => false);
    await inbox(session, marker);
    await page.getByText(marker, { exact: true }).waitFor({ timeout: 25000 });
    assert.equal(await marked, true, "opening the QA thread did not mark the notification");
    assert.deepEqual(await router.notificationReceipt(), { id: unread.id, read: true });
    report("PASS hosted QA peer received the message and read the single persisted notification");
  });
  await withQaAccount({ ...options, account: member, exercise: { marker, notes: true } }, async session => {
    report("CHECK hosted QA personal notes storage");
    await notes(session);
    report("PASS hosted QA private notes persisted after reload and were cleared");
  });
}
