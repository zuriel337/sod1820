import { royalMailFragment } from "../_shared/royalMail.js";
import { OPENING_PURPOSE, OPENING_SOURCE, OPENING_CONTRACT, openingSubscriber, openingExistingStatus, SITE_UPDATES_PURPOSE, SITE_UPDATES_SOURCE, SITE_UPDATES_CONTRACT, siteUpdatesSubscriber, siteUpdatesExistingStatus } from "./purpose.js";
// 🎓 newsletter-signup — קליטת הרשמה לניוזלטר. v6: + מצב-JSON (?format=json) + CORS + קליטת ref + זיכוי-הפניה.
// v7 (23.7.2026): אוטומציית מייל-פתיחה — נרשם חדש (201) מקבל מיד את מייל-הפתיחה (newsletter_welcome)
//   כ-RAW (התוכן כבר מייל שלם — בלי wrap כפול), עם החלפת {{UNSUB}} (הסרה) ו-{{OPEN}} (פיקסל-פתיחה) לכל נמען.
// verify_jwt=false בכוונה: טופס HTML טהור לא שולח כותרות; הפונקציה מאמתת קלט וכותבת רק ל-subscribers.

const SITE = "https://sod1820.co.il";
const DEFAULT_BACK = "/%D7%94%D7%A7%D7%95%D7%93-%D7%91%D7%A9%D7%9D-%D7%A2%D7%9E%D7%95%D7%A1-%D7%92%D7%95%D7%90%D7%98%D7%94";
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM = Deno.env.get("NEWSLETTER_FROM") ?? "סוד 1820 <news@sod1820.co.il>";
const HMAC_SECRET = Deno.env.get("NEWSLETTER_SECRET") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-expose-headers": "x-newsletter-purpose-contract",
  "x-newsletter-purpose-contract": `${OPENING_CONTRACT},${SITE_UPDATES_CONTRACT}`,
  "cache-control": "no-store",
};

const safeBack = (raw: string) => {
  const p = (raw || "").trim();
  if (!p.startsWith("/") || p.startsWith("//") || p.length > 300 || /[\s<>"']/.test(p)) return SITE + DEFAULT_BACK;
  return SITE + encodeURI(p);
};

// b64url של המייל (זהה ל-send-newsletter — נדרש שהלינק תואם לפונקציית ההסרה) + HMAC לאימות-בעלות.
const b64url = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(email: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(HMAC_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(email));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// ✉️ שליחת מייל-הפתיחה לנרשם חדש — RAW (התוכן כבר מייל שלם), החלפת placeholders לכל נמען.
//    לא-קריטי: כישלון-שליחה לא מפיל את ההרשמה. בלי RESEND_KEY → no-op.
async function sendWelcome(url: string, key: string, email: string) {
  if (!RESEND_KEY || !url) return;
  const r = await fetch(`${url}/rest/v1/newsletter_welcome?active=eq.true&select=subject,html&limit=1`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
  });
  const rows = r.ok ? await r.json() : [];
  const w = rows?.[0];
  if (!w?.html) return;
  const eb = b64url(email);
  const t = await hmac(email);
  const siteUnsub = `${SITE}/unsubscribe?e=${eb}&t=${t}`;              // אדם (פוטר)
  const edgeUnsub = `${url}/functions/v1/newsletter-unsubscribe?e=${eb}&t=${t}`; // מכונה (List-Unsubscribe)
  const openPixel = `${url}/functions/v1/email-open?c=welcome&e=${eb}`;          // מעקב-פתיחה
  const html = royalMailFragment(String(w.html)).replaceAll("{{UNSUB}}", siteUnsub).replaceAll("{{OPEN}}", openPixel);
  const send = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM, to: email, subject: w.subject || "ברוכים הבאים לסוד 1820", html,
      headers: { "List-Unsubscribe": `<${edgeUnsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    }),
  });
  // 📊 מעקב-אמת: כל מייל-פתיחה שנשלח בפועל נרשם ל-email_events (event='sent') → הדשבורד מראה מספר אמיתי,
  //    לא אומדן. שיעור-הפתיחה = opens/sent אמיתי. כישלון-רישום לא קריטי.
  if (send.ok) {
    try {
      await fetch(`${url}/rest/v1/email_events`, {
        method: "POST",
        headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "return=minimal" },
        body: JSON.stringify({ email, campaign: "welcome", event: "sent" }),
      });
    } catch { /* מעקב לא קריטי */ }
  }
}

const page = (title: string, body: string, back: string, emoji = "✅") =>
  new Response(`<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · סוד 1820</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 90% at 50% 0%,#1a1030,#0d0a16 55%,#080610);font-family:'Segoe UI',Arial,sans-serif;color:#ded5c2;text-align:center;padding:20px;">
<div style="max-width:420px;background:linear-gradient(170deg,#141021,#0b0814);border:1px solid rgba(232,200,74,.4);border-radius:22px;padding:40px 28px;box-shadow:0 30px 90px rgba(0,0,0,.7);">
<div style="font-size:44px;">${emoji}</div>
<h1 style="color:#f0dc9a;font-size:24px;margin:12px 0;">${title}</h1>
<p style="line-height:2;font-size:15px;color:#cfc6b5;">${body}</p>
<a href="${back}" style="display:inline-block;margin-top:14px;background:linear-gradient(135deg,#e8c84a,#c9a52e);color:#241a02;text-decoration:none;font-weight:800;border-radius:999px;padding:12px 30px;">← חזרה לאתר</a>
</div></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", ...CORS } });

const jsonRes = (status: string, ok: boolean) =>
  new Response(JSON.stringify({ ok, status }), { status: ok ? 200 : 400, headers: { "content-type": "application/json; charset=utf-8", ...CORS } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const urlObj = new URL(req.url);
  const wantJson = urlObj.searchParams.get("format") === "json" || (req.headers.get("accept") || "").includes("application/json");
  let back = SITE + DEFAULT_BACK;
  try {
    let email = "", source = "gematria-lesson-1", ref = "";
    let purpose = "general", consent = false;
    // WIRING: תצלום-ייחוס (acquisition) + visitor_id הקנוני מגיעים מהלקוח (JSON body או שדה-טופס
    // מוסתר). אובייקט או מחרוזת-JSON — שניהם נתמכים. נשמרים ב-subscribers.acquisition ומקשרים
    // את הנרשם למסע שהוביל להרשמה. פרסינג-כשל = null (לא מפיל הרשמה).
    let acquisition: unknown = null, visitorId = "";
    const parseAcq = (v: unknown) => {
      if (!v) return null;
      if (typeof v === "object") return v;
      try { return JSON.parse(String(v)); } catch { return null; }
    };
    const ct = req.headers.get("content-type") || "";
    if (ct.includes("json")) {
      const j = await req.json();
      purpose = String(j.purpose || "general"); consent = j.consent === true;
      email = String(j.email || ""); source = String(j.source || source); back = safeBack(String(j.back || "")); ref = String(j.ref || "");
      acquisition = parseAcq(j.acquisition); visitorId = String(j.visitor_id || "");
    } else {
      const fd = await req.formData();
      purpose = String(fd.get("purpose") || "general"); consent = fd.get("consent") === "true";
      email = String(fd.get("email") || ""); source = String(fd.get("source") || source); back = safeBack(String(fd.get("back") || "")); ref = String(fd.get("ref") || "");
      acquisition = parseAcq(fd.get("acquisition")); visitorId = String(fd.get("visitor_id") || "");
    }
    if (!["general", OPENING_PURPOSE, SITE_UPDATES_PURPOSE].includes(purpose) || (source === OPENING_SOURCE && purpose !== OPENING_PURPOSE) || (source === SITE_UPDATES_SOURCE && purpose !== SITE_UPDATES_PURPOSE)) return jsonRes("invalid-purpose", false);
    if (purpose !== "general" && !consent) return jsonRes("consent-required", false);
    // Purpose-scoped consent envelopes. Never converts one purpose into another or into the general list.
    const scoped = purpose === OPENING_PURPOSE
      ? { contract: OPENING_CONTRACT, build: openingSubscriber, status: openingExistingStatus, column: "opening_updates_consented_at" }
      : purpose === SITE_UPDATES_PURPOSE
        ? { contract: SITE_UPDATES_CONTRACT, build: siteUpdatesSubscriber, status: siteUpdatesExistingStatus, column: "site_updates_consented_at" }
        : null;
    email = email.trim().toLowerCase();
    ref = ref.trim();
    if (ref) source = (source + "|ref:" + ref).slice(0, 120);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email) || email.length > 120) {
      return wantJson ? jsonRes("invalid", false) : page("המייל לא נקלט", "כתובת המייל לא נראית תקינה — נסו שוב.", back, "✋");
    }
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const res = await fetch(`${url}/rest/v1/subscribers`, {
      method: "POST",
      headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "return=minimal" },
      // acquisition נכתב רק אם התקבל — אחרת השדה נשאר null (Rank, Don't Hide: לא ממציאים ייחוס).
      body: JSON.stringify(scoped ? scoped.build(email, consent) : (acquisition ? { email, source: source.slice(0, 120), acquisition } : { email, source: source.slice(0, 120) })),
    });
    if (res.status === 201) {
      // A purpose-scoped consent never starts welcome, marketing attribution,
      // referral credits, account creation, Follow or another delivery channel.
      if (scoped) return new Response(JSON.stringify({ ok: true, status: "new", purpose, contract: scoped.contract }), { headers: { "content-type": "application/json", ...CORS } });
      // 🔗 קישור-מבקר בזמן-ההרשמה: אירוע 'signup' עם אותו visitor_id (service-role → עוקף RLS).
      //    כך אפשר לשחזר Visitor→events→signup בלי להעתיק היסטוריה ל-subscriber. לא-קריטי.
      if (visitorId) {
        try {
          await fetch(`${url}/rest/v1/subscribe_events`, {
            method: "POST",
            headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "return=minimal" },
            body: JSON.stringify({ visitor_id: visitorId, source: source.slice(0, 120), action: "signup", topic: "newsletter" }),
          });
        } catch { /* קישור לא-קריטי */ }
      }
      // ✉️ אוטומציית מייל-פתיחה — נרשם חדש מקבל מיד את מייל-הפתיחה (לא-קריטי, לא מפיל את ההרשמה)
      try { await sendWelcome(url, key, email); } catch { /* email לא קריטי */ }
      // 🎁 זיכוי-הפניה: מזמין תקין (uuid) → +100 קרדיטים (דדופ לפי מייל-מוזמן ב-RPC)
      if (/^[0-9a-fA-F-]{36}$/.test(ref)) {
        try {
          await fetch(`${url}/rest/v1/rpc/award_referral`, {
            method: "POST",
            headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" },
            body: JSON.stringify({ p_inviter: ref, p_invitee_email: email }),
          });
        } catch { /* זיכוי לא קריטי — אל תפיל את ההרשמה */ }
      }
      return wantJson ? jsonRes("new", true) : page("נרשמתם! 🎓", "נרשמתם לעדכוני סוד 1820 — הרמז הבא בדרך.", back, "🎓");
    }
    const txt = await res.text();
    if (res.status === 409 || /duplicate|unique/i.test(txt)) {
      if (scoped) {
        // Never overwrite a stranger's existing consent or undo opt-out from an anonymous form.
        const existing = await fetch(`${url}/rest/v1/subscribers?email=eq.${encodeURIComponent(email)}&select=active,unsubscribed_at,email_purposes,${scoped.column}&limit=1`, { headers: { apikey: key, authorization: `Bearer ${key}` } });
        if (!existing.ok) return jsonRes("error", false);
        const rows = await existing.json();
        const status = scoped.status(rows?.[0]);
        return new Response(JSON.stringify({ ok: status === "exists", status, purpose, contract: scoped.contract }), { status: status === "exists" ? 200 : 409, headers: { "content-type": "application/json", ...CORS } });
      }
      return wantJson ? jsonRes("exists", true) : page("אתם כבר איתנו! 🎓", "המייל הזה כבר רשום.", back, "🎓");
    }
    return wantJson ? jsonRes("error", false) : page("משהו השתבש", `נסו שוב בעוד רגע. [${res.status}]`, back, "⚠️");
  } catch (e) {
    return wantJson ? jsonRes("error", false) : page("משהו השתבש", `נסו שוב בעוד רגע. [${String(e).slice(0, 80).replace(/</g, "")}]`, back, "⚠️");
  }
});
