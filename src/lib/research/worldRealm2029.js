// 337 · חדרי העולם: מבט אחד על אותם מקורות קיימים. חמש קריאות ציבוריות קטנות, בלי סריקה, בלי AI, בלי מאגר ובלי כתיבה.
// כל חדר עומד בפני עצמו: קורא שלא ענה אינו מסתיר חדר אחר ואינו מוצג כ"אין חומר".
import { currentYears2029 } from "./gematriaTime2029.js";
import { TIME_DISCOVERIES } from "./timeDiscoveries2029.js";
import { readTimeFindings2029 } from "./timeFindings2029.js";
import { buildTreasuryDocs2029, loadFamilies2029, topicShortName2029 } from "./realityTreasury2029.js";

const STREAM_FIELDS = "id,gallery_id,wp_gallery_id,image_url,thumb_url,published,min_tier,curator_hidden,occurred_at,stream_at,date_derived:ocr_meta->>date_derived,discovered_at:ocr_meta->>discovered_at,name,description,primary_value,all_values,related_values,source,image_type,gallery:galleries(id,name,wp_gallery_id)";
const rows = ({ data, error }) => { if (error || !Array.isArray(data)) throw error || new Error("invalid_response"); return data; };

// תנאי הצפייה הציבורי בתיעוד, פעם אחת לכל קריאות העולם. בזרם עומדת גם תובנה שהיא מילים בלבד; שורה בלי תמונה ובלי מילים נופלת אצל בונה התיעודים.
const publicRows = (query) => query.eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true);
const visibleImages = (query) => publicRows(query).not("image_url", "is", null);

// התיעודים האחרונים בזרם, עם מספר ראשי שמור. התאריך לפי אותו כלל של האוצר.
export function realmDocs2029(images, limit = 4) {
  const gals = [...new Map(images.filter((row) => row.gallery).map((row) => [row.gallery.id, row.gallery])).values()];
  return buildTreasuryDocs2029({ gals, imgs: images }).filter((doc) => doc.kind !== "video" && doc.primaries.length).slice(0, limit);
}

// טופיק שיש לו תמונות שהקורא רשאי לראות הוא שער. הסדר: כמה כאלה יש בו. תמונה מוסתרת או לא מפורסמת אינה נספרת.
export function realmTopics2029(cards, visible, limit = 8) {
  return cards.map((card) => ({ slug: card.slug, value: card.numbers?.[0] ?? null, name: topicShortName2029(card.title), count: new Set((card.image_ids || []).filter((id) => visible.has(id))).size }))
    .filter((topic) => topic.slug && topic.name && topic.count).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "he")).slice(0, limit);
}

// הסדרות כפי שהן רשומות בעץ. מוצגים השם והמספרים בלבד: הפירוש והביטויים שברשומה מחכים לאימות במנוע.
export function realmSeries2029(series) {
  return series.map((row) => ({ id: row.id, name: String(row.name || "").split(/\s+[—–]\s+/u)[0].trim(), numbers: (row.numbers || []).filter(Number.isSafeInteger) }))
    .filter((row) => row.name && row.numbers.length > 1);
}

export function readRealmSeries2029(client) {
  return client.from("number_series").select("id,name,numbers").eq("is_active", true).order("created_at").limit(24).then(rows).then(realmSeries2029);
}

// A shared value is a way to visit another series, never a replacement for the selected row.
export function seriesMember2029(seriesRows, id, value) {
  const series = seriesRows.find(row => String(row.id) === id);
  if (!series || !Number.isSafeInteger(value)) return null;
  const index = series.numbers.indexOf(value);
  if (index < 0) return null;
  return { series, index, also: seriesRows.filter(row => row.id !== series.id && row.numbers.includes(value)) };
}

// "העת הזאת": הממצא החדש ביותר במאגר שהשנה הנוכחית כתובה בו. אם אין, הגילוי שנבחר ביד לשנה הזאת, ובשנה אחרת לא מוצג רמז ישן.
export async function realmTime2029(client, now = currentYears2029()) {
  const [found] = (await readTimeFindings2029(client, { limit: 1, now })) || [];
  return [found || TIME_DISCOVERIES.find((item) => item.value === now.hebrew % 1000)].filter(Boolean);
}

async function loadTopics(client) {
  const cards = await client.from("topic_cards_public").select("slug,title,numbers,image_ids").neq("image_ids", "{}").limit(60).then(rows);
  const ids = [...new Set(cards.flatMap((card) => card.image_ids || []))];
  if (!ids.length) return [];
  const seen = await visibleImages(client.from("gallery_images").select("id").in("id", ids)).limit(1000).then(rows);
  return realmTopics2029(cards, new Set(seen.map((row) => row.id)));
}

export async function loadWorldRealm2029({ client, contributions = CONTRIBUTIONS_STREAM_ADMITTED_2029 }) {
  const [docs, families, topics, series, time] = await Promise.allSettled([
    publicRows(client.from("gallery_images").select(STREAM_FIELDS).eq("source", "update")).order("stream_at", { ascending: false, nullsFirst: false }).order("id").limit(12).then(rows).then((data) => realmDocs2029(data, 12)),
    loadFamilies2029(client, [16]),
    loadTopics(client),
    readRealmSeries2029(client),
    realmTime2029(client),
  ]);
  const [published] = await Promise.allSettled([import("./streamMessages2029.js").then(async (m) => m.withMessageDocs2029(docs.value || [], await m.readStreamMessages2029(client, { limit: 12 })))]);
  const value = (result) => (result.status === "fulfilled" ? result.value : null);
  // תרומה מאושרת של חוקר היא אותה רשומה, והיא מצטרפת רק כשהחיבור נפתח. כשהקריאה שלה לא ענתה, הזרם עומד בלעדיה.
  const given = contributions ? await import("./contributionStream2029.js").then((m) => m.readContributionDocs2029(client)).catch(() => []) : [];
  // פרסומים ציבוריים עם תמונה וגימטריה עומדים בחדר לצד תמונות הזרם, לפי מועד ההגעה. כשהקריאה שלהם לא ענתה, תמונות הזרם נשארות.
  const stream = value(docs) && [...(value(published) || value(docs)), ...given].sort((a, b) => (Date.parse(b.arrived) || 0) - (Date.parse(a.arrived) || 0));
  // אותם תיעודים בדיוק: ארבעת החדשים בזרם, וכולם על ציר ההתגלות
  return { docs: stream && stream.slice(0, 4), axis: stream, family: value(families)?.[16] || null, topics: value(topics), series: value(series), time: value(time) };
}

// הודעה מהקהילה נפתחת בזרם של דף הקהילה. עד שהקהילה המלכותית משתחררת, בחבילת העולם הערך false וההודעה נפתחת במקום הקריאה שלה בעולם, כמו באתר היום.
export const COMMUNITY_STREAM_ADMITTED_2029 = false;

// תרומה מאושרת של חוקר בזרם ובציר: אותה רשומה, בלי העתק. סגור עד החלטה על החיבור; מסך שני המסלולים שבפריוויו קורא אותן במפורש ומראה איך זה נראה.
export const CONTRIBUTIONS_STREAM_ADMITTED_2029 = false;

// "מה הקהילה חוקרת" בנוי ומוכן: top_collective נותן את רשימת המספרים, ומספר החוקרים נקרא מ־entity_collective_count, המקור הקנוני. אבל שכבת הקריאה הציבורית (public-reading-deploy/transport.js, חבילה 7) עוד אינה מתירה אותם.
// עד שהבעלים מאשר שם את שתי הקריאות, הכפתור אינו מוצג, כדי שלא יהיה כפתור שלא עונה.
export const COLLECTIVE_READ_ADMITTED_2029 = false;

export { readZviLens2029, ZVI_READINGS } from "./worldResearcherReading2029.js";
