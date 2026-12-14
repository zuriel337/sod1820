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
const { buildChannelPanel, capabilityMissing, readConsentState, readSendingTruth, setChannelConsent, readDeliverySample, recordedSends, CHANNEL_KEYS, CONSENT_RPC } = await import("../src/lib/userCenter/channelConsent2029.js");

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

// What the server would send now (C2 v2 notification_channel_sending_v1), as the adapter hands it to the panel.
const sendingReady = (over = {}) => ({ state: "ready",
  email: { allowed: false, explicitConsent: false, continuity: null, basis: null, since: null, ...(over.email || {}) },
  whatsapp: { allowed: false, explicitConsent: false, linked: false, ...(over.whatsapp || {}) },
  push: { allowed: false, deliveryPath: false, reason: "no_member_event_sender", ...(over.push || {}) } });
const EMPTY = { state: "ready", size: 0, rows: [] };

test("readSendingTruth: unavailable when the function is not deployed or not allowed, failed on a bad shape, ready only with the full contract; no address or number crosses", async () => {
  assert.equal(CONSENT_RPC.sending, "notification_channel_sending_v1");
  assert.deepEqual(await readSendingTruth(USER, { client: rpcClient({ error: { code: "PGRST202" }, status: 404 }) }), { state: "unavailable", reason: "server_not_ready" });
  assert.equal((await readSendingTruth(USER, { client: rpcClient({ data: { ok: true, contract: "other" } }) })).state, "failed");
  assert.equal((await readSendingTruth(USER, { client: rpcClient({ data: { ok: true, contract: "notification_channel_sending_v1", email: { allowed: "yes" } } }) })).state, "failed");
  const client = rpcClient({ data: { ok: true, contract: "notification_channel_sending_v1",
    email: { allowed: true, explicit_consent: false, continuity: "service_continuity", basis: "service_continuity", since: "2026-12-03T08:00:00Z" },
    whatsapp: { allowed: false, explicit_consent: false, linked: true }, push: { allowed: false, delivery_path: false, reason: "no_member_event_sender" } } });
  const ok = await readSendingTruth(USER, { client });
  assert.deepEqual(client.calls, [{ name: "notification_channel_sending_v1", args: undefined }], "no argument: the server reads the caller from the session");
  assert.deepEqual(ok, { state: "ready", email: { allowed: true, explicitConsent: false, continuity: "service_continuity", basis: "service_continuity", since: "2026-12-03T08:00:00Z" },
    whatsapp: { allowed: false, explicitConsent: false, linked: true }, push: { allowed: false, deliveryPath: false, reason: "no_member_event_sender" } });
  assert.equal((await readSendingTruth(USER, { client: rpcClient({ data: { ok: true, contract: "notification_channel_sending_v1",
    email: { allowed: true, explicit_consent: true, basis: "made_up" }, whatsapp: { allowed: false, linked: false }, push: { allowed: true, delivery_path: false } } }) })).email.basis, null, "an unknown basis is not trusted");
  const p = await readSendingTruth(USER, { client: rpcClient({ data: { ok: true, contract: "notification_channel_sending_v1", email: { allowed: false, explicit_consent: false },
    whatsapp: { allowed: false, linked: false }, push: { allowed: true, delivery_path: false } } }) });
  assert.equal(p.push.allowed, false, "push is allowed only when the server also says there is a delivery path");
  assert.equal((await readSendingTruth(USER, { client: rpcClient({ data: {} }, "33333333-3333-4333-8333-333333333333") })).state, "unavailable");
});

test("panel, email follows the server: consent or continuity keeps it on (three bases), a saved preference alone needs confirmation, a paused one says why", () => {
  const base = { prefsChannels: ["email"], sample: EMPTY, wa: { state: "measured_empty" }, device: { supported: true, configured: true } };
  const documented = (email, serverEmail = { preferred: true, consentAction: "grant", consentAt: "2026-12-02T10:00:00Z", sent30d: 2 }) =>
    buildChannelPanel({ ...base, server: serverReady({ email: serverEmail }), sending: sendingReady({ email }) });
  const transitional = row(documented({ allowed: true, explicitConsent: false, continuity: "service_continuity", basis: "service_continuity", since: "2026-12-03T08:00:00Z" }, { preferred: false, consentAction: "grant", consentAt: "2026-12-03T08:00:00Z", sent30d: 5 }), "email");
  assert.equal(transitional.status, "on"); assert.equal(transitional.action.kind, "revoke");
  assert.match(transitional.line, /כמו עד היום/); assert.match(transitional.line, /לא הסכמה חדשה/, "continuity is never worded as a consent the member gave"); assert.match(transitional.line, /אפשר לבטל בכל רגע/);
  assert.doesNotMatch(transitional.line, /אישור נוסף נדרש|אשר כדי/, "a served member is not asked to approve again");
  const legacy = row(documented({ allowed: true, explicitConsent: false, continuity: "member_saved_choice", basis: "member_saved_choice", since: "2026-11-01T08:00:00Z" }), "email");
  assert.equal(legacy.status, "on"); assert.match(legacy.line, /בחרת בעבר/);
  const explicit = row(documented({ allowed: true, explicitConsent: true, basis: "explicit", since: "2026-12-02T10:00:00Z" }), "email");
  assert.match(explicit.line, /הסכמה נשמרה ב־/);
  const paused = row(documented({ allowed: false, explicitConsent: true, basis: null, since: null }), "email");
  assert.equal(paused.status, "paused"); assert.match(paused.line, /כרגע לא נשלח מייל/); assert.equal(paused.action.kind, "revoke");
  const needs = row(buildChannelPanel({ ...base, server: serverReady({ email: { preferred: true, consentAction: null, consentAt: null, sent30d: 0 } }), sending: sendingReady() }), "email");
  assert.equal(needs.status, "confirm", "an old saved preference is NOT shown as 'on': the server will not send");
  assert.match(needs.line, /לא ישלח מייל בלי הסכמה מתועדת/); assert.equal(needs.action.kind, "start");
  const asking = row(buildChannelPanel({ ...base, confirming: "email", server: serverReady({ email: { preferred: true, consentAction: null, consentAt: null, sent30d: 0 } }), sending: sendingReady() }), "email");
  assert.equal(asking.action.kind, "confirm"); assert.match(asking.consentText, /אפשר לבטל בכל רגע/);
  const off = row(buildChannelPanel({ ...base, prefsChannels: [], server: serverReady(), sending: sendingReady() }), "email");
  assert.equal(off.status, "off"); assert.match(off.line, /שום דבר לא נשלח בלי הסכמתך/); assert.equal(off.action.kind, "start");
});

test("panel, email without the server's answer says 'not checked' and never promises that nothing is sent", () => {
  for (const sending of [{ state: "unavailable" }, { state: "failed" }, { state: "loading" }]) {
    const off = row(buildChannelPanel({ prefsChannels: [], server: serverReady(), sending, sample: EMPTY, wa: { state: "linked" } }), "email");
    assert.match(off.line, /לא נבדק כרגע/); assert.doesNotMatch(off.line, /שום דבר לא נשלח/);
    const on = row(buildChannelPanel({ prefsChannels: ["email"], server: serverReady({ email: { preferred: true, consentAction: "grant", consentAt: "2026-12-02T10:00:00Z", sent30d: 0 } }), sending, sample: EMPTY }), "email");
    assert.match(on.line, /מה שהשרת שולח בפועל לא נבדק כרגע/);
  }
});

test("panel: WhatsApp follows the server rule (preference + verified number + not muted); a verified number is needed first", () => {
  const base = { server: serverReady(), sample: EMPTY, device: { supported: true, configured: true } };
  const unlinked = row(buildChannelPanel({ ...base, prefsChannels: [], sending: sendingReady(), wa: { state: "measured_empty" } }), "whatsapp");
  assert.equal(unlinked.status, "needs"); assert.equal(unlinked.action.kind, "none");
  const linked = row(buildChannelPanel({ ...base, prefsChannels: [], sending: sendingReady({ whatsapp: { linked: true } }), wa: { state: "linked" } }), "whatsapp");
  assert.equal(linked.action.kind, "start");
  const on = row(buildChannelPanel({ ...base, prefsChannels: ["whatsapp"], server: serverReady({ whatsapp: { preferred: true, consentAction: "grant", consentAt: "2026-12-02T10:00:00Z", sent30d: 1 } }), sending: sendingReady({ whatsapp: { allowed: true, explicitConsent: true, linked: true } }) }), "whatsapp");
  assert.equal(on.status, "on"); assert.equal(on.action.kind, "revoke");
  const noNumber = row(buildChannelPanel({ ...base, prefsChannels: ["whatsapp"], server: serverReady({ whatsapp: { preferred: true, consentAction: null, consentAt: null, sent30d: 0 } }), sending: sendingReady({ whatsapp: { allowed: false, linked: false } }) }), "whatsapp");
  assert.equal(noNumber.status, "paused"); assert.match(noNumber.line, /לא יישלח: אין מספר מאומת/);
});

test("panel: browser push is NOT offered before the server has a delivery path, whatever the browser supports; a saved push preference says nothing is sent", () => {
  const device = { supported: true, configured: true, subscribed: true };
  const base = { server: serverReady(), sample: EMPTY, wa: { state: "linked" }, device };
  for (const sending of [sendingReady(), { state: "unavailable" }, { state: "failed" }, { state: "loading" }, sendingReady({ push: { allowed: true, deliveryPath: false } })]) {
    const off = row(buildChannelPanel({ ...base, prefsChannels: [], sending }), "push");
    assert.equal(off.action.kind, "none", "no start button without a delivery path");
    assert.equal(off.status, "unavailable"); assert.match(off.line, /אין שליחת התראות לדפדפן/);
    assert.equal(off.consentText, null);
  }
  const saved = row(buildChannelPanel({ ...base, prefsChannels: ["push"], server: serverReady({ push: { preferred: true, consentAction: "grant", consentAt: "2026-12-01T10:00:00Z", sent30d: 0 } }), sending: sendingReady() }), "push");
  assert.equal(saved.status, "paused"); assert.match(saved.line, /שום התראה לא נשלחת/); assert.equal(saved.action.kind, "revoke", "an old push choice can always be cancelled");
  // Only with a real delivery path AND a supporting, configured browser does the offer appear.
  const later = row(buildChannelPanel({ ...base, prefsChannels: [], sending: sendingReady({ push: { allowed: true, deliveryPath: true, reason: null } }) }), "push");
  assert.equal(later.action.kind, "start");
  const noBrowser = row(buildChannelPanel({ ...base, prefsChannels: [], device: { supported: false, configured: false }, sending: sendingReady({ push: { allowed: true, deliveryPath: true, reason: null } }) }), "push");
  assert.match(noBrowser.line, /לא תומך/); assert.equal(noBrowser.action.kind, "none");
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
  assert.match(controller, /on && channel === "push" && !\(sending\.state === "ready" && sending\.push\.deliveryPath === true\)\) return;/, "second lock: no push consent without a server delivery path");
  assert.match(controller, /io\.readSending\(userId\)/, "the screen reads what the server would send");
  assert.match(read("src/components/WatchButton.jsx"), /const PUSH_MEMBER_DELIVERY = false;/, "no device-registration offer until a member-event sender exists");
  assert.match(read("src/components/WatchButton.jsx"), /const pushReady = PUSH_CONFIGURED && PUSH_MEMBER_DELIVERY && pushSupported\(\);/);
  assert.match(controller, /setConsentAttempt\(value => value \+ 1\)/, "the screen reads the state back and does not trust its own click");
  assert.match(controller, /io\.pushEnable\(\{\s*userId,\s*topics:\s*\["personal-digest"\][\s\S]*sub\.deviceKey[\s\S]*io\.setConsent\(userId, channel, on,/, "push: the device subscribes first, the consent is recorded after");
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
  assert.deepEqual(await transport("/rest/v1/rpc/notification_channel_sending_v1", {}), { status: 200, upstream: 1 }, "the sending-truth read passes with an empty body");
  assert.deepEqual(await transport("/rest/v1/rpc/notification_channel_sending_v1", { user_id: B }), { status: 403, upstream: 0 }, "and names no account");
});
