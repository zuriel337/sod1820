// notify-member-push — member Web Push sender for user_notifications (PROPOSED, not deployed).
// Sends ONLY to the notification's own member, ONLY when that member allows 'push' (C1/C2 gate, enforced in the DB claim),
// at most once per notification (channels_sent marker). send-push (admin broadcast) is not touched and not called.
// Auth: header x-fb-admin-key == FB_ADMIN_KEY (same as notify-reply-email / wa-system-outbox). No query/body key fallback.
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (existing project-wide), FB_ADMIN_KEY. SUPABASE_URL/SERVICE_ROLE injected.
// "sent" = the push service accepted the message for at least one of the member's subscriptions. Device delivery is NOT known.
import webpush from "npm:web-push@3.6.7";

const SITE = "https://sod1820.co.il";
const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@sod1820.com";
const ADMIN_KEY = Deno.env.get("FB_ADMIN_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const DEFAULT_MAX = 50;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-fb-admin-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: CORS });
const fullUrl = (link: string | null) => !link ? SITE : (/^https?:\/\//i.test(link) ? link : SITE + (link.startsWith("/") ? link : "/" + link));

if (VAPID_PUBLIC && VAPID_PRIVATE) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}`, "content-type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`${fn} ${r.status}`);
  return (await r.json()) as T;
}

type Target = { id: string; user_id: string; kind: string; title: string; body: string | null; link: string | null };
type Sub = { endpoint: string; p256dh: string; auth: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!ADMIN_KEY) return json({ error: "not_configured" }, 503);
  if (req.headers.get("x-fb-admin-key") !== ADMIN_KEY) return json({ error: "forbidden" }, 403);
  if (!VAPID_PUBLIC || !VAPID_PRIVATE || !SUPABASE_URL || !SERVICE_KEY) return json({ error: "not_configured" }, 503);
  try {
    const u = new URL(req.url);
    const maxN = Math.min(200, Math.max(1, parseInt(u.searchParams.get("max") || "") || DEFAULT_MAX));
    const dry = u.searchParams.get("dry") === "1";
    const targets = await rpc<Target[]>("notification_push_targets_v1", { p_limit: maxN });
    if (dry) return json({ dry: true, would_consider: targets.length, ids: targets.map((t) => t.id) });
    let sent = 0, dup = 0, no_accept = 0, gone = 0;
    for (const t of targets) {
      // at-most-once + consent re-check happen inside the claim (DB); false = already pushed or consent withdrawn since the list.
      const claimed = await rpc<boolean>("notification_push_claim_v1", { p_id: t.id });
      if (!claimed) { dup++; continue; }
      const subs = await rpc<Sub[]>("notification_push_subscriptions_v1", { p_user: t.user_id });
      const payload = JSON.stringify({ title: t.title || "סוד 1820", body: t.body ?? "", url: fullUrl(t.link) });
      let accepted = 0;
      for (const s of subs) {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
          accepted++;
        } catch (e) {
          const code = (e as { statusCode?: number })?.statusCode;
          if (code === 404 || code === 410) {
            gone++;
            await fetch(`${SUPABASE_URL}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(s.endpoint)}&user_id=eq.${t.user_id}`, {
              method: "DELETE",
              headers: { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}` },
            }).catch(() => {});
          }
        }
      }
      if (accepted > 0) sent++;
      else { no_accept++; await rpc("notification_push_release_v1", { p_id: t.id }).catch(() => {}); }
    }
    return json({ considered: targets.length, sent, dup, no_accept, gone_subscriptions_deleted: gone });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
