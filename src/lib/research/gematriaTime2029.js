// 337 · זמן של גימטריה: מנגנון אחד לכל האתר (טופיק, חלונית מספר, דף מספר, מסע, ממצאים).
// נצחי = אין בביטוי שנה. העת הזאת = השנה שכתובה בו היא השנה הנוכחית בלוח שלה (עברית מול עברית, לועזית מול לועזית). אחר = כל שנה אחרת, עבר או עתיד.
// החלטות DEC-TIME-002 עד 004: אלה קבוצות תצוגה בלבד, בלי שדה, טבלה או מנוע. שום דבר אינו נמחק, ושנה שלא נכתבה אינה מנוחשת.
// "עכשיו" הוא אותו "עכשיו" של getCurrentTemporalContext (timeFlow.js): יום אזרחי בישראל. כאן הוא נקרא מהלוח של הדפדפן, כדי שחלונית המספר לא תטען
// את ספריית הלוח (53KB). הבדיקה test/gematria-time-2029.test.mjs משווה בין השניים יום אחר יום, כולל ראש השנה ו־1 בינואר.
// לכן אין עדכון שנתי ידני: בראש השנה ובתחילת ינואר אותם ביטויים עוברים מעצמם בין הקבוצות.

const israel = { timeZone: "Asia/Jerusalem", year: "numeric" };
const gregorianYear = new Intl.DateTimeFormat("en-u-ca-gregory", israel);
const hebrewYear = new Intl.DateTimeFormat("en-u-ca-hebrew", israel);
const yearIn = (format, date) => Number(format.formatToParts(date).find(({ type }) => type === "year")?.value) || null;

/** השנה הנוכחית בשני הלוחות */
export const currentYears2029 = (at = new Date()) => ({ hebrew: yearIn(hebrewYear, at), gregorian: yearIn(gregorianYear, at) });

/** תאריך של תיעוד או פוסט: האם הוא בשנה הנוכחית, באחד משני הלוחות */
export function dateIsNow2029(iso, now = currentYears2029()) {
  const day = /^\d{4}-\d{2}-\d{2}/.exec(iso || "")?.[0], date = day && new Date(`${day}T12:00:00Z`);
  return Boolean(date && Number.isFinite(+date)) && (Number(day.slice(0, 4)) === now.gregorian || yearIn(hebrewYear, date) === now.hebrew);
}

const HUNDREDS = { ק: 100, ר: 200, ש: 300, ת: 400 };
const TENS = { י: 10, כ: 20, ל: 30, מ: 40, נ: 50, ס: 60, ע: 70, פ: 80, צ: 90 };
const ONES = { א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9 };
const FINALS = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
const letterOf = (table, value) => Object.keys(table).find((key) => table[key] === value) || "";

/** 5787 → תשפ״ז, 2026 → 2026 */
export function yearLabel2029({ calendar, year }) {
  if (calendar !== "hebrew") return String(year);
  const rest = year % 1000, low = rest % 100;
  const letters = "ת".repeat(Math.floor(rest / 400)) + letterOf(HUNDREDS, Math.floor((rest % 400) / 100) * 100) + (low === 15 ? "טו" : low === 16 ? "טז" : letterOf(TENS, Math.floor(low / 10) * 10) + letterOf(ONES, low % 10));
  return letters.length > 1 ? `${letters.slice(0, -1)}״${letters.at(-1)}` : letters;
}

// מילים שכתובות כמו שנה. הן שנה רק כשיש בהן גרשיים, או כשלפניהן "שנת" או חודש.
const WORDS = new Set("תשי תשע תשעה תשיג תשכב תשכח תשלח תשלב תשלט תשמח תשמט תשמד תשנא תשנה תשנו תשפט".split(" "));
const MONTHS = /^[בל]?(?:תשרי|מ?ר?חשוו?ן|כסלו|טבת|שבט|אדר|ניסן|אייר|סיוו?ן|תמוז|אב|אלול)$/u;
const YEAR_WORD = /^[ובלמהשכ]{0,3}שנת$/u;
const LETTERS_YEAR = /^([ובלמשכ]{0,2})(ה?)(ת)([קרש])(?:(ט[וז])|([יכלמנסעפצ])?([אבגדהוזחט])?)$/u;

function lettersYear(token, before) {
  const marked = /["״'׳]/u.test(token), bare = token.replace(/["״'׳]/gu, "").replace(/[ךםןףץ]$/u, (one) => FINALS[one]);
  const hit = LETTERS_YEAR.exec(bare);
  if (!hit) return null;
  const [, prefix, he, , hundred, low, ten, one] = hit;
  const told = marked || YEAR_WORD.test(before) || MONTHS.test(before); // נכתב במפורש שזו שנה
  const core = `ת${hundred}${low || ""}${ten || ""}${one || ""}`;
  // בלי סימון: רק שנות תש״י ואילך, עשרות ואחדות, ולא מילה רגילה. קידומת מוציאה את הפעלים ("בתשפט"), אבל לא את "התשעה".
  if (!told && (hundred !== "ש" || !(ten || low) || /^תשעה?$/u.test(core) || (WORDS.has(core) && !prefix && !he))) return null;
  if (!told && core.length < 4 && !(/^תש[פצ]$/u.test(core) && (prefix || he))) return null; // "בתשפ" כן, "תשו" לא
  return { calendar: "hebrew", year: 5000 + 400 + HUNDREDS[hundred] + (low ? (low === "טו" ? 15 : 16) : (TENS[ten] || 0) + (ONES[one] || 0)) };
}

const NUMBER_WORDS = { אחד: 1, אחת: 1, שתיים: 2, שתים: 2, שניים: 2, שנים: 2, שלוש: 3, שלש: 3, ארבע: 4, חמש: 5, שש: 6, שבע: 7, שמונה: 8, תשע: 9, עשר: 10, עשרים: 20, שלושים: 30, שלשים: 30, ארבעים: 40, חמישים: 50, חמשים: 50, שישים: 60, ששים: 60, שבעים: 70, שמונים: 80, תשעים: 90 };
// שנה במילים: "אלפים עשרים ואחד" (2021), "חמשת אלפים שבע מאות שבעים ושש" (5776). "אלפים אמה" אינו שנה, כי אחריו אין מספר.
function spokenYear(tokens, at) {
  if (!/^ב?אלפי?ים$/u.test(tokens[at])) return null;
  const five = tokens[at - 1] === "חמשת" || tokens[at - 1] === "בחמשת";
  let sum = 0, i = at + 1;
  if (five && /^שבע$/u.test(tokens[i] || "") && tokens[i + 1] === "מאות") { sum = 700; i += 2; }
  for (; i < tokens.length; i += 1) {
    const word = tokens[i], part = NUMBER_WORDS[word] ?? NUMBER_WORDS[word.replace(/^ו/u, "")];
    if (word === "עשרה" || word === "עשר") { sum += 10; continue; }
    if (part == null) break;
    sum += part;
  }
  if (five) return sum >= 700 ? { calendar: "hebrew", year: 5000 + sum } : null;
  return sum > 0 && sum < 100 ? { calendar: "gregorian", year: 2000 + sum } : null;
}

/** השנים שכתובות בביטוי עצמו, כל אחת פעם אחת */
export function writtenYears2029(phrase) {
  const tokens = String(phrase ?? "").replace(/[\u0591-\u05BD\u05BF-\u05C7]/gu, "").replace(/[־–—-]/gu, " ").split(/\s+/u).map((one) => one.replace(/^[^\p{L}\d]+|[.,!?;:()[\]]+$/gu, "")).filter(Boolean);
  const found = tokens.map((token, at) => {
    const digits = /^(?:\p{L}{0,2})(\d{4})$/u.exec(token)?.[1], year = Number(digits);
    if (digits) return year >= 1900 && year < 2100 ? { calendar: "gregorian", year } : year >= 5700 && year < 5900 ? { calendar: "hebrew", year } : null;
    return spokenYear(tokens, at) || lettersYear(token, tokens[at - 1] || "");
  }).filter(Boolean);
  return found.filter((one, i) => found.findIndex((other) => other.year === one.year) === i);
}

/** מפתח של ביטוי: בלי ניקוד, פיסוק וסימנים */
export const phraseKey2029 = (phrase) => String(phrase ?? "").normalize("NFKD").replace(/[\u0591-\u05C7]/gu, "").replace(/[^\p{L}\d ]/gu, "").replace(/\s+/gu, " ").trim();

// שלושה נתונים נפרדים: השנה שכתובה בביטוי, מועד האירוע שהביטוי מתייחס אליו, ותאריך התיעוד. רק הראשון קובע אם הגימטריה תלויה בשנה.
// כאן רשום השני בלבד: הקשר היסטורי לביטוי שאין בו שנה. הוא אינו משנה את gematriaTime2029, ואינו מוציא את הביטוי מהתצוגה המרכזית.
// רשימה אחת לכל האתר. חמשת השיוכים אושרו בידי בעל האתר ב־24.12.2026. בהמשך מקומם ברשומת הביטוי עצמה.
const about = (rows) => Object.freeze(Object.fromEntries(rows.map(([phrase, event, when]) => [phraseKey2029(phrase), Object.freeze({ phrase, event, when })])));
export const PHRASE_EVENTS_2029 = about([
  ["נגיף קורונה תשובה דוד", "מגפת הקורונה", "2020"],
  ["אלוסטרה", "הידיעה על תרופה לקורונה", "2020"],
  ["אתר הגרעין בפורדו", "התקיפה באיראן", "13.6.2025"],
  ["גדעון איזנקוט ראש הממשלה", "השבעת הממשלה ה־38", "10.12.2026"],
  ["מבצע שאגת הארי", "המבצע, לפי הכיתוב מפורים", "2026"],
]);
/** האירוע שביטוי מתייחס אליו, או null. לעולם לא השנה של הביטוי ולא תאריך התיעוד. */
export const phraseEvent2029 = (phrase) => PHRASE_EVENTS_2029[phraseKey2029(phrase)] || null;

/** הזמן של ביטוי אחד, לפי השנה שכתובה בו בלבד. טופיק, אירוע או תאריך של תמונה אינם קובעים אותו. גם "העת הזאת" היא שנה, ולכן היא מתחלפת מעצמה. */
export function gematriaTime2029(phrase, { now = currentYears2029() } = {}) {
  const years = writtenYears2029(phrase);
  if (!years.length) return { kind: "timeless", year: null };
  const current = years.find(({ calendar, year }) => year === now[calendar]), year = current || years[0];
  return { kind: current ? "now" : "other", year, label: yearLabel2029(year), ahead: !current && year.year > now[year.calendar] };
}

/** פיצול רשימה: מה שמוצג תמיד (נצחי והעת הזאת), והשאר לפי שנה, מהחדשה לישנה. כל פריט מקבל time, ושום פריט אינו נעלם. */
export function splitByTime2029(items = [], { phraseOf = (one) => one.phrase, now = currentYears2029() } = {}) {
  const all = items.map((item) => ({ item, time: gematriaTime2029(phraseOf(item), { now }) })), groups = new Map();
  for (const one of all) if (one.time.kind === "other") groups.set(one.time.year.year, [...(groups.get(one.time.year.year) || []), one]);
  const common = (year) => (year.calendar === "hebrew" ? year.year - 3760 : year.year); // סדר בלבד: שני לוחות על ציר אחד
  return {
    timeless: all.filter(({ time }) => time.kind === "timeless"), now: all.filter(({ time }) => time.kind === "now"), main: all.filter(({ time }) => time.kind !== "other"),
    years: [...groups.values()].map((list) => ({ ...list[0].time, key: String(list[0].time.year.year), items: list })).sort((a, b) => common(b.year) - common(a.year) || b.year.year - a.year.year),
  };
}

/** מה מוצג לפי בחירת המנהל: apart = שנים אחרות בנפרד (ברירת המחדל), together = הכול יחד, hidden = שנים אחרות אינן מוצגות. שום בחירה אינה מוחקת. */
export function shownByTime2029(items, { mode = "apart", ...options } = {}) {
  const split = splitByTime2029(items, options), withTime = (list) => list.map(({ item, time }) => ({ ...item, time }));
  const order = new Map(items.map((item, i) => [item, i])), together = [...split.main, ...split.years.flatMap((one) => one.items)].sort((a, b) => order.get(a.item) - order.get(b.item));
  return { main: withTime(mode === "together" ? together : split.main), years: mode === "apart" ? split.years.map((one) => ({ ...one, items: withTime(one.items) })) : [], held: mode === "hidden" ? split.years.reduce((sum, one) => sum + one.items.length, 0) : 0 };
}

/** השנה הנוכחית במילים, לכותרת: תשפ״ז, 2026 */
export const nowLabel2029 = (now = currentYears2029()) => `${yearLabel2029({ calendar: "hebrew", year: now.hebrew })}, ${now.gregorian}`;
/** שורת השנה של חלון "העת הזאת": תשפ״ז · 787, 5787, 2026 / 2027. מתחלפת לבד בראש השנה. */
export function yearAnchors2029({ hebrew } = currentYears2029()) {
  return [`${yearLabel2029({ calendar: "hebrew", year: hebrew })} · ${hebrew % 1000}`, String(hebrew), `${hebrew - 3761} / ${hebrew - 3760}`];
}

/** האם שנה של ביטוי נוגעת בשנה לועזית: תשפ״ב נפרשת על 2021 ו־2022 */
export const touchesYear2029 = ({ calendar, year }, gregorian) => (calendar === "hebrew" ? gregorian === year - 3761 || gregorian === year - 3760 : gregorian === year);
