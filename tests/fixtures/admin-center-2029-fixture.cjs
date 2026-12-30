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
  // Live read-only values of 1.12.2026 ~16:30 Israel (same predicates as the readers): realtime, retention, AI, health.
  admin_realtime_now: { minutes: 5, now_visitors: 2, now_views: 2, last30_visitors: 8, top_paths: [{ path: "/community/chat", n: 2 }] },
  admin_entries_daily: TRAFFIC,
  admin_inbox: { messages: Array.from({ length: 17 }, (_, i) => ({ id: 500 + i, name: `פונה ${i + 1}`, email: `contact-${i + 1}@example.invalid`, subject: i % 3 ? "שאלה על הצופן" : "דיווח תקלה", message: "תוכן פנייה סינתטי לבדיקה.", read: i >= 14, created_at: new Date(Date.parse("2026-12-01T10:00:00Z") - i * 7 * 3600000).toISOString() })), subscribers: subscribers().slice(0, 1000).map(({ id, email, name, source, active, created_at }) => ({ id, email, name, source, active, created_at })), unread: 14, subscriber_count: 368 },
  admin_retention: { reg_total: 239, reg_active_1d: 0, reg_active_7d: 2, reg_active_30d: 19, reg_eligible_7d: 236, reg_retained_7d: 2,
    returning_daily: TRAFFIC.slice(-30).map(r => ({ d: r.day.slice(5), new: Math.round(r.visitors * 0.78), ret: Math.round(r.visitors * 0.22) })),
    cohorts: [["30/11", 3, 2], ["23/11", 5, 3], ["16/11", 4, 2], ["09/11", 2, 0], ["02/11", 6, 2]].map(([week, size, active]) => ({ week, size, active })) },
  admin_command_center: { counters: { recommendations_pending: 23, demand_gaps: 4, zuriel_definitions: 0, hints_pending: 3, journey_drafts: 801, convergences_new_7d: 12 },
    metatron_status: { generated_at: "2026-12-01T14:30:00Z", laws: { active: 210 }, discoveries: { waiting: 14, total: 60 }, alerts: { red: 1, orange: 9, yellow: 12, green: 40 } },
    recommendations: Array.from({ length: 6 }, (_, i) => ({ id: 70 + i, type: i % 2 ? "connect_node" : "create_topic", target_entity: ["337", "718", "1820", "חנוכה", "86", "26"][i], reason: "ביקוש חוזר בלי צומת בגרף", confidence: 0.8 - i * 0.05 })),
    demand_gaps: [{ key: "שמונה מאות", visits: 41 }, { key: "קורונה", visits: 22 }], recent_discoveries: [{ value: 337, group_size: 6, sample: "דוגמה" }] },
  admin_suggestions_list: suggestions(),
  // The one decision centre (message 189): one synthetic row for every kind of thing that waits, each with the shape its own reader returns.
  admin_pending_contributions: [
    { id: "00000000-0000-4000-8000-000000000001", status: "pending", deleted_at: null, thread_hidden_at: null, parent_id: null, intent: null, title: null, body: "תרומה סינתטית ראשונה, מתוך פוסט.", image_url: null, gematria_claim: null, target_type: "post", target_id: "37000", author_name: "תורם א", origin: "community_2029", created_at: "2026-11-30T09:00:00Z" },
    { id: "00000000-0000-4000-8000-000000000002", status: "pending", deleted_at: null, thread_hidden_at: null, parent_id: null, intent: null, title: null, body: "תרומה סינתטית שנייה, מוחזקת לבחינה.", image_url: null, gematria_claim: null, target_type: "post", target_id: "37001", author_name: "תורם ב", origin: "community_2029", created_at: "2026-11-29T09:00:00Z" },
  ],
  community_guest_unreviewed: [
    { id: "00000000-0000-4000-8000-000000000002", body: "תרומה סינתטית שנייה, מוחזקת לבחינה.", created_at: "2026-11-29T09:00:00Z", path: ["00000000-0000-4000-8000-000000000002"], author_name: "תורם ב · ממתינה לבחינה: account_hold" },
    { id: "00000000-0000-4000-8000-000000000003", body: "הודעת אורח סינתטית שכבר מוצגת.", created_at: "2026-11-28T09:00:00Z", path: ["00000000-0000-4000-8000-000000000003"], author_name: "אורח" },
  ],
  community_admin_reports: [],
  admin_pending_hints: Array.from({ length: 3 }, (_, i) => ({ id: 60 + i, number: [337, 718, 1820][i], description: "רמז סינתטי לבדיקה.", reporter_name: `שולח ${i + 1}`, image_url: null, source_url: null, occurred_at: null, created_at: `2026-11-2${i + 1}T10:00:00Z` })),
  admin_system_health: { generated_at: "2026-12-01T14:30:00Z", usage: { ai_cost_usd_7d: 0.04, ai_cost_basis: "ESTIMATED", storage_egress_guard: { state: "OK" }, storage_egress_observed_latest: { storage_get_bytes: 412 * 1048576 } },
    db: { connections: 37, max_connections: 90, idle_in_transaction: 0 }, security: { unacked: 69, recent_24h: null },
    cron: ["channel-thumbs", "check_stuck_messages_raziel", "g4-kpi-funnel-hourly", "ga4-daily-server-sync", "gallery-thumbs", "gsc-daily-sync", "health-watch", "wa-raziel"].map(job_name => ({ job_name, last_status: "succeeded", active: true, last_run_at: "2026-12-01T14:30:00Z", failures_24h: 0 })) },
  admin_real_traffic: { total_real_visitors: 7012, total_real_visits: 9480, bot_visitors: 512, sources: [{ s: "(ישיר)", v: 3120 }, { s: "Google", v: 2410 }, { s: "WhatsApp", v: 880 }, { s: "Facebook", v: 402 }, { s: "Bing", v: 61 }] },
  admin_users_overview: Array.from({ length: 24 }, (_, i) => ({ email: `user-${i + 1}@example.invalid`, registered: new Date(Date.parse("2026-12-01T00:00:00Z") - i * 5 * 864e5).toISOString(), last_sign_in: new Date(Date.parse("2026-12-01T09:00:00Z") - i * 2 * 864e5).toISOString(), last_seen: new Date(Date.parse("2026-12-01T09:00:00Z") - i * 2 * 864e5).toISOString(), role: i === 0 ? "admin" : "user", tier: i % 7 === 3 ? "pro" : "free", activities: 40 - i, active_days: 20 - (i % 15), ai_calls: i % 4 ? 0 : 12, ai_cost: i % 4 ? 0 : 0.31, online: i < 2 })),
  admin_ai_cost: { total: { calls: 259, total_tokens: 910407, cost_usd: 5.28 }, by_source: [{ source: "research-extract", calls: 99, cost_usd: 3.63 }, { source: "analyze", calls: 50, cost_usd: 0.93 }, { source: "wa-translate", calls: 86, cost_usd: 0.68 }, { source: "wa-video-enrich", calls: 23, cost_usd: 0.03 }], by_model: [{ model: "claude-sonnet-5", calls: 190, cost_usd: 4.87 }, { model: "claude-haiku-4-5", calls: 62, cost_usd: 0.39 }, { model: "gemini-2.5-flash", calls: 7, cost_usd: 0.01 }], by_kind: [] },
  admin_ai_pulse: { window_days: 30, analyses: 48, users: 12, deep: 1, claude: 42, gemini: 6, avg_len: 409, up: 0, down: 0, admin_good: 0, admin_bad: 0, pending_ratings: 2288, continue_rate: 2.1, research_rate: 2.1, share_rate: 0, ai_insights: null, knowledge_contributions: 208 },
  admin_ai_recent: Array.from({ length: 6 }, (_, i) => ({ id: 300 + i, created_at: new Date(Date.parse("2026-12-01T09:00:00Z") - i * 5400000).toISOString(), kind: "number", subject: ["337", "718", "1820", "26", "86", "424"][i], engine: "claude", model: "claude-haiku", admin_rating: null, up_votes: i % 3, down_votes: 0 })),
  // Synthetic work-log rows (task keys and texts invented for the test): one per closure bucket, the freeze row, one task with no next step.
  get_work_log_current: [
    ["CLOSURE_GATE_FREEZE_337_20261201", "CLAUDE", "FREEZE_ACTIVE", "הקפאת פתיחת עבודות חדשות שאינן חיוניות", "עד הכרעה על מנגנון הסגירה"],
    ["SYNTH_RELEASE_A", "CLAUDE", "BRANCH-ONLY; AWAITING_APPROVAL", "חבילת שחרור לדוגמה", "אישור מיזוג לקומיט מדויק"],
    ["SYNTH_BLOCKED_B", "GPT", "BLOCKED", "עבודה חסומה לדוגמה", "תנאי חזרה: תיקון בדיקה"],
    ["SYNTH_ACTIVE_C", "CLAUDE", "IN_PROGRESS; BRANCH-ONLY", "עבודה בתהליך", "השלמה בענף הקיים"],
    ["SYNTH_BRANCH_D", "GPT", "BRANCH_ONLY", "ענף ללא PR", ""],
    ["SYNTH_DONE_E", "CLAUDE", "DEPLOYED; LIVE; VERIFIED", "עבודה שנסגרה", "אין"],
  ].map(([task_key, from_actor, status, topic, open_threads], i) => ({ task_key, from_actor, status, topic, open_threads, created_at: new Date(Date.parse("2026-12-01T12:00:00Z") - i * 3 * 864e5).toISOString() })),
  admin_notify_get: [{ channel: "email", enabled: true, updated_at: "2026-11-01T10:00:00Z" }, { channel: "whatsapp", enabled: true, updated_at: "2026-11-01T10:00:00Z" }],
};
const REST = {
  contact_messages: () => RPC.admin_inbox.messages,
  feedback: () => [{ id: 41, context: "issue_report", target: "/number/337", detail: "הכפתור לא מגיב במכשיר שלי.", meta: { path: "/number/337", viewport: "phone", auth: "anonymous" }, reporter: "anonymous", created_at: "2026-11-30T12:00:00Z" }],
  els_records: () => [{ id: "00000000-0000-4000-8000-000000000009", title: "צופן סינתטי", search_term: "דוגמה", note: "", author_name: "חוקר לדוגמה", slug: null, skip_distance: 26, image_url: null, status: "pending", created_at: "2026-11-27T10:00:00Z" }],
  subscribers: subscribers,
  newsletter_campaigns: campaigns,
  site_flags: () => FLAGS,
  inbound_emails: () => Array.from({ length: 8 }, (_, i) => ({ id: 800 + i, from_email: `writer-${i + 1}@example.invalid`, from_name: `כותב ${i + 1}`, subject: "חומר חדש לבדיקה", body_text: "גוף מייל סינתטי.", received_at: new Date(Date.parse("2026-12-01T08:00:00Z") - i * 864e5).toISOString(), read: i > 5, replied_at: null })),   // 103 unread in the live table (1.12.2026); 8 synthetic rows shown
  posts: () => Array.from({ length: 8 }, (_, i) => ({ id: 37000 + i, slug: `post-${i + 1}`, title: ["בנט וברית המלח", "הצופן של 1820", "מספר 337 בעולם", "חנוכה והאור", "אור הגאולה · שיעור", "המילים הראשונות", "ספר יצירה", "עדכון מהאתר"][i], date: new Date(Date.parse("2026-12-01T00:00:00Z") - i * 2 * 864e5).toISOString(), categories: ["פוסטים"] })),
};

module.exports = { RPC, REST, TRAFFIC };
