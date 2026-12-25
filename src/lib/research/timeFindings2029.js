// 337 · "העת הזאת" מהמאגר: כל גימטריה ציבורית ששנה נוכחית כתובה בה, מאותה רשומה קנונית שכל האתר קורא. בלי רשימה, בלי העתק ובלי עדכון שנתי.
// השנה נקבעת ב־gematriaTime2029 בלבד. הערך מחושב במנוע של האתר לפי השיטה הרשומה. ממצא בלי שיטה רשומה אינו מוצג כאן כ"רגיל": הוא נשאר לבירור.
// הגילויים שנבחרו ביד (timeDiscoveries2029) נשארים: יש להם הסבר ופסוק. ביטוי שמופיע שם אינו מוצג פעמיים.
import { publicCreditName } from "../publicIdentity.js";
import { currentYears2029, gematriaTime2029, phraseKey2029, yearLabel2029 } from "./gematriaTime2029.js";

const PROCESS_SOURCE = /^(promoted|excel_import|entity_|emotion_|auto:|admin_curated|chiddush|wp_id|wa-|contribution:|sod1820$|פוסט \d|ZURIEL)/i; // מקור שהוא תהליך ולא אדם אינו קרדיט
const FIELDS = "id,phrase,source,other_method,created_at";

/** סינון רחב בשרת לפי השנים הנוכחיות. ההכרעה עצמה נעשית במסווג. */
export function currentYearFilter2029(now = currentYears2029()) {
  const letters = yearLabel2029({ calendar: "hebrew", year: now.hebrew });
  return [letters, letters.replace("״", ""), String(now.hebrew), String(now.gregorian), "אלפים"].map((word) => `phrase.ilike.*${word}*`).join(",");
}

/** שורות ציבוריות → הממצאים של השנה הנוכחית, מהחדש לישן. engine הוא src/lib/gematria.js. */
export function timeFindings2029(rows, { engine, now = currentYears2029(), curated = [], limit = 12 } = {}) {
  const seen = new Set(curated.map((item) => phraseKey2029(item.phrase))), methods = [...engine.METHODS, ...engine.DEPTH_METHODS];
  return [...(rows || [])].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || String(a.id).localeCompare(String(b.id))).flatMap((row) => {
    const phrase = String(row.phrase || "").trim(), time = gematriaTime2029(phrase, { now }), key = phraseKey2029(phrase), stated = String(row.other_method || "").trim();
    const method = methods.find((one) => one.key === stated || engine.methodLabel(one.key) === stated), value = method?.fn(phrase);
    // שם השנה לבדו ("תשפז") הוא תווית של השנה, לא ממצא עליה.
    if (time.kind !== "now" || !key.includes(" ") || !Number.isSafeInteger(value) || value < 1 || seen.has(key)) return [];
    seen.add(key);
    const credit = row.source && !PROCESS_SOURCE.test(row.source) ? publicCreditName(row.source) || null : null;
    return [{ id: `gw-${row.id}`, phrase, value, method: engine.methodLabel(method.key), methodKey: method.key, date: row.created_at || null, credit,
      why: `בביטוי עצמו כתובה השנה ${time.label}${credit ? ` · גילוי של ${credit}` : ""}` }];
  }).slice(0, limit);
}

/** רשימה אחת לחלון: מה שנבחר ביד ומה שבמאגר, מהחדש לישן. */
export function withTimeFindings2029(curated, found, hrefOf) {
  const day = (one) => Date.parse(one.date) || 0;
  return [...curated, ...found.map((one) => ({ ...one, href: hrefOf(one), source: "לביטוי במקומו" }))].sort((a, b) => day(b) - day(a));
}

/** קריאה ציבורית אחת, קטנה, לפי הרשאות הקריאה הקיימות. null כשהמקור לא ענה. */
export async function readTimeFindings2029(client, { curated = [], limit = 12, now = currentYears2029() } = {}) {
  const [{ data, error }, engine] = await Promise.all([
    client.from("gematria_words").select(FIELDS).eq("is_verified", true).eq("is_published", true).not("other_method", "is", null).or(currentYearFilter2029(now)).order("created_at", { ascending: false }).limit(60),
    import("../gematria.js"),
  ]);
  return error || !Array.isArray(data) ? null : timeFindings2029(data, { engine, now, curated, limit });
}
