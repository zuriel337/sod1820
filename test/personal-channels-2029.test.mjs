// PA1/PA2 (ZURIEL 2.12.2026): the member's channels — explicit, revocable consent over the existing preference; evidence in three separate tiers.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
// Vite supplies import.meta.env in the browser; the existing marketing dependency gets its empty test equivalent (as in follow-center-data-2029.test.mjs).
registerHooks({ load(url, context, nextLoad) {
  const result = nextLoad(url, context);
  return /\/lib\/(marketing|push)\.js$/.test(url) ? { ...result, source: result.source.toString().replaceAll("import.meta.env", "({})") } : result;
} });
const { buildChannelPanel, capabilityMissing, readConsentState, setChannelConsent, readDeliverySample, recordedSends, CHANNEL_KEYS, CONSENT_RPC } = await import("../src/lib/userCenter/channelConsent2029.js");

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const USER = "22222222-2222-4222-8222-222222222222";
const session = id => ({ auth: { getSession: async () => ({ data: { session: { user: { id } } }, error: null }) } });
const rpcClient = (reply, sessionId = USER) => ({ ...session(sessionId), calls: [], async rpc(name, args) { this.calls.push({ name, args }); return typeof reply === "function" ? reply(name, args) : reply; } });
const serverReady = (over = {}) => ({ state: "ready", pushSubscriptions: 0, whatsappLinked: false,
  channels: { email: { preferred: false, consentAction: null, consentAt: null, sent30d: 0 }, push: { preferred: false, consentAction: null, consentAt: null, sent30d: 0 },
    whatsapp: { preferred: false, consentAction: null, consentAt: null, sent30d: 0 }, ...over } });
const row = (panel, key) => panel.rows.find(r => r.key === key);

test("a missing server capability is 'not available', in all three ways the server can say it", () => {
  assert.equal(capabilityMissing({ error: { code: "PGRST202", message: "Could not find the function" }, status: 404 }), true);
  assert.equal(capabilityMissing({ error: { message: "personal_operation_denied" }, status: 403 }), true, "the narrow public transport does not allow it yet");
  assert.equal(capabilityMissing({ error: { code: "42501" } }), true);
  assert.equal(capabilityMissing({ error: { code: "XX000", message: "boom" }, status: 500 }), false, "a real failure is a failure, not 'not here yet'");
});

test("readConsentState: unavailable when the function is not deployed, failed on a bad shape, ready only with the full contract", async () => {
  assert.deepEqual(await readConsentState(USER, { client: rpcClient({ error: { code: "PGRST202" }, status: 404 }) }), { state: "unavailable", reason: "server_not_ready" });
  assert.equal((await readConsentState(USER, { client: rpcClient({ data: { channels: { email: {} } } }) })).state, "failed");
  assert.equal((await readConsentState(USER, { client: rpcClient({ error: { code: "XX000", message: "boom" }, status: 500 }) })).state, "failed");
  const ok = await readConsentState(USER, { client: rpcClient({ data: { channels: {
    email: { preferred: true, consent_last: { action: "grant", at: "2026-12-02T10:00:00Z" }, sent_30d: 3 }, push: { preferred: false, consent_last: null, sent_30d: 0 },
    whatsapp: { preferred: false, consent_last: { action: "revoke", at: "2026-12-01T10:00:00Z" }, sent_30d: 1 } }, push: { subscriptions: 1 }, whatsapp: { linked: true } } }) });
  assert.equal(ok.state, "ready");
  assert.deepEqual(ok.channels.email, { preferred: true, consentAction: "grant", consentAt: "2026-12-02T10:00:00Z", sent30d: 3 });
  assert.equal(ok.whatsappLinked, true);
  assert.equal(JSON.stringify(ok).includes("@"), false, "no email address, phone or endpoint ever crosses this adapter");
  assert.equal((await readConsentState(USER, { client: rpcClient({ data: {} }, "33333333-3333-4333-8333-333333333333") })).state, "unavailable", "another account's session never reads this member's state");
});

test("setChannelConsent: only the server's acknowledgement of exactly this change counts; every other answer is 'not confirmed'", async () => {
  const good = rpcClient({ data: { ok: true, channel: "email", on: true, at: "2026-12-02T10:00:00Z" } });
  assert.deepEqual(await setChannelConsent(USER, "email", true, { client: good }), { ok: true, channel: "email", on: true, at: "2026-12-02T10:00:00Z" });
  assert.deepEqual(good.calls, [{ name: CONSENT_RPC.set, args: { p_channel: "email", p_on: true, p_source: "personal-area" } }]);
  assert.equal((await setChannelConsent(USER, "email", true, { client: rpcClient({ data: { ok: true, channel: "email", on: false } }) })).ok, false, "a different change is not a confirmation");
  assert.equal((await setChannelConsent(USER, "push", true, { client: rpcClient({ data: { ok: true, channel: "email", on: true } }) })).ok, false);
  assert.deepEqual(await setChannelConsent(USER, "whatsapp", true, { client: rpcClient({ data: { ok: false, reason: "whatsapp_not_linked" } }) }), { ok: false, reason: "whatsapp_not_linked" });
  assert.deepEqual(await setChannelConsent(USER, "email", true, { client: rpcClient({ error: { code: "PGRST202" }, status: 404 }) }), { ok: false, reason: "server_not_ready" });
  assert.deepEqual(await setChannelConsent(USER, "sms", true, { client: good }), { ok: false, reason: "invalid" });
  assert.deepEqual(await setChannelConsent(USER, "email", "yes", { client: good }), { ok: false, reason: "invalid" });
  assert.equal((await setChannelConsent(USER, "email", false, { client: rpcClient({ data: { ok: true, channel: "email", on: false, at: null } }) })).ok, true, "revoking is a plain acknowledged change");
});

test("readDeliverySample reads only the member's own two columns and counts recorded sends per channel", async () => {
  const calls = [];
  const builder = { select(cols) { calls.push(["select", cols]); return this; }, eq(c, v) { calls.push(["eq", c, v]); return this; }, order(c, o) { calls.push(["order", c, o]); return this; },
    limit(n) { calls.push(["limit", n]); return Promise.resolve({ data: [{ channels_sent: ["in_app", "email"] }, { channels_sent: ["in_app"] }, { channels_sent: null }], error: null }); } };
  const client = { ...session(USER), from: table => { calls.push(["from", table]); return builder; } };
  const sample = await readDeliverySample(USER, { client });
  assert.equal(sample.state, "ready"); assert.equal(sample.size, 3);
  assert.deepEqual(calls.slice(0, 2), [["from", "user_notifications"], ["select", "channels_sent,created_at"]]);
  assert.deepEqual(calls.find(c => c[0] === "eq"), ["eq", "user_id", USER]);
  assert.equal(recordedSends(sample, "email"), 1); assert.equal(recordedSends(sample, "whatsapp"), 0);
  assert.equal(recordedSends({ state: "failed" }, "email"), null, "an unread sample is 'not checked', never zero");
});

test("panel, server not ready: the saved preference is shown as a preference, nothing can be switched, and a send is never called delivery", () => {
  const sample = { state: "ready", size: 100, rows: [...Array(7)].map(() => ({ sent: ["in_app", "email"] })) };
  const panel = buildChannelPanel({ prefsChannels: [], server: { state: "unavailable" }, sample, wa: { state: "measured_empty" }, device: { supported: true, configured: false }, unread: 4 });
  assert.deepEqual(panel.rows.map(r => r.key), ["in_app", "email", "push", "whatsapp"]);
  for (const r of panel.rows) assert.equal(r.action.kind, "none", `${r.key}: no switch before the server can record consent`);
  const email = row(panel, "email");
  assert.match(email.evidence, /תועדו 7 שליחות מתוך 100 העדכונים האחרונים/);
  assert.match(email.evidence, /לא אישור שהגיעה/);
  assert.match(email.evidence, /בלי בחירה שלך/, "sends that happened without the member's choice are stated, not hidden");
  assert.equal(email.status, "unavailable");
  const text = JSON.stringify(panel);
  assert.doesNotMatch(text, /נמסר|הגיעה בהצלחה|אושרה המסירה/, "no delivery claim exists anywhere in the panel");
  assert.match(panel.note, /«נשלח» אינו «הגיע»/);
  assert.match(row(panel, "in_app").evidence, /4 לא נקראו/);
});

test("panel, an unread sample is 'not checked'; an unknown preference is 'not checked', not 'off'", () => {
  const p1 = buildChannelPanel({ prefsChannels: ["email"], server: { state: "unavailable" }, sample: { state: "failed" } });
  assert.match(row(p1, "email").evidence, /לא נקרא כרגע \(לא אומר שלא נשלח דבר\)/);
  const p2 = buildChannelPanel({ prefsChannels: null, server: { state: "failed" }, sample: { state: "failed" } });
  assert.equal(row(p2, "email").status, "unknown");
  assert.equal(row(p2, "email").action.kind, "none");
});

test("panel, server ready: consent is two steps (start, then an explicit confirmation with the consent text), cancel is always offered, revoke is one tap", () => {
  const base = { prefsChannels: [], server: serverReady(), sample: { state: "ready", size: 0, rows: [] }, wa: { state: "linked" }, device: { supported: true, configured: true, subscribed: false } };
  const idle = buildChannelPanel(base);
  assert.equal(row(idle, "email").action.kind, "start");
  assert.equal(row(idle, "email").consentText, null, "no consent is implied before the member asks");
  const asking = buildChannelPanel({ ...base, confirming: "email" });
  assert.equal(row(asking, "email").action.kind, "confirm");
  assert.match(row(asking, "email").consentText, /אפשר לבטל בכל רגע/);
  assert.equal(row(asking, "email").action.cancelLabel, "לא עכשיו");
  const busy = buildChannelPanel({ ...base, confirming: "email", pending: { email: "granting" } });
  assert.equal(row(busy, "email").action.disabled, true, "no double submit");
  const on = buildChannelPanel({ ...base, prefsChannels: ["email"], server: serverReady({ email: { preferred: true, consentAction: "grant", consentAt: "2026-12-02T10:00:00Z", sent30d: 2 } }) });
  assert.equal(row(on, "email").status, "on");
  assert.equal(row(on, "email").action.kind, "revoke");
  assert.match(row(on, "email").line, /הסכמה נשמרה ב־/);
  assert.match(row(on, "email").evidence, /ב־30 הימים האחרונים/);
  const failed = buildChannelPanel({ ...base, pending: { email: "failed" } });
  assert.match(row(failed, "email").error, /המצב נשאר כמו שהיה/);
});

test("panel: WhatsApp needs a verified number first; browser push needs a configured, supporting browser", () => {
  const base = { prefsChannels: [], server: serverReady(), sample: { state: "ready", size: 0, rows: [] } };
  const unlinked = buildChannelPanel({ ...base, wa: { state: "measured_empty" }, device: { supported: true, configured: true } });
  assert.equal(row(unlinked, "whatsapp").status, "needs"); assert.equal(row(unlinked, "whatsapp").action.kind, "none");
  const linked = buildChannelPanel({ ...base, server: { ...serverReady(), whatsappLinked: true }, wa: { state: "linked" }, device: { supported: true, configured: true } });
  assert.equal(row(linked, "whatsapp").action.kind, "start");
  const noPush = buildChannelPanel({ ...base, wa: { state: "linked" }, device: { supported: true, configured: false } });
  assert.equal(row(noPush, "push").status, "needs"); assert.equal(row(noPush, "push").action.kind, "none");
  const noSupport = buildChannelPanel({ ...base, wa: { state: "linked" }, device: { supported: false, configured: false } });
  assert.match(row(noSupport, "push").line, /לא תומך/);
});

test("panel: a guest sees nothing switchable", () => {
  const p = buildChannelPanel({ principal: "guest" });
  for (const r of p.rows) assert.equal(r.action.kind, "none");
});

test("PA1: the texts no longer claim what does not happen; PA2/D-P4 wiring", () => {
  assert.doesNotMatch(read("src/components/WatchButton.jsx"), /ההתראות המיידיות הופעלו/, "registering a device does not turn notifications on");
  assert.match(read("src/components/WatchButton.jsx"), /עוד לא נשלחות התראות/);
  const watch = read("src/components/followCenter2029/WatchControl2029.jsx");
  assert.match(watch, /רישום המכשיר הזה/); assert.doesNotMatch(watch, /הפעלת התראות בדפדפן/);
  const view = read("src/components/followCenter2029/FollowCenter2029.jsx");
  assert.doesNotMatch(view, /יופיעו כאן כשתהליך ההסכמה והמשלוח שלהם יהיה קיים/, "the stale 'when it exists' promise is gone");
  assert.doesNotMatch(view, /fc-btn/, "the follow center uses the Royal button family only");
  assert.match(view, /r29-btn is-primary fc-chan-act/);
  const controller = read("src/components/followCenter2029/FollowCenterController2029.jsx");
  assert.match(controller, /consentLock/, "one consent change at a time");
  assert.match(controller, /setConsentAttempt\(value => value \+ 1\)/, "the screen reads the state back and does not trust its own click");
  assert.match(controller, /io\.pushEnable\(\{ userId, topics: \[\] \}\)[\s\S]*io\.setConsent\(userId, channel, on\)/, "push: the device subscribes first, the consent is recorded after");
  // D-P4: the sign-up strip and the WhatsApp-group join icon are not rendered inside the personal area.
  const footer = read("src/components/experience2029/Footer2029.jsx");
  const re = footer.match(/const inPersonalArea = (\/.+\/)\.test\(pathname\);/);
  assert.ok(re, "the personal-area test exists");
  const inArea = new RegExp(re[1].slice(1, -1));
  assert.equal(inArea.test("/2029/me/notifications"), true); assert.equal(inArea.test("/2029/me"), true);
  assert.equal(inArea.test("/2029/mentor"), false); assert.equal(inArea.test("/2029"), false); assert.equal(inArea.test("/post/x"), false);
  assert.match(footer, /inPersonalArea \? null : \(\s*<section className="f29-updates"/);
  assert.match(footer, /item\.tracking === "whatsapp-join"/);
  // Speed: the new modules live in the lazy personal area, never in the shell.
  for (const shell of ["src/App2029.jsx", "src/components/experience2029/SystemFrame2029.jsx", "src/components/experience2029/Sod2029Shell.jsx"]) assert.doesNotMatch(read(shell), /channelConsent2029/);
  assert.deepEqual([...CHANNEL_KEYS], ["email", "push", "whatsapp"]);
});

// The narrow public transport: the two consent functions pass only with their exact contracts.
const { readingPersonalResponse } = await import("../public-reading-deploy/personal-request.js");
const API = "https://linswmnnkjxvweumprav.supabase.co";
const A = "00000000-0000-4000-8000-000000000001", B = "00000000-0000-4000-8000-000000000002";
const jwt = uid => "e30." + Buffer.from(JSON.stringify({ sub: uid, role: "authenticated" })).toString("base64url") + ".signature";
async function transport(path, body) {
  const calls = [];
  const fetchImpl = async (input, init) => { const req = input instanceof Request ? input : new Request(input, init); calls.push(req.url);
    return req.url === API + "/auth/v1/user" ? new Response(JSON.stringify({ id: A }), { headers: { "Content-Type": "application/json" } }) : new Response("{}", { headers: { "Content-Type": "application/json" } }); };
  const verify = async ({ token, apiKey, signal, fetchImpl: f }) => { const r = await f(API + "/auth/v1/user", { headers: { Authorization: "Bearer " + token, apikey: apiKey }, signal }); return r.ok ? (await r.json()).id : null; };
  const req = new Request(API + path, { method: "POST", headers: { Authorization: "Bearer " + jwt(A), apikey: "public", "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const res = await readingPersonalResponse(req, { apiKey: "public", clientOrigin: "https://review.example", fetchImpl, verify });
  return { status: res.status, upstream: calls.filter(u => u !== API + "/auth/v1/user").length };
}
test("transport: the consent functions pass with their exact contracts and nothing else", async () => {
  for (const channel of ["email", "push", "whatsapp"]) for (const on of [true, false])
    assert.deepEqual(await transport("/rest/v1/rpc/notification_channel_set_v1", { p_channel: channel, p_on: on, p_source: "personal-area" }), { status: 200, upstream: 1 });
  assert.deepEqual(await transport("/rest/v1/rpc/notification_channel_state_v1", {}), { status: 200, upstream: 1 });
  for (const body of [{ p_channel: "sms", p_on: true, p_source: "personal-area" }, { p_channel: "email", p_on: "yes", p_source: "personal-area" }, { p_channel: "email", p_on: true, p_source: "admin" },
    { p_channel: "email", p_on: true, p_source: "personal-area", p_user: B }, { p_channel: "email", p_on: true }, { p_user_id: B, p_channel: "email", p_on: true, p_source: "personal-area" }])
    assert.deepEqual(await transport("/rest/v1/rpc/notification_channel_set_v1", body), { status: 403, upstream: 0 }, JSON.stringify(body));
  assert.deepEqual(await transport("/rest/v1/rpc/notification_channel_state_v1", { user_id: B }), { status: 403, upstream: 0 }, "the state read names no account");
});
