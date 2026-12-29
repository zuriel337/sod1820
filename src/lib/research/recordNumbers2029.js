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

/** מספר שיכול לחבר או להתעורר: לא ספרה בודדת, ולא שנה לועזית או עברית. */
export const tellingNumber2029 = (n) => Number.isSafeInteger(n) && n > 9 && !(n >= 1990 && n <= 2040) && !(n >= 5770 && n <= 5800);

/** מתי מספר מתעורר (ZURIEL, 26.12.2026): שלושה ימים שונים ב־90 הימים האחרונים, או שניים ב־30, ולפחות באחד מהם הוא במרכז. */
export const AWAKE_2029 = Object.freeze([{ within: 90, least: 3 }, { within: 30, least: 2 }].map(Object.freeze));
/** הכלל האחד, על סימנים: {value, day: "YYYY-MM-DD", source, central}. נספרים ימים ולא סימנים, ומקור שחזר נספר ביום הראשון שלו בלבד. הסימן חוזר כמו שנמסר, עם כל שדה נוסף שלו. */
export function awakeNumbers2029(marks, { now = Date.now() } = {}) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(now), values = new Map(); // היום לפי שעון ישראל
  const back = (days) => new Date(Date.parse(today) - days * 864e5).toISOString().slice(0, 10);
  for (const mark of marks) {
    if (!tellingNumber2029(mark.value) || !/^\d{4}-\d{2}-\d{2}$/u.test(mark.day || "") || mark.day > today) continue;
    if (!values.has(mark.value)) values.set(mark.value, new Map());
    const first = values.get(mark.value), was = first.get(mark.source);
    if (!was || mark.day < was.day || (mark.day === was.day && mark.central && !was.central)) first.set(mark.source, mark);
  }
  const since = (list, days) => list.filter((one) => one.day > back(days)), days = (list) => [...new Set(list.map((one) => one.day))].sort();
  return [...values].flatMap(([value, first]) => {
    const list = [...first.values()], met = AWAKE_2029.some(({ within, least }) => { const near = since(list, within); return days(near).length >= least && near.some((one) => one.central); });
    if (!met) return [];
    const seen = since(list, AWAKE_2029[0].within);
    return [{ value, marks: seen, days: days(seen), central: seen.filter((one) => one.central).length }];
  }).sort((a, b) => b.days.length - a.days.length || b.central - a.central || a.value - b.value);
}

/** שלוש שכבות, כלל אחד. מציאות: ימי אירוע שתועדו. מחקר: צפנים שפורסמו וממצאים שחישובם אומת. משולבת: מספר שימיו משתי השכבות יחד מגיעים לסף; יום שמופיע בשתיהן הוא יום אחד.
    תיעוד של צופן או ממצא שכבר נספר במחקר נמסר עם אותו source, וכך הוא אינו נספר פעמיים. both = המספר התעורר בכל אחת מהשכבות לבדה, והוא מופיע בשתיהן. */
export function awakeLayers2029({ reality = [], research = [] }, options) {
  const alone = { reality: awakeNumbers2029(reality, options), research: awakeNumbers2029(research, options) };
  const both = new Set(alone.reality.map((one) => one.value).filter((n) => alone.research.some((one) => one.value === n))), flag = (one) => ({ ...one, both: both.has(one.value) });
  const from = (one, layer) => [...new Set(one.marks.filter((mark) => mark.layer === layer).map((mark) => mark.day))].sort();
  const joined = awakeNumbers2029(Object.entries({ reality, research }).flatMap(([layer, marks]) => marks.map((mark) => ({ ...mark, layer }))), options)
    .map((one) => flag({ ...one, reality: from(one, "reality"), research: from(one, "research") })).filter((one) => one.reality.length && one.research.length);
  return { reality: alone.reality.map(flag), research: alone.research.map(flag), joined };
}
