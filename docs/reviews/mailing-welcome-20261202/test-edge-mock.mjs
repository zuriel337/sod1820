// test-edge-mock.mjs — isolated behaviour test of the two edge-function sources in this package, with NO network:
//   E1 notify-account-welcome (new)  and  E2 welcome-backfill (live v8 as-read vs proposed).
// Deno and fetch are replaced by in-memory fakes; nothing connects to Supabase, Resend or any other host, and no mail is sent.
// This proves the source's own logic (what it asks the database, what it would send, how it maps provider answers). It does NOT prove PostgREST/Resend semantics.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../..");
const ESBUILD = join(ROOT, "node_modules/.bin/esbuild");
const OUT = mkdtempSync(join(tmpdir(), "edge-mock-"));
let pass = 0;
const check = (cond, name, extra = "") => { if (!cond) { console.log(`FAIL ${name} ${extra}`); process.exit(1); } pass++; console.log(`PASS ${name}`); };
const eq = (a, b, name) => check(JSON.stringify(a) === JSON.stringify(b), name, `(got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);

let seq = 0;
async function load(tsFile, env, fetchImpl) {
  const js = join(OUT, `m${++seq}.mjs`);
  execFileSync(ESBUILD, [join(HERE, tsFile), "--loader:.as-read=ts", "--format=esm", "--target=es2022", `--outfile=${js}`, "--log-level=error"]);
  let handler;
  globalThis.Deno = { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } };
  globalThis.fetch = fetchImpl;
  await import(pathToFileURL(js).href + `?v=${seq}`);
  return handler;
}
const req = (path, key = "K", method = "GET") => new Request(`https://edge.invalid/${path}`, { method, headers: key == null ? {} : { "x-fb-admin-key": key } });
const BASE_ENV = { RESEND_API_KEY: "re_test", FB_ADMIN_KEY: "K", SUPABASE_URL: "https://db.invalid", SUPABASE_SERVICE_ROLE_KEY: "svc", NEWSLETTER_SECRET: "s" };
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });

// ------------------------------------------------------------------------------------------------ E1
console.log("== E1 notify-account-welcome ==");
const SRC1 = readFileSync(join(HERE, "E1-notify-account-welcome.proposed.index.ts"), "utf8");
check(!/email-open|List-Unsubscribe|newsletter_welcome|<img|\{\{OPEN\}\}|\{\{UNSUB\}\}/.test(SRC1.replace(/\/\/.*$/gm, "")), "E1 source has no tracking pixel, no List-Unsubscribe header, no newsletter template (comments excluded)");
check((SRC1.match(/https?:\/\/[^\s"'`)]+/g) || []).filter((u) => !/^https:\/\/(sod1820\.co\.il|api\.resend\.com)/.test(u)).length === 0, "E1 source references no host other than the site and the provider");

function e1World({ claimRows = [], resend = () => J({ id: "msg_1" }), finishOk = true, dry = { would_send_now: 4 } } = {}) {
  const calls = [];
  const f = async (url, init = {}) => {
    const u = String(url); const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url: u, method: init.method || "GET", headers: init.headers || {}, body });
    if (u.endsWith("/rpc/account_welcome_claim_v1")) return J(claimRows);
    if (u.endsWith("/rpc/account_welcome_dry_run_v1")) return J(dry);
    if (u.endsWith("/rpc/account_welcome_finish_v1")) return finishOk ? J({ ok: true }) : new Response("boom", { status: 500 });
    if (u === "https://api.resend.com/emails") return resend(body, init);
    throw new Error("unexpected fetch " + u);
  };
  return { calls, f };
}
const resendCalls = (w) => w.calls.filter((c) => c.url === "https://api.resend.com/emails");
const finishCalls = (w) => w.calls.filter((c) => c.url.endsWith("/rpc/account_welcome_finish_v1")).map((c) => c.body);

{ // auth and configuration
  const w = e1World(); const h = await load("E1-notify-account-welcome.proposed.index.ts", BASE_ENV, w.f);
  eq((await h(req("x", null))).status, 403, "E1 no admin header -> 403");
  eq((await h(req("x", "wrong"))).status, 403, "E1 wrong admin key -> 403");
  eq((await h(new Request("https://edge.invalid/x", { method: "OPTIONS" }))).status, 200, "E1 OPTIONS answers without a key");
  eq(w.calls.length, 0, "E1 refused calls touched neither the database nor the provider");
  const h2 = await load("E1-notify-account-welcome.proposed.index.ts", { ...BASE_ENV, FB_ADMIN_KEY: "" }, w.f);
  eq((await h2(req("x"))).status, 503, "E1 no FB_ADMIN_KEY configured -> 503 (never open)");
  const h3 = await load("E1-notify-account-welcome.proposed.index.ts", { ...BASE_ENV, RESEND_API_KEY: "" }, w.f);
  eq((await h3(req("x"))).status, 503, "E1 no RESEND_API_KEY -> 503 before any claim");
  eq(w.calls.length, 0, "E1 misconfigured run claimed nothing (a claim is never taken that cannot be sent)");
}
{ // dry run
  const w = e1World(); const h = await load("E1-notify-account-welcome.proposed.index.ts", BASE_ENV, w.f);
  const r = await h(req("x?dry=1")); const j = await r.json();
  check(j.ok && j.dry_run && j.would_send_now === 4, "E1 dry=1 returns the database counts");
  eq(w.calls.map((c) => c.url.split("/").pop()), ["account_welcome_dry_run_v1"], "E1 dry=1 calls only the dry-run RPC: no claim, no mail");
}
{ // nothing to send
  const w = e1World(); const h = await load("E1-notify-account-welcome.proposed.index.ts", BASE_ENV, w.f);
  const j = await (await h(req("x"))).json();
  check(j.ok && j.claimed === 0 && j.sent === 0, "E1 empty claim -> nothing sent");
  eq(resendCalls(w).length, 0, "E1 empty claim made no provider call");
}
{ // three claimed accounts: the three newsletter states
  const rows = [
    { o_user_id: "u1", o_email: "one@seed.example.invalid", o_idem_key: "welcome:account:u1", o_attempt: 1, o_newsletter_state: "subscribed" },
    { o_user_id: "u2", o_email: "two@seed.example.invalid", o_idem_key: "welcome:account:u2", o_attempt: 1, o_newsletter_state: "none" },
    { o_user_id: "u3", o_email: "three@seed.example.invalid", o_idem_key: "welcome:account:u3", o_attempt: 2, o_newsletter_state: "unsubscribed" },
  ];
  const w = e1World({ claimRows: rows }); const h = await load("E1-notify-account-welcome.proposed.index.ts", BASE_ENV, w.f);
  const j = await (await h(req("x?max=5"))).json();
  check(j.ok && j.claimed === 3 && j.sent === 3 && j.finish_failed === 0, "E1 three claimed -> three sent, three recorded");
  const sent = resendCalls(w);
  eq(sent.length, 3, "E1 exactly one provider request per claimed row");
  eq(w.calls.find((c) => c.url.endsWith("claim_v1")).body, { p_limit: 5 }, "E1 passes the requested max to the claim");
  sent.forEach((c, i) => {
    const b = c.body, row = rows[i];
    eq(b.to, row.o_email, `E1 mail ${i + 1} goes to the claimed address only (string, not a list)`);
    eq(c.headers["Idempotency-Key"], row.o_idem_key, `E1 mail ${i + 1} carries the account idempotency key`);
    check(!Object.keys(c.headers).some((k) => /list-unsubscribe/i.test(k)) && !("headers" in b), `E1 mail ${i + 1} has no List-Unsubscribe / custom headers`);
    check(!/<img|email-open|pixel|\/unsubscribe|List-Unsubscribe/i.test(b.html), `E1 mail ${i + 1} html has no pixel, no tracking, no unsubscribe link`);
    const hrefs = [...b.html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    eq(hrefs, ["https://sod1820.co.il/2029/me/notifications", "https://sod1820.co.il/privacy"], `E1 mail ${i + 1} html carries exactly the two allowed links`);
    const urls = b.text.match(/https?:\/\/\S+/g);
    eq(urls, ["https://sod1820.co.il/2029/me/notifications", "https://sod1820.co.il/privacy"], `E1 mail ${i + 1} plain text carries exactly the two allowed links`);
    check(!b.html.includes(row.o_email) && !b.text.includes(row.o_email) && !b.html.includes("seed.example"), `E1 mail ${i + 1} body does not contain the recipient address or any personal data`);
    check(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(b.subject + b.html + b.text), `E1 mail ${i + 1} has no emoji`);
    check(b.html.includes('dir="rtl"') && b.html.includes('lang="he"'), `E1 mail ${i + 1} is RTL Hebrew`);
    eq(b.subject, "החשבון שלך באתר סוד 1820 נוצר", `E1 mail ${i + 1} subject`);
  });
  check(sent[0].body.text.includes("רשומה לעדכונים במייל מהאתר, וההודעה הזו לא שינתה זאת") && sent[0].body.html.includes("קישור אישי להסרה"), "E1 subscribed state: states it, says it was not changed, and names the per-mail removal link");
  check(sent[1].body.text.includes("אינה רשומה לעדכונים במייל מהאתר, וההודעה הזו לא רשמה אותה") && !sent[1].body.text.includes("הסרה"), "E1 none state: states it, says the message did not register the address, and does not invite or promote");
  check(sent[2].body.text.includes("בהתאם להסרה קודמת, וההודעה הזו לא שינתה זאת") && !/להירשם|הצטרף/.test(sent[2].body.text), "E1 unsubscribed state: states it and says nothing that invites re-subscription");
  eq(finishCalls(w).map((b) => [b.p_user_id, b.p_outcome, b.p_http, b.p_provider_id]), [["u1", "sent", 200, "msg_1"], ["u2", "sent", 200, "msg_1"], ["u3", "sent", 200, "msg_1"]], "E1 records each outcome once, with the provider message id and no body");
}
{ // provider answers -> outcome mapping
  const one = { o_user_id: "u9", o_email: "nine@seed.example.invalid", o_idem_key: "welcome:account:u9", o_attempt: 1, o_newsletter_state: "none" };
  const cases = [
    [200, "sent"], [201, "sent"], [429, "transient"], [500, "transient"], [503, "transient"], [408, "transient"],
    [422, "permanent"], [400, "permanent"], [404, "permanent"], [401, "release"], [403, "release"],
  ];
  for (const [status, want] of cases) {
    const w = e1World({ claimRows: [one], resend: () => new Response(status < 300 ? JSON.stringify({ id: "m" }) : "no", { status }) });
    const h = await load("E1-notify-account-welcome.proposed.index.ts", BASE_ENV, w.f); await h(req("x"));
    eq(finishCalls(w).map((b) => b.p_outcome), [want], `E1 provider HTTP ${status} -> ${want}`);
  }
  const w = e1World({ claimRows: [one], resend: () => { throw new TypeError("network down"); } });
  const h = await load("E1-notify-account-welcome.proposed.index.ts", BASE_ENV, w.f); await h(req("x"));
  eq(finishCalls(w).map((b) => b.p_outcome), ["transient"], "E1 network error -> transient (never permanent, never retried in the same run)");
  eq(resendCalls(w).length, 1, "E1 a failed send is not retried inside the run (retry belongs to the database state)");
}
{ // provider refuses OUR credentials: stop the run, hand every claimed row back unsent
  const rows = [1, 2, 3].map((n) => ({ o_user_id: `r${n}`, o_email: `r${n}@seed.example.invalid`, o_idem_key: `welcome:account:r${n}`, o_attempt: 1, o_newsletter_state: "none" }));
  const w = e1World({ claimRows: rows, resend: () => new Response("forbidden", { status: 403 }) });
  const h = await load("E1-notify-account-welcome.proposed.index.ts", BASE_ENV, w.f);
  const r = await h(req("x")); const j = await r.json();
  check(r.status === 502 && j.error === "provider_auth" && j.released === 3 && j.sent === 0, "E1 provider auth failure -> 502, all three released, none sent");
  eq(resendCalls(w).length, 1, "E1 after the first refusal no further provider request is made");
  eq(finishCalls(w).map((b) => b.p_outcome), ["release", "release", "release"], "E1 every claimed row is handed back, none is marked permanent");
}
{ // finish recording fails after a successful send
  const one = { o_user_id: "u8", o_email: "eight@seed.example.invalid", o_idem_key: "welcome:account:u8", o_attempt: 1, o_newsletter_state: "none" };
  const w = e1World({ claimRows: [one], finishOk: false });
  const h = await load("E1-notify-account-welcome.proposed.index.ts", BASE_ENV, w.f);
  const j = await (await h(req("x"))).json();
  check(j.sent === 1 && j.finish_failed === 1, "E1 a failed recording is reported, not hidden");
  eq(resendCalls(w).length, 1, "E1 a failed recording does not cause a second send");
}
{ // claim fails
  const f = async (u) => (String(u).endsWith("claim_v1") ? new Response("x", { status: 500 }) : (() => { throw new Error("no other call allowed"); })());
  const h = await load("E1-notify-account-welcome.proposed.index.ts", BASE_ENV, f);
  const r = await h(req("x")); eq(r.status, 502, "E1 claim failure -> 502 and no provider call");
}

// ------------------------------------------------------------------------------------------------ E2
console.log("== E2 welcome-backfill (live v8 as-read vs proposed) ==");
const TEMPLATE = [{ subject: "ברוכים הבאים", html: "<p>welcome {{UNSUB}} {{OPEN}}</p>" }];
function e2World({ ledger = [{ email_norm: "greeted@seed.example.invalid" }], ledgerStatus = 200 } = {}) {
  const calls = [];
  const f = async (url, init = {}) => {
    const u = String(url); calls.push({ url: u, method: init.method || "GET", body: init.body ? JSON.parse(init.body) : null, headers: init.headers || {} });
    if (u.includes("/rest/v1/newsletter_welcome")) return J(TEMPLATE);
    if (u.includes("/rest/v1/email_events") && (init.method || "GET") === "GET") return J([{ email: "OLD@seed.example.invalid" }]);
    if (u.includes("/rest/v1/account_welcome_ledger")) return ledgerStatus === 200 ? J(ledger) : new Response("relation does not exist", { status: ledgerStatus });
    if (u.includes("/rest/v1/subscribers")) return J([{ email: "ok@seed.example.invalid" }, { email: "greeted@seed.example.invalid" }, { email: "old@seed.example.invalid" }, { email: "OK@seed.example.invalid" }, { email: "bad-address" }]);
    if (u === "https://api.resend.com/emails") return J({ id: "m" });
    if (u.includes("/rest/v1/")) return new Response(null, { status: 201 });
    throw new Error("unexpected fetch " + u);
  };
  return { calls, f };
}
{
  const w = e2World(); const h = await load("E2-welcome-backfill.proposed.index.ts", BASE_ENV, w.f);
  const j = await (await h(req("x?mode=send&dry=1"))).json();
  eq([j.would_send, j.sample], [1, ["ok@seed.example.invalid"]], "E2 dry run: only the address that has neither an old welcome nor a join greeting remains (case-insensitive, invalid address dropped)");
  const sub = w.calls.find((c) => c.url.includes("/rest/v1/subscribers")).url;
  check(sub.includes("source=not.ilike.mailpoet*") && sub.includes("source=not.ilike.site-signup*") && sub.includes("email_purposes=cs.%7Bgeneral%7D") && sub.includes("active=eq.true"), "E2 subscriber query keeps its old filters and adds source=not.ilike.site-signup*");
  const led = w.calls.find((c) => c.url.includes("/rest/v1/account_welcome_ledger")).url;
  check(led.includes("status=in.(claimed,sent,retry,unknown)") && led.includes("select=email_norm"), "E2 reads the greeting ledger (claimed, sent, retry, unknown) and only the normalised address");
  eq(w.calls.filter((c) => c.url === "https://api.resend.com/emails").length, 0, "E2 dry run sends nothing");
}
{
  const w = e2World({ ledgerStatus: 404 }); const h = await load("E2-welcome-backfill.proposed.index.ts", BASE_ENV, w.f);
  const r = await h(req("x?mode=send")); const j = await r.json();
  check(r.status === 503 && j.error === "greeting_ledger_read_failed", "E2 ledger unreadable -> 503, fail closed");
  eq(w.calls.filter((c) => c.url === "https://api.resend.com/emails").length, 0, "E2 sends no marketing welcome when the ledger cannot be read");
  eq(w.calls.filter((c) => c.url.includes("/rest/v1/subscribers")).length, 0, "E2 does not even read the subscribers when the guard fails");
}
{
  const w = e2World(); const h = await load("E2-welcome-backfill.proposed.index.ts", BASE_ENV, w.f);
  const j = await (await h(req("x?mode=send"))).json();
  eq([j.recipients, j.sent, j.failed], [1, 1, 0], "E2 real send run: one recipient, one mail");
  const mail = w.calls.find((c) => c.url === "https://api.resend.com/emails").body;
  eq(mail.to, "ok@seed.example.invalid", "E2 the marketing welcome goes only to the remaining address");
  check(mail.headers["List-Unsubscribe"] && mail.html.includes("/unsubscribe?e="), "E2 the marketing welcome keeps its unsubscribe link and header (unchanged)");
}
{ // the live as-read source, same world: shows what the guard changes
  const w = e2World(); const h = await load("evidence/welcome-backfill.index.ts.as-read", BASE_ENV, w.f);
  const j = await (await h(req("x?mode=send&dry=1"))).json();
  eq(j.would_send, 2, "live v8 as-read, same world: the already-greeted address IS a target (that is the gap E2 closes)");
  eq(w.calls.filter((c) => c.url.includes("account_welcome_ledger")).length, 0, "live v8 never reads the ledger");
}
{ // mode=test unchanged between as-read and proposed
  const out = [];
  for (const f of ["evidence/welcome-backfill.index.ts.as-read", "E2-welcome-backfill.proposed.index.ts"]) {
    const w = e2World(); const h = await load(f, BASE_ENV, w.f);
    const j = await (await h(req("x?mode=test&to=T@seed.example.invalid"))).json();
    out.push([j, w.calls.filter((c) => c.url === "https://api.resend.com/emails").map((c) => [c.body.to, c.body.subject, !!c.body.headers])]);
  }
  eq(out[0], out[1], "E2 mode=test behaves identically before and after");
  const bad = [];
  for (const f of ["evidence/welcome-backfill.index.ts.as-read", "E2-welcome-backfill.proposed.index.ts"]) {
    const w = e2World(); const h = await load(f, BASE_ENV, w.f);
    bad.push([(await h(req("x", "nope"))).status, (await h(req("x?mode=zzz"))).status]);
  }
  eq(bad[0], bad[1], "E2 auth and bad-mode answers identical before and after");
}
console.log(`ALL PASS (${pass})`);
