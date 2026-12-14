// ===== Web Push — הרשמת התראות דפדפן (שלב B) =====
// פעיל רק אם הוגדר VITE_VAPID_PUBLIC_KEY ב-env. בלי מפתח — PUSH_CONFIGURED=false
// וכל הזרימה no-op (הערוץ יוצג כ"בקרוב"). השליחה עצמה דרך edge function send-push.

import { supabase } from "./supabase.js";
import { getVisitorId } from "./tracking.js";
import { upsertPushSubscription, deletePushSubscription } from "./pushSubscriptionStore.js";

const VAPID_PUBLIC = import.meta.env.VITE_VAPID_PUBLIC_KEY;
export const PUSH_CONFIGURED = !!VAPID_PUBLIC;

export function pushSupported() {
  return typeof window !== "undefined"
    && "serviceWorker" in navigator
    && "PushManager" in window
    && "Notification" in window;
}

export function pushPermission() {
  if (!pushSupported()) return "unsupported";
  return Notification.permission; // default | granted | denied
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

async function fingerprint(endpoint) {
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(digest), b=>b.toString(16).padStart(2,"0")).join("");
}
let swRegPromise = null;
export function registerPushSW() {
  if (!pushSupported()) return Promise.resolve(null);
  if (!swRegPromise) swRegPromise = navigator.serviceWorker.register("/sw.js");
  return swRegPromise;
}

// מבקש רשות → נרשם ל-PushManager → שומר ב-push_subscriptions.
// מחזיר { ok, reason }. reason: not_configured | unsupported | denied | error.
export async function enablePush({ userId = null, topics = [] } = {}) {
  if (!PUSH_CONFIGURED) return { ok: false, reason: "not_configured" };
  if (!pushSupported()) return { ok: false, reason: "unsupported" };
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return { ok: false, reason: "denied" };
    const reg = await registerPushSW();
    if (!reg) return { ok: false, reason: "unsupported" };
    await navigator.serviceWorker.ready;

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC),
      });
    }
    const json = sub.toJSON();
    if (supabase && json?.endpoint) {
      // DEF-001b: the write goes through a SECURITY DEFINER RPC so the browser needs no table access (visitor ids and push
      // keys of other subscribers stay unreadable). The RPC takes the account from the session; the visitor id only
      // identifies an anonymous subscription. If the RPC is not deployed yet (frontend live before the SQL), the store
      // falls back once to the previous direct table write for this call - see pushSubscriptionStore.js.
      const saved = await upsertPushSubscription(supabase, {
        endpoint: json.endpoint,
        p256dh: json.keys?.p256dh,
        auth: json.keys?.auth,
        topics,
        userAgent: navigator.userAgent,
        userId,
        visitorId: userId ? null : getVisitorId(),
      });
      if (!saved.ok) return { ok: false, reason: "error", error: saved.error };
    }
    if (!supabase || !json?.endpoint) return {ok:false,reason:"not_saved"};
    return topics.includes("personal-digest")
      ? { ok: true, deviceKey: await fingerprint(json.endpoint) }
      : { ok: true };
  } catch (e) {
    return { ok: false, reason: "error", error: String(e) };
  }
}

// ביטול הרשמה + מחיקת השורה.
// בדיקת מצב הרשמה בדפדפן הנוכחי: האם יש מנוי Push פעיל כרגע.
// מחזיר { supported, configured, permission, subscribed }.
export async function getPushStatus() {
  const supported = pushSupported();
  const base = { supported, configured: PUSH_CONFIGURED, permission: pushPermission(), subscribed: false };
  if (!supported || !PUSH_CONFIGURED) return base;
  try {
    const reg = await registerPushSW();
    await navigator.serviceWorker.ready;
    const sub = reg && await reg.pushManager.getSubscription();
    return { ...base, subscribed: !!sub, deviceKey:sub ? await fingerprint(sub.endpoint) : null };
  } catch {
    return base;
  }
}

export async function disablePush() {
  if (!pushSupported()) return { ok: true };
  try {
    const reg = await registerPushSW();
    const sub = reg && await reg.pushManager.getSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      try { await sub.unsubscribe(); } catch { /* noop */ }
      if (supabase && endpoint) {
        try { await deletePushSubscription(supabase, endpoint); } catch { /* noop */ }
      }
    }
  } catch { /* noop */ }
  return { ok: true };
}
