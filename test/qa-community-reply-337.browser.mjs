import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { startFixture } from "./helpers/authBrowserFixture.mjs";

const writer = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const reader = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const parent = "11111111-1111-4111-8111-111111111111";
const child = "22222222-2222-4222-8222-222222222222";
const body = "תגובה סינתטית לבדיקת קבלה 337";
const root = { id: parent, parent_id: null, body: "שרשור בדיקה 337", origin: "community_2029",
  author_name: "חבר בדיקה", created_at: "2026-11-04T07:30:00Z", reactions: {} };
const json = body => ({ status: 200, body: JSON.stringify(body) });
const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
function session(id) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return { access_token: `${encode({ alg: "HS256" })}.${encode({ sub: id, exp, role: "authenticated" })}.fixture`,
    refresh_token: "fixture", expires_at: exp, user: { id, email: "fixture@example.invalid", email_confirmed_at: "2026-01-01" } };
}

test("signed-in browser submits one reply, another session reads it from the same thread", { timeout: 90000 }, async () => {
  const artifactRoot = process.env.SOD1820_QA_ARTIFACT_ROOT;
  assert.ok(artifactRoot, "set SOD1820_QA_ARTIFACT_ROOT to the built #1607 checkout");
  const artifact = JSON.parse(await readFile(resolve(artifactRoot, "public-reading-deploy/dist/public-reading-artifact.json"), "utf8"));
  assert.equal(artifact.sourceSha, "17be24b76ba8bb44b7122ac26b05edf8f48da8d3");
  assert.equal(artifact.sourceDirty, false, "the #1607 artifact must be built from a clean checkout");
  const { chromium } = await import("playwright");
  const accounts = [session(writer), session(reader)];
  const writes = [];
  const authenticated = new Set();
  const fixture = await startFixture({ artifactRoot, deploymentCsp: true, hostedQa: req => {
    const account = accounts.find(account => req.authorization === `Bearer ${account.access_token}`);
    const name = req.path.split("/").at(-1);
    const payload = req.body.length ? JSON.parse(req.body.toString("utf8")) : null;
    const reply = writes.length === 1 ? { ...root, id: child, parent_id: parent, body: writes[0].p_body } : null;
    if (req.path === "/auth/v1/user") {
      if (!account) return { status: 401 };
      authenticated.add(account.user.id);
      return json(account.user);
    }
    if (req.path === "/auth/v1/settings") return json({ external: { email: true } });
    if (name === "users") return json({ id: account?.user.id, display_name: "חשבון בדיקה", role: "user", tier: "member" });
    if (name === "community_feed_page" || name === "community_feed_page_v2") {
      return json([{ ...root, reply_count: reply ? 1 : 0, total_count: 1 }]);
    }
    if (name === "community_message_context") return json(payload?.p_id === child && reply ? [root, reply] : [root]);
    if (name === "community_replies_page") return json(reply ? [reply] : []);
    if (name === "rd_is_admin") return json(false);
    if (name === "add_contribution") {
      if (account?.user.id !== writer || payload?.p_parent_id !== parent || !payload?.p_body?.includes(body) || writes.length) return { status: 403 };
      writes.push(payload);
      return json(child);
    }
    return { status: 403 };
  } });
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: fixture.chromiumArgs, env: fixture.browserEnv });
    const open = async (account, focusReply = false) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 950 }, ignoreHTTPSErrors: true });
      await context.addInitScript(session => localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(session)), account);
      const page = await context.newPage();
      const query = new URLSearchParams({ thread: parent });
      if (focusReply) { query.set("reply", child); query.set("path", parent + "," + child); }
      await page.goto(fixture.origin + "/community/chat?" + query);
      return page;
    };
    const main = await open(accounts[0]);
    await main.locator("#message-" + parent).getByRole("button", { name: "השב", exact: true }).click();
    await main.locator("#community-live-draft").fill(body);
    await main.getByRole("button", { name: "פרסום", exact: true }).click();
    await main.getByText("ההודעה פורסמה.", { exact: true }).waitFor();
    assert.equal(writes.length, 1);
    const witness = await open(accounts[1], true);
    await witness.getByText(body, { exact: true }).waitFor();
    assert.equal(writes.length, 1);
    assert.deepEqual(authenticated, new Set([writer, reader]));
  } finally {
    await browser?.close();
    await fixture.close();
  }
});
