// AC1 (ZURIEL 2.12.2026): the "connected services" list reports what the EXISTING health reader measured (getSystemHealth → admin_system_health),
// never a sentence written in the code. A service with no reader here says "לא נבדק כאן". A job that ran is evidence of a run, not of delivery.
const findJob = (cron, name) => Array.isArray(cron) ? cron.find(j => j?.job_name === name) || null : null;
const num = v => v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
const STATUS = { succeeded: "הצליחה", failed: "נכשלה", running: "רצה", starting: "התחילה" };
const status = s => STATUS[s] || (s ? String(s) : "ללא ריצה רשומה");
function jobText(cron, name, when) {
  const j = findJob(cron, name);
  if (!j) return `המשימה ${name} לא נמצאה בקריאה`;
  return `${name}: ${j.active ? "פעילה" : "כבויה"} · ריצה אחרונה ${j.last_run_at ? when(j.last_run_at) : "אין"} (${status(j.last_status)}) · כשלים ב־24 שעות: ${num(j.failures_24h) ?? "—"}`;
}
const unmeasured = (name, role) => ({ name, role, measured: false, text: "לא נבדק כאן" });

export function serviceEvidence(d, when = v => String(v)) {
  if (!d || typeof d !== "object") return null;
  const usd = num(d.usage?.ai_cost_usd_7d), bandwidth = num(d.usage?.vercel_bandwidth_mb_est_7d);
  const outbox = d.communications && typeof d.communications === "object" ? d.communications : null;
  const waJobs = Array.isArray(d.bots?.cron) ? d.bots.cron : null;
  const waParts = [];
  if (waJobs) waParts.push(`${waJobs.filter(j => j?.active).length} מתוך ${waJobs.length} משימות פעילות`);
  if (outbox) waParts.push(`הודעות: ${num(outbox.sent) ?? 0} סומנו כנשלחו (תיעוד שליחה, לא אישור מסירה), ${num(d.bots?.outbox_pending) ?? 0} ממתינות, ${num(d.bots?.outbox_failed) ?? 0} כושלות`);
  return [
    { name: "Supabase", role: "מסד, אימות, אחסון ו־Edge Functions", measured: d.db != null,
      text: d.db != null ? `חיבורים ${num(d.db.connections) ?? "—"}/${num(d.db.max_connections) ?? "—"} · דגימה ${d.generated_at ? when(d.generated_at) : "ללא זמן"}` : "לא נבדק כאן" },
    { name: "Vercel", role: "פריסה, דומיינים ו־Web Analytics", measured: false,
      text: bandwidth === null ? "לא נבדק כאן" : `לא נבדק כאן. תעבורה משוערת ב־7 ימים: ${bandwidth.toLocaleString("he-IL")} MB (הערכה)` },
    { name: "Google Analytics 4", role: "סנכרון יומי (ga4-daily-server-sync)", measured: !!findJob(d.cron, "ga4-daily-server-sync"), text: jobText(d.cron, "ga4-daily-server-sync", when) },
    { name: "Google Search Console", role: "סנכרון יומי (gsc-daily-sync)", measured: !!findJob(d.cron, "gsc-daily-sync"), text: jobText(d.cron, "gsc-daily-sync", when) },
    { name: "Resend", role: "דיוור, ברכה ותשובות", measured: !!(findJob(d.cron, "reply-email-auto") || findJob(d.cron, "page-ready-auto")),
      text: `${jobText(d.cron, "reply-email-auto", when)}; ${jobText(d.cron, "page-ready-auto", when)}. ראיה לריצה, לא למסירה.` },
    { name: "Anthropic", role: "רזיאל, ניתוחים ותמלול מטא־דאטה", measured: usd !== null,
      text: usd === null ? "לא נבדק כאן" : `עלות ב־7 ימים: $${usd.toFixed(2)} (${d.usage?.ai_cost_basis === "EXACT" ? "מדידה מדויקת" : "בסיס המדידה לא ידוע"})` },
    { name: "WhatsApp", role: "קליטת ערוצים ובוטים", measured: waParts.length > 0, text: waParts.length ? waParts.join(" · ") : "לא נבדק כאן" },
    unmeasured("Meta / Facebook", "שיתוף ופרסום"),
    unmeasured("Microsoft Clarity", "הקלטות ומפות חום"),
  ];
}
