import { supabase } from "./supabase.js";
import { canonicalFollowTopic } from "./followIdentity.js";
import { contentSeriesByKey } from "./research/contentSeries2029Identity.js";
import { messageNotificationPreview } from "./community/messageFormatting.js";

// ===== מרכז התראות — נושאים וערוצים (תשתית, ערוץ-אגנוסטי) =====
// מקור אחד לכל ההתראות: Follow נשמר ככוונת-מעקב, וה-Dispatcher החי שולח כרגע In-App.
// Email / Push / WhatsApp הם ערוצי delivery נפרדים שדורשים consent מפורש אחרי זהות.
// העדפות נשמרות ב-notification_prefs (לפי user_id / visitor_id).

// רשימה רזה בכוונה — נושא רחב אחד לכל "עולם". אין צורך לפצל (התכנסות/הצלבה =
// "חידושי בית המדרש" אחד); אפשר תמיד לשלוח מדויק יותר בצד השולח. רשימה ארוכה
// = עומס החלטה = פחות הרשמות.
export const NOTIFICATION_TOPICS = [
  { key: "beit_midrash", label: "חידושי בית המדרש", emoji: "🔮" }, // התכנסויות + הצלבות + חידושי AI
  { key: "gematria",     label: "גימטריה",          emoji: "🔢" },
  { key: "hints",        label: "רמזים",            emoji: "🔍" },
  { key: "news",         label: "חדשות ואירועים",   emoji: "🗞️" },
  { key: "codes:new",    label: "דילוגי אותיות",    emoji: "🧩" },
  { key: "number:1820",  label: "מספר 1820",        emoji: "👑" },
  { key: "courses",      label: "קורסים ושיעורים",  emoji: "🎓" },
];

// Follow v19: שום ערוץ חיצוני אינו מופעל מעצם Follow.
// ערוץ הופך פעיל רק בהליך consent נפרד אחרי identity verification.
export const NOTIFICATION_CHANNELS = [
  { key: "email",    label: "מייל",         emoji: "📧", available: false, note: "הפעלה מפורשת בהמשך" },
  { key: "push",     label: "התראות דפדפן", emoji: "🔔", available: false, note: "בקרוב" },
  { key: "whatsapp", label: "וואטסאפ",      emoji: "💬", available: false, note: "זמין רק לחשבון וואטסאפ מקושר" },
];

export const DEFAULT_CHANNELS = [];

// ===== טקס הכניסה (Onboarding) — שערים = עדשה חווייתית מעל אותם topics =====
// אין מערכת מקבילה: בחירת שער = בחירת קבוצת נושאים שנשמרת ל-notification_prefs.
export const ONBOARDING_GATES = [
  { key: "consciousness", emoji: "🔮", title: "שער התודעה", desc: "מחשבה, עומק, חיבורים בין רעיונות", topics: ["beit_midrash", "gematria"] },
  { key: "signs",         emoji: "🔢", title: "שער הרמזים", desc: "גימטריה, מספרים, 1820, סימני מציאות", topics: ["hints", "number:1820", "gematria"] },
  { key: "flow",          emoji: "🗞️", title: "שער הזרימה", desc: "חדשות, עדכונים, אירועים בזמן אמת", topics: ["news"] },
];

// שלב 1 (מה אתה מחפש) → רמז רך שמסמן מראש שער.
export const ONBOARDING_INTENTS = [
  { key: "consciousness", emoji: "🔍", label: "להבין עומק של המציאות" },
  { key: "signs",         emoji: "🔢", label: "לזהות רמזים וסימנים" },
  { key: "flow",          emoji: "⚡", label: "לקבל עדכונים חיים מהעולם" },
];

// העדפות אדמין — מפתחות topic קיימים ב-notification_prefs בלבד (אין registry סמנטי חדש).
// system_high = system_suggestions ממתינה בחומרה high/critical · raziel_activity = התראת פעילות מוגבלת (כבוי כברירת-מחדל).
// admin:attention הוסר: אין לו producer מאומת עדיין — לא מוצג ולא ניתן לשמירה.
export const ADMIN_NOTIFICATION_PREFS = [
  { key: "admin:system_high",     label: "תקלת מערכת חמורה", desc: "הצעת מערכת ממתינה בחומרה גבוהה/קריטית" },
  { key: "admin:raziel_activity", label: "פעילות רזיאל",     desc: "התראת פעילות מוגבלת — פעילות ראשונה משולח/שיחה ביום, לא כל תשובה. כבוי כברירת-מחדל" },
];
export const ADMIN_TOPIC_KEYS = ADMIN_NOTIFICATION_PREFS.map(a => a.key);
const GATE_TOPIC_SET = new Set(ONBOARDING_GATES.flatMap(g => g.topics));

// שמירת שערים בלי למחוק Follow ישיר: רק topics ששייכים לשערים מוחלפים; כל השאר (WatchButton, admin:*) נשמרים.
export function mergeTopicsForSave(existing = [], { gates = [], adminTopics = null } = {}) {
  const keep = (Array.isArray(existing) ? existing : []).filter(t => !GATE_TOPIC_SET.has(t) && !(adminTopics && ADMIN_TOPIC_KEYS.includes(t)));
  const adm = adminTopics ? adminTopics.filter(t => ADMIN_TOPIC_KEYS.includes(t)) : [];
  return [...new Set([...keep, ...gatesToTopics(gates), ...adm])];
}

// משנים רק push / whatsapp; שומרים ערוצים קיימים בלי להוסיף הסכמה חדשה ל-email.
// היעדר ערוצים או בחירה ריקה נשארים ריקים גם בשמירת העדפות או מצב שקט (Follow v19).
export function mergeChannelsForSave(existing = null, { push = false, whatsapp = false, whatsappAllowed = false } = {}) {
  const base = Array.isArray(existing) ? existing : [];
  const out = base.filter(c => c !== "push" && c !== "whatsapp");
  if (push) out.push("push");
  if (whatsapp && whatsappAllowed) out.push("whatsapp");
  return [...new Set(out)];
}

// קבוצת שערים → רשימת נושאים ייחודית (union).
export function gatesToTopics(gateKeys = []) {
  const set = new Set();
  ONBOARDING_GATES.forEach(g => { if (gateKeys.includes(g.key)) g.topics.forEach(t => set.add(t)); });
  return [...set];
}

// ===== 🔔 תיבת ההתראות האישית (inbox) — עדשה על user_notifications =====
// RLS מסננת אוטומטית לשורות של המשתמש המחובר. נכתב רק בצד-השרת;
// הלקוח קורא ומסמן «נקרא» בלבד. אותה מערכת לכל התראה עתידית — לא מקביל.

// שם-התצוגה של מדור חידושי-הקהילה — מקור-אמת אחד (החלטת שם: «חידושי הקהילה»).
// הערה: תגית-המנוע נשארת 'חידושי גולשים' כמפתח-סינון פנימי יציב (לא מוצג למשתמש).
export const COMMUNITY_LABEL = "חידושי הקהילה";

export async function getMyNotifications(limit = 30, { strict = false, userId = null } = {}) {
  if (!supabase) { if (strict) throw new Error("Notification reader unavailable"); return []; }
  try {
    let query = supabase
      .from("user_notifications")
      .select("id,kind,title,body,link,read_at,created_at,source_topic")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (userId) query=query.eq("user_id",userId);
    const { data, error } = await query;
    if (error) throw error;
    if (strict && !Array.isArray(data)) throw new Error("Notification list unavailable");
    return (data || []).map(item => typeof item.body === "string" ? { ...item, body: messageNotificationPreview(item.body) } : item);
  } catch (error) { if (strict) throw error; return []; }
}

// ===== שכבת-הייצוג (label resolution) — ההופכי של resolve_topics שב-DB =====
// canonicalFollowTopic מאחד aliases קיימים לצורך תצוגה בלבד. ה-DB נשאר authority לזהות/dispatch.
// cat:/author: עדיין compatibility label keys עד stable-ID migration; Number כבר stable.
export function topicLabel(topic, { experience = null } = {}) {
  if (!topic) return null;
  const t = canonicalFollowTopic(topic);
  if (/^thread:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(t)) return { icon: "💬", label: "שרשור בקהילה", link: `/community/chat?thread=${t.slice(7)}`, kind: "שרשור" };
  if (t.startsWith("cat:"))    { const v = t.slice(4);  return { icon: "📁", label: v, link: experience === "2029" ? `/2029/posts?category=${encodeURIComponent(v)}` : `/category/${encodeURIComponent(v)}`, kind: "קטגוריה" }; }
  if (experience === "2029" && t.startsWith("series:")) {
    const spec = contentSeriesByKey(t.slice(7));
    if (spec) return { icon: "📚", label: spec.label, link: `/2029/posts?series=${encodeURIComponent(spec.key)}`, kind: "סדרה" };
  }
  if (t.startsWith("author:")) { const v = t.slice(7);  return { icon: "✍️", label: v, link: `/community/researcher/${encodeURIComponent(v)}`, kind: "כתב" }; }
  if (t.startsWith("number:")) { const v = t.slice(7);  return { icon: "🔢", label: v, link: `/number/${v}`, kind: "מספר" }; }
  if (t === "stream:reality")  return { icon: "🌊", label: "זרם המציאות", link: "/archive", kind: "ערוץ" };
  if (t === "channel:or-geula") return { icon: "🎬", label: "אור הגאולה", link: "/or-geula", kind: "ערוץ" };
  if (t.startsWith("channel:")) { const v = t.slice(8); return { icon: "📡", label: v, link: "/broadcasts", kind: "ערוץ" }; }
  if (t === "codes:new")       return { icon: "🧩", label: "צפנים חדשים", link: "/codes", kind: "ערוץ" };
  const g = NOTIFICATION_TOPICS.find(x => x.key === t);
  if (g) return { icon: g.emoji, label: g.label, link: null, kind: "נושא" };
  return { icon: "🔔", label: t, link: null, kind: "" };
}

// שלושת המצבים — לעולם לא מתערבבים (subscription_funnel_law).
export const FOLLOW_STATES = [
  { key: "follow",  icon: "🔔", label: "אני עוקב",     note: "בחירה מפורשת שלך",       live: true  },
  { key: "signal",  icon: "🟢", label: "רלוונטי אליך", note: "סיגנל שהמערכת תזהה",     live: false },
  { key: "raziel",  icon: "✨", label: "רזיאל מציע",   note: "המלצה אישית",            live: false },
];

export async function getUnreadCount({ strict = false, userId = null, kind = null } = {}) {
  if (!supabase) { if (strict) throw new Error("Notification reader unavailable"); return 0; }
  try {
    let query = supabase
      .from("user_notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null);
    if (userId) query=query.eq("user_id",userId);
    if (kind !== null) { if (kind !== "reply") throw new Error("Unsupported unread kind"); query = query.eq("kind", kind); }
    const { count, error } = await query;
    if (strict) {
      if (error) throw error;
      if (!Number.isSafeInteger(count) || count < 0) throw new Error("Unread count unavailable");
      return count;
    }
    return count || 0;
  } catch (error) { if (strict) throw error; return 0; }
}

// Strict callers apply only these confirmed IDs to their same-account snapshot.
// An empty representation is a confirmed no-op, never permission to clear a badge.
function notificationReadAck(data, expectedId = null) {
  if (!Array.isArray(data)) throw new Error("Notification update not confirmed");
  const markedIds = [];
  const seen = new Set();
  for (const row of data) {
    if (typeof row?.id !== "string" || !row.id || seen.has(row.id)
      || expectedId !== null && row.id !== expectedId
      || typeof row.read_at !== "string" || !Number.isFinite(Date.parse(row.read_at))) {
      throw new Error("Notification update not confirmed");
    }
    seen.add(row.id);
    markedIds.push(row.id);
  }
  return { ok: true, markedIds };
}

export async function markNotificationRead(id, { strict = false, userId = null } = {}) {
  if (!supabase || !id || strict && typeof id !== "string") {
    if (strict) throw new Error("Notification update unavailable");
    return;
  }
  try {
    const query = supabase.from("user_notifications").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
    if (userId) query.eq("user_id",userId);
    const { data, error } = await (strict ? query.select("id,read_at") : query);
    if (strict) {
      if (error) throw error;
      return notificationReadAck(data, id);
    }
  } catch (error) { if (strict) throw error; }
}

export async function markAllRead({ strict = false, userId = null } = {}) {
  if (!supabase) { if (strict) throw new Error("Notification update unavailable"); return; }
  try {
    const query = supabase.from("user_notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
    if (userId) query.eq("user_id",userId);
    const { data, error } = await (strict ? query.select("id,read_at") : query);
    if (strict) {
      if (error) throw error;
      return notificationReadAck(data);
    }
  } catch (error) { if (strict) throw error; }
}

// ===== חיווי אישי על תמונת הפרופיל (ZURIEL 26.11.2026) =====
// Only things addressed to the PERSON count: a private message, a reply to them, a new follower, a contribution/finding they made being approved.
// The public feed (new posts, code, reality…) is NOT personal attention and never inflates this badge (the public «עכשיו» counter is separate and unchanged).
// A private message exists twice (the message and its saved "dm" notification): it is counted ONCE, from the messages (dm_inbox), never from the notification.
export const PERSONAL_ATTENTION_KINDS = ["post_new", "or_geula_new", "reply", "new_follower", "contribution_approved", "matrix_approved", "chiddush_approved"];

export async function getPersonalAttention({ userId } = {}) {
  if (!supabase || !userId) throw new Error("Personal attention unavailable");
  const [notes, inbox] = await Promise.all([
    supabase.from("user_notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null).in("kind", PERSONAL_ATTENTION_KINDS),
    supabase.rpc("dm_inbox"),
  ]);
  if (notes.error) throw notes.error;
  if (inbox.error) throw inbox.error;
  const notifications = Number.isSafeInteger(notes.count) && notes.count >= 0 ? notes.count : 0;
  const messages = (Array.isArray(inbox.data) ? inbox.data : []).reduce((sum, row) => sum + (Number(row?.unread) > 0 ? Number(row.unread) : 0), 0);
  return { notifications, messages, total: notifications + messages };
}

export const dmNotificationLink = (counterpartId) => `/me?tab=messages&dm=${counterpartId}`;

// Opening a conversation for real reads its messages (dm_thread). The saved notification of THAT conversation is read with it: found by its exact link
// (never by time or text), own rows only, nothing else is touched. The reader's confirmation is required; a failure leaves the notification unread.
export async function markDmNotificationsRead(counterpartId, { userId } = {}) {
  if (!supabase || !userId || typeof counterpartId !== "string" || !counterpartId) throw new Error("Notification update unavailable");
  const { data, error } = await supabase.from("user_notifications").update({ read_at: new Date().toISOString() })
    .eq("user_id", userId).eq("kind", "dm").eq("link", dmNotificationLink(counterpartId)).is("read_at", null).select("id,read_at");
  if (error) throw error;
  return notificationReadAck(data);
}

export const PERSONAL_ATTENTION_REFRESH_EVENT = "sod:personal-attention-refresh";
