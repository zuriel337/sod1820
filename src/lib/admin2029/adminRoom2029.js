// ADMIN_COMMAND_ROOM_337 (ZURIEL 22.12.2026) — the pure model of the royal command room on /admin.
// Twelve domains, one explainable priority order, and for every number its definition and real source. This module adds no store,
// no RPC and no permission: it only shapes what the existing admin readers already return (adminFront2029 + the room reads below).
// A read that failed is "לא נקרא", never zero and never "calm".
import { israelDay, shiftDay, num, mailingSummary, pendingApprovals, systemSubjects } from "./adminFront2029.js";

export const ROOM_GROUPS = Object.freeze([
  { id: "people", label: "העם", domains: ["traffic", "researchers", "content"] },
  { id: "mind", label: "התבונה", domains: ["raziel", "agents", "tasks"] },
  { id: "realm", label: "הממלכה", domains: ["journal", "releases", "costs"] },
  { id: "fort", label: "המבצר", domains: ["resources", "security", "incidents"] },
]);

const d = (id, label, icon, gate, group, tool = null) => Object.freeze({ id, label, icon, gate, group, tool });
export const DOMAINS = Object.freeze([
  d("traffic", "תנועה", "graph", "analytics", "people"),
  d("researchers", "חוקרים", "community", "users", "people"),
  d("content", "תוכן", "posts", "content", "people"),
  d("raziel", "רזיאל", "raziel", "raziel", "mind"),
  d("agents", "סוכנים", "spark", "raziel", "mind", "agents"),
  d("tasks", "משימות", "check", "settings", "mind", "journal"),
  d("journal", "יומן", "journal", "settings", "realm", "journal"),
  d("releases", "שחרורים", "upgrade", "settings", "realm"),
  d("costs", "עלויות", "shapes", "raziel", "realm"),
  d("resources", "משאבים", "layers", "health", "fort"),
  d("security", "אבטחה", "privacy", "health", "fort"),
  d("incidents", "תקלות", "issue", "health", "fort"),
]);
export const domainById = id => DOMAINS.find(row => row.id === id) || null;

export const LEVELS = Object.freeze({
  critical: { label: "דחוף", rank: 3 },
  attention: { label: "לטיפול", rank: 2 },
  calm: { label: "תקין", rank: 1 },
  unknown: { label: "לא נקרא", rank: 0 },
});

// The room reads (second wave). Each is an existing reader or a head count on an admin-readable table.
export const ROOM_READS = Object.freeze(["aiCost", "aiPulse", "agents", "work", "capacity", "posts", "contributions", "writers", "hints"]);
export async function readAdminRoom(api, onEach = null) {
  const settled = await Promise.allSettled(ROOM_READS.map(key => Promise.resolve().then(() => api[key]()).finally(() => onEach?.(key))));
  const state = { readAt: new Date().toISOString() };
  ROOM_READS.forEach((key, index) => {
    const result = settled[index];
    state[key] = result.status === "fulfilled" && result.value != null ? { ok: true, data: result.value } : { ok: false };
  });
  return state;
}

const okData = (bag, key) => bag?.[key]?.ok ? bag[key].data : null;
const sum = (rows, key) => (rows || []).reduce((total, row) => total + (num(row?.[key]) || 0), 0);
const n = value => value == null ? "—" : Number(value).toLocaleString("he-IL");
// Hebrew counting: one of a thing is written as a phrase, never "1 things".
export const cnt = (value, one, many) => Number(value) === 1 ? one : `${n(value)} ${many}`;
export const gb = bytes => bytes == null ? null : Math.round((Number(bytes) / 1024 ** 3) * 100) / 100;
export const mb = bytes => bytes == null ? null : Math.round(Number(bytes) / 1024 ** 2);
export const usd = value => value == null ? "—" : `$${Number(value).toLocaleString("he-IL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
// How a domain's headline number is written: unread is "—" (never 0), a capped count says so, money and decimals keep their form.
export function showValue(domain) {
  const value = domain?.value;
  if (value == null) return "—";
  if (domain.format === "usd") return usd(value);
  const text = Number(value).toLocaleString("he-IL", domain.format === "decimal" ? { maximumFractionDigits: 2 } : undefined);
  return domain.capped ? `${text}+` : text;
}
export function ageDays(iso, now = Date.now()) {
  const at = Date.parse(iso || "");
  return Number.isFinite(at) ? Math.max(0, Math.floor((now - at) / 864e5)) : null;
}
const oldest = (rows, pick = row => row?.created_at) => {
  let best = null;
  for (const row of rows || []) { const at = Date.parse(pick(row) || ""); if (Number.isFinite(at) && (best == null || at < best)) best = at; }
  return best == null ? null : new Date(best).toISOString();
};
const waitText = days => days == null ? null : days === 0 ? "הגיעה היום" : days === 1 ? "הוותיקה ממתינה יום" : `הוותיקה ממתינה ${n(days)} ימים`;

// Work-log states, in the words the log itself uses (same ladder as closure2029.js WORK_BUCKETS).
const WAITING_RE = /AWAITING|WAITING|BLOCKED|READY_FOR|ממתין|חסום|לאישור/i;
const ACTIVE_RE = /IN_PROGRESS|^BEFORE|CLAIM|WORKING|בעבודה/i;
const CLOSED_RE = /^AFTER|\b(COMPLETED|DONE|VERIFIED|CLOSED|SUPERSEDED|DOCUMENTED)\b|הושלם|נסגר/i;
export function taskStates(rows) {
  const latest = new Map();
  for (const row of rows || []) {
    if (!row?.task_key) continue;
    const seen = latest.get(row.task_key);
    if (!seen || Date.parse(row.created_at) > Date.parse(seen.created_at)) latest.set(row.task_key, row);
  }
  const tasks = [...latest.values()].map(row => {
    const status = String(row.status || "");
    const state = WAITING_RE.test(status) ? "waiting" : CLOSED_RE.test(status) ? "closed" : ACTIVE_RE.test(status) ? "active" : "other";
    return { taskKey: row.task_key, actor: row.from_actor || null, at: row.created_at, status, topic: row.topic || "", state };
  }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const count = state => tasks.filter(t => t.state === state).length;
  return { tasks, waiting: count("waiting"), active: count("active"), closed: count("closed") };
}

const dayKey = iso => { const t = Date.parse(iso || ""); return Number.isFinite(t) ? israelDay(new Date(t)) : null; };
function perDay(rows, days, today, pick = row => row.created_at) {
  const out = new Map();
  for (let i = days - 1; i >= 0; i--) out.set(shiftDay(today, -i), 0);
  for (const row of rows || []) { const key = dayKey(pick(row)); if (out.has(key)) out.set(key, out.get(key) + 1); }
  return [...out].map(([day, value]) => ({ day, value }));
}

// ── The twelve domains ──────────────────────────────────────────────────────
// Each: { value, unit, secondary, level, why, series, seriesLabel, details:[{label,value}], source:{reader,table,law,readAt}, actions }
export function buildDomains({ front, room, board, now = Date.now() }) {
  const today = front?.today || israelDay(new Date(now));
  const frontAt = front?.readAt || null, roomAt = room?.readAt || null;
  const days = okData(front, "days");
  const live = okData(front, "now");
  const users = okData(front, "users");
  const health = okData(front, "health");
  const out = {};
  const make = (id, row) => { out[id] = { ...domainById(id), level: "unknown", value: null, unit: "", secondary: null, series: null, history: null, seriesLabel: "", details: [], actions: [], why: null, ...row }; };

  // traffic
  {
    const range = (from, to) => (days || []).filter(r => r.day >= from && r.day <= to);
    const todayRows = days ? range(today, today) : [], yRows = days ? range(shiftDay(today, -1), shiftDay(today, -1)) : [];
    const prior = days ? range(shiftDay(today, -8), shiftDay(today, -2)) : [];
    const yesterday = yRows.length ? sum(yRows, "entrances") : null;
    const priorAvg = prior.length >= 5 ? sum(prior, "entrances") / prior.length : null;
    const drop = yesterday != null && priorAvg && yesterday < priorAvg * 0.6;
    const entrancesToday = todayRows.length ? sum(todayRows, "entrances") : null;
    make("traffic", {
      value: live ? num(live.now_visitors) : null, unit: "באתר עכשיו",
      secondary: days ? `היום ${n(entrancesToday)} · אתמול ${n(yesterday)}` : "כניסות: לא נקרא",
      level: !live && !days ? "unknown" : drop ? "attention" : "calm",
      why: drop ? `אתמול ${n(yesterday)} כניסות, פחות מ־60% מהממוצע של השבוע שלפניו` : null,
      series: days ? range(shiftDay(today, -29), today).map(r => ({ day: r.day, value: num(r.entrances) })) : null, seriesLabel: "כניסות ב־30 יום",
      entrancesToday, entrancesYesterday: yesterday,
      history: days ? { unit: "כניסות ביום", rows: range(shiftDay(today, -29), today).map(r => ({ day: r.day, value: num(r.entrances) })) } : null,
      details: [
        { label: "באתר ב־5 הדקות האחרונות", value: live ? n(num(live.now_visitors)) : "לא נקרא" },
        { label: "בחצי השעה האחרונה", value: live ? n(num(live.last30_visitors)) : "לא נקרא" },
        { label: "כניסות היום", value: n(entrancesToday) },
        { label: "כניסות אתמול", value: n(yesterday) },
        { label: "ממוצע יומי, 7 ימים שלפני אתמול", value: priorAvg == null ? "—" : n(Math.round(priorAvg)) },
        { label: "כניסות ב־30 יום", value: days ? n(sum(range(shiftDay(today, -29), today), "entrances")) : "—" },
      ],
      source: { reader: "admin_realtime_now · admin_entries_daily", table: "events · traffic_daily", law: "traffic_intelligence_law", readAt: frontAt },
    });
  }

  // researchers
  {
    const writers = okData(room, "writers");
    make("researchers", {
      value: users ? num(users.reg_total) : null, unit: "רשומים",
      secondary: users ? cnt(num(users.reg_active_7d), "פעיל אחד השבוע", "פעילים השבוע") : "לא נקרא",
      level: users ? "calm" : "unknown",
      meter: users && num(users.reg_total) ? (num(users.reg_active_30d) || 0) / num(users.reg_total) : null,
      meterLabel: "פעילים ב־30 יום מתוך הרשומים",
      details: [
        { label: "חשבונות רשומים", value: users ? n(num(users.reg_total)) : "לא נקרא" },
        { label: "פעילים ביממה", value: users ? n(num(users.reg_active_1d)) : "—" },
        { label: "פעילים ב־7 ימים", value: users ? n(num(users.reg_active_7d)) : "—" },
        { label: "פעילים ב־30 יום", value: users ? n(num(users.reg_active_30d)) : "—" },
        { label: "כרטיסי כותב פעילים", value: writers ? n(num(writers.count)) : "לא נקרא" },
      ],
      source: { reader: "admin_retention", table: "auth.users · user_activity · contributors", law: "person_foundation_contract_law", readAt: frontAt },
    });
  }

  // content
  {
    const posts = okData(room, "posts");
    const cutoff30 = now - 30 * 864e5;
    const recentDates = posts?.dates || [];
    const in30 = posts ? recentDates.filter(date => Date.parse(date) >= cutoff30).length : null;
    const lastAge = posts?.recent?.[0]?.date ? ageDays(posts.recent[0].date, now) : null;
    const weeks = posts ? Array.from({ length: 12 }, (_, i) => {
      const end = now - (11 - i) * 7 * 864e5, start = end - 7 * 864e5;
      return { day: israelDay(new Date(end)), value: recentDates.filter(date => { const t = Date.parse(date); return t > start && t <= end; }).length };
    }) : null;
    make("content", {
      value: in30, unit: "פוסטים ב־30 יום",
      secondary: posts ? `${n(num(posts.total))} פוסטים בסך הכול${lastAge == null ? "" : lastAge === 0 ? " · האחרון היום" : ` · האחרון לפני ${n(lastAge)} ימים`}` : "לא נקרא",
      level: !posts ? "unknown" : lastAge != null && lastAge > 7 ? "attention" : "calm",
      why: posts && lastAge != null && lastAge > 7 ? `לא פורסם פוסט ${n(lastAge)} ימים` : null,
      quietDays: lastAge, series: weeks, seriesLabel: "פוסטים לשבוע, 12 שבועות", seriesKind: "bars",
      history: posts ? { unit: "פוסטים ביום", rows: perDay(recentDates, 30, today, date => date) } : null,
      details: [
        { label: "פוסטים בסך הכול", value: posts ? n(num(posts.total)) : "לא נקרא" },
        { label: "פוסטים ב־30 יום", value: n(in30) },
        ...(posts?.recent || []).slice(0, 5).map(p => ({ label: p.title || "ללא כותרת", value: dayKey(p.date) || "—", href: p.slug ? `/post/${encodeURIComponent(p.slug)}` : null })),
      ],
      source: { reader: "posts (קריאה)", table: "public.posts", law: "publishing_conventions", readAt: roomAt },
    });
  }

  // raziel
  {
    const pulse = okData(room, "aiPulse");
    const up = num(pulse?.up) || 0, down = num(pulse?.down) || 0;
    make("raziel", {
      value: pulse ? num(pulse.analyses) : null, unit: "ניתוחים ב־30 יום",
      secondary: pulse ? `${cnt(num(pulse.users), "משתמש אחד", "משתמשים")} · 👍 ${n(up)} · 👎 ${n(down)}` : "לא נקרא",
      level: !pulse ? "unknown" : down > up ? "attention" : "calm",
      why: down > up ? "יותר משובים שליליים מחיוביים" : null, down,
      details: pulse ? [
        { label: "ניתוחים", value: n(num(pulse.analyses)) },
        { label: "משתמשים שונים", value: n(num(pulse.users)) },
        { label: "שיעור המשך שיחה", value: pulse.continue_rate == null ? "—" : `${n(num(pulse.continue_rate))}%` },
        { label: "משוב חיובי / שלילי", value: `${n(up)} / ${n(down)}` },
        { label: "דירוגי מנהל טובים / חלשים", value: `${n(num(pulse.admin_good))} / ${n(num(pulse.admin_bad))}` },
      ] : [],
      source: { reader: "admin_ai_pulse", table: "ai_analysis_log", law: "raziel_routing_law", readAt: roomAt },
    });
  }

  // agents
  {
    const agents = okData(room, "agents");
    const week = now - 7 * 864e5;
    const activeWeek = agents ? agents.filter(a => Date.parse(a.last_activity || "") >= week).length : null;
    const cost30 = agents ? sum(agents, "cost_ils_30d") : null;
    make("agents", {
      value: activeWeek, unit: "פעילים ב־7 ימים",
      secondary: agents ? `${n(agents.length)} סוכנים רשומים · ₪${n(Math.round(cost30 * 100) / 100)} ב־30 יום` : "לא נקרא",
      level: agents ? "calm" : "unknown",
      series: agents ? [...agents].sort((a, b) => (num(b.calls_30d) || 0) - (num(a.calls_30d) || 0)).slice(0, 10).map(a => ({ day: a.display_name || a.agent, value: num(a.calls_30d) || 0 })) : null,
      seriesLabel: "קריאות ב־30 יום, עשרת הפעילים", seriesKind: "bars",
      details: (agents || []).slice(0, 8).map(a => ({ label: a.display_name || a.agent, value: `${n(num(a.calls_30d) || 0)} קריאות · ₪${n(num(a.cost_ils_30d) || 0)}` })),
      actions: [{ label: "כל הסוכנים", tool: "agents" }],
      source: { reader: "admin_agents_dashboard", table: "admin_agents (agent_token_costs)", law: "raziel_routing_law", readAt: roomAt },
    });
  }

  // tasks + journal
  const work = okData(room, "work");
  const states = work ? taskStates(work) : null;
  make("tasks", {
    value: states ? states.waiting : null, unit: "ממתינות להכרעה או חסומות",
    secondary: states ? `${n(states.active)} בעבודה · ${n(states.closed)} נסגרו` : "לא נקרא",
    level: !states ? "unknown" : states.waiting > 0 ? "attention" : "calm",
    why: states?.waiting ? "משימות שהשורה האחרונה שלהן ממתינה או חסומה" : null,
    parts: states ? [
      { label: "ממתינות", value: states.waiting, tone: "attention" },
      { label: "בעבודה", value: states.active, tone: "calm" },
      { label: "נסגרו", value: states.closed, tone: "done" },
    ] : null,
    details: (states?.tasks || []).filter(t => t.state === "waiting").slice(0, 8).map(t => ({ label: t.topic || t.taskKey, value: `${t.actor || "—"} · ${dayKey(t.at) || "—"}` })),
    actions: [{ label: "יומן ומשימות", tool: "journal" }],
    source: { reader: "get_work_log_current", table: "work_log (100 אחרונות + פתוחות 14 יום)", law: "inter_agent_coordination_law", readAt: roomAt },
  });
  {
    const rows24 = work ? work.filter(r => Date.parse(r.created_at) >= now - 864e5).length : null;
    const last = work?.length ? [...work].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0] : null;
    // The read holds the latest 100 rows (and older open ones), so days at or before the cut are unknown, not quiet.
    const cut = work && work.length >= 100 ? dayKey([...work].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[99].created_at) : null;
    make("journal", {
      value: rows24, unit: "רשומות ב־24 שעות", capped: work && work.length >= 100 && rows24 >= 100,
      secondary: last ? `אחרונה: ${last.from_actor || "—"} · ${new Date(last.created_at).toLocaleTimeString("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" })}` : "לא נקרא",
      level: !work ? "unknown" : "calm",
      series: work ? perDay(work, 14, today) : null, seriesLabel: "רשומות ליום (מתוך הרשומות שנקראו)", seriesKind: "bars",
      history: work ? { unit: "רשומות ביום", rows: perDay(work, 30, today).filter(r => cut ? r.day > cut : r.day >= (dayKey(oldest(work)) || today)) } : null,
      details: (work || []).slice(0, 8).map(r => ({ label: r.topic || r.task_key, value: `${r.from_actor || "—"} · ${dayKey(r.created_at) || "—"}` })),
      actions: [{ label: "יומן ומשימות", tool: "journal" }],
      source: { reader: "get_work_log_current", table: "work_log", law: "inter_agent_coordination_law", readAt: roomAt },
    });
  }

  // releases (the closure gate's snapshot, with its own date)
  {
    const prs = board?.prs || [];
    const count = (...cls) => prs.filter(p => cls.includes(p.cls)).length;
    const ready = count("READY_FOR_APPROVAL"), decide = count("AWAITING_DECISION", "BLOCKED"), running = count("IN_PROGRESS"), parked = count("PARKED_RECORDED"), replaced = count("SUPERSEDED_PROVEN", "SUPERSEDED_CANDIDATE");
    const snapshotAge = board?.readAt ? ageDays(board.readAt, now) : null;
    const stale = snapshotAge == null || snapshotAge >= 3;
    make("releases", {
      value: ready + decide, unit: "עבודות להחלטה",
      secondary: `${board?.production?.sha ? `ייצור ${board.production.sha}` : "ייצור לא ידוע"}${stale ? ` · צילום בן ${n(snapshotAge)} ימים` : ""}`,
      level: ready + decide > 0 || stale ? "attention" : "calm",
      why: stale ? "צילום מצב השחרורים ישן; יש לרענן לפני החלטה" : ready ? cnt(ready, "עבודה אחת מוכנה לאישור שחרור", "מוכנות לאישור שחרור") : null,
      parts: [
        { label: "מוכנות", value: ready, tone: "attention" },
        { label: "להחלטה", value: decide, tone: "attention" },
        { label: "בעבודה", value: running, tone: "calm" },
        { label: "מושהות", value: parked, tone: "done" },
        { label: "הוחלפו", value: replaced, tone: "done" },
      ],
      ready, decide, stale, snapshotAge,
      details: prs.filter(p => ["READY_FOR_APPROVAL", "AWAITING_DECISION", "BLOCKED", "IN_PROGRESS"].includes(p.cls)).slice(0, 8)
        .map(p => ({ label: `${p.number ? `#${p.number} · ` : ""}${p.title || p.branch || p.label}`, value: board?.classes?.[p.cls]?.he || p.cls })),
      actions: [{ label: "לוח הסגירה המלא", gate: "settings" }],
      source: { reader: "scripts/closure-gate-2029.mjs --snapshot", table: "closureBoard2029.js (GitHub + work_log)", law: "deploy_on_request", readAt: board?.readAt || null },
    });
  }

  // costs
  {
    const cost = okData(room, "aiCost");
    const byDay = cost?.by_day || [];
    const total = cost ? num(cost.total?.cost_usd) ?? sum(byDay, "cost_usd") : null;
    const todayCost = cost ? sum(byDay.filter(r => String(r.day).slice(0, 10) === today), "cost_usd") : null;
    const avg = total == null ? null : total / 30;
    const spike = todayCost != null && avg != null && todayCost > Math.max(0.5, avg * 3);
    make("costs", {
      value: total == null ? null : Math.round(total * 100) / 100, unit: "דולר AI ב־30 יום", format: "usd",
      secondary: cost ? `היום ${usd(todayCost)} · ממוצע ליום ${usd(avg)}` : "לא נקרא",
      level: !cost ? "unknown" : spike ? "attention" : "calm",
      why: spike ? "העלות היום גבוהה פי 3 ומעלה מהממוצע" : null,
      series: cost ? Array.from({ length: 30 }, (_, i) => { const day = shiftDay(today, i - 29); return { day, value: sum(byDay.filter(r => String(r.day).slice(0, 10) === day), "cost_usd") }; }) : null,
      seriesLabel: "דולר ליום, 30 יום", seriesKind: "bars", spike, today: todayCost,
      history: cost ? { unit: "דולר AI ביום", rows: Array.from({ length: 30 }, (_, i) => { const day = shiftDay(today, i - 29); return { day, value: Math.round(sum(byDay.filter(r => String(r.day).slice(0, 10) === day), "cost_usd") * 100) / 100 }; }) } : null,
      details: (cost?.by_source || []).slice(0, 8).map(r => ({ label: r.source || "—", value: `${usd(num(r.cost_usd))} · ${n(num(r.calls))} קריאות` })),
      actions: [{ label: "עלויות ומודלים", gate: "raziel" }],
      source: { reader: "admin_ai_cost", table: "ai_token_log × _ai_price", law: "raziel_routing_law", readAt: roomAt },
    });
  }

  // resources
  {
    const cap = okData(room, "capacity");
    const latest = cap?.latest || {};
    const db = health?.db || null;
    const bytes = num(db?.database_bytes) ?? num(latest.current_db_bytes);
    const state = String(latest.state || "");
    const warn = /WARN/i.test(state), critical = /CRIT/i.test(state);
    const conn = db && num(db.max_connections) ? num(db.connections) / num(db.max_connections) : null;
    const egress = health?.usage?.storage_egress_observed_24h_bytes ?? health?.usage?.storage_egress_observed_24h_observed_bytes ?? null;
    const snapshots = (cap?.snapshots || []).filter(r => num(r.db_bytes)).map(r => ({ day: dayKey(r.at), value: gb(r.db_bytes) }));
    make("resources", {
      value: gb(bytes), unit: "ג׳יגה במסד", format: "decimal",
      secondary: db ? `${n(num(db.connections))}/${n(num(db.max_connections))} חיבורים${egress == null ? "" : ` · ${n(mb(egress))} מ״ב תעבורה ביממה`}` : "לא נקרא",
      level: !db && !cap ? "unknown" : critical ? "critical" : warn || (conn != null && conn > 0.8) ? "attention" : "calm",
      why: warn || critical ? `המסד ${gb(bytes)} ג׳יגה, מעל סף ${critical ? "קריטי" : "האזהרה"} של שומר הקיבולת` : conn > 0.8 ? "יותר מ־80% מהחיבורים תפוסים" : null,
      meter: conn, meterLabel: "חיבורים תפוסים", growth: num(latest.growth_7d_pct), threshold: gb(latest.size_warning_threshold_bytes),
      series: snapshots.length > 1 ? snapshots : null, seriesLabel: "גודל המסד בג׳יגה",
      history: snapshots.length > 1 ? { unit: "ג׳יגה במסד", rows: [...new Map(snapshots.map(r => [r.day, r])).values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-30) } : null,
      details: [
        { label: "גודל המסד", value: bytes == null ? "לא נקרא" : `${n(gb(bytes))} ג׳יגה` },
        { label: "סף אזהרה של שומר הקיבולת", value: latest.size_warning_threshold_bytes ? `${n(gb(latest.size_warning_threshold_bytes))} ג׳יגה` : "—" },
        { label: "גדילה ב־7 ימים", value: latest.growth_7d_pct == null ? "—" : `${n(num(latest.growth_7d_pct))}%` },
        { label: "חיבורים פתוחים", value: db ? `${n(num(db.connections))} מתוך ${n(num(db.max_connections))}` : "—" },
        { label: "תעבורת אחסון ביממה (נצפתה)", value: egress == null ? "לא ידוע" : `${n(mb(egress))} מ״ב` },
        ...(latest.top_current || []).slice(0, 4).map(r => ({ label: `טבלה: ${r.relation}`, value: `${n(mb(r.bytes))} מ״ב` })),
      ],
      actions: [{ label: "בריאות האתר", gate: "health" }, { label: "עומק טכני", to: "/2029/control" }],
      source: { reader: "admin_system_health · admin_capacity_growth_v1", table: "pg_database_size · analytics_cache", law: "traffic_intelligence_law", readAt: frontAt },
    });
  }

  // security
  {
    const sec = health?.security || null;
    const unacked = num(sec?.unacked), recent = num(sec?.recent_24h);
    make("security", {
      value: unacked, unit: "התראות לא טופלו",
      secondary: sec ? (recent ? `${n(recent)} ביממה האחרונה` : "אין חדשות ביממה האחרונה") : "לא נקרא",
      level: unacked == null ? "unknown" : unacked > 0 && recent > 0 ? "critical" : unacked > 0 ? "attention" : "calm",
      why: unacked ? "התראות אבטחה שלא סומנו כטופלו" : null,
      details: [
        { label: "לא טופלו", value: n(unacked) },
        { label: "ביממה האחרונה", value: n(recent) },
      ],
      actions: [{ label: "בריאות האתר", gate: "health" }],
      source: { reader: "admin_system_health", table: "security_alerts", law: "system_suggestions_law", readAt: frontAt },
    });
  }

  // incidents
  {
    const cron = Array.isArray(health?.cron) ? health.cron : null;
    const failing = cron ? cron.filter(j => j.active && ((num(j.failures_24h) || 0) > 0 || /fail/i.test(j.last_status || ""))) : null;
    const guard = health?.usage?.storage_egress_guard?.state || null;
    const guardBad = guard && !/^(OK|NORMAL|NO_HOURLY_DATA)$/i.test(guard);
    const active = cron ? cron.filter(j => j.active).length : null;
    make("incidents", {
      value: failing ? failing.length : null, unit: failing?.length === 1 ? "ריצת רקע כושלת" : "ריצות רקע כושלות",
      secondary: cron ? `${n(active)} פעילות מתוך ${n(cron.length)}${guardBad ? ` · תעבורה: ${guard}` : ""}` : "לא נקרא",
      level: !cron ? "unknown" : failing.length ? "critical" : guardBad ? "attention" : "calm",
      why: failing?.length ? failing.map(j => j.job_name).slice(0, 3).join(", ") : guardBad ? `שומר התעבורה: ${guard}` : null,
      failing: failing || [],
      grid: cron ? cron.map(j => ({ label: j.job_name, state: !j.active ? "off" : (num(j.failures_24h) || 0) > 0 || /fail/i.test(j.last_status || "") ? "fail" : "ok" })) : null,
      details: [
        ...(failing || []).map(j => ({ label: j.job_name, value: `${j.last_status || "כשל"} · ${n(num(j.failures_24h))} ביממה` })),
        { label: "ריצות פעילות", value: cron ? `${n(active)} מתוך ${n(cron.length)}` : "לא נקרא" },
        { label: "שומר תעבורת האחסון", value: guard || "לא ידוע" },
      ],
      actions: [{ label: "בריאות האתר", gate: "health" }],
      source: { reader: "admin_system_health", table: "cron.job · cron.job_run_details", law: "system_suggestions_law", readAt: frontAt },
    });
  }

  return out;
}

// ── The priority order: deterministic and explainable. Weight by kind of harm, plus waiting age (up to 20). ──
export function buildPriorities({ front, room, domains, now = Date.now() }) {
  const inbox = okData(front, "inbox");
  const command = okData(front, "command");
  const suggestions = okData(front, "suggestions");
  const hints = okData(room, "hints");
  const contrib = okData(room, "contributions");
  const places = okData(front, "places");
  const counters = command?.counters || {};
  const age = iso => { const a = ageDays(iso, now); return { days: a, bonus: a == null ? 0 : Math.min(20, Math.floor(a / 7)) }; };
  const items = [];
  // `count` is the figure that belongs to the words of the item; the room never borrows another figure of the same domain for it.
  const push = item => items.push(item);

  const sec = domains.security;
  if (sec.value > 0) push({ id: "security", domain: "security", level: sec.level === "critical" ? "critical" : "attention", score: sec.level === "critical" ? 100 : 82,
    count: sec.value, title: cnt(sec.value, "התראת אבטחה אחת לא טופלה", "התראות אבטחה לא טופלו"), why: sec.secondary, action: { gate: "health" } });
  for (const [index, job] of (domains.incidents.failing || []).slice(0, 3).entries()) push({ id: `cron:${job.job_name}`, domain: "incidents", level: "critical", score: 95 - index,
    count: domains.incidents.failing.length, title: `ריצת רקע נכשלה: ${job.job_name}`, why: `${n(num(job.failures_24h) || 0)} כשלים ביממה`, action: { gate: "health" } });
  const res = domains.resources;
  if (res.level === "critical" || res.level === "attention") push({ id: "capacity", domain: "resources", level: res.level, score: res.level === "critical" ? 92 : 78,
    title: res.why || "משאבים מעל הסף", why: res.growth == null ? "שומר הקיבולת" : `גדילה של ${n(res.growth)}% ב־7 ימים`, action: { gate: "health" } });

  if (inbox && num(inbox.unread) > 0) {
    const a = age(oldest((inbox.messages || []).filter(m => !m.read)));
    push({ id: "contact", domain: "researchers", level: "attention", score: 60 + a.bonus, count: num(inbox.unread), title: cnt(num(inbox.unread), "פנייה אחת שלא נקראה", "פניות שלא נקראו"),
      why: waitText(a.days) || "מהאתר ומדיווחי תקלות", action: { gate: "inbox", type: "messages" } });
  }
  // Written from a page of the site ("כאן") and approved in the inbox gate. The hundreds of old imported rows are a separate line below.
  if (places?.length) {
    const a = age(oldest(places, row => row.at));
    push({ id: "places", domain: "researchers", level: "attention", score: 62 + a.bonus, count: places.length, title: cnt(places.length, "תרומה אחת מהגולשים ממתינה לאישורך", "תרומות מהגולשים ממתינות לאישורך"),
      why: waitText(a.days) || "נכתבו באתר", action: { gate: "inbox", type: "contributions" } });
  }
  const hintCount = hints ? hints.length : num(counters.hints_pending);
  if (hintCount > 0) {
    const a = age(oldest(hints));
    push({ id: "hints", domain: "researchers", level: "attention", score: 55 + a.bonus, count: hintCount, title: cnt(hintCount, "רמז אחד מהקהילה ממתין", "רמזים מהקהילה ממתינים"),
      why: waitText(a.days) || "דיווחי רמזים", action: { gate: "inbox", type: "hints" } });
  }
  if (num(counters.zuriel_definitions) > 0) push({ id: "definitions", domain: "researchers", level: "attention", score: 55, count: num(counters.zuriel_definitions), title: cnt(num(counters.zuriel_definitions), "הגדרה אחת ממתינה לך", "הגדרות ממתינות לך"),
    why: "הגדרות חוקרים חדשות", action: { gate: "inbox" } });
  // One table holds both kinds of waiting rows, so what was already named above is not counted twice.
  const imported = contrib ? num(contrib.pending) - (places?.length || 0) : 0;
  if (imported > 0) {
    const a = age(contrib.oldest);
    push({ id: "contributions", domain: "content", level: "attention", score: 42 + a.bonus, count: imported, title: cnt(imported, "תגובה אחת מהאתר הקודם", "תגובות מהאתר הקודם"),
      why: waitText(a.days) || "תגובות שיובאו", action: { gate: "inbox", type: "imported" } });
  }
  if (num(counters.recommendations_pending) > 0) {
    const a = age(oldest(command?.recommendations));
    push({ id: "recommendations", domain: "raziel", level: "attention", score: 36 + a.bonus, count: num(counters.recommendations_pending), title: cnt(num(counters.recommendations_pending), "המלצת מטטרון אחת ממתינה", "המלצות מטטרון ממתינות"),
      why: waitText(a.days) || "לאישור או לדחייה", action: { gate: "inbox", type: "recommendations" } });
  }
  const rel = domains.releases;
  if (rel.ready > 0) push({ id: "ready", domain: "releases", level: "attention", score: 58, count: rel.ready, title: cnt(rel.ready, "עבודה אחת מוכנה לאישור שחרור", "עבודות מוכנות לאישור שחרור"), why: rel.secondary, action: { gate: "settings" } });
  if (rel.decide > 0) push({ id: "decide", domain: "releases", level: "attention", score: 40 + Math.min(10, Math.floor(rel.decide / 5)), count: rel.decide, title: cnt(rel.decide, "עבודה אחת ממתינה להחלטה", "עבודות ממתינות להחלטה"), why: "יישור, השהיה מתועדת או סגירה", action: { gate: "settings" } });
  if (rel.stale) push({ id: "snapshot", domain: "releases", level: "attention", score: 33, count: rel.snapshotAge, title: "צילום מצב השחרורים ישן", why: rel.secondary, action: { gate: "settings" } });
  if (domains.tasks.value > 0) push({ id: "tasks", domain: "tasks", level: "attention", score: 38 + Math.min(10, Math.floor(domains.tasks.value / 5)),
    count: domains.tasks.value, title: cnt(domains.tasks.value, "משימה אחת ממתינה או חסומה", "משימות ממתינות או חסומות"), why: "לפי השורה האחרונה ביומן", action: { tool: "journal" } });
  if (domains.costs.spike) push({ id: "cost", domain: "costs", level: "attention", score: 70, count: usd(domains.costs.today), title: "קפיצה בעלות ה־AI היום", why: domains.costs.secondary, action: { gate: "raziel" } });
  if (domains.traffic.level === "attention") push({ id: "traffic", domain: "traffic", level: "attention", score: 45, count: domains.traffic.entrancesYesterday, title: "ירידה בכניסות אתמול", why: domains.traffic.why, action: { gate: "analytics" } });
  if (domains.content.level === "attention") push({ id: "content", domain: "content", level: "attention", score: 30, count: domains.content.quietDays, title: domains.content.why, why: "קצב הפרסום", action: { gate: "content" } });
  if (domains.raziel.level === "attention") push({ id: "raziel", domain: "raziel", level: "attention", score: 34, count: domains.raziel.down, title: "משוב שלילי על ניתוחי רזיאל", why: domains.raziel.secondary, action: { gate: "raziel" } });
  if (suggestions?.length) {
    // Subjects, as the decision centre lists them: a watch that was written again and again is one thing to decide.
    const subjects = systemSubjects(suggestions), byArea = subjects.reduce((m, s) => m.set(s.area, (m.get(s.area) || 0) + 1), new Map());
    push({ id: "maintenance", domain: "incidents", level: "calm", score: 15 + Math.min(10, Math.floor(suggestions.length / 50)),
      title: cnt(subjects.length, "המלצת מערכת אחת", "המלצות מערכת"), why: [...byArea].map(([k, v]) => `${k} ${n(v)}`).join(" · "), action: { gate: "inbox", type: "recommendations" } });
  }
  const unread = Object.values(domains).filter(row => row?.level === "unknown").map(row => row.label);
  if (unread.length) push({ id: "unread", domain: null, level: "attention", score: 50, count: unread.length, title: cnt(unread.length, "תחום אחד לא נקרא", "תחומים לא נקראו"), why: `${unread.join(", ")}. אין להניח שהכול תקין.`, action: { refresh: true } });

  return items.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export function buildRiver(front, days = 40) {
  const rows = okData(front, "days");
  if (!rows) return null;
  const today = front.today || israelDay();
  const from = shiftDay(today, -(days - 1));
  return rows.filter(r => r.day >= from && r.day <= today).sort((a, b) => a.day.localeCompare(b.day))
    .map(r => ({ day: r.day, entrances: num(r.entrances), visitors: num(r.visitors), views: num(r.views), searches: num(r.searches), today: r.day === today }));
}

// The pulse's figures that are not a domain of their own. Same shape as a domain, so each one opens the same source drawer.
export function buildFacts({ front, domains }) {
  const inbox = okData(front, "inbox"), command = okData(front, "command"), suggestions = okData(front, "suggestions"), places = okData(front, "places"), live = okData(front, "now");
  const rows = okData(front, "days"), today = front?.today || israelDay(), readAt = front?.readAt || null;
  const fact = (id, row) => ({ id, fact: true, level: row.value == null ? "unknown" : "calm", secondary: null, why: null, series: null, details: [], actions: [], ...row });
  const series = key => rows ? rows.filter(r => r.day >= shiftDay(today, -29) && r.day <= today).sort((a, b) => a.day.localeCompare(b.day)).map(r => ({ day: r.day, value: num(r[key]) })) : null;
  const todayRow = rows?.find(r => r.day === today);
  const yesterdayRow = rows?.find(r => r.day === shiftDay(today, -1));
  const traffic = domains.traffic;
  const approvals = command || places ? pendingApprovals(command, suggestions, places, okData(front, "desk")) : null;
  const mail = inbox ? mailingSummary(inbox.subscribers) : null;
  return {
    now: fact("now", { label: "באתר עכשיו", icon: "graph", gate: "analytics", value: live ? num(live.now_visitors) : null, unit: "מבקרים ב־5 הדקות האחרונות",
      secondary: live ? `${n(num(live.last30_visitors))} בחצי שעה` : null, details: traffic.details, source: { reader: "admin_realtime_now", table: "events", law: "traffic_intelligence_law", readAt } }),
    contributions: fact("contributions", { label: "תרומות ממתינות", icon: "community", gate: "inbox", value: places ? places.length : null, unit: "נכתבו באתר ובקהילה ומחכות לאישורך",
      secondary: places?.length ? waitText(ageDays(oldest(places, row => row.at))) : places ? "אין ממתינות" : null,
      details: (places || []).slice(0, 8).map(row => ({ label: `${row.kind} · ${row.where}`, value: row.author || "—" })),
      source: { reader: "admin_pending_contributions", table: "research_contributions", law: "word_approval_required_law", readAt } }),
    today: fact("today", { label: "כניסות היום", icon: "graph", gate: "analytics", value: todayRow ? num(todayRow.entrances) : null, unit: "כניסות, עדיין נספר",
      series: series("entrances"), seriesLabel: "כניסות ב־30 יום", details: traffic.details, source: traffic.source }),
    yesterday: fact("yesterday", { label: "כניסות אתמול", icon: "graph", gate: "analytics", value: yesterdayRow ? num(yesterdayRow.entrances) : null, unit: "כניסות",
      series: series("entrances"), seriesLabel: "כניסות ב־30 יום", details: traffic.details, source: traffic.source }),
    searches: fact("searches", { label: "חיפושים היום", icon: "search", gate: "analytics", value: todayRow ? num(todayRow.searches) : null, unit: "חיפושים",
      series: series("searches"), seriesLabel: "חיפושים ב־30 יום", source: { reader: "admin_entries_daily", table: "traffic_daily", law: "traffic_intelligence_law", readAt } }),
    inbox: fact("inbox", { label: "פניות שלא נקראו", icon: "conversation", gate: "inbox", value: inbox ? num(inbox.unread) : null, unit: "פניות",
      source: { reader: "admin_inbox", table: "contact_messages", law: "system_suggestions_law", readAt } }),
    approvals: fact("approvals", { label: "ממתינים לאישורך", icon: "check", gate: "inbox", value: approvals?.total ?? null, unit: "תרומות, המלצות, רמזים, צפנים ודיווחים", secondary: approvals?.partial ? "חלק מהמקורות לא נקראו" : null,
      details: (approvals?.items || []).filter(i => i.value != null).map(i => ({ label: i.label, value: n(i.value) + (i.counted ? "" : " (לא בסכום)") })),
      source: { reader: "admin_command_center · admin_pending_contributions · admin_suggestions_list", table: "nodes · research_contributions · community_hints · system_suggestions", law: "system_suggestions_law", readAt } }),
    mail: fact("mail", { label: "מנויי דיוור", icon: "mail", gate: "mail", value: inbox ? num(inbox.subscriber_count) : null, unit: "מנויים פעילים",
      secondary: mail ? cnt(mail.new7, "חדש אחד השבוע", "חדשים השבוע") : null,
      source: { reader: "admin_inbox", table: "subscribers", law: "subscription_funnel_law", readAt } }),
  };
}

export function buildRoom({ front, room, board, now = Date.now() }) {
  const domains = buildDomains({ front, room, board, now });
  const priorities = buildPriorities({ front, room, domains, now });
  const urgent = priorities.filter(p => p.level === "critical" || (p.level === "attention" && p.score >= 45)).length;
  return { domains, facts: buildFacts({ front, domains }), priorities, urgent, river: buildRiver(front), today: front?.today || israelDay(new Date(now)), readAt: front?.readAt || null };
}
