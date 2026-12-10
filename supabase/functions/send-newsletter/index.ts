import { newsletterPurpose, canReceiveNewsletter } from "../newsletter-signup/purpose.js";
// ✉️ send-newsletter — שליחת דיוור לרשימת התפוצה (subscribers) דרך Resend.
// אדמין-בלבד: מאמת את ה-JWT של הקורא ובודק role='admin' ב-users. שולח רק ל-active=true.
// מצבים:
//   dry_run=true   → מחזיר { count } (ספירת נמענים בפילוח) בלי לשלוח — לתצוגה מקדימה.
//                    עם campaign_key: מוסיף התקדמות הקמפיין (נשלח / ממתין / לא ודאי) — קריאה בלבד.
//   test_email=... → שולח עותק בודד לכתובת (בדיקה) עם הקידומת [בדיקה].
//   אחרת           → שולח עד 45 נמענים בכל הפעימה, מחייב campaign_key יציב לכל פעימות הקמפיין.
// 337_NEWSLETTER_BATCH_CONTINUATION_20261208 — המשכיות ושליחה בטוחה (EXTEND_EXISTING, בלי טבלה/עמודה חדשה):
//   • מזהה הקמפיין היציב הוא newsletter_sends.campaign (= campaign_key); האילוץ הקיים (campaign,email) הוא תפיסת הנמען האטומית.
//   • תפיסה לפני שליחה: INSERT queued (23505 = נתפס כבר → מדלגים) ואז CAS queued→sending לפני הקריאה לספק.
//   • המשך: כל פעימה מחשבת מחדש מי כבר נתפס/נשלח; מי שנשלח/נפתח/נלחץ לא נשלח שוב.
//   • תוצאה לא ודאית (timeout, רשת, 5xx, 408/409, או sending שננטש) → status=uncertain. לעולם לא נשלח שוב אוטומטית.
//   • כשל ודאי-שלא-נשלח (429/401/403, או כשל בבדיקת זכאות) → failed עם הקידומת not_sent: וניתן להמשך בפעימה הבאה.
//   • זכאות והסרה נקראות מחדש מ-subscribers לפני כל שליחה בודדת.
//   • פיקסל קמפיין: טביעת תוכן נשמרת ב-segment_source של שורת הפעימה; שינוי נושא/תוכן באמצע קמפיין נעצר (409).
// PRODUCT_TRAFFIC_FORWARD_ATTRIBUTION_CLOSURE_V1 (Human-Gate ZURIEL 2026-09-07):
// future broadcasts מקבלים per-send token אישי, src=nl+nlid על קישורי SOD1820,
// ו-tracking דרך ה-endpoint הקנוני הקיים nl-track. אין endpoint/store חדש ואין backfill.

import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: CORS });

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM = Deno.env.get("NEWSLETTER_FROM") ?? "סוד 1820 <news@sod1820.co.il>";
const SECRET = Deno.env.get("NEWSLETTER_SECRET") ?? SERVICE_KEY;
const SITE = "https://sod1820.co.il";
const MAX_PER_RUN = 45;
const STALE_MS = 15 * 60 * 1000;        // queued/sending older than this is no longer "in flight"
const TIME_BUDGET_MS = 90_000;           // stop claiming new recipients well before the platform wall clock
const SEND_TIMEOUT_MS = 10_000;
const SENDS_READ_CAP = 1000;             // PostgREST page cap; at the cap we fail closed
const KEY_RE = /^[A-Za-z0-9][A-Za-z0-9.-]{5,63}$/;   // no "_" or "%" so the LIKE lookup below is exact
const TEST_MARKERS = /\[בדיקה\]|דוגמית אישית בלבד/;

const b64url = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(email: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(email));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function unsubUrl(email: string) {
  return `${SUPABASE_URL}/functions/v1/newsletter-unsubscribe?e=${b64url(email)}&t=${await hmac(email)}`;
}
async function siteUnsubUrl(email: string) {
  return `${SITE}/unsubscribe?e=${b64url(email)}&t=${await hmac(email)}`;
}

function trackedBodyHtml(html: string, token: string, campaign: string) {
  return html.replace(/href=(['"])(.*?)\1/gi, (full, quote, rawHref) => {
    try {
      if (!rawHref || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:") || rawHref.startsWith("#")) return full;
      const target = new URL(rawHref, SITE);
      const host = target.hostname.toLowerCase();
      if (host !== "sod1820.co.il" && host !== "www.sod1820.co.il") return full;
      target.searchParams.set("src", "nl");
      target.searchParams.set("nlid", token);
      const click = `${SUPABASE_URL}/functions/v1/nl-track?m=click&t=${encodeURIComponent(token)}&c=${encodeURIComponent(campaign)}&u=${encodeURIComponent(target.toString())}`;
      return `href=${quote}${click}${quote}`;
    } catch {
      return full;
    }
  });
}

function wrap(html: string, unsub: string, openPixel: string, purpose = "general") {
  return `<div style="margin:0;padding:0;background:#f4f1ea;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ea;padding:24px 12px;border-collapse:collapse;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;border-collapse:collapse;box-shadow:0 4px 22px rgba(20,10,40,.12);">
  <tr><td style="background:#17102b;padding:26px 24px 18px;text-align:center;">
    <img src="https://sod1820.co.il/logo.png" width="94" alt="סוד 1820 — כי לה' המלוכה" style="display:block;margin:0 auto 8px;width:94px;height:auto;border:0;" />
    <div dir="rtl" style="color:#e7c96b;font-family:Georgia,'Times New Roman',serif;font-size:12.5px;letter-spacing:5px;">ס ו ד · <span dir="ltr" style="unicode-bidi:isolate;">1820</span></div>
  </td></tr>
  <tr><td style="height:4px;background:linear-gradient(90deg,#8a6d1f,#e7c96b,#8a6d1f);font-size:0;line-height:0;">&nbsp;</td></tr>
  <tr><td dir="rtl" style="padding:30px 32px 8px;font-family:Georgia,'Times New Roman',serif;color:#1b1420;line-height:1.9;font-size:16px;text-align:right;">${html}</td></tr>
  <tr><td style="padding:8px 32px 28px;">
    <div style="border-top:1px solid #ece7dc;margin:18px 0 14px;font-size:0;line-height:0;">&nbsp;</div>
    <div dir="rtl" style="font-family:Georgia,serif;font-size:12.5px;color:#8a8580;text-align:center;line-height:1.9;">
      <a href="https://sod1820.co.il" style="color:#9a7b1e;text-decoration:none;font-weight:bold;">sod1820.co.il</a> · כל הרמזים במקום אחד<br />
      ${purpose === "site-updates" ? "קיבלת מייל זה כי נרשמת לעדכוני האתר." : purpose === "site-openings" ? "קיבלת מייל זה כי ביקשת עדכונים על פתיחת חלקים באתר בלבד." : 'קיבלת מייל זה כי נרשמת לעדכוני <b style="color:#6b6660;">סוד 1820</b>.'}<br />
      <a href="${unsub}" style="color:#a8a29a;">להסרה מרשימת התפוצה</a>
    </div>
  </td></tr>
</table>
</td></tr>
</table>
${openPixel ? `<img src="${openPixel}" width="1" height="1" alt="" style="display:none!important;width:1px;height:1px;border:0;" />` : ""}
</div>`;
}

type SendOutcome = {
  ok: boolean;
  error: string | null;
  // sent: provider accepted. rejected: provider refused this message (final). not_sent: provider refused for a
  // reason that is not about the message (429/401/403) so nothing was sent and a later pulse may retry.
  // uncertain: we cannot know whether the provider queued it.
  outcome: "sent" | "rejected" | "not_sent" | "uncertain";
  status?: number;
};

async function sendOne(to: string, subject: string, html: string, token: string | null, campaign: string | null, purpose = "general"): Promise<SendOutcome> {
  const unsub = await unsubUrl(to);
  const unsubSite = await siteUnsubUrl(to);
  const bodyHtml = purpose === "general" && token && campaign ? trackedBodyHtml(html, token, campaign) : html;
  const openPixel = purpose !== "general" ? "" : token && campaign
    ? `${SUPABASE_URL}/functions/v1/nl-track?e=open&t=${encodeURIComponent(token)}&c=${encodeURIComponent(campaign)}`
    : `${SUPABASE_URL}/functions/v1/email-open?c=newsletter&e=${b64url(to)}`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM, to, subject, html: wrap(bodyHtml, unsubSite, openPixel, purpose),
      headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    }),
    ...(typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? { signal: AbortSignal.timeout(SEND_TIMEOUT_MS) } : {}),
  });
  if (r.ok) return { ok: true, error: null, outcome: "sent", status: r.status };
  let err = `resend_${r.status}`;
  try { err = `${err}:${(await r.text()).slice(0, 160)}`; } catch { /* noop */ }
  const outcome = r.status === 429 || r.status === 401 || r.status === 403 ? "not_sent"
    : r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 409 ? "rejected" : "uncertain";
  return { ok: false, error: err, outcome, status: r.status };
}

async function fingerprint(parts: string[]) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(parts)));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

type SendRow = { id: string; email: string; status: string; token: string | null; queued_at: string | null; sent_at: string | null; error: string | null };
const DONE_STATUSES = new Set(["sent", "opened", "clicked"]);
const isDone = (r: SendRow) => !!r.sent_at || DONE_STATUSES.has(r.status);

// Read-only: what the campaign key already holds. Used by dry_run and by every real pulse.
async function readCampaignState(admin: any, key: string, fp: string | null, emails: string[]) {
  const { data: prior, error: priorErr } = await admin.from("newsletter_campaigns").select("segment_source").like("segment_source", `%|k:${key}|%`).limit(500);
  if (priorErr) return { error: "campaign_state_read_failed" } as const;
  const { data: rows, error: rowsErr } = await admin.from("newsletter_sends").select("id,email,status,token,queued_at,sent_at,error").eq("campaign", key).limit(SENDS_READ_CAP);
  if (rowsErr) return { error: "campaign_state_read_failed" } as const;
  const sends: SendRow[] = rows || [];
  if (sends.length >= SENDS_READ_CAP) return { error: "sends_read_truncated" } as const;

  const hashes = new Set<string>();
  for (const r of prior || []) {
    const parts = String(r.segment_source || "").split("|");
    if (!parts.includes(`k:${key}`)) continue;
    const h = parts.find((p) => p.startsWith("h:"));
    if (h) hashes.add(h.slice(2));
  }
  const content = fp == null ? "not_checked"
    : hashes.size === 0 ? (sends.length ? "record_missing" : "new")
    : hashes.size === 1 && hashes.has(fp) ? "match" : "changed";

  const now = Date.now();
  const byEmail = new Map<string, SendRow>();
  const counts = { done: 0, in_flight: 0, uncertain: 0, failed_final: 0, skipped: 0, retryable: 0, stale_queued: 0, stale_sending: 0 };
  const staleSending: SendRow[] = [];
  const resumable = new Map<string, SendRow>();
  for (const row of sends) {
    byEmail.set((row.email || "").trim().toLowerCase(), row);
    const t = Date.parse(row.queued_at || "");
    const stale = !Number.isFinite(t) || now - t > STALE_MS;
    if (isDone(row)) counts.done++;
    else if (row.status === "queued") { if (stale) { counts.stale_queued++; resumable.set((row.email || "").trim().toLowerCase(), row); } else counts.in_flight++; }
    else if (row.status === "sending") { if (stale) { counts.stale_sending++; staleSending.push(row); } else counts.in_flight++; }
    else if (row.status === "failed") {
      if (String(row.error || "").startsWith("not_sent:")) { counts.retryable++; resumable.set((row.email || "").trim().toLowerCase(), row); }
      else counts.failed_final++;
    }
    else if (row.status === "skipped") counts.skipped++;
    else counts.uncertain++; // "uncertain" and any unknown status: fail closed, never resend
  }
  const resume = emails.filter((e) => resumable.has(e)).map((e) => ({ email: e, row: resumable.get(e)! }));
  const fresh = emails.filter((e) => !byEmail.has(e)).sort();
  return { error: null, content, counts, staleSending, resume, fresh };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: ures } = await admin.auth.getUser(token);
    const uid = ures?.user?.id;
    if (!uid) return json({ error: "unauthorized" }, 401);
    const { data: prof } = await admin.from("users").select("role").eq("id", uid).maybeSingle();
    if (prof?.role !== "admin") return json({ error: "forbidden" }, 403);

    const body = await req.json().catch(() => ({}));
    const subject = String(body.subject || "").slice(0, 200);
    const html = String(body.html || "");
    const source = body.source ? String(body.source).slice(0, 60) : null;
    const testEmail = body.test_email ? String(body.test_email).trim().toLowerCase() : null;
    const dryRun = !!body.dry_run;
    const campaignKey = body.campaign_key == null ? "" : String(body.campaign_key).trim();
    let purpose: string;
    try { purpose = newsletterPurpose(body.purpose); } catch { return json({ error: "invalid_purpose" }, 400); }

    const columns = purpose === "site-updates" ? "email,active,unsubscribed_at,email_purposes,site_updates_consented_at" : "email,active,unsubscribed_at,email_purposes,opening_updates_consented_at";
    const subscriberQuery = () => {
      let q = admin.from("subscribers").select(columns).eq("active", true).contains("email_purposes", [purpose]);
      if (source) q = q.eq("source", source);
      return q;
    };
    const { data: subs, error: subscriberError } = await subscriberQuery();
    if (subscriberError) return json({ error: "subscriber_read_failed" }, 503);
    const eligibleRows = (subs || []).filter((r: any) => canReceiveNewsletter(r, purpose));
    const original = new Map<string, string>(); // lower-cased address → stored spelling, for the pre-send re-check
    for (const r of eligibleRows as { email: string }[]) {
      const trimmed = (r.email || "").trim();
      if (trimmed && !original.has(trimmed.toLowerCase())) original.set(trimmed.toLowerCase(), trimmed);
    }
    const allEmails = [...new Set(eligibleRows.map((r: { email: string }) => (r.email || "").trim().toLowerCase()).filter(Boolean))] as string[];

    if (dryRun) {
      const out: Record<string, unknown> = { count: allEmails.length, max_per_run: MAX_PER_RUN };
      if (campaignKey) {
        if (!KEY_RE.test(campaignKey)) return json({ error: "invalid_campaign_key" }, 400);
        const fp = subject && html ? await fingerprint([purpose, source ?? "", subject, html]) : null;
        const st = await readCampaignState(admin, campaignKey, fp, allEmails);
        if (st.error) return json({ error: st.error }, 503);
        const pending = st.resume.length + st.fresh.length;
        out.campaign = { key: campaignKey, content: st.content, ...st.counts, uncertain: st.counts.uncertain + st.counts.stale_sending,
          pending, next_batch: Math.min(pending, MAX_PER_RUN), writes: 0 };
      }
      return json(out);
    }
    if (!subject || !html) return json({ error: "missing_subject_or_body" }, 400);
    if (!RESEND_KEY) return json({ error: "not_configured" });

    if (testEmail) {
      const result = await sendOne(testEmail, `[בדיקה] ${subject}`, html, null, null, purpose);
      return json({ test: true, ok: result.ok, error: result.error });
    }

    // ---- real broadcast pulse -------------------------------------------------------------
    if (!campaignKey) return json({ error: "campaign_key_required" }, 400);
    if (!KEY_RE.test(campaignKey)) return json({ error: "invalid_campaign_key" }, 400);
    if (TEST_MARKERS.test(subject) || TEST_MARKERS.test(html)) return json({ error: "test_marker_present" }, 400);

    const fp = await fingerprint([purpose, source ?? "", subject, html]);
    const state = await readCampaignState(admin, campaignKey, fp, allEmails);
    if (state.error) return json({ error: state.error }, 503);
    if (state.content === "changed") return json({ error: "campaign_content_changed" }, 409);
    if (state.content === "record_missing") return json({ error: "campaign_record_missing" }, 409);
    if (state.counts.in_flight > 0) return json({ error: "pulse_in_progress", in_flight: state.counts.in_flight, retry_after_seconds: Math.ceil(STALE_MS / 1000) }, 409);

    // A "sending" row that outlived the platform call may or may not have reached the provider: never resend it.
    let uncertain = state.counts.uncertain;
    const staleBefore = new Date(Date.now() - STALE_MS).toISOString();
    for (const row of state.staleSending) {
      const { data: marked } = await admin.from("newsletter_sends").update({ status: "uncertain", error: "uncertain:interrupted_before_outcome" })
        .eq("id", row.id).eq("status", "sending").lt("queued_at", staleBefore).select("id");
      if (Array.isArray(marked) && marked.length) uncertain++;
    }

    const pendingTotal = state.resume.length + state.fresh.length;
    const plan: { email: string; row: SendRow | null }[] = [
      ...state.resume,
      ...state.fresh.map((email: string) => ({ email, row: null })),
    ].slice(0, MAX_PER_RUN);
    const base = purpose !== "general" ? `purpose:${purpose}` : (source || "general");
    if (!plan.length) {
      return json({ campaign_key: campaignKey, sent: 0, failed: 0, uncertain: 0, skipped: 0, claimed_elsewhere: 0, recipients: 0, remaining: 0,
        uncertain_total: uncertain, complete: uncertain === 0, max_per_run: MAX_PER_RUN, per_recipient_tracking: true });
    }

    const { data: campaign, error: campaignErr } = await admin.from("newsletter_campaigns").insert({
      subject, segment_source: `${base}|k:${campaignKey}|h:${fp}`, recipients: plan.length, sent: 0, failed: 0,
      status: "sending", sent_by: uid,
    }).select("id").single();
    if (campaignErr || !campaign?.id) return json({ error: "campaign_log_failed" }, 500);

    const mark = async (id: string, patch: Record<string, unknown>) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        const { error } = await admin.from("newsletter_sends").update(patch).eq("id", id);
        if (!error) return true;
      }
      return false;
    };

    const startedAt = Date.now();
    let sent = 0, failed = 0, newlyUncertain = 0, skipped = 0, claimedElsewhere = 0, handled = 0, bookkeepingFailed = 0, consecutiveFailures = 0;
    let stoppedEarly: string | null = null;
    for (const item of plan) {
      if (Date.now() - startedAt > TIME_BUDGET_MS) { stoppedEarly = "time_budget"; break; }
      const e = item.email;
      let rowId = "";
      let attempted = false;
      try {
        // 1) claim: nobody else can hold (campaign,email) once this succeeds.
        const nowIso = new Date().toISOString();
        let perToken = item.row?.token || crypto.randomUUID();
        if (!item.row) {
          const { data: ins, error: insErr } = await admin.from("newsletter_sends").insert({
            campaign: campaignKey, email: e, source, token: perToken, status: "queued", queued_at: nowIso,
          }).select("id").single();
          if (insErr || !ins?.id) { if (insErr?.code === "23505") { claimedElsewhere++; handled++; } else failed++; continue; }
          rowId = ins.id;
        } else {
          let q = admin.from("newsletter_sends").update({ status: "queued", queued_at: nowIso, failed_at: null, error: null, token: perToken })
            .eq("id", item.row.id).eq("status", item.row.status);
          if (item.row.status === "queued") q = q.lt("queued_at", staleBefore);
          const { data: got, error: gotErr } = await q.select("id");
          if (gotErr || !Array.isArray(got) || !got.length) { claimedElsewhere++; handled++; continue; }
          rowId = item.row.id;
        }

        // 2) eligibility and unsubscribe, read again immediately before this one send.
        const { data: fresh, error: freshErr } = await subscriberQuery().eq("email", original.get(e) || e);
        if (freshErr || !Array.isArray(fresh)) {
          failed++;
          await mark(rowId, { status: "failed", failed_at: new Date().toISOString(), error: "not_sent:eligibility_recheck_failed" });
          if (++consecutiveFailures >= 3) { stoppedEarly = "consecutive_failures"; break; }
          continue;
        }
        if (!fresh.some((r: any) => canReceiveNewsletter(r, purpose))) {
          skipped++; handled++;
          await mark(rowId, { status: "skipped", error: "not_sent:no_longer_eligible" });
          continue;
        }

        // 3) record that the provider call is about to start. From here on an unknown outcome is "uncertain", not "retry".
        const { data: go, error: goErr } = await admin.from("newsletter_sends").update({ status: "sending", queued_at: new Date().toISOString() })
          .eq("id", rowId).eq("status", "queued").select("id");
        if (goErr || !Array.isArray(go) || !go.length) { claimedElsewhere++; handled++; continue; }

        attempted = true;
        const result = await sendOne(e, subject, html, perToken, campaignKey, purpose);
        const at = new Date().toISOString();
        if (result.outcome === "sent") {
          sent++; handled++; consecutiveFailures = 0;
          if (!await mark(rowId, { status: "sent", sent_at: at, error: null })) bookkeepingFailed++;
        } else if (result.outcome === "rejected") {
          failed++; handled++;
          await mark(rowId, { status: "failed", failed_at: at, error: result.error });
          if (++consecutiveFailures >= 3) { stoppedEarly = "consecutive_failures"; break; }
        } else if (result.outcome === "not_sent") {
          failed++;
          await mark(rowId, { status: "failed", failed_at: at, error: `not_sent:${result.error}` });
          stoppedEarly = `provider_${result.status}`; break;
        } else {
          newlyUncertain++; handled++;
          await mark(rowId, { status: "uncertain", error: `uncertain:${result.error}`.slice(0, 200) });
          if (++consecutiveFailures >= 3) { stoppedEarly = "consecutive_failures"; break; }
        }
      } catch (err) {
        if (attempted && rowId) {
          newlyUncertain++; handled++;
          await mark(rowId, { status: "uncertain", error: `uncertain:${String(err)}`.slice(0, 200) });
        } else {
          failed++;
          if (rowId) await mark(rowId, { status: "failed", failed_at: new Date().toISOString(), error: `not_sent:${String(err)}`.slice(0, 200) });
        }
        if (++consecutiveFailures >= 3) { stoppedEarly = "consecutive_failures"; break; }
      }
    }

    uncertain += newlyUncertain;
    const remaining = Math.max(0, pendingTotal - handled);
    await admin.from("newsletter_campaigns").update({
      sent, failed, status: newlyUncertain ? "needs_review" : failed && !sent ? "failed" : "sent",
    }).eq("id", campaign.id);
    return json({
      campaign_key: campaignKey, campaign_id: campaign.id, sent, failed, uncertain: newlyUncertain, skipped, claimed_elsewhere: claimedElsewhere,
      recipients: plan.length, remaining, uncertain_total: uncertain, complete: remaining === 0 && uncertain === 0,
      stopped_early: stoppedEarly, bookkeeping_failed: bookkeepingFailed, max_per_run: MAX_PER_RUN, per_recipient_tracking: true,
    });
  } catch (e) {
    return json({ error: String(e).slice(0, 200) }, 500);
  }
});
