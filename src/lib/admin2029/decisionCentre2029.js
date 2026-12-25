// "מרכז הודעות ואישורים אחד" (ZURIEL 25.12.2026, 337): everything that waits for the administrator, in one list, by type, urgency and date.
//
// A projection and nothing more. It adds no table, no server function, no queue and no permission: every reader below is an existing admin-gated function or a
// table the administrator may already read, and every decision goes through the existing writer of its own domain. The rules here are pure and testable:
//   · an exact figure per type (the server's own count, not the length of a page), and a type whose source was not read is "unknown", never zero;
//   · the text, the writer, the source and a direct link to the place it came from, before any decision is offered;
//   · technical names (functions, tables, detectors, ids) are kept apart in `tech`, for the advanced details only.
import { communityMessageShareUrl } from "../community/communityMessageShare.js";
import { reviewGuestMessage } from "../community/communityGuestApi.js";
import { approveHint, rejectHint } from "../community.js";
import { moderateMatrix } from "../elsMatrices.js";
import { adminSetInboundRead, adminSetMessageRead, adminSuggestionDecide } from "../supabaseApi2029.js";
import { reviewRecommendation } from "../visits.js";
import { systemSubjects } from "./adminFront2029.js";
import { CONTRIBUTION_FIELDS, IMPORTED_ORIGIN, approvePlaceRow, hidePlaceRow, placeApprovalRow, publishCommentRow, readPlaceApprovals } from "./placeApprovals2029.js";

// ── The types ZURIEL asked to keep apart, and the three urgency levels, each one explained in words. ──
export const DECISION_TYPES = Object.freeze([
  { id: "faults", label: "דיווחי תקלות", one: "דיווח" },
  { id: "messages", label: "הודעות", one: "הודעה" },
  { id: "comments", label: "תגובות", one: "תגובה" },
  { id: "contributions", label: "תרומות", one: "תרומה" },
  { id: "hints", label: "רמזים", one: "רמז" },
  { id: "ciphers", label: "צפנים", one: "צופן" },
  { id: "recommendations", label: "המלצות מערכת", one: "המלצה" },
  // Read, not decided: mail stands beside the list with its own figure and is never part of the sum that waits for a decision.
  { id: "mail", label: "מיילים", one: "מייל", beside: true },
]);
export const WAITING_TYPES = Object.freeze(DECISION_TYPES.filter(row => !row.beside));
export const URGENCY = Object.freeze([
  { id: "urgent", label: "דחוף", note: "תקלה, דיווח על הודעה או התראה שחוזרת" },
  { id: "person", label: "אדם מחכה", note: "מי שמחכה הכי הרבה זמן מופיע ראשון" },
  { id: "calm", label: "כשנוח", note: "המלצות אוטומטיות, החדש ראשון" },
]);
export const typeLabel = id => DECISION_TYPES.find(row => row.id === id)?.label || "";

// The same words the contact form uses to recognise a fault (ContactGateway.jsx ISSUE_RE); test/admin-decision-centre-337.test.mjs keeps the two equal.
export const FAULT_WORDS = /(לא עובד|תקלה|שגיא|בעיה|נשבר|לא נפתח|לא מגיב|איטי|נתקע|באג|bug|error|broken|לא\s+(?:היה\s+לי\s+)?ברור|מבלבל|לא הבנתי)/i;
export const NO_REPLY = "no-reply@sod1820.co.il";
const SITE = "https://sod1820.co.il", SITE_HOSTS = new Set(["sod1820.co.il", "www.sod1820.co.il"]);
const UUID_CHAT = `${SITE}/community/chat`;
const clean = value => String(value ?? "").trim();
const cut = (text, max) => text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
const firstLine = text => clean(text).split(/\n/).map(line => line.trim()).find(Boolean) || "";

// Only an address of this site becomes an inner link; anything else is not a place on the site.
export function siteHref(value) {
  const text = clean(value);
  if (!text || !/^(\/|https?:\/\/)/i.test(text)) return null;
  try {
    const url = new URL(text, SITE);
    return SITE_HOSTS.has(url.hostname) ? url.pathname + url.search + url.hash : null;
  } catch { return null; }
}
const webHref = value => { try { const url = new URL(clean(value)); return /^https?:$/.test(url.protocol) ? url.href : null; } catch { return null; } };
const PLACES = [[/^\/$/, "דף הבית"], [/^\/post\//, "פוסט"], [/^\/topic\//, "נושא"], [/^\/community/, "הקהילה"], [/^\/codes?(\/|$)/, "הצופן"], [/^\/world/, "העולם"], [/^\/heichal/, "ההיכל"],
  [/^\/books?(\/|$)/, "הספרים"], [/^\/or-geula/, "אור הגאולה"], [/^\/(2029\/)?me(\/|$)/, "האזור האישי"], [/^\/stats/, "הסטטיסטיקה"], [/^\/timeline/, "זרם המציאות"], [/^\/broadcasts/, "עדכוני האתר"], [/^\/research/, "המחקר"]];
export function placeName(href) {
  if (!href) return null;
  const path = href.split(/[?#]/)[0], number = /^\/(?:2029\/)?number\/(\d+)/.exec(path);
  if (number) return `המספר ${number[1]}`;
  const known = PLACES.find(([address]) => address.test(path));
  if (known) return known[1];
  try { return decodeURIComponent(path); } catch { return path; }
}

// The contact form adds one last line with the page it was opened from. It is read for the link and never shown as part of the person's words.
const CONTEXT_LINE = /\s*\[((?:surface|capability|concept|learn_stage|action_tried|path|source)=[^\]]*)\]\s*$/;
export function splitContext(message) {
  const text = String(message ?? ""), found = CONTEXT_LINE.exec(text);
  if (!found) return { body: text.trim(), context: {} };
  return { body: text.slice(0, found.index).trim(), context: Object.fromEntries(found[1].split(" · ").map(part => [part.slice(0, part.indexOf("=")), part.slice(part.indexOf("=") + 1)])) };
}

// `word` names the button; its words are written on the button itself (AdminGateInbox2029.jsx), where the capability guard reads them.
const action = (id, word, extra = {}) => ({ id, word, tone: "quiet", ...extra });
const realEmail = value => { const email = clean(value); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.toLowerCase() !== NO_REPLY ? email : null; };
const mailLink = (email, subject) => email ? { label: "מענה במייל", href: `mailto:${encodeURIComponent(email).replace(/%40/g, "@")}?subject=${encodeURIComponent(`תשובה: ${subject}`)}`, external: true } : null;
const item = row => ({ text: "", author: "", contact: null, where: null, href: null, image: null, facts: [], actions: [], note: null, tech: [], count: 1, ...row, links: (row.links || []).filter(Boolean) });

const GENERIC_SUBJECT = /^(?:פנייה מ-SOD1820|רעיון \/ משהו חסר ב-SOD1820)$/;
export function messageItem(row) {
  const { body, context } = splitContext(row.message);
  const subject = clean(row.subject).replace(/^[^\p{L}\p{N}(]+/u, "");
  const fault = FAULT_WORDS.test(body) || FAULT_WORDS.test(subject);
  const generic = !subject || GENERIC_SUBJECT.test(subject);
  const href = siteHref(context.source) || siteHref(context.path), email = realEmail(row.email);
  const title = generic ? cut(firstLine(body) || "פנייה ללא טקסט", 90) : subject;
  return item({ id: `message:${row.id}`, ref: { id: row.id }, source: "messages", type: fault ? "faults" : "messages", urgency: fault ? "urgent" : "person", at: row.created_at, read: row.read === true,
    kind: fault ? "תקלה" : /רעיון/.test(subject) ? "רעיון" : /^הודעה לכתב/.test(subject) ? "לכותב" : "פנייה", title, text: body, author: clean(row.name) || "גולש", contact: email, href, where: placeName(href),
    links: [mailLink(email, title)], actions: [row.read ? action("unread", "unread", { done: "סומן כלא נקרא" }) : action("read", "read", { tone: "primary", done: "סומן כנקרא" })],
    note: email ? null : "לא הושארה כתובת לתשובה.", tech: [["טבלה", "contact_messages"], ["מזהה", row.id], ...Object.entries(context)] });
}

// "משהו לא עובד" from the site's own report form. The support store keeps no "handled" mark, so nothing is offered here that the server cannot remember.
export const REPORT_DAYS = 30;
export function issueItem(row) {
  const meta = row.meta && typeof row.meta === "object" ? row.meta : {}, href = siteHref(meta.source_href) || siteHref(meta.path);
  return item({ id: `issue:${row.id}`, ref: { id: row.id }, source: "issues", type: "faults", urgency: "urgent", at: row.created_at, kind: "משהו לא עובד", title: cut(firstLine(row.detail) || "דיווח בלי מלל", 90), text: clean(row.detail),
    author: row.reporter === "registered" ? "משתמש רשום" : row.reporter === "admin" ? "מנהל" : "אורח", href, where: placeName(href),
    facts: [meta.viewport ? ["מכשיר", { phone: "טלפון", tablet: "טאבלט", desktop: "מחשב" }[meta.viewport] || meta.viewport] : null].filter(Boolean),
    note: `הדיווח מוצג ${REPORT_DAYS} יום. בשרת אין עדיין סימון ״טופל״ לדיווחים מהסוג הזה.`, tech: [["טבלה", "feedback"], ["מזהה", row.id], ...Object.entries(meta).filter(([, value]) => value != null && typeof value !== "object")] });
}

export function abuseItem(row) {
  const path = [row.parent_id, row.message_id].filter(Boolean);
  return item({ id: `report:${row.report_id}`, ref: { id: row.report_id }, source: "reports", type: "faults", urgency: "urgent", at: row.created_at, kind: "דיווח על הודעה", title: cut(firstLine(row.body) || "הודעה בקהילה", 90), text: clean(row.body),
    author: clean(row.author_name) || "חבר הקהילה", where: "שיחת הקהילה", href: siteHref(communityMessageShareUrl(UUID_CHAT, path)),
    facts: [["מי דיווח", clean(row.reporter_name) || "חבר הקהילה"], ["סיבה", clean([row.reason, row.note].filter(Boolean).join(" · ")) || "לא נכתבה"], Number(row.report_count) > 1 ? ["דיווחים", String(row.report_count)] : null].filter(Boolean),
    actions: [action("dismiss", "fine", { tone: "primary", done: "הדיווח נסגר" }), action("hide_thread", "hideThread", { done: "השיחה הוסתרה" }), action("delete", "remove", { done: "ההודעה נמחקה", confirm: "למחוק את ההודעה? לחיצה נוספת מוחקת." })],
    tech: [["פונקציה", "community_admin_reports"], ["מזהה", row.message_id]] });
}

// held: the community guard already holds this message for a review; its decision belongs to community_guest_review, which also updates the writer's standing.
export function contributionItem(row, { held = null, heldKnown = true, posts = {} } = {}) {
  const post = row.place?.type === "post" ? posts[row.place.id] : null, imported = row.origin === IMPORTED_ORIGIN;
  const path = held?.path || (row.parent ? [row.parent, row.id] : [row.id]);
  const href = post?.slug ? `/post/${encodeURIComponent(post.slug)}` : row.href || (row.chat || held ? siteHref(communityMessageShareUrl(UUID_CHAT, path)) : null);
  const hide = action("hide", "hide", { done: row.comment ? "התגובה הוסתרה" : "התרומה הוסתרה" }), approve = action("approve", "approve", { tone: "primary", done: row.comment ? "התגובה פורסמה" : "התרומה אושרה" });
  const undecided = !heldKnown && !row.privateMessage && !imported;
  return item({ id: `contribution:${row.id}`, ref: { id: row.id, held: Boolean(held), comment: row.comment === true }, source: imported ? "imported" : "contributions", type: row.comment ? "comments" : "contributions", urgency: "person", at: row.at, kind: row.kind, title: row.title || cut(firstLine(row.text) || row.kind, 90), text: row.text,
    author: row.author || (row.privateMessage ? "שולח בוואטסאפ" : "חבר הקהילה"), where: post?.title ? `פוסט: ${post.title}` : row.where, href, image: row.image,
    facts: row.gematria ? [["גימטריה", [row.gematria.claim, row.gematria.value].filter(value => value != null).join(" = ") + (row.gematria.method ? ` · ${row.gematria.method}` : "")]] : [],
    actions: undecided ? [] : row.privateMessage ? [hide] : [approve, hide],
    note: undecided ? "לא ניתן לבדוק כרגע אם ההודעה מוחזקת לבחינה, ולכן אין כאן הכרעה. אפשר לרענן." : row.privateMessage ? "נשלחה בהודעה פרטית, ולכן אינה מתפרסמת מכאן. הסתרה מוציאה אותה מהרשימה ואינה מוחקת."
      : held ? "ההודעה מוחזקת לבחינה ועדיין אינה מוצגת. אישור מפרסם אותה במקומה, והסתרה אינה מוחקת." : row.comment ? "אישור מפרסם את התגובה במקום שבו נכתבה. תגובה אינה נכנסת לעץ, והסתרה אינה מוחקת." : "אישור מפרסם את אותה רשומה במקום שבו נכתבה ומודיע לכותב. הסתרה אינה מוחקת.",
    tech: [["טבלה", "research_contributions"], ["מקור", row.origin || "—"], ["מזהה", row.id], ...(held?.codes ? [["סיבת ההחזקה", held.codes]] : [])] });
}

// Already public, written by a guest and not yet looked at by a moderator. A quiet list of its own: nobody waits for it.
export function guestItem(row) {
  return item({ id: `guest:${row.id}`, ref: { id: row.id, held: true }, source: "held", type: "comments", urgency: "calm", at: row.at, kind: "הודעת אורח", title: cut(firstLine(row.body) || "הודעה", 90), text: clean(row.body), author: row.author || "אורח", where: "שיחת הקהילה",
    href: siteHref(communityMessageShareUrl(UUID_CHAT, row.path)), actions: [action("approve", "checked", { tone: "primary", done: "סומן שנבדקה" }), action("hide", "hide", { done: "ההודעה הוסתרה" })],
    note: "ההודעה כבר מוצגת באתר.", tech: [["פונקציה", "community_guest_unreviewed"], ["מזהה", row.id]] });
}

export function hintItem(row) {
  const number = Number.isInteger(row.number) && row.number > 0 ? row.number : null, image = webHref(row.image_url), source = webHref(row.source_url), inner = siteHref(row.source_url);
  return item({ id: `hint:${row.id}`, ref: { id: row.id, number, occurred: row.occurred_at || null }, source: "hints", type: "hints", urgency: "person", at: row.created_at, kind: "רמז", title: number ? `רמז על המספר ${number}` : cut(firstLine(row.description) || "רמז מהקהילה", 90), text: clean(row.description), author: clean(row.reporter_name) || "גולש",
    href: number ? `/number/${number}` : inner, where: number ? `המספר ${number}` : inner ? placeName(inner) : "טופס הרמזים", image,
    facts: [row.occurred_at ? ["תאריך האירוע", clean(row.occurred_at).slice(0, 10)] : null].filter(Boolean), links: [source && !inner ? { label: "המקור שצורף", href: source, external: true } : null],
    actions: [...(image ? [action("approve", "approve", { tone: "primary", done: "הרמז אושר ונוסף לגלריה" })] : []), action("reject", "reject", { done: "הרמז נדחה" })],
    note: image ? "אישור מוסיף את התמונה לגלריית הקהילה." : "לרמז אין תמונה. השרת מאשר רק רמז עם תמונה, ולכן אפשר כאן רק לדחות.", tech: [["טבלה", "community_hints"], ["מזהה", row.id]] });
}

export function cipherItem(row) {
  const title = clean(row.title) || clean(row.search_term) || "צופן";
  return item({ id: `cipher:${row.id}`, ref: { id: row.id }, source: "ciphers", type: "ciphers", urgency: "person", at: row.created_at, kind: "בקשה לספרייה", title, text: clean(row.note), author: clean(row.author_name) || "חבר הקהילה", image: webHref(row.image_url),
    href: row.slug ? `/codes/${encodeURIComponent(row.slug)}` : null, where: "ספריית הצפנים", facts: [["ביטוי", clean(row.search_term) || "—"], row.skip_distance ? ["דילוג", String(row.skip_distance)] : null].filter(Boolean),
    actions: [action("publish", "publish", { tone: "primary", done: "הצופן אושר לספרייה" }), action("decline", "reject", { done: "הבקשה נדחתה; הצופן נשאר בדף הכותב" })],
    note: "השרת בודק את הצופן מול הטקסט לפני שהוא מתפרסם. דחייה מחזירה אותו לדף הכותב ואינה מוחקת.", tech: [["טבלה", "els_records"], ["מזהה", row.id]] });
}

const ADVICE = { create_card: "לפתוח כרטיס נושא", create_topic: "לפתוח נושא", write_article: "לכתוב פוסט", create_entity: "להוסיף לעץ", connect_node: "לחבר לעץ" };
export function adviceItem(row) {
  const target = clean(row.target_entity), number = /^\d{1,7}$/.test(target) ? target : null, evidence = row.evidence && typeof row.evidence === "object" ? row.evidence : {};
  const facts = [Number(evidence.visits) > 0 ? ["ביקורים", Number(evidence.visits).toLocaleString("he-IL")] : null, Number(evidence.words) > 0 ? ["ביטויים במאגר", Number(evidence.words).toLocaleString("he-IL")] : null, clean(evidence.sample) ? ["דוגמה", clean(evidence.sample)] : null].filter(Boolean);
  return item({ id: `advice:${row.id}`, ref: { id: row.id }, source: "command", type: "recommendations", urgency: "calm", at: row.created_at || null, kind: "מטטרון", title: `${ADVICE[row.type] || "המלצה"}${target ? `: ${target}` : ""}`,
    text: clean(row.reason).replace(/\s*\([^()]*(?:Gap Detector|fn_)[^()]*\)/g, ""), author: "מטטרון", href: number ? `/number/${number}` : null, where: number ? `המספר ${number}` : null, facts,
    actions: [action("approved", "approve", { tone: "primary", done: "ההמלצה אושרה" }), action("rejected", "reject", { done: "ההמלצה נדחתה" })], note: "אישור רושם את ההחלטה. הביצוע עצמו נעשה בנפרד.",
    tech: [["סוג", row.type || "—"], ["ביטחון", row.confidence ?? "—"], ["מזהה", row.id], ...(evidence.source ? [["גלאי", evidence.source]] : [])] });
}

// Repeated rows of one meaning are one subject (adminFront2029.systemSubjects over the existing groupSuggestions), and one decision covers all of them.
const LEVEL = [[/\bALERT\b/, "מעל הסף"], [/WARNING/, "מתקרבת לסף"], [/WATCH/, "במעקב"]];
function systemTitle(group) {
  const raw = clean(group.title), update = /^עדכון (\S+) זמין: (\S+) → (\S+)/.exec(raw);
  if (group.detector === "capacity_growth_guard") return ["תשתית", `קיבולת ואחסון: ${LEVEL.find(([mark]) => mark.test(raw))?.[1] || "לבדיקה"}`];
  if (group.detector === "dependency_upgrade_radar") return ["עדכון תוכנה", update ? `עדכון ${update[1]}: מ־${update[2]} ל־${update[3]}` : raw];
  if (group.detector === "runtime_error_incident") return ["תקלה באתר", "תקלה שחזרה אצל גולשים"];
  if (group.detector === "web_vitals_regression") return ["מהירות", raw.split(":")[0] || "האטה באתר"];
  if (group.detector === "pending_ratings") return ["רזיאל", "ניתוחים שמחכים לדירוג"];
  if (group.detector === "post_document_freshness") return ["פוסטים", "פוסט שהעותק שלו לא התעדכן"];
  return ["מערכת", raw || "המלצה"];
}
const MEANING = { capacity_growth_guard: "מסד הנתונים או האחסון גדלו מעבר לקו שנקבע מראש. זו אינה תקלה, אלא סימן לבדוק מה גדל ומה אפשר לנקות." };
export function systemItem(group) {
  const [kind, title] = systemTitle(group);
  const urgent = !group.possiblyStale && (group.detector === "runtime_error_incident" || group.detector === "capacity_growth_guard" && /\bALERT\b/.test(group.title));
  // A detector that writes for engineers keeps its own words in the advanced details; in front stands a sentence that can be decided on.
  const raw = [clean(group.reason), group.impact ? `מה מוצע: ${clean(group.impact)}` : ""].filter(Boolean).join("\n\n"), readable = /[א-ת]/.test(clean(group.reason));
  const text = readable ? raw : MEANING[group.detector] || "הגלאי כתב המלצה טכנית. הנוסח המלא נמצא בפרטים המתקדמים.";
  return item({ id: `system:${group.key}`, ref: { ids: group.rows.map(row => row.id), latest: (group.latest || group.rows[0]).id, detector: group.detector }, source: "suggestions", type: "recommendations", urgency: urgent ? "urgent" : "calm", at: group.newest, kind, title, text, author: "גלאי המערכת", count: group.count,
    facts: [group.count > 1 ? ["חזרה", `${group.count} פעמים`] : null].filter(Boolean),
    actions: [action("accepted", "accept", { tone: "primary", done: "ההמלצה התקבלה" }), action("later", "later", { done: "ההמלצה נדחתה למועד אחר" }), action("rejected", "reject", { done: "ההמלצה נדחתה" })],
    note: `${group.possiblyStale ? "לא חזרה זמן רב, וייתכן שכבר אינה רלוונטית. " : ""}המערכת אינה משנה את עצמה: קבלה רושמת החלטה בלבד.${group.count > 1 ? ` ההכרעה חלה על כל ${group.count} המופעים.` : ""}`,
    tech: [["גלאי", group.detector || group.category || "—"], ["כותרת מקורית", group.title], ...(readable ? [] : [["הודעת הגלאי", raw]]), ["בעלות", group.owner], ["מופעים", group.count]] });
}

export function mailItem(row) {
  const subject = clean(row.subject) || "(ללא נושא)", email = realEmail(row.from_email);
  return item({ id: `mail:${row.id}`, ref: { id: row.id }, source: "mail", type: "mail", urgency: "calm", at: row.received_at, read: row.read === true, kind: row.replied_at ? "נענה" : "מייל", title: subject, text: clean(row.body_text), author: clean(row.from_name) || clean(row.from_email) || "—", contact: email,
    where: "תיבת הדואר", links: [mailLink(email, subject)], actions: [row.read ? action("unread", "unread", { done: "סומן כלא נקרא" }) : action("read", "read", { tone: "primary", done: "סומן כנקרא" })],
    note: clean(row.body_text) ? null : "למייל הזה אין גוף טקסט. אפשר לקרוא אותו בתיבת הדואר.", tech: [["טבלה", "inbound_emails"], ["מזהה", row.id]] });
}

// ── Reading. Each source on its own; a failed one is a failure of its type and never an empty list. ──
export const MAIL_PAGE = 30, IMPORTED_PAGE = 30, MESSAGE_LIMIT = 200;
const rowsOf = async query => { const { data, error } = await query; if (error || !Array.isArray(data)) throw error || new Error("לא נקרא"); return data; };
const counted = async query => { const { data, count, error } = await query; if (error || !Array.isArray(data)) throw error || new Error("לא נקרא"); return { rows: data, total: Number.isFinite(count) ? count : data.length }; };
const figure = async query => { const { count, error } = await query; if (error || !Number.isFinite(count)) throw error || new Error("לא נקרא"); return count; };
// A mailbox: the rows asked for, and both exact figures of the server (how many were not read, how many arrived altogether).
async function mailbox(client, table, fields, by, { all, last }) {
  const list = client.from(table).select(fields, { count: "exact" });
  const [shown, other] = await Promise.all([
    counted((all ? list : list.eq("read", false)).order(by, { ascending: false }).range(0, last)),
    figure(all ? client.from(table).select("id", { count: "exact", head: true }).eq("read", false) : client.from(table).select("id", { count: "exact", head: true })),
  ]);
  return { rows: shown.rows, unread: all ? other : shown.total, total: all ? shown.total : other };
}
const HELD_MARK = " · ממתינה לבחינה: ";
export function heldRow(row) {
  const name = String(row?.author_name ?? ""), at = name.indexOf(HELD_MARK);
  return { id: row.id, body: row.body, at: row.created_at, path: Array.isArray(row.path) ? row.path : [row.id], held: at >= 0, author: (at >= 0 ? name.slice(0, at) : name).trim(), codes: at >= 0 ? name.slice(at + HELD_MARK.length) : null };
}

export function decisionReaders(client, { now = Date.now() } = {}) {
  return {
    messages: ({ all = false } = {}) => mailbox(client, "contact_messages", "id,name,email,subject,message,read,created_at", "created_at", { all, last: MESSAGE_LIMIT - 1 }),
    issues: () => rowsOf(client.from("feedback").select("id,detail,target,meta,created_at,reporter:meta->>auth").eq("context", "issue_report").gte("created_at", new Date(now - REPORT_DAYS * 864e5).toISOString()).order("created_at", { ascending: false }).limit(100)),
    reports: async () => { const { data, error } = await client.rpc("community_admin_reports", { p_limit: 100 }); if (error) throw error; return data || []; },
    contributions: async () => {
      const rows = await readPlaceApprovals(client), ids = [...new Set(rows.filter(row => row.place?.type === "post").map(row => Number(row.place.id)))];
      // A post that could not be looked up keeps its number and simply has no link; the contribution itself is still shown.
      const posts = ids.length ? await rowsOf(client.from("posts").select("id,slug,title").in("id", ids)).catch(() => []) : [];
      return { rows, posts: Object.fromEntries(posts.map(post => [String(post.id), post])) };
    },
    held: async () => { const { data, error } = await client.rpc("community_guest_unreviewed", { p_ids: null }); if (error) throw error; return (data || []).map(heldRow); },
    imported: async ({ pages = 0 } = {}) => {
      const query = client.from("research_contributions").select(CONTRIBUTION_FIELDS, { count: "exact" }).eq("status", "pending").eq("origin", IMPORTED_ORIGIN);
      const list = await counted(query.order("created_at", { ascending: false }).range(0, Math.max(1, pages * IMPORTED_PAGE) - 1));
      return pages ? list : { ...list, rows: [], closed: true };
    },
    hints: async () => { const { data, error } = await client.rpc("admin_pending_hints", { p_status: "pending", p_limit: 200 }); if (error) throw error; return data || []; },
    ciphers: () => rowsOf(client.from("els_records").select("id,title,search_term,note,author_name,slug,skip_distance,image_url,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(200)),
    command: async () => { const { data, error } = await client.rpc("admin_command_center"); if (error || !data) throw error || new Error("לא נקרא"); return data; },
    suggestions: async () => { const { data, error } = await client.rpc("admin_suggestions_list", { p_status: "pending", p_limit: 200 }); if (error) throw error; return data || []; },
    // pages 0: the figures only (one row travels); the letters are read when the list is opened.
    mail: async ({ all = false, pages = 0 } = {}) => {
      const box = await mailbox(client, "inbound_emails", "id,from_email,from_name,subject,body_text,received_at,read,replied_at", "received_at", { all, last: Math.max(1, pages * MAIL_PAGE) - 1 });
      return pages ? box : { ...box, rows: [], closed: true };
    },
  };
}
// The two figures the front did not read until now (reports that arrived, ciphers that asked for the library), so the front and the centre show one sum.
export async function readDesk(client, options) {
  const readers = decisionReaders(client, options), [issues, reports, ciphers] = await Promise.all([readers.issues(), readers.reports(), readers.ciphers()]);
  return { reports: issues.length + reports.length, ciphers: ciphers.length };
}
// Which sources a type stands on. `held` only refines the contributions, and `imported` has its own quiet list.
export const TYPE_SOURCES = Object.freeze({ faults: ["messages", "issues", "reports"], messages: ["messages"], comments: ["contributions"], contributions: ["contributions"], hints: ["hints"], ciphers: ["ciphers"], recommendations: ["command", "suggestions"], mail: ["mail"] });
export const SOURCE_NAMES = Object.freeze({ messages: "ההודעות מהאתר", issues: "דיווחי התקלות", reports: "הדיווחים על הודעות", contributions: "התרומות", held: "ההודעות המוחזקות לבחינה", imported: "התור מהאתר הקודם", hints: "הרמזים", ciphers: "הצפנים", command: "המלצות מטטרון", suggestions: "המלצות המערכת", mail: "המיילים" });

// ── The one picture: items, an exact figure per type, and what stands beside the list. ──
export function buildCentre(sources = {}) {
  const ok = id => sources[id]?.ok ? sources[id].data : null;
  const messages = ok("messages"), contributions = ok("contributions"), held = ok("held"), command = ok("command"), suggestions = ok("suggestions"), mail = ok("mail"), imported = ok("imported");
  const heldById = new Map((held || []).filter(row => row.held).map(row => [row.id, row]));
  const items = [
    ...(messages?.rows || []).map(messageItem), ...(ok("issues") || []).map(issueItem), ...(ok("reports") || []).map(abuseItem),
    ...(contributions?.rows || []).map(row => contributionItem(row, { held: heldById.get(row.id) || null, heldKnown: Boolean(held), posts: contributions.posts })),
    ...(ok("hints") || []).map(hintItem), ...(ok("ciphers") || []).map(cipherItem), ...(command?.recommendations || []).map(adviceItem),
    ...systemSubjects(suggestions).map(systemItem), ...(mail?.rows || []).map(mailItem),
  ];
  const open = items.filter(row => !row.read);
  // The exact figure of the server where it is larger than the page that was loaded (messages, Metatron, mail).
  const unreadShown = box => box.rows.filter(row => !row.read).length;
  const more = {
    messages: messages ? Math.max(0, messages.unread - unreadShown(messages)) : 0,
    recommendations: command ? Math.max(0, (Number(command.counters?.recommendations_pending) || 0) - (command.recommendations || []).length) : 0,
    mail: mail ? Math.max(0, mail.unread - unreadShown(mail)) : 0,
  };
  const counts = Object.fromEntries(DECISION_TYPES.map(({ id }) => {
    const missing = TYPE_SOURCES[id].filter(source => !sources[source]?.ok);
    return [id, { value: missing.length ? null : open.filter(row => row.type === id).length + (more[id] || 0), more: more[id] || 0, missing }];
  }));
  const failed = Object.keys(sources).filter(id => sources[id] && !sources[id].ok);
  const definitions = command ? Number(command.counters?.zuriel_definitions) || 0 : null;
  const known = WAITING_TYPES.every(({ id }) => counts[id].value != null);
  return { items, counts, failed, total: known ? WAITING_TYPES.reduce((sum, { id }) => sum + counts[id].value, 0) + definitions : null,
    boxes: { messages: messages && { unread: messages.unread, total: messages.total }, mail: mail && { unread: mail.unread, total: mail.total, closed: mail.closed === true } },
    guests: held ? held.filter(row => !row.held).map(guestItem) : null, imported: imported ? { total: imported.total, closed: imported.closed === true, items: imported.rows.map(placeApprovalRow).filter(Boolean).map(row => contributionItem(row)) } : null,
    definitions };
}

export const ORDERS = Object.freeze([{ id: "urgency", label: "לפי דחיפות" }, { id: "type", label: "לפי סוג" }, { id: "new", label: "החדש קודם" }, { id: "old", label: "הוותיק קודם" }]);
const time = row => Date.parse(row.at || "") || 0;
const newest = (a, b) => time(b) - time(a), oldest = (a, b) => (time(a) || Infinity) - (time(b) || Infinity);
// A person who waits is served by waiting time; what the machine writes is read from the newest.
const byLevel = (a, b) => a.urgency === "calm" ? newest(a, b) : oldest(a, b);
const LEVELS = URGENCY.map(row => row.id);
export function orderItems(items, order = "urgency") {
  const list = [...items];
  if (order === "new") return [{ id: "new", label: null, note: null, items: list.sort(newest) }];
  if (order === "old") return [{ id: "old", label: null, note: null, items: list.sort(oldest) }];
  const sorted = list.sort((a, b) => LEVELS.indexOf(a.urgency) - LEVELS.indexOf(b.urgency) || byLevel(a, b));
  return (order === "type" ? DECISION_TYPES : URGENCY).map(row => ({ id: row.id, label: row.label, note: row.note || null, items: sorted.filter(one => (order === "type" ? one.type : one.urgency) === row.id) })).filter(group => group.items.length);
}

// ── Deciding: the existing writer of each domain, one place that knows which. A refusal is an error, so a row leaves the list only after the server agreed. ──
const HINT_ERRORS = { no_image: "לרמז אין תמונה, ולכן השרת לא אישר אותו.", not_pending: "הרמז כבר טופל.", not_found: "הרמז לא נמצא.", not_admin: "אין הרשאת מנהל." };
const SUPERSEDED = "מופע קודם של המלצה שהתקבלה";
export const decisionWriters = client => ({
  setMessageRead: adminSetMessageRead, setMailRead: adminSetInboundRead, approveContribution: approvePlaceRow, publishComment: publishCommentRow, hideContribution: hidePlaceRow, reviewHeld: reviewGuestMessage, approveHint, rejectHint, moderateMatrix, reviewRecommendation, decideSuggestion: adminSuggestionDecide,
  // Every letter that had already arrived when the list was read; one that came in the meantime stays unread.
  setAllMailRead: async upTo => { const { error } = await client.from("inbound_emails").update({ read: true }).eq("read", false).lte("received_at", upTo); if (error) throw error; },
  resolveReport: async (id, how) => { const { error } = await client.rpc("community_resolve_report", { p_report: id, p_action: how }); if (error) throw error; },
});
export async function decide(row, actionId, writers, onStep = () => {}) {
  const { id } = row.ref, hint = async answer => { const result = await answer; if (!result?.ok) throw new Error(HINT_ERRORS[result?.error] || "השרת לא קיבל את ההחלטה."); };
  if (!row.actions.some(one => one.id === actionId)) throw new Error("הפעולה אינה זמינה כאן.");
  switch (row.id.split(":")[0]) {
    case "message": return writers.setMessageRead(id, actionId === "read");
    case "mail": return writers.setMailRead(id, actionId === "read");
    case "report": return writers.resolveReport(id, actionId);
    case "guest": return writers.reviewHeld(id, actionId);
    case "contribution": return row.ref.held ? writers.reviewHeld(id, actionId) : actionId !== "approve" ? writers.hideContribution(id) : row.ref.comment ? writers.publishComment(id) : writers.approveContribution(id);
    case "hint": return hint(actionId === "approve" ? writers.approveHint(id, { number: row.ref.number ?? undefined, occurred: row.ref.occurred }) : writers.rejectHint(id));
    case "cipher": return writers.moderateMatrix(id, actionId === "publish" ? "published" : "draft");
    case "advice": return writers.reviewRecommendation(id, actionId);
    case "system": {
      // One decision for every occurrence. An accepted update opens one record on the server, so only its newest occurrence is accepted and the older ones are set aside.
      const single = actionId === "accepted" && row.ref.detector === "dependency_upgrade_radar", ids = [row.ref.latest, ...row.ref.ids.filter(one => one !== row.ref.latest)];
      for (const [index, one] of ids.entries()) {
        const aside = single && index > 0;
        if (!await writers.decideSuggestion(one, aside ? "later" : actionId, aside ? SUPERSEDED : null)) throw new Error(index ? `נשמרו ${index} מתוך ${ids.length} המופעים. אפשר לנסות שוב.` : "השרת לא קיבל את ההחלטה.");
        onStep(index + 1, ids.length);
      }
      return undefined;
    }
    default: throw new Error("סוג לא מוכר.");
  }
}
// Several comments in one decision ("יותר פשוט וקל לאשר", ZURIEL 25.12.2026). One by one through the same writer, and it stops at the first refusal and says how many were saved.
export const approvable = rows => rows.filter(row => row.type === "comments" && row.actions.some(one => one.id === "approve"));
export async function approveComments(rows, writers, onStep = () => {}) {
  const list = approvable(rows);
  for (const [index, row] of list.entries()) {
    try { await decide(row, "approve", writers); } catch (error) { throw new Error(`${index ? `פורסמו ${index} מתוך ${list.length}. ` : ""}${error?.message || error}`); }
    onStep(index + 1, list.length);
  }
  return list.length;
}
