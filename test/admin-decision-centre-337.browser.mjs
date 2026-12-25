// The one centre of messages and approvals (ZURIEL 25.12.2026, 337) in a real Chromium against the BUILT public-reading artifact, with an in-memory administrator and an in-memory server that remembers.
// Read first and decide after; the figure falls only when the server agreed; a refusal leaves everything as it was; "read" can be undone; every kind stands apart; the old queue address leads here.
// Run `node scripts/build-public-reading-production.mjs` first.   node --test --test-concurrency=1 test/admin-decision-centre-337.browser.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startFixture } from "./helpers/authBrowserFixture.mjs";

const require = createRequire(import.meta.url);
let pw; for (const name of ["playwright", "@playwright/test"]) { try { pw = require(name); break; } catch { /* optional tooling */ } }
assert.ok(pw, "the decision centre acceptance requires the pinned browser; never skip.");
const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH, SUPABASE = "https://linswmnnkjxvweumprav.supabase.co";
const id = n => `10000000-0000-4000-8000-00000000000${n}`;
const letters = () => [
  { id: 1, name: "נועה", email: "noa@example.invalid", subject: "שאלה על ההיכל", message: "איפה נמצא חדר האותיות?\n\n[path=/heichal]", read: false, created_at: "2026-12-20T10:00:00Z" },
  { id: 2, name: "דוד", email: "no-reply@sod1820.co.il", subject: "פנייה מ-SOD1820", message: "הצופן לא נפתח בטלפון\n\n[path=/code]", read: false, created_at: "2026-12-21T10:00:00Z" },
  { id: 3, name: "מרים", email: "m@example.invalid", subject: "תודה", message: "תודה רבה", read: true, created_at: "2026-12-01T10:00:00Z" }];
const store = () => ({
  contact_messages: letters(), inbound_emails: Array.from({ length: 70 }, (_, i) => ({ id: 100 + i, from_email: `s${i}@example.invalid`, from_name: `שולח ${i}`, subject: `מכתב ${i}`, body_text: "גוף המכתב", read: false, replied_at: null, received_at: `2026-12-${String(24 - Math.floor(i / 4)).padStart(2, "0")}T0${i % 4}:00:00Z` })),
  feedback: [], els_records: [], posts: [], research_contributions: [],
  waiting: [{ id: id(1), origin: "community_2029", status: "pending", deleted_at: null, thread_hidden_at: null, title: null, image_url: null, gematria_claim: null, target_type: "number", target_id: "358", intent: "תצפית", author_name: "אורי", body: "ראיתי את המספר הזה", created_at: "2026-12-22T10:00:00Z" }],
  hints: [{ id: id(7), number: 5789, description: "רמז על השנה", image_url: null, source_url: null, occurred_at: null, created_at: "2026-12-02T10:00:00Z" }],
  suggestions: [{ id: 41, status: "pending", detector: "capacity_growth_guard", category: "platform", title: "CAPACITY_WARNING", reason: "DB 2447 MB > 1400 MiB", created_at: "2026-12-23T10:00:00Z" }, { id: 42, status: "pending", detector: "capacity_growth_guard", category: "platform", title: "CAPACITY_WARNING", reason: "DB 2440 MB > 1400 MiB", created_at: "2026-12-22T10:00:00Z" }],
});

async function centre({ width, palette, search = "", refuse = [], comments = [] }) {
  const db = store(), calls = [], errors = []; let user; db.waiting.push(...comments);
  const fx = await startFixture({ supabase: async ({ url, method, body }) => {
    const p = url.pathname, rpc = p.startsWith("/rest/v1/rpc/") ? p.split("/").pop() : null, table = !rpc && p.startsWith("/rest/v1/") ? p.split("/").pop() : null, sent = body && String(body).startsWith("{") ? JSON.parse(body) : {};
    if (table === "users") return { body: [{ id: user.id, role: "admin", display_name: "מנהל", username: "admin" }] };
    if (table && table in db) {
      const equal = [...url.searchParams].filter(([, value]) => value.startsWith("eq.")), until = [...url.searchParams].filter(([, value]) => value.startsWith("lte."));
      const all = db[table].filter(row => equal.every(([k, v]) => !(k in row) || String(row[k]) === v.slice(3)) && until.every(([k, v]) => String(row[k]) <= v.slice(4)));
      if (method === "PATCH") { if (refuse.includes(table)) return { status: 403, body: { message: "permission denied" } }; calls.push([table, sent, url.searchParams.get("id") || "all"]); for (const row of all) Object.assign(row, sent); return { status: 204, body: "" }; }
      const [column, way] = (url.searchParams.get("order") || "").split("."); if (column) all.sort((a, b) => (String(a[column]) < String(b[column]) ? -1 : 1) * (way === "desc" ? -1 : 1));
      const from = Number(url.searchParams.get("offset") || 0), page = all.slice(from, from + Number(url.searchParams.get("limit") || 1000));
      return { headers: { "content-range": `${page.length ? `${from}-${from + page.length - 1}` : "*"}/${all.length}` }, body: page };
    }
    if (rpc && refuse.includes(rpc)) return { status: 403, body: { message: "permission denied" } };
    if (rpc === "admin_inbox") return { body: { unread: db.contact_messages.filter(row => !row.read).length, messages: db.contact_messages, subscribers: [], subscriber_count: 0 } };
    if (rpc === "admin_pending_contributions") return { body: db.waiting };
    if (rpc === "admin_pending_hints") return { body: db.hints };
    if (rpc === "admin_suggestions_list") return { body: db.suggestions };
    if (rpc === "admin_command_center") return { body: { counters: { recommendations_pending: 0, zuriel_definitions: 0, hints_pending: db.hints.length }, recommendations: [] } };
    if (rpc === "community_guest_unreviewed" || rpc === "community_admin_reports") return { body: [] };
    if (rpc === "moderate_contribution" && refuse.includes(sent.p_id)) return { status: 403, body: { message: "permission denied" } };
    if (rpc === "moderate_contribution" || rpc === "approve_contribution") { calls.push([rpc, sent]); db.waiting = db.waiting.filter(row => row.id !== sent.p_id); return { body: {} }; }
    if (rpc === "reject_community_hint") { calls.push([rpc, sent]); db.hints = db.hints.filter(row => row.id !== sent.p_id); return { body: { ok: true } }; }
    if (rpc === "admin_suggestion_decide") { calls.push([rpc, sent]); db.suggestions = db.suggestions.filter(row => row.id !== sent.p_id); return { body: {} }; }
    return null;
  } });
  const browser = await pw.chromium.launch({ headless: true, executablePath, args: fx.chromiumArgs, env: fx.browserEnv });
  const close = async () => { await browser.close(); await fx.close(); };
  try {
    user = fx.auth.newUser("admin@example.invalid", true, "fixture-password");
    const session = await (await fx.auth.handle(new Request(`${SUPABASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password: "fixture-password" }) }))).json();
    const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "he-IL", viewport: { width, height: width < 700 ? 844 : 900 }, isMobile: width < 700, hasTouch: width < 700 });
    await context.addInitScript(([s, v]) => { if (window !== top) return; localStorage.setItem("sb-linswmnnkjxvweumprav-auth-token", JSON.stringify(s)); localStorage.setItem("sod2029:theme-preset", v); localStorage.setItem("sod2029:theme-preset-seeded", "1"); }, [session, palette]);
    const page = await context.newPage(); page.on("pageerror", e => errors.push(e.message));
    await page.goto(`${fx.origin}/admin${search || "?gate=inbox"}`, { waitUntil: "domcontentloaded" });
    await page.locator("[data-admin-inbox]").waitFor({ timeout: 30000 });
    const figure = type => page.locator(`[data-decision-type="${type}"] b`).innerText();
    const becomes = (type, value) => page.waitForFunction(([t, v]) => document.querySelector(`[data-decision-type="${t}"] b`)?.textContent === v, [type, String(value)], { timeout: 15000 });
    return { page, calls, errors, close, figure, becomes };
  } catch (e) { await close(); throw e; }
}

for (const [width, palette] of [[390, "dark"], [1440, "parchment"]]) test(`read, decide, and the figures follow at ${width}`, { timeout: 120000 }, async () => {
  const { page, calls, errors, close, figure, becomes } = await centre({ width, palette });
  try {
    await becomes("all", 5);
    assert.deepEqual(await Promise.all(["faults", "messages", "contributions", "hints", "ciphers", "recommendations", "mail"].map(figure)), ["1", "1", "1", "1", "0", "1", "70"], "every kind apart, and all seventy letters are counted");
    assert.equal(await page.locator("[data-decide]").count(), 0, "nothing can be decided before it is opened");
    assert.doesNotMatch(await page.locator("[data-admin-inbox]").innerText(), /_law|capacity_growth|CAPACITY_|MiB/, "no technical name on the main screen");
    const message = page.locator('[data-admin-message="1"]'); await message.locator(".adm29-item-head").click();
    const text = await message.innerText(); for (const word of ["נועה", "איפה נמצא חדר האותיות?", "ההיכל"]) assert.ok(text.includes(word), word); assert.doesNotMatch(text, /\[path=/);
    assert.equal(await message.locator("[data-decision-place]").getAttribute("href"), "/heichal");
    for (const b of await page.locator("[data-admin-center] button:visible, [data-admin-inbox] summary:visible").all()) { const r = await b.boundingBox(); if (r) assert.ok(r.height >= 43.5 && r.width >= 43.5, `a 44px target: ${(await b.innerText()).slice(0, 30)} ${JSON.stringify(r)}`); }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no sideways scroll");

    await message.locator('[data-decide="read"]').click(); await becomes("all", 4); await becomes("messages", 0); assert.equal(await message.count(), 0);
    await page.locator("[data-admin-notice] button").click(); await becomes("all", 5); await becomes("messages", 1);   // "read" by mistake is taken back
    const place = page.locator(`[data-place-approval="${id(1)}"]`);
    const open = async row => { if (await row.locator(".adm29-item-head").getAttribute("aria-expanded") !== "true") await row.locator(".adm29-item-head").click(); };
    await open(place); await place.locator('[data-decide="approve"]').click(); await becomes("contributions", 0); await becomes("all", 4);
    const hint = page.locator('[data-type="hints"]'); await open(hint); assert.equal(await hint.locator('[data-decide="approve"]').count(), 0); await hint.locator('[data-decide="reject"]').click(); await becomes("hints", 0); await becomes("all", 3);
    const system = page.locator('[data-type="recommendations"]'); await open(system); await system.locator('[data-decide="later"]').click(); await becomes("recommendations", 0); await becomes("all", 2);
    assert.deepEqual(calls, [["contact_messages", { read: true }, "eq.1"], ["contact_messages", { read: false }, "eq.1"], ["approve_contribution", { p_id: id(1), p_canonical: false, p_project: false }], ["reject_community_hint", { p_id: id(7), p_note: null }],
      ["admin_suggestion_decide", { p_id: 41, p_status: "later", p_note: null }], ["admin_suggestion_decide", { p_id: 42, p_status: "later", p_note: null }]]);
    const badge = page.locator('[data-admin-family-chip="inbox"] b'); await page.waitForFunction(() => document.querySelector('[data-admin-family-chip="inbox"] b')?.textContent === "2", null, { timeout: 15000 }); assert.equal(await badge.innerText(), "2", "the navigation says the same number");
    assert.deepEqual(errors, []);
  } finally { await close(); }
});

test("a refusal of the server changes nothing on the screen, and says so", { timeout: 90000 }, async () => {
  const { page, close, becomes, figure } = await centre({ width: 390, palette: "light", refuse: ["approve_contribution"] });
  try {
    await becomes("contributions", 1); const place = page.locator(`[data-place-approval="${id(1)}"]`); await place.locator(".adm29-item-head").click(); await place.locator('[data-decide="approve"]').click();
    await page.locator('[data-admin-notice][role="alert"]').waitFor({ timeout: 15000 }); assert.match(await page.locator("[data-admin-notice]").innerText(), /לא נשמר/); assert.equal(await figure("contributions"), "1"); assert.equal(await place.count(), 1);
  } finally { await close(); }
});

test("a source that could not be read is a dash, with its name and another try", { timeout: 90000 }, async () => {
  const { page, close, becomes, figure } = await centre({ width: 390, palette: "dark", refuse: ["admin_pending_hints"] });
  try { await becomes("hints", "—"); assert.equal(await figure("all"), "—"); const note = page.locator("[data-admin-read-failed]"); assert.match(await note.innerText(), /הרמזים/); assert.equal(await figure("messages"), "1"); } finally { await close(); }
});

test("one kind by its address, the letters in pages and marked in two steps, and the old queue leads here", { timeout: 120000 }, async () => {
  const { page, calls, close, becomes } = await centre({ width: 390, palette: "light", search: "?gate=inbox&type=mail" });
  try {
    await page.waitForFunction(() => document.querySelectorAll('[data-type="mail"]').length === 30, null, { timeout: 20000 }); assert.match(await page.locator('[data-admin-box="mail"]').innerText(), /70 לא נקראו, מתוך 70/);
    const all = page.locator('[data-admin-mail-all="true"]'); await all.click(); assert.deepEqual(calls, [], "the first press only asks"); assert.match(await all.innerText(), /70/); await all.click(); await becomes("mail", 0);
    await page.locator('[data-decision-type="messages"]').click(); await page.waitForURL(/type=messages/); assert.match(await page.locator('[data-admin-box="messages"]').innerText(), /2 לא נקראו, מתוך 3/);
    const read = page.locator('[data-admin-with-read="true"]'), letters = page.locator('[data-type="messages"]'), before = await letters.count();
    await read.click(); await page.waitForFunction(n => document.querySelectorAll('[data-type="messages"]').length > n, before, { timeout: 15000 }); assert.equal(await read.getAttribute("aria-pressed"), "true", "what was read is one press away");
    await page.goto(new URL("/admin?tool=queue", page.url()).href, { waitUntil: "domcontentloaded" }); await page.waitForURL(/gate=inbox/, { timeout: 30000 }); await page.locator("[data-admin-inbox]").waitFor({ timeout: 30000 });
  } finally { await close(); }
});

const comment = (n, body, over = {}) => ({ id: id(n), origin: "community_2029", status: "pending", deleted_at: null, thread_hidden_at: null, title: null, image_url: null, gematria_claim: null, target_type: "number", target_id: "358", intent: "תגובה", author_name: `כותב ${n}`, body, created_at: `2026-12-2${n - 2}T10:00:00Z`, ...over });
for (const [width, palette] of [[390, "light"], [1440, "dark"]]) test(`comments: read in the list, one press each, and the rest together in two, at ${width}`, { timeout: 120000 }, async () => {
  const long = "מילים ארוכות ".repeat(40), { page, calls, errors, close, figure, becomes } = await centre({ width, palette, search: "?gate=inbox&type=comments", comments: [comment(2, "תגובה ראשונה"), comment(3, "תגובה פוגעת"), comment(4, "תגובה שלישית"), comment(5, long)] });
  try {
    await becomes("comments", 4); assert.equal(await figure("contributions"), "1", "research stays apart");
    const row = n => page.locator(`[data-place-approval="${id(n)}"]`); assert.equal(await row(1).count(), 0, "a research contribution is not in this list");
    assert.equal(await row(5).locator("[data-decide]").count(), 0, "a long comment is opened before it is decided"); assert.match(await row(2).innerText(), /תגובה ראשונה/);
    for (const b of await page.locator(".adm29-quick button, .adm29-all button, .adm29-type").all()) { const r = await b.boundingBox(); assert.ok(r.height >= 43.5 && r.width >= 43.5, JSON.stringify(r)); }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no sideways scroll");
    if (process.env.ADMIN_SHOTS) await page.screenshot({ path: `${process.env.ADMIN_SHOTS}/comments-${width}.png` });
    await row(3).locator('[data-decide="hide"]').click(); await becomes("comments", 3);
    const all = page.locator("[data-admin-comments-all]"); await all.click(); assert.equal(calls.length, 1, "the first press only asks"); assert.match(await all.innerText(), /כן, לפרסם 3 תגובות/); await all.click(); await becomes("comments", 0);
    assert.deepEqual(calls, [["moderate_contribution", { p_id: id(3), p_status: "hidden" }], ...[2, 4, 5].map(n => ["moderate_contribution", { p_id: id(n), p_status: "approved" }])], "published where they were written, never linked to the tree");
    assert.equal(await figure("contributions"), "1"); assert.deepEqual(errors, []);
  } finally { await close(); }
});

test("a refusal in the middle: what was saved leaves the list, and the rest stays", { timeout: 90000 }, async () => {
  const { page, close, becomes } = await centre({ width: 390, palette: "dark", search: "?gate=inbox&type=comments", refuse: [id(3)], comments: [comment(2, "א"), comment(3, "ב"), comment(4, "ג")] });
  try { await becomes("comments", 3); const all = page.locator("[data-admin-comments-all]"); await all.click(); await all.click(); await becomes("comments", 2); assert.match(await page.locator('[data-admin-notice][role="alert"]').innerText(), /פורסמו 1 מתוך 3/); } finally { await close(); }
});
