// ADMIN_CENTER_UNIFIED_337 (ZURIEL 1.12.2026): one tree for the administration centre, entered at /admin.
//
// This module is a projection, not an owner. It names the three depth layers (front, gates, system depth), the eight gates, and,
// for every capability, the existing owner that does the work (RPC, Edge Function, table, page) and its state as found in the
// census of 1.12.2026 (origin/main 96b6e358 + live read-only Supabase). It adds no store, no RPC, no queue and no permission:
// every read and write below goes through the existing admin-gated server functions (users.role = 'admin' inside each one).
//
// Architecture lineage: docs/2029-unified-control-center-architecture-freeze-v1.md ("one home, no parallel admin systems").
// /admin is the entrance; the existing Control Plane (/2029/control) stays the technical depth and is linked, not copied.

// Capability states. Honest labels: "connected" means wired into this centre in this branch, nothing more.
export const STATE = Object.freeze({
  connected: { label: "מחובר כאן", tone: "ok" },
  linked: { label: "קיים במקומו · קישור", tone: "ok" },
  dormant: { label: "נבנה · טרם חובר ל־2029", tone: "warn" },
  decision: { label: "ממתין להחלטה", tone: "gate" },
  missing: { label: "חסר", tone: "muted" },
});

// The three depth layers (ZURIEL 1.12.2026 §2): a simple front, full gates per domain, and the system depth.
export const LAYERS = Object.freeze([
  { id: "front", label: "תמונת מצב", note: "מה קרה היום, מה ממתין לך ומה חריג" },
  { id: "gates", label: "שערי ניהול", note: "כל הפעולות והנתונים לפי תחום" },
  { id: "depth", label: "עומק המערכת", note: "מנועים, חיבורים, חוזים, תשתיות ויכולות שטרם חוברו" },
]);

// The eight gates. Order = the order of ZURIEL's instruction. `freeze` maps each gate onto the frozen 7-section navigation
// (architecture freeze V1) so the two lists stay one tree.
// Identity per family (ZURIEL 1.12.2026: "תן לכל תחום אישיות חזותית משלו בתוך מערכת עיצוב אחת"): `icon` is a glyph of the existing
// icon library (NavigationIcon2029) and `hue` names an EXISTING Royal role of royal2029.css (.r29 --r29-*), never a new colour and never a
// status colour (success / warning / danger stay canonical status only). PROPOSAL FOR APPROVAL: if adopted, this mapping belongs in the
// shared Royal kind registry (royal2029.css "Hue by kind"), not in a page.
export const GATES = Object.freeze([
  { id: "analytics", label: "אנליטיקס", short: "אנליטיקס", icon: "graph", hue: "rose", motto: "מי בא, מאיפה ומה עשה", freeze: "Analytics & Growth", owner: "traffic_intelligence_law" },
  { id: "mail", label: "רשימת תפוצה ודיוור", short: "דיוור", icon: "mail", hue: "gold", motto: "המכתבים של הממלכה", freeze: "Analytics & Growth", owner: "subscription_funnel_law" },
  { id: "users", label: "משתמשים וקהילה", short: "משתמשים", icon: "community", hue: "teal", motto: "האנשים שבאו להישאר", freeze: "Overview", owner: "person_foundation_contract_law" },
  { id: "inbox", label: "הודעות ואישורים", short: "הודעות", icon: "conversation", hue: "amber", motto: "מה מחכה להכרעתך", freeze: "Overview", owner: "system_suggestions_law" },
  { id: "content", label: "ניהול תוכן", short: "תוכן", icon: "posts", hue: "azure", motto: "הפוסטים, הבית והעדכונים", freeze: "Knowledge/Content links", owner: "publishing_conventions" },
  { id: "raziel", label: "רזיאל ומטטרון", short: "רזיאל", icon: "raziel", hue: "raziel", motto: "התבונה שמחברת הכול", freeze: "AI Agents & Tasks", owner: "raziel_routing_law" },
  { id: "health", label: "בריאות האתר", short: "בריאות", icon: "signal", hue: "sapphire", motto: "דופק, מהירות וזמינות", freeze: "Platform & Media", owner: "system_suggestions_law" },
  { id: "settings", label: "הגדרות ותשתיות", short: "תשתיות", icon: "settings", hue: "violet-deep", motto: "המנגנונים שמתחת לרצפה", freeze: "Release & Security", owner: "site_flags_lock_law" },
]);

const c = (id, label, state, backend, where = null) => Object.freeze({ id, label, state, backend, where });

// The census: every administration capability found in the project's life, assigned to one gate. `backend` names the existing
// owner; `where` is the existing page when the capability lives elsewhere (the centre links there, it does not copy it).
export const CAPABILITIES = Object.freeze({
  analytics: [
    c("realtime", "מבקרים עכשיו (מסונן בוטים)", "connected", "rpc admin_realtime_now"),
    c("entries", "כניסות: היום, אתמול, שבוע, חודש וטווח לבחירה", "connected", "rpc admin_entries_daily → traffic_daily"),
    c("returning", "חוזרים מול חדשים, רשומים פעילים וקוהורטות", "connected", "rpc admin_retention"),
    c("sources", "מקורות תנועה ושעות", "connected", "rpc admin_real_traffic"),
    c("site-activity", "פעולות באתר: מחשבון, צפנים, שמירות, מעקבים, זמן שהייה", "connected", "rpc admin_2029_analytics (SiteActivity2029)"),
    c("searches", "קיר החיפושים הפרטי", "connected", "rpc admin_search_wall_2029"),
    c("ga4", "Google Analytics 4", "connected", "api/ga-insights.js · cron ga4-daily-server-sync"),
    c("gsc", "Google Search Console", "connected", "api/search-console.js · cron gsc-daily-sync"),
    c("vercel", "Vercel Web Analytics", "connected", "api/vercel-insights.js"),
    c("clarity", "Microsoft Clarity", "missing", "אין קוד ואין מפתח בפרויקט"),
    c("growth", "מרכז צמיחה, המרות, ויראליות ו־Meta", "dormant", "rpc admin_growth_center · admin_conversion_funnel · viral_report · meta-capi"),
    c("journeys", "מסעות גולשים, משפך וניסויי A/B", "dormant", "rpc admin_visitor_journeys · admin_funnel · admin_journey_experiments"),
    c("heatmap", "מפת חום ופופולריות", "dormant", "rpc admin_page_dwell · admin_traffic_insights"),
  ],
  mail: [
    c("subscribers", "כל הנרשמים, פעילים, חדשים ומקורות", "connected", "rpc admin_inbox (subscribers)"),
    c("consent", "זכאות לפי מטרה והסכמה (general · site-updates · site-openings)", "connected", "send-newsletter dry_run · purpose.js"),
    c("compose", "הכנת קמפיין, בחירת קהל ותצוגה מקדימה", "connected", "Edge send-newsletter"),
    c("test-send", "שליחת ניסיון לכתובת אחת", "connected", "Edge send-newsletter test_email"),
    c("send", "שליחה באישור מפורש (עד 45 נמענים בכל הרצה)", "connected", "Edge send-newsletter → newsletter_campaigns + newsletter_sends"),
    c("history", "היסטוריית דיוור, פתיחות, הקלקות וכשלים", "connected", "newsletter_campaigns · newsletter_sends · email_events · nl-track"),
    c("welcome-noise", "שורת קמפיין ריקה בכל שעה מתהליך הברכה", "decision", "cron welcome-auto-new → newsletter_campaigns (2,603 שורות עם 0 נמענים)"),
    c("reengage", "חידוש קשר עם מנויי MailPoet", "decision", "Edge send-reengage (מנהל בלבד, לא הופעל)"),
    c("unsubscribe", "הסרה מרשימת התפוצה", "linked", "Edge newsletter-unsubscribe · /unsubscribe"),
  ],
  users: [
    c("overview", "רשומים, פעילים, הרשמות חדשות ועלות AI למשתמש", "connected", "rpc admin_users_overview"),
    c("journey", "מסע של משתמש אחד", "connected", "rpc admin_user_journey"),
    c("roles", "הרשאות: מנהל, מנחה קהילה", "connected", "users.role · community_moderator (קריאה בלבד)"),
    c("community", "ניהול קהילה ואורחים", "linked", "community_guest_review · community_resolve_report", "/community"),
    c("contributors", "כותבים ותורמים", "linked", "api/contributor-curation.js", "/community"),
    c("wa-link", "קישור WhatsApp לחשבון", "dormant", "rpc admin_wa_candidates · admin_link_wa · admin_unlink_wa"),
    c("donations", "תרומות ותשלומים", "decision", "subscriber_payments · paid_subscribers · notify-payment (ללא ממשק)"),
  ],
  inbox: [
    c("contact", "הודעות מהאתר", "connected", "contact_messages (קריאה וסימון קריאה, מנהל בלבד)"),
    c("faults", "דיווחי תקלות ודיווחים על תוכן", "connected", "contact_messages · feedback (issue_report) · rpc community_admin_reports · community_resolve_report"),
    c("places", "תרומות שמחכות לאישור", "connected", "rpc admin_pending_contributions · approve_contribution · moderate_contribution · community_guest_review"),
    c("hints", "רמזים מהקהילה", "connected", "rpc admin_pending_hints · האישור והדחייה הקיימים של community_hints"),
    c("ciphers", "צפנים שהוגשו לספרייה", "connected", "els_records · rpc moderate_els_matrix"),
    c("suggestions", "המלצות מערכת והמלצות של מטטרון", "connected", "rpc admin_suggestions_list · admin_suggestion_decide · admin_recommendation_review"),
    c("email", "מיילים נכנסים: קריאה וסימון", "connected", "inbound_emails"),
    c("email-reply", "תשובה למייל מתוך האתר", "dormant", "Edge email-reply"),
    c("sources", "כל המקורות לקריאה: וואטסאפ, ערוצים, מועמדים ותגובות", "connected", "rpc admin_attention_feed_v2"),
    c("definitions", "הגדרות של חוקרים", "missing", "researcher_definitions (ספירה בלבד: rpc admin_command_center)"),
    c("notify-channels", "ערוצי התראה למנהל", "connected", "rpc admin_notify_get (קריאה)"),
    c("contact-notify", "התראת פנייה (contact-notify)", "decision", "Edge contact-notify פעיל בייצור ללא מקור במאגר"),
  ],
  content: [
    c("posts", "פוסטים: עריכה ופרסום", "linked", "admin_save_post · adminUpdatePost (עורך היחידה בפוסט)", "/2029/posts"),
    c("home", "דף הבית: נעוץ, מוסתר ותגלית מובחרת", "linked", "admin_set_post_home_hidden · admin_set_home_featured_discovery_v1", "/"),
    c("series", "סדרות ונושאים", "linked", "posts taxonomy", "/2029/posts"),
    c("media", "מדיה, גלריה ו־OCR", "dormant", "media-upload-intent · gallery-ocr · upload-image"),
    c("updates", "עדכוני האתר (ערוצים)", "linked", "channel_updates · admin_set_channel_update_hidden", "/broadcasts"),
    c("world", "העולם וממצאיו (ביקורת מנהל)", "linked", "api/world-finding-review.js", "/world"),
    c("heichal", "ההיכל", "linked", "lock_heichal · admin Heichal", "/heichal"),
    c("revisions", "שחזור גרסת פוסט", "dormant", "rpc admin_restore_post_revision"),
  ],
  raziel: [
    c("ask", "לשאול את רזיאל על מצב האתר", "connected", "Edge raziel-attention (profile ZURIEL_RESEARCH, מנהל בלבד, קריאה בלבד)"),
    c("cost", "שימוש ועלויות לפי מקור, מודל ויום", "connected", "rpc admin_ai_cost"),
    c("quality", "איכות תשובות ומשובים", "connected", "rpc admin_ai_pulse · feedback"),
    c("recent", "ניתוחים אחרונים ודירוג", "connected", "rpc admin_ai_recent · admin_ai_rate"),
    c("metatron", "מטטרון: מצב, המלצות ופערי ביקוש", "connected", "rpc admin_command_center (metatron_status)"),
    c("metatron-nightly", "סריקת לילה של מטטרון", "decision", "cron metatron-nightly (כבוי)"),
    c("config", "הגדרות רזיאל: מודלים, מכסות ודגלי ביצוע", "dormant", "raziel_config · raziel_quota · raziel_execution_flags (ללא ממשק)"),
    c("styles", "סגנונות ניתוח AI", "dormant", "rpc admin_ai_style_report · admin_ai_style_save"),
    c("agents", "סוכנים ועלויות", "connected", "rpc admin_agents_dashboard (חדר המפקדה, קריאה בלבד)", "/admin?tool=agents"),
    c("guide", "מערכת ההדרכה האינטראקטיבית", "decision", "עזרה לכל משטח בלבד (ElsModeHelp2029 · LearnMark2029); אין מערכת הדרכה מאוחדת"),
    c("eval", "בדיקות איכות מטטרון", "dormant", "metatron_eval_questions · metatron_eval_runs"),
  ],
  health: [
    c("system", "מצב מערכת: מסד, ריצות רקע, אבטחה ומדיה", "connected", "rpc admin_system_health"),
    c("speed", "מהירות וביצועים (מפת המהירות)", "connected", "rpc admin_2029_analytics · OperationalMetrics2029"),
    c("maintenance", "תחזוקה והמלצות", "connected", "MaintenanceAttention2029 · admin_suggestions_list"),
    c("egress", "תעבורה החוצה, וידאו ועקבות ריצה", "linked", "ControlPlane2029Page", "/2029/control"),
    c("vercel-deploy", "Vercel: פריסה, דומיינים ושגיאות", "decision", "קריאה דרך Vercel MCP בסשן; אין קורא בממשק"),
    c("costs", "עלויות ספקים (מסגרת Finance)", "decision", "המסגרת תועדה (#1018); אין מסך"),
    c("backups", "גיבויים", "missing", "אין קורא; גיבוי Supabase מנוהל אצל הספק"),
  ],
  settings: [
    c("flags", "דגלי האתר (site_flags)", "connected", "site_flags (קריאה; כתיבה בשרת בלבד לפי site_flags_lock_law)"),
    c("services", "שירותים מחוברים", "connected", "Resend · GA4 · GSC · Vercel · WhatsApp · Anthropic (לפי זמינות הקוראים)"),
    c("census", "מפקד Hooks, RPC, טריגרים, Edge Functions וריצות רקע", "connected", "pg_proc · pg_trigger · cron.job · Edge Functions (צילום 1.12.2026)"),
    c("permissions", "הרשאות ו־RLS", "linked", "cron rls-grant-audit-weekly · edge-grant-audit-daily", "/2029/control"),
    c("flag-write", "שינוי דגל מהממשק", "decision", "אין מסלול כתיבה; שינוי דגל = אישור צוריאל (§0.4)"),
    c("closure", "סגירה וסדר שחרור: עבודות פתוחות, PRs לפי סיווג והקפאה", "connected", "get_work_log_current (קריאה) · scripts/closure-gate-2029.mjs (צילום PRs)"),
  ],
});

// The census of 1.12.2026 (live, read-only). Numbers, not names of secrets. Re-read in the depth layer when the server allows it.
export const CENSUS_20261201 = Object.freeze({
  readAt: "2026-12-01",
  base: "96b6e358",
  functions: 1133,
  adminFunctions: 140,
  triggers: 55,
  cronJobs: 38,
  cronActive: 30,
  edgeFunctions: 95,
  edgeFunctionsInRepo: 91,
  findings: [
    "כל פונקציות הניהול בודקות users.role='admin' בתוך הפונקציה; לחלקן יש הרשאת EXECUTE ל־anon, והבדיקה הפנימית היא ההגנה.",
    "newsletter_campaigns: ‏2,789 שורות, מהן 2,603 שורות ברכה ריקות (0 נמענים) שנכתבות כל שעה; קמפיין שידור אמיתי אחד (11.8.2026).",
    "newsletter_sends ריק: מסלול המעקב לנמען טרם שימש בשידור.",
    "מנויים: 1,048 רשומות, 368 פעילות, 3 בלבד עם הסכמה מפורשת ל־site-updates; 106 פעילים מיבוא MailPoet.",
    "contact-notify פעיל בייצור ואין לו תיקייה ב־supabase/functions.",
    "8 ריצות רקע כבויות, ביניהן metatron-nightly ו־wa-mora.",
  ],
});

export const DORMANT_COUNT = Object.values(CAPABILITIES).flat().filter(row => row.state === "dormant").length;
export const DECISION_COUNT = Object.values(CAPABILITIES).flat().filter(row => row.state === "decision").length;

export function gateById(id) { return GATES.find(gate => gate.id === id) || null; }

// /admin?gate=<id>&layer=<id>: query parameters, never sub-paths (/admin/* is a honeypot rewrite in vercel.json).
export function readAdminLocation(search) {
  const params = new URLSearchParams(search || "");
  const gate = gateById(params.get("gate"))?.id || null;
  const layer = LAYERS.some(row => row.id === params.get("layer")) ? params.get("layer") : gate ? "gates" : "front";
  return { gate, layer };
}
export function adminHref({ gate = null, layer = null } = {}) {
  const params = new URLSearchParams();
  if (layer && layer !== "front") params.set("layer", layer);
  if (gate) params.set("gate", gate);
  const query = params.toString();
  return query ? `/admin?${query}` : "/admin";
}
