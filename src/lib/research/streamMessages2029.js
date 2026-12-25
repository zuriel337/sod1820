// 337 · פרסום ציבורי של האתר באור הגאולה או בקוד המציאות, שיש בו תמונה וגימטריה כתובה, הוא רמז בזרם המציאות, עם הטקסט שנכתב לידו (24.12.2026).
// קריאה בלבד של אותו פרסום קיים: בלי העתקה, בלי רישום חדש, בלי חישוב ובלי אימות. פרסום שהוסר, הוסתר או פג תוקפו יוצא מהזרם מעצמו.
// תמונה בלי טקסט ופרסום בלי גימטריה כתובה אינם נכנסים. הודעות של משתתפים בקבוצות אינן נקראות כאן: להן יש שער אישור משלהן.
import { stripHtml } from "../format.js";
import { publicCreditName } from "../publicIdentity.js";
import { publicStorageMedia } from "../mediaEgressGuard.js";
import { publicChannelToSystemItem } from "./systemFeedPublicSources2029.js";
import { redactGroupText } from "./worldGroupSource.js";
import { researchTextParts2029 } from "./researchTextNumbers2029.js";
import { descriptionLines2029 } from "./treasuryRecord2029.js";

export const STREAM_MESSAGE_CHANNELS_2029 = Object.freeze({ "or-geula": "אור הגאולה", "reality-code": "קוד המציאות" });
const FIELDS = "id,text,image_url,thumb_url,channel,status,page_only,expires_at,created_at,link_url,credit,seo_title,topics,group_source_intake_public";
const ISRAEL_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" });

/** שורה ציבורית -> רמז לזרם, או null. המספרים הם רק אלה שנכתבו בטקסט ליד ביטוי ("גמר = 243"), לפי הסדר שבו נכתבו. */
export function streamMessage2029(row, { now = Date.now(), words = false, channels = STREAM_MESSAGE_CHANNELS_2029 } = {}) {
  const label = channels[row?.channel];
  if (!label || row.group_source_intake_public === true) return null;
  const item = publicChannelToSystemItem(row, { now });
  if (!item?.fullText || (words ? row.image_url : publicStorageMedia(item.mediaHref)?.kind !== "image")) return null;
  // השורות נשארות כפי שנכתבו, כל אחת באותו ניקוי פרטיות. הכוכביות הן סימון ההדגשה של וואטסאפ; שני שוויונות שנכתבו בשורה אחת ברווח כפול יורדים כל אחד לשורה שלו.
  const text = String(row.text).replace(/(=[ \t]*\d[\d,]*)[ \t]{2,}(?=[^\n=]+=)/gu, "$1\n").split("\n")
    .map((line) => redactGroupText(stripHtml(line.replace(/\*/g, ""))).replace(/\[קישור[^\]]*\]/gu, "").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const values = [...new Set(descriptionLines2029(text).flatMap((line) => researchTextParts2029(line.text, { sum: line.value != null }))
    .filter((part) => (part.expression || part.phrase) && Number.isSafeInteger(part.value) && part.value > 9).map((part) => part.value))];
  if (!values.length) return null;
  return { id: row.id, ref: item.sourceRef, url: words ? null : item.mediaHref, ...(words ? { credit: publicCreditName(row.credit) || null } : {}), thumbUrl: item.thumbUrl || null, text, values, tags: Array.isArray(row.topics) ? row.topics : [], arrived: item.at, day: ISRAEL_DAY.format(new Date(item.at)),
    source: { label, href: item.publication?.href || null } };
}

export async function readStreamMessages2029(client, { limit = 60, now = Date.now() } = {}) {
  const { data, error } = await client.from("channel_updates").select(FIELDS).in("channel", Object.keys(STREAM_MESSAGE_CHANNELS_2029))
    .eq("status", "live").eq("page_only", false).eq("group_source_intake_public", false).not("image_url", "is", null).like("text", "%=%")
    .or(`expires_at.is.null,expires_at.gt.${new Date(now).toISOString()}`)
    .order("created_at", { ascending: false }).order("id").limit(limit);
  if (error || !Array.isArray(data)) throw error || new Error("invalid_response");
  return data.map((row) => streamMessage2029(row, { now })).filter(Boolean);
}

/** אותן הודעות ציבוריות, בלי תמונה: מקור להמשך תובנה. הן אינן נכנסות לזרם מעצמן, כי זו החלטה שעוד לא התקבלה. */
export async function readTextMessages2029(client, { limit = 30, now = Date.now() } = {}) {
  const { data, error } = await client.from("channel_updates").select(FIELDS).in("channel", Object.keys(STREAM_MESSAGE_CHANNELS_2029))
    .eq("status", "live").eq("page_only", false).eq("group_source_intake_public", false).is("image_url", null).like("text", "%=%")
    .or(`expires_at.is.null,expires_at.gt.${new Date(now).toISOString()}`)
    .order("created_at", { ascending: false }).order("id").limit(limit);
  if (error || !Array.isArray(data)) throw error || new Error("invalid_response");
  return data.map((row) => streamMessage2029(row, { now, words: true })).filter(Boolean);
}

// אותו רמז שכבר נשמר בזרם (אותו קובץ, או אותו טקסט) נשאר תיעוד אחד
const opening = (text) => String(text || "").replace(/<[^>]*>/g, "").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 60);
export function newStreamMessages2029(messages, kept) {
  const urls = new Set(kept.map((one) => one.url)), texts = new Set(kept.flatMap((one) => [opening(one.text), opening(`${one.name || ""}${one.text || ""}`)]).filter((one) => one.length > 24));
  return messages.filter((one) => !urls.has(one.url) && !texts.has(opening(one.text)));
}

/** הרמז כתיעוד של הזרם, באותו מבנה של תמונות הגלריה. התאריך הוא יום הפרסום, והוא נאמר כך. */
const titled = (text) => { const [first, ...rest] = text.split("\n"); return !first.includes("=") && first.length <= 120 ? { title: first, body: rest.join("\n").trim() } : { title: "", body: text }; };
export const messageDoc2029 = (one) => ({
  id: one.id, ids: [one.id], ref: one.ref, url: one.url, thumbUrl: one.thumbUrl, href: `/reality#look=book&doc=${one.id}`, from: one.source,
  name: titled(one.text).title, description: titled(one.text).body, source: "channel", kind: "gematria", primaries: one.values.slice(0, 1), values: one.values, tags: one.tags || [],
  rated: false, chosenFor: [], arrived: one.arrived, galleries: [], anchors: [],
  date: { iso: one.day, year: one.day.slice(0, 4), label: one.day.split("-").reverse().join("."), basis: `היום שבו פורסם ב${one.source.label}`, rank: 3 },
});
export const withMessageDocs2029 = (docs, messages) =>
  [...docs, ...newStreamMessages2029(messages, docs.map((doc) => ({ url: doc.url, name: doc.name, text: doc.description }))).map(messageDoc2029)];

/** הרמז לזרם שבדף הבית: אותו מבנה תצוגה, עם זהות המקור שלו. אין לו מקום בגלריה, ולכן אין לו שיתוף של גלריה. */
export function messageStreamItem2029(one) {
  const { title, body } = titled(one.text);
  return { id: one.id, galleryImageId: one.id, sourceRef: one.ref, label: title || one.source.label, imageUrl: one.url, thumbUrl: one.thumbUrl,
    storedNumbers: { primary: one.values[0], all: one.values }, streamHref: `/reality#look=book&doc=${one.id}`, streamAddedAt: one.arrived, access: { scope: "public" },
    legacyPlacement: { originalName: title || `${one.values[0]}, ${one.source.label}`, originalCaption: body, galleryName: one.source.label } };
}
