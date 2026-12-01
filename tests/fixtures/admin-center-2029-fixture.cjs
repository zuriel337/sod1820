// TEST-ONLY fixture for the /admin acceptance (ADMIN_CENTER_UNIFIED_337). Every server answer is local; nothing reaches Supabase.
// Aggregates (traffic_daily rows, subscriber counts per source, campaign counts, pending counters, flags) were read live and
// read-only on 1.12.2026 so the preview looks like the real site; every name, e-mail and message is synthetic (example.invalid).
const TRAFFIC = [
  ["2026-10-22",348,338,10,1449,246,3],["2026-10-23",214,205,9,888,173,6],["2026-10-24",205,205,0,829,166,0],["2026-10-25",433,425,8,1914,270,3],
  ["2026-10-26",366,355,11,2276,244,2],["2026-10-27",396,390,6,2280,254,38],["2026-10-28",344,324,20,1928,233,0],["2026-10-29",318,314,3,1554,206,0],
  ["2026-10-30",177,171,6,768,122,0],["2026-10-31",440,435,5,2186,385,0],["2026-11-01",377,376,1,1786,245,0],["2026-11-02",324,315,9,1242,221,0],
  ["2026-11-03",356,327,29,1367,227,0],["2026-11-04",169,168,1,808,123,0],["2026-11-05",19,19,0,70,13,0],["2026-11-06",1,1,0,2,1,0],
  ["2026-11-07",2,2,0,4,2,0],["2026-11-08",3,3,0,10,2,0],["2026-11-09",3,3,0,24,2,0],["2026-11-10",1,1,0,2,1,0],["2026-11-11",1,1,0,2,1,0],
  ["2026-11-12",2,2,0,4,1,0],["2026-11-13",3,2,1,5,2,0],["2026-11-14",1,1,0,2,1,0],["2026-11-15",38,19,19,106,32,0],["2026-11-16",241,96,145,554,146,0],
  ["2026-11-17",213,78,135,508,129,0],["2026-11-18",368,154,211,861,273,7],["2026-11-19",357,182,175,1015,257,13],["2026-11-20",151,74,76,481,119,19],
  ["2026-11-21",205,127,78,795,166,16],["2026-11-22",327,160,165,913,240,60],["2026-11-23",267,128,136,659,190,15],["2026-11-24",312,164,145,697,249,53],
  ["2026-11-25",266,130,132,672,183,48],["2026-11-26",1429,1231,197,3067,1350,50],["2026-11-27",673,91,582,1017,641,17],["2026-11-28",274,171,102,742,245,25],
  ["2026-11-29",4477,318,4154,5337,4374,40],["2026-11-30",417,185,227,1149,343,21],["2026-12-01",154,72,82,355,131,64],
].map(([day, entrances, engaged, bounces, views, visitors, searches]) => ({ day, entrances, engaged, bounces, views, visitors, searches, bots: 0 }));

// [source, total, active] as read on 1.12.2026 (1,048 rows, 368 active).
const SOURCES = [["mailpoet-import",728,106],["site-signup",209,202],["mailpoet-junk",50,0],["footer-stay",14,13],["post-follow",12,12],["els-2029-early-access",10,10],
  ["footer",5,5],["code",5,5],["code-rebuild",4,4],["2029-site-updates",3,3],["journey",1,1],["newsletter",1,1]];
function subscribers(now = Date.parse("2026-12-01T12:00:00Z")) {
  const rows = []; let id = 1, recent = 0, unsub = 0;
  for (const [source, total, active] of SOURCES) for (let i = 0; i < total; i += 1) {
    const isActive = i < active, fresh = source !== "mailpoet-import" && source !== "mailpoet-junk" && recent < 29;
    const created = fresh ? new Date(now - (recent < 4 ? recent + 1 : 8 + recent) * 864e5) : new Date(Date.parse("2026-07-29T00:00:00Z") - id * 36e5);
    if (fresh) recent += 1;
    const siteUpdates = source === "2029-site-updates";
    rows.push({ id, email: `subscriber-${id}@example.invalid`, name: null, source, active: isActive, created_at: created.toISOString(),
      unsubscribed_at: !isActive && unsub < 5 && source === "site-signup" ? (unsub += 1, "2026-11-20T10:00:00Z") : null,
      email_purposes: [siteUpdates ? "site-updates" : "general"], site_updates_consented_at: siteUpdates ? "2026-11-24T09:00:00Z" : null, opening_updates_consented_at: null });
    id += 1;
  }
  return rows.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}
function campaigns() {
  const rows = [{ id: 9001, subject: "עדכון מהאתר · אוגוסט", segment_source: null, recipients: 196, sent: 171, failed: 25, status: "sent", created_at: "2026-08-11T18:00:00Z" }];
  for (let i = 0; i < 112; i += 1) rows.push({ id: 10000 + i, subject: "ברכת הצטרפות", segment_source: "welcome-backfill (warm)", recipients: i % 9 === 0 ? 2 : 1, sent: i % 9 === 0 ? 2 : 1, failed: 0, status: "sent", created_at: new Date(Date.parse("2026-11-30T15:15:00Z") - i * 86400000 * 0.9).toISOString() });
  for (let i = 0; i < 887; i += 1) rows.push({ id: 20000 + i, subject: "ברכת הצטרפות", segment_source: "welcome-backfill (warm)", recipients: 0, sent: 0, failed: 0, status: "sent", created_at: new Date(Date.parse("2026-12-01T11:15:00Z") - i * 3600000).toISOString() });
  return rows.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}
const FLAGS = [["fx_analytics",true,"all"],["fx_home_convergences",true,"all"],["fx_now_feed",false,"all"],["fx_number_dossier",true,"all"],["fx_number_journey",true,"all"],
  ["fx_number_lookup_page",false,"all"],["home_featured_discovery",true,"all"],["lock_books",false,"all"],["lock_context_actions",true,"all"],["lock_els",false,"all"],
  ["lock_forum",true,"all"],["lock_galleries",true,"anon"],["lock_heichal",true,"all"],["lock_life_journey",true,"all"],["lock_number",false,"all"],
  ["lock_raziel_site",true,"all"],["lock_reality",false,"anon"],["lock_research",true,"anon"],["lock_world",false,"all"]]
  .map(([key, enabled, mode]) => ({ key, enabled, mode, message: null, updated_at: "2026-11-20T10:00:00Z" }));

const SUGGESTION_GROUPS = [["performance","capacity_growth_guard",71,"Capacity/Growth WATCH"],["performance","dependency_upgrade_radar",35,"עדכון vite זמין: 8.3.0 → 8.3.2 (patch)"],
  ["performance","web_vitals_regression",9,"האטה בפוסטים: LCP p75 3944 (לפני: 2672)"],["performance","runtime_error_incident",6,"תקרית ריצה חוזרת (7 sessions)"],["ai","pending_ratings",1,"1184 ניתוחי AI ממתינים לדירוג שלך"]];
const suggestions = () => SUGGESTION_GROUPS.flatMap(([category, detector, count, title], g) => Array.from({ length: count }, (_, i) => ({ id: g * 1000 + i, category, detector, title: i ? `${title} · ${i + 1}` : title, reason: "נמדד בגלאי הקיים", confidence: 60 - g, status: "pending", created_at: "2026-11-30T08:00:00Z" })));

const RPC = {
  admin_realtime_now: { minutes: 5, now_visitors: 4, now_views: 9, last30_visitors: 17, top_paths: [{ path: "/", n: 2 }, { path: "/code", n: 1 }, { path: "/number/337", n: 1 }] },
  admin_entries_daily: TRAFFIC,
  admin_inbox: { messages: Array.from({ length: 17 }, (_, i) => ({ id: 500 + i, name: `פונה ${i + 1}`, email: `contact-${i + 1}@example.invalid`, subject: i % 3 ? "שאלה על הצופן" : "דיווח תקלה", message: "תוכן פנייה סינתטי לבדיקה.", read: i >= 14, created_at: new Date(Date.parse("2026-12-01T10:00:00Z") - i * 7 * 3600000).toISOString() })), subscribers: subscribers().slice(0, 1000).map(({ id, email, name, source, active, created_at }) => ({ id, email, name, source, active, created_at })), unread: 14, subscriber_count: 368 },
  admin_retention: { reg_total: 239, reg_active_1d: 6, reg_active_7d: 21, reg_active_30d: 32, reg_eligible_7d: 236, reg_retained_7d: 18,
    returning_daily: TRAFFIC.slice(-30).map(r => ({ d: r.day.slice(5), new: Math.round(r.visitors * 0.78), ret: Math.round(r.visitors * 0.22) })),
    cohorts: [["30/11", 3, 2], ["23/11", 5, 3], ["16/11", 4, 2], ["09/11", 2, 0], ["02/11", 6, 2]].map(([week, size, active]) => ({ week, size, active })) },
  admin_command_center: { counters: { recommendations_pending: 23, demand_gaps: 4, zuriel_definitions: 0, hints_pending: 3, journey_drafts: 801, convergences_new_7d: 12 },
    metatron_status: { scanned_values: 1820, open_desk: 14, last_scan: "2026-11-22" },
    recommendations: Array.from({ length: 6 }, (_, i) => ({ id: 70 + i, type: i % 2 ? "connect_node" : "create_topic", target_entity: ["337", "718", "1820", "חנוכה", "86", "26"][i], reason: "ביקוש חוזר בלי צומת בגרף", confidence: 0.8 - i * 0.05 })),
    demand_gaps: [{ key: "שמונה מאות", visits: 41 }, { key: "קורונה", visits: 22 }], recent_discoveries: [{ value: 337, group_size: 6, sample: "דוגמה" }] },
  admin_suggestions_list: suggestions(),
  admin_system_health: { generated_at: "2026-12-01T11:58:00Z", usage: { ai_cost_usd_7d: 3.42, ai_cost_basis: "ESTIMATED", storage_egress_guard: { state: "OK" }, storage_egress_observed_latest: { storage_get_bytes: 412 * 1048576 } },
    db: { connections: 23, max_connections: 90, idle_in_transaction: 0 }, security: { unacked: 2, recent_24h: 5 },
    cron: [["health-watch", "succeeded"], ["traffic-daily-refresh", "succeeded"], ["gsc-daily-sync", "succeeded"], ["ga4-daily-server-sync", "succeeded"], ["welcome-auto-new", "succeeded"], ["wa-raziel", "succeeded"]].map(([job_name, last_status]) => ({ job_name, last_status, active: true, last_run_at: "2026-12-01T11:45:00Z", failures_24h: 0 })) },
  admin_real_traffic: { total_real_visitors: 7012, total_real_visits: 9480, bot_visitors: 512, sources: [{ s: "(ישיר)", v: 3120 }, { s: "Google", v: 2410 }, { s: "WhatsApp", v: 880 }, { s: "Facebook", v: 402 }, { s: "Bing", v: 61 }] },
  admin_users_overview: Array.from({ length: 24 }, (_, i) => ({ email: `user-${i + 1}@example.invalid`, registered: new Date(Date.parse("2026-12-01T00:00:00Z") - i * 5 * 864e5).toISOString(), last_sign_in: new Date(Date.parse("2026-12-01T09:00:00Z") - i * 2 * 864e5).toISOString(), last_seen: new Date(Date.parse("2026-12-01T09:00:00Z") - i * 2 * 864e5).toISOString(), role: i === 0 ? "admin" : "user", tier: i % 7 === 3 ? "pro" : "free", activities: 40 - i, active_days: 20 - (i % 15), ai_calls: i % 4 ? 0 : 12, ai_cost: i % 4 ? 0 : 0.31, online: i < 2 })),
  admin_ai_cost: { total: { calls: 1412, total_tokens: 3920000, cost_usd: 14.27 }, by_source: [{ source: "ai-analyze", calls: 930, cost_usd: 8.1 }, { source: "wa-raziel", calls: 360, cost_usd: 4.2 }, { source: "video-enrich", calls: 122, cost_usd: 1.97 }], by_model: [{ model: "claude-haiku", calls: 1100, cost_usd: 5.1 }, { model: "claude-sonnet", calls: 312, cost_usd: 9.17 }], by_kind: [] },
  admin_ai_pulse: { window_days: 30, analyses: 286, users: 141, deep: 40, claude: 270, gemini: 16, avg_len: 1420, up: 31, down: 4, admin_good: 12, admin_bad: 2, pending_ratings: 1184, continue_rate: 18.4, research_rate: 6.1, share_rate: 2.2, ai_insights: 9, knowledge_contributions: 57 },
  admin_ai_recent: Array.from({ length: 6 }, (_, i) => ({ id: 300 + i, created_at: new Date(Date.parse("2026-12-01T09:00:00Z") - i * 5400000).toISOString(), kind: "number", subject: ["337", "718", "1820", "26", "86", "424"][i], engine: "claude", model: "claude-haiku", admin_rating: null, up_votes: i % 3, down_votes: 0 })),
  admin_notify_get: [{ channel: "email", enabled: true, updated_at: "2026-11-01T10:00:00Z" }, { channel: "whatsapp", enabled: true, updated_at: "2026-11-01T10:00:00Z" }],
};
const REST = {
  subscribers: subscribers,
  newsletter_campaigns: campaigns,
  site_flags: () => FLAGS,
  inbound_emails: () => Array.from({ length: 8 }, (_, i) => ({ id: 800 + i, from_email: `writer-${i + 1}@example.invalid`, from_name: `כותב ${i + 1}`, subject: "חומר חדש לבדיקה", body_text: "גוף מייל סינתטי.", received_at: new Date(Date.parse("2026-12-01T08:00:00Z") - i * 864e5).toISOString(), read: i > 5, replied_at: null })),
  posts: () => Array.from({ length: 8 }, (_, i) => ({ id: 37000 + i, slug: `post-${i + 1}`, title: ["בנט וברית המלח", "הצופן של 1820", "מספר 337 בעולם", "חנוכה והאור", "אור הגאולה · שיעור", "המילים הראשונות", "ספר יצירה", "עדכון מהאתר"][i], date: new Date(Date.parse("2026-12-01T00:00:00Z") - i * 2 * 864e5).toISOString(), categories: ["פוסטים"] })),
};

module.exports = { RPC, REST, TRAFFIC };
