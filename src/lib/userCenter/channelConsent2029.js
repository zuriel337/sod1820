// PA2 (ZURIEL 2.12.2026): the member's notification channels, shown honestly and switched only by explicit, revocable consent.
// An adapter and a model over the EXISTING notification mechanisms: notification_prefs.channels (the preference the senders already read),
// user_notifications.channels_sent (what each sender recorded), wa_account_links (the verified number), the device's own push status.
// No store, sender or second preference writer lives here. Three tiers of evidence are never merged:
//   1. preference / consent saved   2. a send recorded by the sender (the provider accepted it)   3. delivery confirmed (does not exist yet: null)
import { supabase } from "../supabase.js";

export const CHANNEL_KEYS = Object.freeze(["email", "push", "whatsapp"]);
export const CONSENT_RPC = Object.freeze({ set: "notification_channel_set_v1", state: "notification_channel_state_v1", sending: "notification_channel_sending_v1" });
export const SAMPLE_SIZE = 100;

const LABEL = { in_app: "באתר", email: "מייל", push: "התראות דפדפן", whatsapp: "וואטסאפ" };
const ICON = { in_app: "now", email: "mail", push: "signal", whatsapp: "conversation" };
const SENT_KEY = { email: "email", push: "push", whatsapp: "whatsapp" };

// The server answers "not here yet" in three ways: the function is not deployed (PGRST202/404), the narrow public transport does not allow it (403),
// or the caller has no session. All three mean "capability not available", never "no consent".
export function capabilityMissing(result) {
  const status = Number(result?.status ?? result?.error?.status), error = result?.error;
  // Same meaning as pushSubscriptionStore.isRpcMissing (not imported: a second importer would split that module into its own entry-map chunk).
  return !!error && (error.code === "PGRST202" || status === 404 || /could not find the function/i.test(String(error.message || ""))
    || status === 403 || error.code === "42501" || /personal_operation_denied/.test(String(error.message || "")));
}

async function account(client, userId) {
  const { data, error } = await client.auth.getSession();
  if (error || !userId || data?.session?.user?.id !== userId) { const e = new Error("Account changed"); e.code = "42501"; throw e; }
}

export async function readConsentState(userId, { client = supabase } = {}) {
  if (!client || !userId) return { state: "unavailable" };
  try {
    await account(client, userId);
    const result = await client.rpc(CONSENT_RPC.state);
    await account(client, userId);
    if (capabilityMissing(result)) return { state: "unavailable", reason: "server_not_ready" };
    if (result?.error) return { state: "failed" };
    const data = result?.data;
    if (!data || typeof data !== "object" || Array.isArray(data) || typeof data.channels !== "object" || data.channels === null) return { state: "failed" };
    const channels = {};
    for (const key of CHANNEL_KEYS) {
      const c = data.channels[key];
      if (!c || typeof c !== "object") return { state: "failed" };
      const last = c.consent_last && typeof c.consent_last === "object" ? c.consent_last : null;
      channels[key] = {
        preferred: c.preferred === true,
        consentAction: last && ["grant", "revoke"].includes(last.action) ? last.action : null,
        consentAt: last && typeof last.at === "string" && Number.isFinite(Date.parse(last.at)) ? last.at : null,
        sent30d: Number.isInteger(c.sent_30d) && c.sent_30d >= 0 ? c.sent_30d : null,
      };
    }
    return { state: "ready", channels,
      pushSubscriptions: Number.isInteger(data.push?.subscriptions) ? data.push.subscriptions : null,
      whatsappLinked: typeof data.whatsapp?.linked === "boolean" ? data.whatsapp.linked : null };
  } catch (error) { return { state: String(error?.code) === "42501" ? "unavailable" : "failed" }; }
}

// What the server WOULD send now, per channel, for this member only (C2 v2 notification_channel_sending_v1). The screen shows this, not just the saved preference.
// Not deployed yet / not allowed by the transport = "unavailable" (never "nothing is sent"); a malformed answer = "failed".
const BASES = ["explicit", "member_saved_choice", "service_continuity"];
export async function readSendingTruth(userId, { client = supabase } = {}) {
  if (!client || !userId) return { state: "unavailable" };
  try {
    await account(client, userId);
    const result = await client.rpc(CONSENT_RPC.sending);
    await account(client, userId);
    if (capabilityMissing(result)) return { state: "unavailable", reason: "server_not_ready" };
    if (result?.error) return { state: "failed" };
    const d = result?.data, e = d?.email, w = d?.whatsapp, p = d?.push;
    if (!d || d.ok !== true || d.contract !== "notification_channel_sending_v1") return { state: "failed" };
    if (!e || typeof e.allowed !== "boolean" || typeof e.explicit_consent !== "boolean" || !w || typeof w.allowed !== "boolean" || typeof w.linked !== "boolean" || !p || typeof p.allowed !== "boolean") return { state: "failed" };
    return { state: "ready",
      // explicit consent (the member said yes) and a continuity decision (the operator keeps an existing service running) are two separate facts and are never merged.
      email: { allowed: e.allowed, explicitConsent: e.explicit_consent, continuity: BASES.includes(e.continuity) ? e.continuity : null, basis: BASES.includes(e.basis) ? e.basis : null,
        since: typeof e.since === "string" && Number.isFinite(Date.parse(e.since)) ? e.since : null },
      whatsapp: { allowed: w.allowed, explicitConsent: w.explicit_consent === true, linked: w.linked, ...(Array.isArray(w.destinations) ? {destinations:w.destinations.filter(x=>/^[a-f0-9]{64}$/.test(x?.id) && /^\d{4}$/.test(x?.last4))} : {}), ...(w.can_start === false ? { canStart:false } : {}) },
      // A push offer needs a real delivery path on the server; anything but an explicit true is "no path".
      push: { ...(p.device_key ? {deviceKey:p.device_key} : {}), allowed: p.allowed === true && p.delivery_path === true, deliveryPath: p.delivery_path === true, reason: typeof p.reason === "string" ? p.reason : null } };
  } catch (error) { return { state: String(error?.code) === "42501" ? "unavailable" : "failed" }; }
}

export async function setChannelConsent(userId, channel, on, { client = supabase, deviceKey = null } = {}) {
  if (!CHANNEL_KEYS.includes(channel) || typeof on !== "boolean") return { ok: false, reason: "invalid" };
  if (!client || !userId) return { ok: false, reason: "no_account" };
  try {
    await account(client, userId);
    const result = await client.rpc(CONSENT_RPC.set, { p_channel: channel, p_on: on, p_source: "personal-area", ...(deviceKey ? {p_device:deviceKey} : {}) });
    await account(client, userId);
    if (capabilityMissing(result)) return { ok: false, reason: "server_not_ready" };
    if (result?.error) return { ok: false, reason: "failed" };
    const data = result?.data;
    // Only the server's acknowledgement of exactly this change counts; anything else is "not confirmed".
    if (!data || data.ok !== true || data.channel !== channel || data.on !== on) return { ok: false, reason: typeof data?.reason === "string" ? data.reason : "unconfirmed" };
    return { ok: true, channel, on, at: typeof data.at === "string" ? data.at : null };
  } catch { return { ok: false, reason: "failed" }; }
}

// The member's own recent notifications: only the two columns needed to count recorded sends. Readable today through the existing narrow transport.
export async function readDeliverySample(userId, { client = supabase, size = SAMPLE_SIZE } = {}) {
  if (!client || !userId) return { state: "unavailable" };
  try {
    await account(client, userId);
    const { data, error } = await client.from("user_notifications").select("channels_sent,created_at")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(size);
    await account(client, userId);
    if (error || !Array.isArray(data) || data.length > size) return { state: "failed" };
    const rows = data.map(row => ({ sent: Array.isArray(row?.channels_sent) ? row.channels_sent.filter(x => typeof x === "string") : [] }));
    return { state: "ready", size: rows.length, rows };
  } catch { return { state: "failed" }; }
}

export function recordedSends(sample, channel) {
  if (!sample || sample.state !== "ready") return null;
  return sample.rows.filter(row => row.sent.includes(SENT_KEY[channel])).length;
}

const CONSENT_TEXT = {
  email: "הסיכום מרכז תגובות אליך ועדכונים בנושאים שבחרת. מייל אחד לכל היותר ביממה, ובתדירות נמוכה פעם בשבוע. אפשר לבטל בכל רגע.",
  push: "סיכום תגובות ועדכונים במעקב יישלח לדפדפן הזה בלבד. אפשר לבטל בכל רגע, מיד.",
  whatsapp: "סיכום תגובות ועדכונים במעקב יישלח למספר המאומת שלך. אפשר לבטל בכל רגע, מיד.",
};

// `scope` is the measured window: "ב־30 הימים האחרונים" (the server's count) or "מתוך N העדכונים האחרונים" (the sample read today).
function evidenceLine(preferred, sent, scope) {
  if (sent === null) return "תיעוד השליחות לא נקרא כרגע (לא אומר שלא נשלח דבר).";
  if (!sent) return `לא תועדה שליחה בערוץ הזה ${scope}.`;
  const noun = sent === 1 ? "תועדה שליחה אחת" : `תועדו ${sent} שליחות`;
  return `${noun} ${scope} (תיעוד שליחה, לא אישור שהגיעה).${preferred ? "" : " בלי בחירה שלך."}`;
}

const fmt = at => new Date(at).toLocaleDateString("he-IL");
const ACTION_LABEL = { push: "הפעלה בדפדפן הזה", email: "הפעלת מייל", whatsapp: "הפעלת וואטסאפ" };
function consentAction(key, busy, confirming) {
  const start = confirming === key;
  return { consentText: start ? CONSENT_TEXT[key] : null,
    action: start ? { kind: "confirm", label: busy === "granting" ? "מפעיל…" : "אישור הסכמה", disabled: !!busy, cancelLabel: "לא עכשיו" }
      : { kind: "start", label: ACTION_LABEL[key], disabled: !!busy } };
}

// The compact panel: one row per channel. `server` is the consent read, `sending` what the server would send now, `sample` the delivery sample,
// `device` the browser's own push status. The row says what the SERVER does when it can be read; when it cannot, it says "not checked", never "nothing is sent".
export function buildChannelPanel({ principal = "registered", prefsChannels = null, server = { state: "loading" }, sending = { state: "loading" }, sample = { state: "loading" }, wa = { state: "loading" },
  device = { supported: false, configured: false, subscribed: false }, unread = null, pending = {}, confirming = null } = {}) {
  const registered = principal === "registered";
  const serverReady = server.state === "ready";
  const truth = sending && sending.state === "ready" ? sending : null;
  const rows = [{ key: "in_app", label: LABEL.in_app, icon: ICON.in_app, status: registered ? "on" : "unavailable",
    line: registered ? "פעיל תמיד: «מה חדש»." : "זמין אחרי התחברות.",
    evidence: Number.isInteger(unread) ? `${unread} לא נקראו.` : "", action: { kind: "none" } }];
  for (const key of CHANNEL_KEYS) {
    const fromServer = serverReady ? server.channels[key] : null;
    const preferred = fromServer ? fromServer.preferred : Array.isArray(prefsChannels) ? prefsChannels.includes(key) : null;
    const serverCount = fromServer && fromServer.sent30d !== null;
    const sent = serverCount ? fromServer.sent30d : recordedSends(sample, key);
    const scope = serverCount ? "ב־30 הימים האחרונים" : sample.state === "ready" ? `מתוך ${sample.size} העדכונים האחרונים` : "";
    const busy = pending[key];
    const row = { key, label: LABEL[key], icon: ICON[key], status: "off", line: "", evidence: "", action: { kind: "none" }, consentText: null };
    const linked = key === "whatsapp" ? (truth ? truth.whatsapp.linked : serverReady && server.whatsappLinked !== null ? server.whatsappLinked : wa.state === "linked" ? true : wa.state === "measured_empty" ? false : null) : null;
    row.evidence = !registered ? "" : evidenceLine(preferred === true, sent, scope);
    if (!registered) { row.status = "unavailable"; row.line = "זמין אחרי התחברות."; rows.push(row); continue; }
    if (preferred === null) { row.status = "unknown"; row.line = "מצב ההסכמה לא נבדק כרגע. הבחירות נשמרות."; rows.push(row); continue; }
    const revoke = () => serverReady ? { kind: "revoke", label: busy === "revoking" ? "מבטל…" : "ביטול הסכמה", disabled: !!busy } : { kind: "none" };
    const start = () => Object.assign(row, consentAction(key, busy, confirming));
    const consentLine = fromServer?.consentAt ? `הסכמה נשמרה ב־${fmt(fromServer.consentAt)}.` : "נבחר בהעדפות. מועד ההסכמה לא תועד.";

    if (key === "email" && truth) {
      // Server truth for email (C2 v2): sends only on the member's explicit consent or an operator continuity decision. A saved preference alone is shown as "needs your confirmation".
      const t = truth.email;
      if (t.allowed) {
        row.status = "on"; row.action = revoke();
        // Consent and continuity are shown differently: "continuing" is the service as it was, never worded as a consent the member gave.
        row.line = t.basis === "service_continuity" ? "ממשיך לקבל מייל על תגובות אליך, כמו עד היום. זו המשכיות של שירות קיים, לא הסכמה חדשה. אפשר לבטל בכל רגע."
          : t.basis === "member_saved_choice" ? "ממשיך לפי בחירה שבחרת בעבר במייל (נשמרה לפני מנגנון ההסכמה). אפשר לבטל בכל רגע."
          : t.since ? `הסכמה נשמרה ב־${fmt(t.since)}.` : consentLine;
      } else if (t.explicitConsent || t.continuity) {
        row.status = "paused"; row.line = "קיימת בחירה או המשכיות, אבל כרגע לא נשלח מייל (השתקה, או בחירה שהוסרה בהעדפות)."; row.action = revoke();
      } else if (preferred) {
        row.status = "confirm"; row.line = "נשמרה העדפה ישנה, אבל השרת לא ישלח מייל בלי הסכמה מתועדת. אשר כדי להמשיך.";
        if (serverReady) start();
      } else {
        row.line = "שום דבר לא נשלח בלי הסכמתך.";
        if (serverReady) start(); else { row.status = "unavailable"; row.line = "ייפתח אחרי אישור שרת. עד אז כבוי."; }
      }
    } else if (key === "whatsapp" && truth) {
      // Server truth for whatsapp: the existing projection sends only with the channel in preferences, not muted, and a verified number.
      const t = truth.whatsapp;
      if (t.allowed) { row.status = "on"; row.line = consentLine; row.action = revoke(); }
      else if (t.linked && t.canStart !== false && t.explicitConsent === false && serverReady) { row.status="confirm"; row.line="המספר מקושר. נדרש אישור לקבלת סיכומים."; start(); }
      else if (preferred) { row.status = "paused"; row.line = t.linked ? "נבחר, אבל כרגע לא נשלח (השתקה)." : "נבחר, אבל לא יישלח: אין מספר מאומת."; row.action = revoke(); }
      else if (t.canStart === false) { row.status = "unavailable"; row.line = "הפעלה חדשה של התראות וואטסאפ תיפתח לאחר בדיקת מסלול המסירה."; }
      else if (!t.linked) { row.status = "needs"; row.line = "נדרש מספר מאומת. אפשר לאמת מספר במרכז הזה."; }
      else { row.line = "שום דבר לא נשלח בלי הסכמתך."; if (serverReady) start(); else { row.status = "unavailable"; row.line = "ייפתח אחרי אישור שרת. עד אז כבוי."; } }
    } else if (key === "push") {
      // No push offer before the server has a delivery path for member events. Without the server's answer there is no offer either.
      const path = !!truth && truth.push.deliveryPath === true;
      if (preferred) {
        row.status = truth?.push?.allowed ? "on" : "paused";
        row.line = path ? (truth.push.allowed ? consentLine : "ההעדפה שמורה. נדרשת הרשאה תקפה למכשיר.") : "נבחר בהעדפות, אבל עדיין אין שליחת התראות לדפדפן: שום התראה לא נשלחת.";
        row.action = revoke();
        if(path && truth.push.allowed && truth.push.deviceKey && truth.push.deviceKey!==device.deviceKey) row.line="הסיכומים פעילים בדפדפן שאישרת לחשבון. אפשר לבטל אותם כאן.";
        if(path && !truth.push.allowed && device.supported && device.configured && serverReady) start();
      } else if (!path) {
        row.status = "unavailable"; row.line = "עדיין לא זמין: אין שליחת התראות לדפדפן. נציע הפעלה רק כשתהיה.";
      } else if (!(device.supported === true && device.configured === true)) {
        row.status = "needs"; row.line = device.supported ? "עדיין לא זמין באתר." : "הדפדפן הזה לא תומך.";
      } else { row.line = "שום דבר לא נשלח בלי הסכמתך."; if (serverReady) start(); else { row.status = "unavailable"; row.line = "ייפתח אחרי אישור שרת. עד אז כבוי."; } }
    } else if (preferred) {
      // No server truth to read (the function is not deployed yet, or the read failed): show the saved preference as a preference and say what is not known.
      row.status = "on"; row.line = `${consentLine} מה שהשרת שולח בפועל לא נבדק כרגע.`;
      if (serverReady) row.action = revoke();
    } else {
      row.line = key === "email" ? "מה שהשרת שולח במייל לא נבדק כרגע. הבחירות נשמרות." : "שום דבר לא נשלח בלי הסכמתך.";
      if (!serverReady) { row.status = "unavailable"; row.line = "ייפתח אחרי אישור שרת. עד אז כבוי."; }
      else if (key === "whatsapp" && linked !== true) { row.status = "needs"; row.line = "נדרש מספר מאומת. אפשר לאמת מספר במרכז הזה."; }
      else start();
    }
    if (busy === "failed") row.error = "השרת לא אישר. המצב נשאר כמו שהיה.";
    rows.push(row);
  }
  return { rows, serverState: server.state, sendingState: sending?.state || "loading",
    note: "מעקב לא מפעיל ערוץ. כל ערוץ נפרד, בהסכמה מפורשת, וניתן לביטול. «נשלח» אינו «הגיע»: אין עדיין אישור מסירה." };
}
