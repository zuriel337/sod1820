// PA2 (ZURIEL 2.12.2026): the member's notification channels, shown honestly and switched only by explicit, revocable consent.
// An adapter and a model over the EXISTING notification mechanisms: notification_prefs.channels (the preference the senders already read),
// user_notifications.channels_sent (what each sender recorded), wa_account_links (the verified number), the device's own push status.
// No store, sender or second preference writer lives here. Three tiers of evidence are never merged:
//   1. preference / consent saved   2. a send recorded by the sender (the provider accepted it)   3. delivery confirmed (does not exist yet: null)
import { supabase } from "../supabase.js";

export const CHANNEL_KEYS = Object.freeze(["email", "push", "whatsapp"]);
export const CONSENT_RPC = Object.freeze({ set: "notification_channel_set_v1", state: "notification_channel_state_v1" });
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

export async function setChannelConsent(userId, channel, on, { client = supabase } = {}) {
  if (!CHANNEL_KEYS.includes(channel) || typeof on !== "boolean") return { ok: false, reason: "invalid" };
  if (!client || !userId) return { ok: false, reason: "no_account" };
  try {
    await account(client, userId);
    const result = await client.rpc(CONSENT_RPC.set, { p_channel: channel, p_on: on, p_source: "personal-area" });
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
  email: "אשלח מייל רק על מה שבחרת לעקוב אחריו ועל תגובות אליך. אפשר לבטל בכל רגע, מיד.",
  push: "אשלח התראות לדפדפן הזה בלבד, רק על מה שבחרת לעקוב אחריו. אפשר לבטל בכל רגע, מיד.",
  whatsapp: "אשלח וואטסאפ למספר המאומת שלך, רק על מה שבחרת לעקוב אחריו. אפשר לבטל בכל רגע, מיד.",
};

// `scope` is the measured window: "ב־30 הימים האחרונים" (the server's count) or "מתוך N העדכונים האחרונים" (the sample read today).
function evidenceLine(preferred, sent, scope) {
  if (sent === null) return "תיעוד השליחות לא נקרא כרגע (לא אומר שלא נשלח דבר).";
  if (!sent) return `לא תועדה שליחה בערוץ הזה ${scope}.`;
  const noun = sent === 1 ? "תועדה שליחה אחת" : `תועדו ${sent} שליחות`;
  return `${noun} ${scope} (תיעוד שליחה, לא אישור שהגיעה).${preferred ? "" : " בלי בחירה שלך."}`;
}

// The compact panel: one row per channel. `server` is the consent read, `sample` the delivery sample, `device` the browser's own push status.
export function buildChannelPanel({ principal = "registered", prefsChannels = null, server = { state: "loading" }, sample = { state: "loading" }, wa = { state: "loading" },
  device = { supported: false, configured: false, subscribed: false }, unread = null, pending = {}, confirming = null } = {}) {
  const registered = principal === "registered";
  const serverReady = server.state === "ready";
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
    const linked = key === "whatsapp" ? (serverReady && server.whatsappLinked !== null ? server.whatsappLinked : wa.state === "linked" ? true : wa.state === "measured_empty" ? false : null) : null;
    const pushHere = key === "push" ? device.supported === true && device.configured === true : null;
    row.evidence = !registered ? "" : evidenceLine(preferred === true, sent, scope);
    if (!registered) { row.status = "unavailable"; row.line = "זמין אחרי התחברות."; rows.push(row); continue; }
    if (preferred === null) { row.status = "unknown"; row.line = "מצב ההסכמה לא נבדק כרגע. הבחירות נשמרות."; rows.push(row); continue; }
    if (preferred) {
      row.status = "on";
      row.line = fromServer?.consentAt ? `הסכמה נשמרה ב־${new Date(fromServer.consentAt).toLocaleDateString("he-IL")}.` : "נבחר בהעדפות. מועד ההסכמה לא תועד.";
      if (serverReady) row.action = { kind: "revoke", label: busy === "revoking" ? "מבטל…" : "ביטול הסכמה", disabled: !!busy };
    } else {
      row.line = "שום דבר לא נשלח בלי הסכמתך.";
      if (!serverReady) { row.status = "unavailable"; row.line = "ייפתח אחרי אישור שרת. עד אז כבוי."; }
      else if (key === "whatsapp" && linked !== true) { row.status = "needs"; row.line = "נדרש מספר מאומת. החיבור ייפתח בשלב הבא."; }
      else if (key === "push" && !pushHere) { row.status = "needs"; row.line = device.supported ? "עדיין לא זמין באתר." : "הדפדפן הזה לא תומך."; }
      else {
        const start = confirming === key;
        row.consentText = start ? CONSENT_TEXT[key] : null;
        row.action = start ? { kind: "confirm", label: busy === "granting" ? "מפעיל…" : "אישור הסכמה", disabled: !!busy, cancelLabel: "לא עכשיו" }
          : { kind: "start", label: key === "push" ? "הפעלה בדפדפן הזה" : key === "email" ? "הפעלת מייל" : "הפעלת וואטסאפ", disabled: !!busy };
      }
    }
    if (busy === "failed") row.error = "השרת לא אישר. המצב נשאר כמו שהיה.";
    rows.push(row);
  }
  return { rows, serverState: server.state, note: "מעקב לא מפעיל ערוץ. כל ערוץ נפרד, בהסכמה מפורשת, וניתן לביטול. «נשלח» אינו «הגיע»: אין עדיין אישור מסירה." };
}
