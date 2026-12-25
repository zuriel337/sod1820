import { canReceiveNewsletter } from "../../../supabase/functions/newsletter-signup/purpose.js";
import { groupSuggestions } from "../maintenanceAttention2029.js";

// ADMIN_CENTER_UNIFIED_337 — the front layer: one bounded read of the existing admin readers, and the pure rules that turn it
// into a calm daily picture. Every reader is the existing one (src/lib/supabaseApi2029.js, src/lib/visits.js); a failed read is
// shown as "לא נקרא", never as zero (traffic_intelligence_law; Control Plane "נתון חסר אינו מדידה של אפס").

const finite = value => typeof value === "number" ? Number.isFinite(value) : typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value));
export const num = value => finite(value) ? Number(value) : null;

// Israel calendar day (israel_time_law) as YYYY-MM-DD.
export function israelDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
export function shiftDay(day, delta) {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + delta));
  return t.toISOString().slice(0, 10);
}

// Ranges asked for by ZURIEL: today, yesterday, week, month and a chosen range. Week and month are trailing windows that include today.
export const RANGES = Object.freeze([
  { id: "today", label: "היום" },
  { id: "yesterday", label: "אתמול" },
  { id: "week", label: "7 ימים" },
  { id: "month", label: "30 ימים" },
  { id: "custom", label: "טווח לבחירה" },
]);
export function rangeBounds(id, today = israelDay(), custom = {}) {
  if (id === "today") return { from: today, to: today };
  if (id === "yesterday") { const y = shiftDay(today, -1); return { from: y, to: y }; }
  if (id === "week") return { from: shiftDay(today, -6), to: today };
  if (id === "month") return { from: shiftDay(today, -29), to: today };
  const from = /^\d{4}-\d{2}-\d{2}$/.test(custom.from || "") ? custom.from : shiftDay(today, -29);
  const to = /^\d{4}-\d{2}-\d{2}$/.test(custom.to || "") ? custom.to : today;
  return from <= to ? { from, to } : { from: to, to: from };
}
// admin_entries_daily(p_days) returns traffic_daily rows from current_date - p_days; ask for enough days to cover `from` (max 400).
export function daysToCover(from, today = israelDay()) {
  const ms = Date.parse(`${today}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.max(1, Math.min(400, Math.round(ms / 86400000) + 1));
}
const METRICS = ["entrances", "visitors", "views", "engaged", "bounces", "searches", "bots"];
export function sumRange(rows, { from, to }) {
  const inRange = (Array.isArray(rows) ? rows : []).filter(row => typeof row?.day === "string" && row.day >= from && row.day <= to);
  const totals = Object.fromEntries(METRICS.map(key => [key, inRange.some(row => finite(row[key])) ? inRange.reduce((sum, row) => sum + (num(row[key]) || 0), 0) : null]));
  return { days: inRange.length, totals, rows: inRange, bounceRate: totals.entrances ? (totals.bounces ?? null) / totals.entrances : null };
}

// The mail gate reads through the signed-in administrator's client. A REST row cap
// can be smaller than the requested range. Never present a partial page as the total.
export async function readMailSubscribers(client) {
  const rows = [], seen = new Set();
  let total;
  do {
    const { data, count, error } = await client.from("subscribers")
      .select("id,email,name,source,active,created_at,unsubscribed_at,email_purposes,site_updates_consented_at,opening_updates_consented_at", { count: "exact" })
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(rows.length, rows.length + 499);
    if (error) throw error;
    total ??= count;
    if (!Number.isSafeInteger(total) || count !== total || !Array.isArray(data)
      || rows.length + data.length > total || (!data.length && rows.length < total)) {
      throw new Error("לא התקבלה רשימה מלאה. יש לרענן את הספירה.");
    }
    for (const row of data) {
      if (row.id == null || seen.has(row.id)) throw new Error("הרשימה השתנתה בזמן הקריאה. יש לרענן את הספירה.");
      seen.add(row.id);
      rows.push(row);
    }
  } while (rows.length < total);
  return rows;
}

// Display only. Apply consent before deduplicating, as in send-newsletter.
// The server's dry run alone determines the audience for a campaign.
export function mailingRecipients(rows, purpose) {
  const unique = new Map();
  for (const row of rows) {
    if (!canReceiveNewsletter(row, purpose)) continue;
    const email = (row.email || "").trim().toLowerCase();
    if (email && !unique.has(email)) unique.set(email, row);
  }
  return [...unique.values()];
}

// Mailing audience, by purpose, exactly as the existing send-newsletter decides it (supabase/functions/newsletter-signup/purpose.js
// canReceiveNewsletter). The admin_inbox reader returns email,name,source,active,created_at only, so purpose/consent eligibility is
// read from the server's own dry run, never guessed here; this summary only describes the list.
export function mailingSummary(subscribers, now = Date.now()) {
  const list = Array.isArray(subscribers) ? subscribers : [];
  const week = now - 7 * 86400000, month = now - 30 * 86400000;
  const bySource = new Map();
  let active = 0, new7 = 0, new30 = 0;
  for (const row of list) {
    const isActive = row?.active === true;
    if (isActive) active += 1;
    const at = Date.parse(row?.created_at || "");
    if (Number.isFinite(at) && at >= week) new7 += 1;
    if (Number.isFinite(at) && at >= month) new30 += 1;
    const key = row?.source || "(ללא מקור)";
    const entry = bySource.get(key) || { source: key, total: 0, active: 0 };
    entry.total += 1; if (isActive) entry.active += 1;
    bySource.set(key, entry);
  }
  return { total: list.length, active, inactive: list.length - active, new7, new30, sources: [...bySource.values()].sort((a, b) => b.total - a.total) };
}

// A real send is an outward action to real people. It is allowed only after a fresh server dry run for the same purpose and
// audience, an explicit typed confirmation that names the exact count, and never above the function's per-run ceiling.
export const SEND_CONFIRM_WORD = "שלח";
// 337: every pulse of one send carries the same stable campaign key (the server refuses a changed text or audience under it, and one
// pulse at a time). The dry run must be for this exact key, its content audit must be clean, and the batch is what is still pending.
export const CAMPAIGN_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9.-]{5,63}$/;
export function sendGate({ subject, html, dryRun, purpose, source, confirmText, campaignKey }) {
  if (!subject?.trim() || !html?.trim()) return { ok: false, reason: "חסרים נושא או תוכן" };
  if (!CAMPAIGN_KEY_RE.test(String(campaignKey || ""))) return { ok: false, reason: "נדרש מזהה קמפיין יציב: 6–64 תווים באנגלית, ספרות, נקודה או מקף" };
  if (!dryRun || dryRun.purpose !== purpose || (dryRun.source || null) !== (source || null) || dryRun.campaign_key !== campaignKey) return { ok: false, reason: "נדרשת ספירת נמענים עדכנית לאותו קהל ולאותו מזהה קמפיין" };
  if (!finite(dryRun.count) || Number(dryRun.count) < 1) return { ok: false, reason: "אין נמענים זכאים בקהל הזה" };
  if (!dryRun.audit || dryRun.audit.ok !== true) return { ok: false, reason: "ביקורת התוכן לא עברה: יש לתקן לפני שליחה" };
  const campaign = dryRun.campaign || null;
  if (campaign && campaign.content === "changed") return { ok: false, reason: "הנוסח שונה מהנוסח ששודר בקמפיין הזה" };
  const pending = campaign && finite(campaign.pending) ? Number(campaign.pending) : Number(dryRun.count);
  if (pending < 1) return { ok: false, reason: "אין מה לשלוח: כל הנמענים טופלו או ממתינים להחלטה" };
  const batch = Math.min(pending, Number(dryRun.max_per_run) || 45);
  if ((confirmText || "").trim() !== `${SEND_CONFIRM_WORD} ${batch}`) return { ok: false, reason: `להקליד בדיוק: ${SEND_CONFIRM_WORD} ${batch}`, batch };
  return { ok: true, batch };
}

// Campaign history: real broadcasts as rows; the automatic welcome mails (welcome-auto / welcome-backfill) as one summary; the hourly
// empty welcome rows (2,603 with 0 recipients on 1.12.2026) counted apart. Shown separately, never deleted.
const isWelcome = row => /^welcome/i.test(row?.segment_source || "");
export function campaignHistory(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const empty = list.filter(row => num(row?.recipients) === 0);
  const welcome = list.filter(row => isWelcome(row) && num(row?.recipients) !== 0);
  const sum = (items, key) => items.reduce((total, row) => total + (num(row?.[key]) || 0), 0);
  return {
    real: list.filter(row => !isWelcome(row) && num(row?.recipients) !== 0),
    emptyCount: empty.length,
    welcome: { runs: welcome.length, sent: sum(welcome, "sent"), failed: sum(welcome, "failed"), last: welcome[0]?.created_at || null },
  };
}

// What waits among the system's own recommendations: SUBJECTS, not repeated rows (the same capacity watch written a hundred times is one thing to decide).
// A cipher that asked for the library is counted as a cipher and not again as the detector's note about it.
export const systemSubjects = rows => groupSuggestions((Array.isArray(rows) ? rows : []).filter(row => row.detector !== "els_library_request"));

// Pending approvals: everything that waits for a human decision, exactly the sum the decision centre lists (ZURIEL 25.12.2026, message 189: "מונים מדויקים");
// together with the unread site messages of the tile beside it, it is the centre's own total. The maintenance recommendations are therefore inside, counted by
// subject ("בלי להציף"). Automatic journey drafts (801 on 1.12.2026) wait for nobody and stay beside the total.
export function pendingApprovals(command, suggestions, places, desk) {
  const k = command?.counters || {};
  const items = [
    ["place_comments", "תגובות", Array.isArray(places) ? places.filter(row => row?.comment).length : null, true],
    ["place_contributions", "תרומות", Array.isArray(places) ? places.filter(row => !row?.comment).length : null, true],
    ["recommendations_pending", "המלצות מטטרון", k.recommendations_pending, true],
    ["system_suggestions", "המלצות מערכת", Array.isArray(suggestions) ? systemSubjects(suggestions).length : null, true],
    ["hints_pending", "רמזים מהקהילה", k.hints_pending, true],
    ["library_requests", "צפנים לספרייה", desk?.ciphers, true],
    ["fault_reports", "דיווחים", desk?.reports, true],
    ["zuriel_definitions", "הגדרות ממתינות", k.zuriel_definitions, true],
    ["journey_drafts", "טיוטות מסע אוטומטיות", k.journey_drafts, false],
  ].map(([id, label, value, counted]) => ({ id, label, value: num(value), counted }));
  const known = items.filter(row => row.counted && row.value != null);
  return { items, partial: known.length < items.filter(row => row.counted).length, total: known.length ? known.reduce((sum, row) => sum + row.value, 0) : null, beside: items.filter(row => !row.counted && row.value) };
}

// Anomalies from the existing health summary: unhandled security alerts and background runs that failed in the last day.
export function anomalies(health) {
  if (!health || typeof health !== "object") return null;
  const out = [];
  const unacked = num(health.security?.unacked);
  if (unacked) out.push({ id: "security", label: `${unacked} התראות אבטחה שטרם טופלו`, level: "warn" });
  for (const job of Array.isArray(health.cron) ? health.cron : []) {
    const failures = num(job?.failures_24h ?? job?.failed_24h);
    if (job?.active && ((failures && failures > 0) || /fail/i.test(job?.last_status || ""))) out.push({ id: `cron:${job.job_name}`, label: `ריצת רקע ${job.job_name}: ${job.last_status || "כשלים"}`, level: "warn" });
  }
  const guard = health.usage?.storage_egress_guard?.state;
  if (guard && !/OK|NORMAL|NO_HOURLY_DATA/i.test(guard)) out.push({ id: "egress", label: `תעבורה החוצה: ${guard}`, level: "warn" });
  return out;
}

// The front read: each reader independently (Promise.allSettled), each with its own state. `api` is injected so the contract is
// testable without a network; the page passes the existing readers.
export const FRONT_READS = Object.freeze(["now", "days", "inbox", "users", "command", "suggestions", "places", "desk", "health"]);
export async function readAdminFront(api, { today = israelDay() } = {}) {
  const reads = {
    now: () => api.getRealtimeNow(5),
    days: () => api.getEntriesDaily(40),
    inbox: () => api.getAdminInbox(),
    users: () => api.getRetention(30),
    command: () => api.getCommandCenter(),
    suggestions: () => api.adminSuggestionsList("pending", 200),
    places: () => api.readPlaceApprovals(),
    desk: () => api.readDesk(),
    health: () => api.getSystemHealth(),
  };
  const settled = await Promise.allSettled(FRONT_READS.map(key => Promise.resolve().then(reads[key])));
  const state = { today, readAt: new Date().toISOString() };
  FRONT_READS.forEach((key, index) => {
    const result = settled[index];
    state[key] = result.status === "fulfilled" && result.value != null ? { ok: true, data: result.value } : { ok: false };
  });
  return state;
}

// Front tiles: few, calm, each one opens its gate. A tile without a reading says so.
export function frontTiles(front) {
  const today = front?.today || israelDay();
  const days = front?.days?.ok ? front.days.data : null;
  const todayRange = days ? sumRange(days, { from: today, to: today }) : null;
  const yesterday = days ? sumRange(days, { from: shiftDay(today, -1), to: shiftDay(today, -1) }) : null;
  const week = days ? sumRange(days, { from: shiftDay(today, -6), to: today }) : null;
  const inbox = front?.inbox?.ok ? front.inbox.data : null;
  const mail = inbox ? mailingSummary(inbox.subscribers) : null;
  const retention = front?.users?.ok ? front.users.data : null;
  const approvals = pendingApprovals(front?.command?.ok ? front.command.data : null, front?.suggestions?.ok ? front.suggestions.data : null, front?.places?.ok ? front.places.data : null, front?.desk?.ok ? front.desk.data : null);
  const anomalyList = anomalies(front?.health?.ok ? front.health.data : null);
  return [
    { id: "now", gate: "analytics", label: "באתר עכשיו", value: front?.now?.ok ? num(front.now.data.now_visitors) : null, note: front?.now?.ok ? `${num(front.now.data.last30_visitors) ?? "—"} בחצי השעה האחרונה` : "לא נקרא" },
    { id: "today", gate: "analytics", label: "כניסות היום", value: todayRange?.totals.entrances ?? null, note: yesterday ? `אתמול ${yesterday.totals.entrances ?? "—"} · שבוע ${week?.totals.entrances ?? "—"}` : "לא נקרא",
      previous: yesterday?.totals.entrances ?? null, series: days ? sumRange(days, { from: shiftDay(today, -29), to: today }).rows.map(row => ({ day: row.day, value: num(row.entrances) })) : null },
    { id: "registered", gate: "users", label: "רשומים", value: num(retention?.reg_total), note: retention ? `${num(retention.reg_active_7d) ?? "—"} פעילים בשבוע` : "לא נקרא" },
    // admin_inbox caps its subscriber list at 1,000 rows (1,048 on 1.12.2026): the active total is its exact subscriber_count; the list
    // (newest first) only serves "new this week".
    { id: "mail", gate: "mail", label: "רשימת תפוצה פעילה", value: inbox ? num(inbox.subscriber_count) : null, note: mail ? `${mail.new7} חדשים בשבוע` : "לא נקרא" },
    { id: "inbox", gate: "inbox", label: "פניות שלא נקראו", value: inbox ? num(inbox.unread) : null, note: inbox ? "מהאתר ומדיווחי תקלות" : "לא נקרא", attention: num(inbox?.unread) > 0 },
    { id: "approvals", gate: "inbox", label: "ממתינים לאישורך", value: approvals.total, note: approvals.total == null ? "לא נקרא" : [...(approvals.partial ? ["חלק מהמקורות לא נקראו"] : []), ...[...approvals.items.filter(row => row.counted && row.value), ...approvals.beside].map(row => `${row.label} ${row.value}`)].slice(0, 3).join(" · ") || "אין", attention: approvals.total > 0 },
    { id: "anomalies", gate: "health", label: "חריגות", value: anomalyList ? anomalyList.length : null, note: anomalyList ? anomalyList[0]?.label || "לא נמצאה חריגה בקריאה הזו" : "לא נקרא", attention: anomalyList?.length > 0 },
  ];
}

// A bounded, deterministic digest for Raziel (counts only; no names, emails or message bodies), in the attention-digest shape that
// the existing raziel-attention function already formats (fmtDigest: mode, scope, total, by_source, by_tier, sample). Raziel reads,
// analyses and recommends; it changes nothing (raziel-attention is read-only and admin-gated).
export function adminDigest(front) {
  const tiles = frontTiles(front);
  const approvals = pendingApprovals(front?.command?.ok ? front.command.data : null, front?.suggestions?.ok ? front.suggestions.data : null, front?.places?.ok ? front.places.data : null, front?.desk?.ok ? front.desk.data : null);
  const anomalyList = anomalies(front?.health?.ok ? front.health.data : null) || [];
  const unread = FRONT_READS.filter(key => !front?.[key]?.ok);
  const sample = anomalyList.slice(0, 8).map((row, index) => ({ id: `a${index + 1}`, source: "חריגה", tier: row.level, writer: "מערכת", title: row.label }));
  return {
    mode: "admin_front",
    scope: "ALL",
    scope_note: `תמונת המצב של מרכז הניהול ליום ${front?.today || "—"}: מספרים בלבד. מקורות שלא נקראו: ${unread.length ? unread.join(", ") : "אין"}. נתון שלא נקרא אינו אפס.`,
    total: approvals.total ?? 0,
    sample_count: sample.length,
    by_source: Object.fromEntries(tiles.map(tile => [tile.label, tile.value ?? "לא נקרא"])),
    by_tier: Object.fromEntries(approvals.items.map(row => [row.label, row.value ?? "לא נקרא"])),
    duplicate_flagged_count: 0,
    sample,
  };
}
