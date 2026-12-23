// 337 · חדרי העולם: מבט אחד על אותם מקורות קיימים. ארבע קריאות ציבוריות קטנות, בלי סריקה, בלי AI, בלי מאגר ובלי כתיבה.
// כל חדר עומד בפני עצמו: קורא שלא ענה אינו מסתיר חדר אחר ואינו מוצג כ"אין חומר".
import { buildTreasuryDocs2029, loadFamilies2029, topicShortName2029 } from "./realityTreasury2029.js";

const STREAM_FIELDS = "id,gallery_id,wp_gallery_id,image_url,thumb_url,published,min_tier,curator_hidden,occurred_at,date_derived:ocr_meta->>date_derived,name,description,primary_value,all_values,related_values,source,image_type,gallery:galleries(id,name,wp_gallery_id)";
const rows = ({ data, error }) => { if (error || !Array.isArray(data)) throw error || new Error("invalid_response"); return data; };

// התיעודים האחרונים בזרם, עם מספר ראשי שמור. התאריך לפי אותו כלל של האוצר.
export function realmDocs2029(images, limit = 4) {
  const gals = [...new Map(images.filter((row) => row.gallery).map((row) => [row.gallery.id, row.gallery])).values()];
  return buildTreasuryDocs2029({ gals, imgs: images }).filter((doc) => doc.kind !== "video" && doc.primaries.length).slice(0, limit);
}

// טופיק שיש לו תמונות שמורות הוא שער. הסדר: כמה תיעודים שמורים בו.
export function realmTopics2029(cards, limit = 8) {
  return cards.map((card) => ({ slug: card.slug, value: card.numbers?.[0] ?? null, name: topicShortName2029(card.title), count: new Set(card.image_ids || []).size }))
    .filter((topic) => topic.slug && topic.name && topic.count).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "he")).slice(0, limit);
}

// הסדרות כפי שהן רשומות בעץ. מוצגים השם והמספרים בלבד: הפירוש והביטויים שברשומה מחכים לאימות במנוע.
export function realmSeries2029(series) {
  return series.map((row) => ({ id: row.id, name: String(row.name || "").split(/\s+[—–]\s+/u)[0].trim(), numbers: (row.numbers || []).filter(Number.isSafeInteger) }))
    .filter((row) => row.name && row.numbers.length > 1);
}

export async function loadWorldRealm2029({ client }) {
  const [docs, families, topics, series] = await Promise.allSettled([
    client.from("gallery_images").select(STREAM_FIELDS).eq("source", "update").eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true)
      .not("image_url", "is", null).order("stream_at", { ascending: false, nullsFirst: false }).order("id").limit(12).then(rows).then((data) => realmDocs2029(data)),
    loadFamilies2029(client, [16]),
    client.from("topic_cards_public").select("slug,title,numbers,image_ids").neq("image_ids", "{}").limit(60).then(rows).then((data) => realmTopics2029(data)),
    client.from("number_series").select("id,name,numbers").eq("is_active", true).order("created_at").limit(24).then(rows).then(realmSeries2029),
  ]);
  const value = (result) => (result.status === "fulfilled" ? result.value : null);
  return { docs: value(docs), family: value(families)?.[16] || null, topics: value(topics), series: value(series) };
}

// "מה הקהילה חוקרת" בנוי ומוכן, אבל שכבת הקריאה הציבורית (public-reading-deploy/transport.js, חבילה 7) עוד אינה מתירה את top_collective.
// עד שהבעלים מאשר שם שורה אחת, הכפתור אינו מוצג, כדי שלא יהיה כפתור שלא עונה.
export const COLLECTIVE_READ_ADMITTED_2029 = false;
