// 337 · איזה מספר שרשום בתיעוד הוא באמת מספר שלו. יום מתוך תאריך ודילוג של צופן נשארים ברשומה, ואינם מוצגים כמספר שהתיעוד קשור אליו.
// כלל אחד לזרם, לאוצר, לציר, לעולם ולדף הגלריה. אין כאן קריאה או חישוב.
export const CIPHER_ADDRESS_2029 = /\/codes\/([^\s)"'<>?#,]+)/gu, CIPHER_SKIP_2029 = /דילוג(?:\s*(?:של|אותיות))?[^\p{L}\d]{0,4}(\d{1,3}(?:,\d{3})+|\d{2,6})(?!\d)/gu;

const WRITTEN_DAY = /(?<!\d)\d{1,2}[./\\-]\d{1,2}[./\\-]\d{2,4}(?!\d)/gu, centers = new WeakMap();
/** המספרים שבמרכז התיעוד. ברשומות ישנות יום מתוך תאריך כתוב ("31/12/2019") נשמר כמספר ראשי; תאריך אינו גימטריה, ולכן בתצוגה הוא אינו מרכז ואינו מחבר.
    רק תאריך מלא נחשב: "14/45" ו"3:58 = משיח" הם רמזים. מספר שנכתב גם מחוץ לתאריך, שהגלריה עצמה נושאת, או שנקבע לתיעוד בלי שנכתב בו, נשאר. */
export function recordCenter2029(doc) {
  const was = centers.get(doc);
  if (was?.of === doc.primaries) return was.center;
  const text = `${doc.name || ""}\n${doc.description || ""}`, days = new Set((text.match(WRITTEN_DAY) || []).flatMap((day) => day.split(/\D/u).map(Number))), rest = text.replace(WRITTEN_DAY, " ");
  const center = days.size ? doc.primaries.filter((n) => !days.has(n) || new RegExp(`(?<![\\d,.])0?${n}(?!\\d|[,.]\\d)`, "u").test(rest) || doc.anchors?.includes(n)) : doc.primaries;
  centers.set(doc, { of: doc.primaries, center });
  return center;
}

/** מספרים שנכתבו בתיעוד רק כדילוג של צופן. הם פרט של הצופן, ולא מספר שהתיעוד קשור אליו. */
export function skipNumbers2029(text) {
  const raw = String(text || ""), rest = raw.replace(CIPHER_SKIP_2029, " ").replace(CIPHER_ADDRESS_2029, " ").replace(/(?<=\d),(?=\d{3})/gu, "");
  return [...new Set([...raw.matchAll(CIPHER_SKIP_2029)].map((one) => Number(one[1].replaceAll(",", ""))))].filter((n) => !new RegExp(`(?<!\\d)${n}(?!\\d)`, "u").test(rest));
}

/** המספרים ששמורים על תמונה, בלי ימים מתוך תאריך ובלי דילוג של צופן. המספר הראשי שלה נשאר גם כשהצופן נכתב באותו מספר. */
export function ownNumbers2029({ name, description, primary = null, numbers }) {
  const skips = skipNumbers2029(`${name || ""}\n${description || ""}`);
  return recordCenter2029({ name, description, primaries: numbers }).filter((n) => n === primary || !skips.includes(n));
}
