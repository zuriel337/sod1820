import { reserveMailSlot } from "../_shared/mailBudget337.js";
import { wrapRoyalMail } from "../_shared/royalMail.js";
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
//   • נעילת קמפיין אטומית: שורת בקרה אחת (campaign,'~campaign-lock') באותו אילוץ ייחודי. פעימה אחת פעילה לכל קמפיין, והיא קושרת את
//     הקמפיין לטביעת (מטרה, מקור, נושא, תוכן) ולגודל הקהל שאושר (expected_count). נוסח אחר או קהל אחר = 409, גם בהרצה מקבילה.
//   • מגבלת ניסיונות: MAX_ATTEMPTS לנמען (ספירה בשדה error: attempt:N). אחרי המגבלה = retry_exhausted, דורש החלטה, לא נשלח.
//   • קבוצת הנמענים נשמרת בתחילת הקמפיין: בפעימה הראשונה נרשמת שורה planned לכל נמען זכאי באותו רגע (פעולה אחת). מצטרפים
//     מאוחרים לא נכנסים לקמפיין פעיל, והסרה נבדקת מחדש לפני כל שליחה. שורת newsletter_campaigns אחת לקמפיין, מתעדכנת מצטברת.
//   • ביקורת תוכן לפני כל שליחה אמיתית (ובדוגמית/dry_run כדיווח): סימוני בדיקה, מסמך HTML שלם, לוגו כפול, אסימון אישי בגוף,
//     וקישורי שיתוף/הצטרפות שעלולים לשאת אסימון אישי. קישור מסומן data-nl-share נשאר ציבורי, בלי nlid ובלי עטיפת מעקב.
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
const MAX_ATTEMPTS = 2;                  // per recipient: the first try plus one retry, enforced from the attempt counter kept in newsletter_sends.error
const LOCK_EMAIL = "~campaign-lock";     // control row of a campaign; never a valid address, so it can never be a recipient
const SHARE_TEXT = /לשתף|שתפו|שתף|העבירו|הזמינו|הצטרפו/;
const SHARE_ATTR = /\sdata-nl-share(?=[\s=>/])/i;
const SHARE_ATTR_STRIP = /\sdata-nl-share(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/i;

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

const stripShareMarks = (html: string) => html.replace(/<a\b[^>]*>/gi, (tag) => tag.replace(SHARE_ATTR_STRIP, ""));

function trackedBodyHtml(html: string, token: string, campaign: string) {
  // A link the author marks data-nl-share is a public share/invite link: it keeps its clean address (no nlid, no click wrapper),
  // so copying or forwarding it cannot carry this recipient's personal token. The marker itself never reaches the recipient.
  const marked = html.replace(/<a\b[^>]*>/gi, (tag) => SHARE_ATTR.test(tag) ? tag.replace(SHARE_ATTR_STRIP, "").replace(/\shref=/i, " hrefkeep=") : tag);
  const rewritten = marked.replace(/href=(['"])(.*?)\1/gi, (full, quote, rawHref) => {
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
  return rewritten.replace(/\shrefkeep=/g, " href=");
}

function wrap(html: string, unsub: string, openPixel: string, purpose = "general") {
  return wrapRoyalMail(html, unsub, openPixel, purpose === "site-updates" ? "קיבלת מייל זה כי נרשמת לעדכוני האתר." : purpose === "site-openings" ? "קיבלת מייל זה כי ביקשת עדכונים על פתיחת חלקים באתר בלבד." : "קיבלת מייל זה כי נרשמת לעדכוני סוד 1820.");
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

// The exact message a recipient gets: canonical envelope, per-send tracking (general purpose only), signed unsubscribe.
async function buildMessage(to: string, html: string, token: string | null, campaign: string | null, purpose = "general") {
  const unsub = await unsubUrl(to);
  const unsubSite = await siteUnsubUrl(to);
  const bodyHtml = purpose === "general" && token && campaign ? trackedBodyHtml(html, token, campaign) : stripShareMarks(html);
  const openPixel = purpose !== "general" ? "" : token && campaign
    ? `${SUPABASE_URL}/functions/v1/nl-track?e=open&t=${encodeURIComponent(token)}&c=${encodeURIComponent(campaign)}`
    : `${SUPABASE_URL}/functions/v1/email-open?c=newsletter&e=${b64url(to)}`;
  return {
    html: wrap(bodyHtml, unsubSite, openPixel, purpose),
    headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}

async function sendOne(to: string, subject: string, html: string, token: string | null, campaign: string | null, purpose = "general"): Promise<SendOutcome> {
  const message = await buildMessage(to, html, token, campaign, purpose);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, subject, html: message.html, headers: message.headers }),
    ...(typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? { signal: AbortSignal.timeout(SEND_TIMEOUT_MS) } : {}),
  });
  if (r.ok) return { ok: true, error: null, outcome: "sent", status: r.status };
  let err = `resend_${r.status}`;
  try { err = `${err}:${(await r.text()).slice(0, 160)}`; } catch { /* noop */ }
  const outcome = r.status === 429 || r.status === 401 || r.status === 403 ? "not_sent"
    : r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 409 ? "rejected" : "uncertain";
  return { ok: false, error: err, outcome, status: r.status };
}

// ---- content audit: what must be true of a newsletter before it reaches real people ------------------
type Finding = { code: string; detail?: string };
const attrOf = (tag: string, name: string) => {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tag);
  return m ? (m[1] ?? m[2] ?? "") : "";
};
const isPixel = (tag: string) => /\bwidth\s*=\s*["']?1["']?(?=[\s/>"'])/i.test(tag);
const brandImages = (html: string) => (html.match(/<img\b[^>]*>/gi) || [])
  .filter((tag) => !isPixel(tag) && (/logo|lockup|brand/i.test(attrOf(tag, "src")) || /סוד\s*1820/.test(attrOf(tag, "alt")))).length;
const stripTags = (value: string) => value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const anchors = (html: string) => Array.from(html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi), (m) => ({ attrs: m[1], href: attrOf(m[1], "href"), text: stripTags(m[2]) }));
const shareLike = (a: { href: string; text: string }) => SHARE_TEXT.test(a.text) || /^(https?:\/\/(www\.)?sod1820\.co\.il)?\/updates\/?(\?|#|$)/i.test(a.href);
const ownSite = (href: string) => { try { const h = new URL(href, SITE).hostname.toLowerCase(); return h === "sod1820.co.il" || h === "www.sod1820.co.il"; } catch { return false; } };

// Source: the text the author supplies. Assembled: the real envelope built for a sample recipient (what recipients actually get).
async function auditContent(subject: string, html: string, purpose: string): Promise<{ ok: boolean; findings: Finding[]; assembled: Record<string, number> }> {
  const findings: Finding[] = [];
  const add = (code: string, detail?: string) => { if (!findings.some((f) => f.code === code && f.detail === detail)) findings.push({ code, ...(detail ? { detail } : {}) }); };
  if (TEST_MARKERS.test(subject) || TEST_MARKERS.test(html)) add("test_marker");
  if (/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(html)) add("full_document", "the envelope wraps a fragment; send the inner content only");
  if (brandImages(html) > 0) add("duplicate_logo", "the envelope already shows the logo");
  if (/nlid=|nl-track|newsletter-unsubscribe|\/unsubscribe\?e=/i.test(html)) add("personal_token_in_source", "a copied sample carries someone's personal link");
  if (purpose === "general") {
    for (const a of anchors(html)) {
      if (!SHARE_ATTR.test(` ${a.attrs}`) && shareLike(a) && ownSite(a.href)) add("share_link_tracked", a.href.slice(0, 120));
    }
  }
  const sample = await buildMessage("preview@example.invalid", html, "preview-token", "preview-campaign", purpose);
  const final = sample.html;
  const assembled = {
    brand_images: brandImages(final),
    unsubscribe_links: (final.match(/\/unsubscribe\?e=/g) || []).length,
    tracked_links: (final.match(/nl-track\?m=click/g) || []).length,
    full_documents: (final.match(/<html[\s>]/gi) || []).length,
  };
  if (assembled.brand_images !== 1 && !findings.some((f) => f.code === "duplicate_logo")) add("logo_count", String(assembled.brand_images));
  if (assembled.unsubscribe_links < 1) add("no_unsubscribe_link");
  if (assembled.full_documents !== 1 && !findings.some((f) => f.code === "full_document")) add("full_document");
  for (const a of anchors(final)) if (shareLike(a) && /nl-track|nlid=|preview-token/i.test(a.href)) add("share_link_personal_token", a.text.slice(0, 60));
  return { ok: findings.length === 0, findings, assembled };
}

async function fingerprint(parts: string[]) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(parts)));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

type SendRow = { id: string; email: string; status: string; token: string | null; queued_at: string | null; sent_at: string | null; error: string | null };
const DONE_STATUSES = new Set(["sent", "opened", "clicked"]);
const isDone = (r: SendRow) => !!r.sent_at || DONE_STATUSES.has(r.status);
const attemptsOf = (r: SendRow) => r.status === "planned" ? 0 : Number(/attempt:(\d+)/.exec(r.error || "")?.[1]) || 1;
const lowered = (r: SendRow) => (r.email || "").trim().toLowerCase();

// ---- campaign control row: one active pulse per campaign, content and audience bound atomically ----------
type Control = { id: string; status: string; queued_at: string | null; error: string | null };
const controlHash = (c: Control) => /(?:^|;)h:([0-9a-f]+)/.exec(c.error || "")?.[1] ?? null;
const ctlField = (c: Control, field: string) => new RegExp(`(?:^|;)${field}:([^;]*)`).exec(c.error || "")?.[1] ?? null;
const ctlPatch = (c: Control, patch: Record<string, string>) => {
  const fields = new Map<string, string>();
  for (const part of String(c.error || "").split(";")) { const i = part.indexOf(":"); if (i > 0) fields.set(part.slice(0, i), part.slice(i + 1)); }
  for (const [k, v] of Object.entries(patch)) fields.set(k, v);
  return Array.from(fields, ([k, v]) => `${k}:${v}`).join(";");
};
const leaseActive = (c: Control, now: number) => {
  const t = Date.parse(c.queued_at || "");
  return c.status === "locked" && Number.isFinite(t) && now - t <= STALE_MS;
};
async function readControl(admin: any, key: string) {
  const { data, error } = await admin.from("newsletter_sends").select("id,status,queued_at,error").eq("campaign", key).eq("email", LOCK_EMAIL).maybeSingle();
  if (error) return { error: "campaign_state_read_failed" as const, control: null };
  return { error: null, control: (data || null) as Control | null };
}
async function acquireLock(admin: any, key: string, fp: string, expected: number | null, count: number) {
  const first = await readControl(admin, key);
  if (first.error) return { ok: false as const, status: 503, error: first.error };
  let control = first.control;
  const nowIso = new Date().toISOString();
  if (!control) {
    // Rows without their control row = a campaign whose record was lost: never start it again as if it were new.
    const { data: existing, error: existingErr } = await admin.from("newsletter_sends").select("id").eq("campaign", key).limit(1);
    if (existingErr) return { ok: false as const, status: 503, error: "campaign_state_read_failed" };
    if (Array.isArray(existing) && existing.length) {
      // Either a campaign that just got its control row from a parallel pulse (re-read finds it), or one whose record was lost.
      const raced = await readControl(admin, key);
      if (raced.error) return { ok: false as const, status: 503, error: raced.error };
      if (!raced.control) return { ok: false as const, status: 409, error: "campaign_record_missing" };
      control = raced.control;
    }
  }
  if (!control) {
    // A new campaign is created only against an audience size the owner just confirmed, and only once (unique index).
    if (expected == null) return { ok: false as const, status: 400, error: "expected_count_required", count };
    if (expected !== count) return { ok: false as const, status: 409, error: "audience_count_mismatch", count };
    const { data: ins, error: insErr } = await admin.from("newsletter_sends").insert({
      campaign: key, email: LOCK_EMAIL, source: null, token: crypto.randomUUID(), status: "locked", queued_at: nowIso, error: `h:${fp};n:${expected};s:0`,
    }).select("id").single();
    if (!insErr && ins?.id) return { ok: true as const, id: String(ins.id), created: true, control: { id: String(ins.id), status: "locked", queued_at: nowIso, error: `h:${fp};n:${expected};s:0` } as Control };
    if (insErr?.code !== "23505") return { ok: false as const, status: 503, error: "lock_failed" };
    const again = await readControl(admin, key);
    if (again.error || !again.control) return { ok: false as const, status: 503, error: "lock_failed" };
    control = again.control;
  }
  if (controlHash(control) !== fp) return { ok: false as const, status: 409, error: "campaign_content_changed" };
  const staleBefore = new Date(Date.now() - STALE_MS).toISOString();
  let q = admin.from("newsletter_sends").update({ status: "locked", queued_at: nowIso }).eq("id", control.id);
  if (control.status === "released") q = q.eq("status", "released");
  else if (control.status === "locked") q = q.eq("status", "locked").lt("queued_at", staleBefore);
  else return { ok: false as const, status: 503, error: "lock_failed" };
  const { data: got, error: gotErr } = await q.select("id");
  if (gotErr) return { ok: false as const, status: 503, error: "lock_failed" };
  if (!Array.isArray(got) || !got.length) return { ok: false as const, status: 409, error: "pulse_in_progress", retry_after_seconds: Math.ceil(STALE_MS / 1000) };
  return { ok: true as const, id: String(control.id), created: false, control: control as Control };
}
async function releaseLock(admin: any, id: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { error } = await admin.from("newsletter_sends").update({ status: "released" }).eq("id", id).eq("status", "locked");
    if (!error) return true;
  }
  return false;
}

// Read-only: what the campaign key already holds. `orphans` = nobody holds the lease, so queued/sending rows are leftovers
// of a pulse that died, not work in flight. `planned` rows are the recipient snapshot taken when the campaign started.
async function readCampaignState(admin: any, key: string, orphans: boolean) {
  const { data: rows, error: rowsErr } = await admin.from("newsletter_sends").select("id,email,status,token,queued_at,sent_at,error").eq("campaign", key).limit(SENDS_READ_CAP);
  if (rowsErr) return { error: "campaign_state_read_failed" } as const;
  if ((rows || []).length >= SENDS_READ_CAP) return { error: "sends_read_truncated" } as const;
  const sends: SendRow[] = (rows || []).filter((r: SendRow) => r.email !== LOCK_EMAIL);

  const counts = { total: sends.length, planned: 0, done: 0, in_flight: 0, uncertain: 0, failed_final: 0, skipped: 0, retryable: 0, orphaned_queued: 0, orphaned_sending: 0, retry_exhausted: 0 };
  const orphanSending: SendRow[] = [];
  const resume: SendRow[] = [];
  const planned: SendRow[] = [];
  for (const row of sends) {
    if (isDone(row)) counts.done++;
    else if (row.status === "planned") { counts.planned++; planned.push(row); }
    else if (row.status === "queued") {
      if (!orphans) counts.in_flight++;
      else if (attemptsOf(row) < MAX_ATTEMPTS) { counts.orphaned_queued++; resume.push(row); } else counts.retry_exhausted++;
    }
    else if (row.status === "sending") { if (!orphans) counts.in_flight++; else { counts.orphaned_sending++; orphanSending.push(row); } }
    else if (row.status === "failed") {
      if (!String(row.error || "").startsWith("not_sent:")) counts.failed_final++;
      else if (attemptsOf(row) < MAX_ATTEMPTS) { counts.retryable++; resume.push(row); }
      else counts.retry_exhausted++;
    }
    else if (row.status === "skipped") counts.skipped++;
    else counts.uncertain++; // "uncertain" and any unknown status: fail closed, never resend
  }
  const byEmail = (a: SendRow, b: SendRow) => lowered(a).localeCompare(lowered(b));
  return { error: null, counts, orphanSending, resume: resume.sort(byEmail), planned: planned.sort(byEmail) };
}

const json422 = (error: string, extra: Record<string, unknown> = {}) => json({ error, ...extra }, 422);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    let body = await req.json().catch(() => ({}));
    const scheduled = body.action === "resume_approved";
    let uid: string | undefined;
    if (scheduled) {
      const key = Deno.env.get("FB_ADMIN_KEY");
      if (req.method !== "POST" || !key || req.headers.get("x-fb-admin-key") !== key) return json({ error: "forbidden" }, 403);
      if (!KEY_RE.test(String(body.campaign_key))) return json({error:"invalid_campaign_key"},400);
      const {data, error} = await admin.from("newsletter_sends").select("auto_payload").eq("email",LOCK_EMAIL).eq("campaign",body.campaign_key).maybeSingle();
      if (error) return json({error:"campaign_state_read_failed"},503);
      if (!data?.auto_payload) return json({scheduled:false});
      uid = data.auto_payload.owner;
      body = {...data.auto_payload, campaign_key:body.campaign_key};
    } else {
      const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
      const { data: ures } = await admin.auth.getUser(token);
      uid = ures?.user?.id;
    }
    if (!uid) return json({ error: "unauthorized" }, 401);
    const { data: prof } = await admin.from("users").select("role").eq("id", uid).maybeSingle();
    if (prof?.role !== "admin") return json({ error: "forbidden" }, 403);
    if ((scheduled || body.auto_continue) && uid !== Deno.env.get("NEWSLETTER_OWNER_ID")) return json({error:"owner_required"},403);
    const subject = String(body.subject || "").slice(0, 200);
    const html = String(body.html || "");
    const source = body.source ? String(body.source).slice(0, 60) : null;
    const testEmail = body.test_email ? String(body.test_email).trim().toLowerCase() : null;
    const dryRun = !!body.dry_run;
    const campaignKey = body.campaign_key == null ? "" : String(body.campaign_key).trim();
    const expectedRaw = body.expected_count;
    const expectedCount = Number.isInteger(expectedRaw) && expectedRaw >= 0 ? Number(expectedRaw) : null;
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
      const out: Record<string, unknown> = { count: allEmails.length, max_per_run: MAX_PER_RUN, audience: { purpose, source } };
      const fp = subject && html ? await fingerprint([purpose, source ?? "", subject, html]) : null;
      if (subject && html) { const audit = await auditContent(subject, html, purpose); out.audit = { ok: audit.ok, findings: audit.findings, assembled: audit.assembled }; out.preview_html = (await buildMessage("preview@example.invalid", html, "preview-token", "preview-campaign", purpose)).html; }
      if (campaignKey) {
        if (!KEY_RE.test(campaignKey)) return json({ error: "invalid_campaign_key" }, 400);
        const ctl = await readControl(admin, campaignKey);
        if (ctl.error) return json({ error: ctl.error }, 503);
        const active = !!ctl.control && leaseActive(ctl.control, Date.now());
        const st = await readCampaignState(admin, campaignKey, !active);
        if (st.error) return json({ error: st.error }, 503);
        const snapshot = !!ctl.control && ctlField(ctl.control, "s") === "1";
        const pending = snapshot ? st.resume.length + st.planned.length : allEmails.length;
        const content = !ctl.control ? "new" : fp == null ? "not_checked" : controlHash(ctl.control) === fp ? "match" : "changed";
        out.campaign = { key: campaignKey, content, pulse_active: active, snapshot, ...st.counts, uncertain: st.counts.uncertain + st.counts.orphaned_sending,
          pending, next_batch: Math.min(pending, MAX_PER_RUN), max_attempts: MAX_ATTEMPTS, writes: 0 };
      }
      return json(out);
    }
    if (!subject || !html) return json({ error: "missing_subject_or_body" }, 400);
    if (!RESEND_KEY) return json({ error: "not_configured" });

    if (testEmail) {
      const audit = await auditContent(subject, html, purpose);
      if (!await reserveMailSlot(admin,"newsletter",RESEND_KEY)) return json({test:true,ok:false,error:"shared_quota"});
      const result = await sendOne(testEmail, `[בדיקה] ${subject}`, html, null, null, purpose);
      return json({ test: true, ok: result.ok, error: result.error, audit: { ok: audit.ok, findings: audit.findings, assembled: audit.assembled } });
    }

    // ---- real broadcast pulse -------------------------------------------------------------
    if (!campaignKey) return json({ error: "campaign_key_required" }, 400);
    if (!KEY_RE.test(campaignKey)) return json({ error: "invalid_campaign_key" }, 400);
    const audit = await auditContent(subject, html, purpose);
    if (!audit.ok) return json422("content_audit_failed", { findings: audit.findings });

    const fp = await fingerprint([purpose, source ?? "", subject, html]);
    const lock = await acquireLock(admin, campaignKey, fp, expectedCount, allEmails.length);
    if (!lock.ok) return json({ error: lock.error, ...("count" in lock ? { count: lock.count } : {}), ...("retry_after_seconds" in lock ? { retry_after_seconds: lock.retry_after_seconds } : {}) }, lock.status);
    let released = false;
    const release = async () => { if (!released) released = await releaseLock(admin, lock.id); return released; };
    try {
      let control: Control = lock.control;
      const setControl = async (patch: Record<string, string>) => {
        for (let attempt = 0; attempt < 2; attempt++) {
          const next = ctlPatch(control, patch);
          const { error } = await admin.from("newsletter_sends").update({ error: next }).eq("id", lock.id).eq("status", "locked");
          if (!error) { control = { ...control, error: next }; return true; }
        }
        return false;
      };

      // 1) one campaign record for the whole campaign (metrics are cumulative, not one row per pulse)
      const total = Number(ctlField(control, "n"));
      let campaignId = ctlField(control, "c");
      if (!campaignId) {
        const base = purpose !== "general" ? `purpose:${purpose}` : (source || "general");
        const { data: campaign, error: campaignErr } = await admin.from("newsletter_campaigns").insert({
          subject, segment_source: `${base}|k:${campaignKey}|h:${fp}`, recipients: total, sent: 0, failed: 0, status: "sending", sent_by: uid,
        }).select("id").single();
        if (campaignErr || !campaign?.id) return json({ error: "campaign_log_failed" }, 500);
        campaignId = String(campaign.id);
        if (!await setControl({ c: campaignId })) return json({ error: "lock_failed" }, 503);
      }

      // 2) recipient snapshot, once, at the start: every address eligible right now gets a "planned" row in a single statement
      if (ctlField(control, "s") !== "1") {
        if (allEmails.length !== total) return json({ error: "audience_count_mismatch", count: allEmails.length }, 409);
        const { data: existing, error: existingErr } = await admin.from("newsletter_sends").select("id,email").eq("campaign", campaignKey).limit(2);
        if (existingErr) return json({ error: "campaign_state_read_failed" }, 503);
        if (!(existing || []).some((r: { email: string }) => r.email !== LOCK_EMAIL)) {
          const at = new Date().toISOString();
          const { error: snapErr } = await admin.from("newsletter_sends").insert([...allEmails].sort().map((email) => ({
            campaign: campaignKey, email, source, token: crypto.randomUUID(), status: "planned", queued_at: at, error: "attempt:0",
          })));
          if (snapErr) return json({ error: "snapshot_failed" }, 503);
        }
        if (!await setControl({ s: "1" })) return json({ error: "lock_failed" }, 503);
      }

      const state = await readCampaignState(admin, campaignKey, true);
      if (state.error) return json({ error: state.error }, 503);

      // Holding the lease means no pulse is running: a "sending" row is a pulse that died or lost its bookkeeping. It may or may
      // not have reached the provider, so it is never resent.
      for (const row of state.orphanSending) {
        await admin.from("newsletter_sends").update({ status: "uncertain", error: "uncertain:interrupted_before_outcome" }).eq("id", row.id).eq("status", "sending");
      }

      const pendingTotal = state.resume.length + state.planned.length;
      if (!scheduled && body.auto_continue === true) {
        if (!Number.isSafeInteger(body.approved_pending) || body.approved_pending !== pendingTotal || pendingTotal < 1) return json({error:"pending_count_changed"},409);
        const {error} = await admin.from("newsletter_sends").update({auto_payload:{subject,html,source,purpose,owner:uid}}).eq("id",lock.id).eq("status","locked");
        if(error) return json({error:"approval_write_failed"},503);
        return json({scheduled:true, remaining:pendingTotal, campaign_key:campaignKey});
      }
      const plan = [...state.resume, ...state.planned].slice(0, MAX_PER_RUN);

      const mark = async (id: string, patch: Record<string, unknown>) => {
        for (let attempt = 0; attempt < 2; attempt++) {
          const { error } = await admin.from("newsletter_sends").update(patch).eq("id", id);
          if (!error) return true;
        }
        return false;
      };

      const startedAt = Date.now();
      let sent = 0, failed = 0, newlyUncertain = 0, skipped = 0, claimedElsewhere = 0, handled = 0, bookkeepingFailed = 0, consecutiveFailures = 0, newlyExhausted = 0;
      let stoppedEarly: string | null = null;
      for (const row of plan) {
        if (Date.now() - startedAt > TIME_BUDGET_MS) { stoppedEarly = "time_budget"; break; }
        const e = lowered(row);
        const rowId = row.id;
        let attempted = false;
        const attempt = attemptsOf(row) + 1;
        try {
          // 1) claim: compare-and-set on the row's current status; only one worker can move it to queued.
          const perToken = row.token || crypto.randomUUID();
          const { data: got, error: gotErr } = await admin.from("newsletter_sends")
            .update({ status: "queued", queued_at: new Date().toISOString(), failed_at: null, error: `attempt:${attempt}`, token: perToken })
            .eq("id", rowId).eq("status", row.status).select("id");
          if (gotErr || !Array.isArray(got) || !got.length) { claimedElsewhere++; handled++; continue; }
          const exhaustedNow = attempt >= MAX_ATTEMPTS;

          // 2) eligibility and unsubscribe, read again immediately before this one send.
          const { data: fresh, error: freshErr } = await subscriberQuery().eq("email", original.get(e) || e);
          if (freshErr || !Array.isArray(fresh)) {
            failed++; if (exhaustedNow) newlyExhausted++;
            await mark(rowId, { status: "failed", failed_at: new Date().toISOString(), error: `not_sent:attempt:${attempt}:eligibility_recheck_failed` });
            if (++consecutiveFailures >= 3) { stoppedEarly = "consecutive_failures"; break; }
            continue;
          }
          if (!fresh.some((r: any) => canReceiveNewsletter(r, purpose))) {
            skipped++; handled++;
            await mark(rowId, { status: "skipped", error: "not_sent:no_longer_eligible" });
            continue;
          }

          if (!await reserveMailSlot(admin,"newsletter",RESEND_KEY)) {
            await mark(rowId,{status:row.status,error:row.error || null,queued_at:row.queued_at});
            stoppedEarly="shared_quota"; break;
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
          } else if (result.status===429 && /(?:daily|monthly)[_ -]quota/i.test(result.error || "")) {
            await mark(rowId,{status:row.status,error:row.error || null,queued_at:row.queued_at});
            stoppedEarly="shared_quota"; break;
          } else if (result.outcome === "not_sent") {
            failed++; if (exhaustedNow) newlyExhausted++;
            await mark(rowId, { status: "failed", failed_at: at, error: `not_sent:attempt:${attempt}:${result.error}`.slice(0, 220) });
            stoppedEarly = `provider_${result.status}`; break;
          } else {
            newlyUncertain++; handled++;
            await mark(rowId, { status: "uncertain", error: `uncertain:${result.error}`.slice(0, 200) });
            if (++consecutiveFailures >= 3) { stoppedEarly = "consecutive_failures"; break; }
          }
        } catch (err) {
          if (attempted) {
            newlyUncertain++; handled++;
            await mark(rowId, { status: "uncertain", error: `uncertain:${String(err)}`.slice(0, 200) });
          } else {
            failed++; if (attempt >= MAX_ATTEMPTS) newlyExhausted++;
            await mark(rowId, { status: "failed", failed_at: new Date().toISOString(), error: `not_sent:attempt:${attempt}:${String(err)}`.slice(0, 200) });
          }
          if (++consecutiveFailures >= 3) { stoppedEarly = "consecutive_failures"; break; }
        }
      }

      // Exact totals come from a fresh read of the campaign's rows, not from running sums; the arithmetic is only the fallback.
      const after = await readCampaignState(admin, campaignKey, true);
      const fallbackPending = Math.max(0, pendingTotal - handled - newlyExhausted);
      const remaining = after.error ? fallbackPending : after.resume.length + after.planned.length;
      const uncertainTotal = after.error ? state.counts.uncertain + state.orphanSending.length + newlyUncertain : after.counts.uncertain + after.orphanSending.length;
      const retryExhausted = after.error ? state.counts.retry_exhausted + newlyExhausted : after.counts.retry_exhausted;
      const unrecorded = after.error ? bookkeepingFailed : after.orphanSending.length;
      const sentTotal = after.error ? state.counts.done + sent : after.counts.done + after.orphanSending.length;
      const failedTotal = after.error ? state.counts.failed_final + failed : after.counts.failed_final + after.counts.retryable + after.counts.retry_exhausted;
      const complete = remaining === 0 && uncertainTotal === 0 && retryExhausted === 0 && unrecorded === 0;
      await admin.from("newsletter_campaigns").update({
        sent: sentTotal, failed: failedTotal, status: complete ? "sent" : remaining > 0 ? "sending" : "needs_review",
      }).eq("id", campaignId);
      if (scheduled && !after.error && remaining===0) {
        const {error} = await admin.from("newsletter_sends").update({auto_payload:null}).eq("id",lock.id).eq("status","locked");
        if(error) return json({error:"schedule_close_failed"},503);
      }
      const lockReleased = await release();
      return json({
        campaign_key: campaignKey, campaign_id: campaignId, snapshot_total: total, sent, failed, uncertain: newlyUncertain, skipped, claimed_elsewhere: claimedElsewhere,
        recipients: plan.length, remaining, uncertain_total: uncertainTotal, retry_exhausted: retryExhausted, complete,
        stopped_early: stoppedEarly, bookkeeping_failed: bookkeepingFailed, lock_released: lockReleased,
        max_per_run: MAX_PER_RUN, per_recipient_tracking: true,
      });
    } finally {
      await release();
    }
  } catch (e) {
    return json({ error: String(e).slice(0, 200) }, 500);
  }
});
