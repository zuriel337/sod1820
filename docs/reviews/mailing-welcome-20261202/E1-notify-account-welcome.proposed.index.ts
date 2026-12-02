// notify-account-welcome — ONE-TIME JOIN GREETING for a new, verified account.
// A service message ABOUT THE ACCOUNT the person just created. It is NOT a newsletter: no promotional content, no tracking pixel,
// no List-Unsubscribe header (that header would offer to unsubscribe from a list this message does not belong to), no third-party link,
// and it never changes a subscription. Exactly two links: the personal area and the privacy page. No personal data is placed in the
// message body (no name, no address): every sentence is a constant plus one of three state lines.
// Derived from notify-reply-email (live v2): same auth (x-fb-admin-key == FB_ADMIN_KEY), same Resend request shape, same
// claim-then-send discipline. The claim itself lives in the database (account_welcome_claim_v1, W1) because it needs an account-level
// key, retry state and erasure by cascade, none of which user_notifications.channels_sent can hold.
// REQUIRES: W1-account-welcome-ledger.sql applied. Needs deploy_edge_function approval. This file does not schedule anything (cron = W3).
const SITE = "https://sod1820.co.il";
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM = Deno.env.get("NOTIFY_FROM") ?? Deno.env.get("NEWSLETTER_FROM") ?? "סוד 1820 <news@sod1820.co.il>";
const ADMIN_KEY = Deno.env.get("FB_ADMIN_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const DEFAULT_MAX = 20;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-fb-admin-key", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: CORS });

const ME_URL = `${SITE}/2029/me/notifications`;
const PRIVACY_URL = `${SITE}/privacy`;
const SUBJECT = "החשבון שלך באתר סוד 1820 נוצר";
type NState = "none" | "subscribed" | "unsubscribed";
// The newsletter state is shown as a fact and is never changed by this message.
const STATE_TEXT: Record<NState, string> = {
  none: "כרגע הכתובת הזו אינה רשומה לעדכונים במייל מהאתר, וההודעה הזו לא רשמה אותה.",
  subscribed: "הכתובת הזו רשומה לעדכונים במייל מהאתר, וההודעה הזו לא שינתה זאת. בכל מייל עדכונים יש קישור אישי להסרה.",
  unsubscribed: "הכתובת הזו אינה רשומה לעדכונים במייל מהאתר, בהתאם להסרה קודמת, וההודעה הזו לא שינתה זאת.",
};
const stateText = (s: string) => STATE_TEXT[(s === "subscribed" || s === "unsubscribed" ? s : "none") as NState];

function emailText(state: string) {
  return [
    "שלום,",
    "",
    "החשבון שלך באתר סוד 1820 נוצר, וכתובת המייל הזו אומתה. זו הודעה חד־פעמית על החשבון עצמו.",
    "",
    "את ההתראות, הערוצים וההסכמות שלך אפשר לראות ולשנות באזור האישי:",
    ME_URL,
    "",
    stateText(state),
    "",
    "מחיקת החשבון ובקשות בעניין המידע שלך: פרטים בדף הפרטיות:",
    PRIVACY_URL,
    "",
    "הודעה זו נשלחת פעם אחת בלבד, עם יצירת החשבון. היא אינה ניוזלטר ואינה מצרפת אותך לרשימת תפוצה. אם החשבון לא נוצר על ידך, ראו בדף הפרטיות כיצד לפנות אלינו.",
  ].join("\n");
}
function emailHtml(state: string) {
  const a = (href: string, label: string) => `<a href="${href}" style="color:#f0d879;font-weight:700">${label}</a>`;
  return `<div dir="rtl" lang="he" style="font-family:'Heebo',Arial,sans-serif;max-width:560px;margin:0 auto;background:#0d0a04;border-radius:16px;border:1px solid #3a2c0a"><div style="padding:26px 24px 8px;text-align:center"><div style="color:#f0d879;font-size:22px;font-weight:800">החשבון שלך נוצר</div></div><div style="padding:0 24px 24px;color:#e8e2d4;line-height:1.9"><p>שלום,</p><p>החשבון שלך באתר סוד 1820 נוצר, וכתובת המייל הזו אומתה. זו הודעה חד־פעמית על החשבון עצמו.</p><p>את ההתראות, הערוצים וההסכמות שלך אפשר לראות ולשנות באזור האישי: ${a(ME_URL, "האזור האישי — התראות וערוצים")}</p><p>${stateText(state)}</p><p>מחיקת החשבון ובקשות בעניין המידע שלך: ${a(PRIVACY_URL, "פרטיות ויצירת קשר")}</p><p style="font-size:12px;color:#a89c7c">הודעה זו נשלחת פעם אחת בלבד, עם יצירת החשבון. היא אינה ניוזלטר ואינה מצרפת אותך לרשימת תפוצה. אם החשבון לא נוצר על ידך, ראו בדף הפרטיות כיצד לפנות אלינו.</p></div></div>`;
}

type Claim = { o_user_id: string; o_email: string; o_idem_key: string; o_attempt: number; o_newsletter_state: string };
type Outcome = { outcome: "sent" | "transient" | "permanent" | "release"; http: number | null; id: string | null };
const rpc = (name: string, args: Record<string, unknown>) =>
  fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}`, "content-type": "application/json" }, body: JSON.stringify(args) });

// One provider request. The idempotency key makes a retry inside the provider's window a no-op on their side (defence in depth: the database claim is the real lock).
// 2xx = accepted. 408/429/5xx/network error = not accepted or unknown: transient (the database allows at most 3 attempts, 20 h).
// 401/403 = OUR credentials or sender domain were refused: that is not the recipient's fault, so the attempt is released, not consumed, and the run stops.
// Any other 4xx = rejected for this recipient: permanent.
async function send(row: Claim): Promise<Outcome> {
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json", "Idempotency-Key": row.o_idem_key },
      body: JSON.stringify({ from: FROM, to: row.o_email, subject: SUBJECT, html: emailHtml(row.o_newsletter_state), text: emailText(row.o_newsletter_state) }),
    });
    if (r.ok) { let id: string | null = null; try { id = String((await r.json())?.id ?? "").slice(0, 100) || null; } catch { /* the id is optional */ } return { outcome: "sent", http: r.status, id }; }
    if (r.status === 401 || r.status === 403) return { outcome: "release", http: r.status, id: null };
    return { outcome: r.status === 408 || r.status === 429 || r.status >= 500 ? "transient" : "permanent", http: r.status, id: null };
  } catch { return { outcome: "transient", http: null, id: null }; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!ADMIN_KEY) return json({ error: "not_configured" }, 503);
  if (req.headers.get("x-fb-admin-key") !== ADMIN_KEY) return json({ error: "forbidden" }, 403);
  if (!RESEND_KEY || !SUPABASE_URL || !SERVICE_KEY) return json({ error: "not_configured" }, 503);
  try {
    const u = new URL(req.url);
    const maxN = Math.min(100, Math.max(1, parseInt(u.searchParams.get("max") || "") || DEFAULT_MAX));
    if (u.searchParams.get("dry") === "1") {
      const d = await rpc("account_welcome_dry_run_v1", {});
      return d.ok ? json({ ok: true, dry_run: true, ...(await d.json()) }) : json({ error: "dry_run_failed" }, 502);
    }
    const c = await rpc("account_welcome_claim_v1", { p_limit: maxN });
    if (!c.ok) return json({ error: "claim_failed" }, 502);
    const rows: Claim[] = await c.json();
    const counts = { claimed: rows.length, sent: 0, transient: 0, permanent: 0, released: 0, finish_failed: 0 };
    let halted = false;
    for (const row of rows) {
      // after the provider refused our credentials, the rest of the batch is handed back unsent
      const o: Outcome = halted ? { outcome: "release", http: null, id: null } : await send(row);
      if (o.outcome === "release") halted = true;
      counts[o.outcome === "release" ? "released" : o.outcome]++;
      // If recording fails the row stays 'claimed' and becomes 'unknown' after 30 minutes: it is never sent again by this code.
      const f = await rpc("account_welcome_finish_v1", { p_user_id: row.o_user_id, p_outcome: o.outcome, p_http: o.http, p_provider_id: o.id }).catch(() => null);
      if (!f || !f.ok) counts.finish_failed++;
    }
    return halted ? json({ ok: false, error: "provider_auth", ...counts }, 502) : json({ ok: true, ...counts });
  } catch (e) { return json({ ok: false, error: String(e).slice(0, 200) }, 500); }
});
