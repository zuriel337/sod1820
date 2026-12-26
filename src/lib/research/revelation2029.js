// 337 · ציר ההתגלות: איך מחקר אחד התפתח לאורך השנים. המודל שמאחורי שלוש התצוגות (זרם, ציר, התכנסות).
// הכול נגזר ממה שכבר ציבורי באתר: תמונות, פוסטים, צפנים, הודעות ונושאים מאושרים. אין כאן מאגר, כתיבה, ציון או טוקנים: אותו קלט נותן תמיד אותו ציר.
// לכל פריט כתוב למה הוא כאן, ובאיזו דרגה: עובדה, גימטריה שהמנוע אימת, התאמה לתאריך, קשר מחקרי מוצע או פרשנות. מה שלא אומת אינו נקרא מאומת, ותאריך חסר נשאר חסר.
import { DEPTH_METHODS, METHODS, methodLabel, normalizeForCalc } from "../gematria.js";
import { decodePublicEntities, publicMediaCaption } from "../presentation/contentTitle.js";
import { publicAuthorName, publicCreditName, SYSTEM_BYLINE } from "../publicIdentity.js";
import { publicPostHref } from "../publicPostUrls.js";
import { formatFullContentCardDate } from "./contentCardDate2029.js";
import { insightSums2029 } from "./insight2029.js";
import { pictureSums2029 } from "./pictureSums2029.js";
import { buildTreasuryDocs2029, topicShortName2029, writtenDates2029 } from "./realityTreasury2029.js";
import { researchTextParts2029 } from "./researchTextNumbers2029.js";
import { findingClaim2029, findingItems2029, versesIn2029 } from "./revelationFindings2029.js";
import { STREAM_MESSAGE_CHANNELS_2029, streamMessage2029 } from "./streamMessages2029.js";
import { NOW_PUBLIC_CHANNELS_2029 } from "./systemFeedPublicSources2029.js";

export const REVELATION_KINDS_2029 = Object.freeze([
  Object.freeze({ key: "fact", name: "עובדה", say: "מה שנרשם או פורסם, ומתי" }),
  Object.freeze({ key: "sum", name: "גימטריה מאומתת", say: "המנוע חישב וקיבל בדיוק את המספר" }),
  Object.freeze({ key: "date", name: "התאמה לתאריך", say: "אותו יום בלוח, בשנה הזאת או באחרת" }),
  Object.freeze({ key: "link", name: "קשר מחקרי מוצע", say: "חוקר קישר, והקשר מוצג כהצעה" }),
  Object.freeze({ key: "read", name: "פרשנות", say: "המשמעות שניתנה לדברים, בלשון מי שכתב" }),
]);
export const revelationKind2029 = (key) => REVELATION_KINDS_2029.find((kind) => kind.key === key);
const ORDER = REVELATION_KINDS_2029.map((kind) => kind.key);
/** איך מביטים באותו ציר. מעבר ביניהם אינו מחליף את החומר ואינו מאבד את הפריט הפתוח. */
export const REVELATION_LENSES_2029 = Object.freeze([["time", "זמן"], ["number", "מספר"], ["topic", "נושא"], ["cipher", "צופן"], ["source", "מקור"], ["author", "מחבר"], ["verse", "פסוק"]]);
const SOURCES = Object.freeze({ finding: "ממצאי חוקרים", picture: "תיעודים בתמונה", post: "פוסטים", cipher: "צפנים", message: "הודעות", topic: "נושאים", insight: "תובנות", event: "אירועים" });

const uniq = (list) => [...new Set(list)];
const line = (value) => decodePublicEntities(String(value ?? "")).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const bare = (value) => String(value ?? "").normalize("NFKD").replace(/[\u0591-\u05C7]/gu, "").replace(/[^\p{L}\d ]/gu, "").replace(/\s+/g, " ").trim();
const ENGINE = new Map([...METHODS, ...DEPTH_METHODS].flatMap((method) => [[methodLabel(method.key), method], [method.key, method]]));
const value = (method, phrase) => { try { return method.fn(normalizeForCalc(phrase)); } catch { return null; } };
export const sumMethods2029 = (methods) => methods.map((key) => methodLabel(key)).join(" ועוד ");

// ימים בלוח. היום הלועזי נגזר מהמספר עצמו רק כשהחוקרים כתבו אותו כך ("22.12"), והיום העברי רק כשנכתב לידו.
const MONTHS = ["ניסן", "אייר", "סיון", "תמוז", "אב", "אלול", "תשרי", "חשון", "כסלו", "טבת", "שבט", "אדר"], ENGLISH = ["Nisan", "Iyar", "Sivan", "Tamuz", "Av", "Elul", "Tishri", "Heshvan", "Kislev", "Tevet", "Shevat", "Adar"];
const DAY_NAMES = { "עשרה": 10, "עשירי": 10, "תשעה": 9 }, UNITS = "אבגדהוזחט", TENS = { "י": 10, "כ": 20, "ל": 30 };
const letterDay = (text) => [...text.replace(/["״'׳]/g, "")].reduce((sum, letter) => sum + (TENS[letter] || UNITS.indexOf(letter) + 1), 0);
const HEBREW_DAY = new RegExp(`(?<![א-ת])ב?(עשרה|עשירי|תשעה|[יכל]?["״]?[א-ט]["״'׳]|[יכל]["״'׳])\\s+ב?(${MONTHS.join("|")})(?![א-ת])`, "gu");
const hebrewParts = new Intl.DateTimeFormat("en-u-ca-hebrew", { day: "numeric", month: "long", timeZone: "UTC" });
export const hebrewDay2029 = (iso) => { const parts = Object.fromEntries(hebrewParts.formatToParts(new Date(`${iso}T12:00:00Z`)).map(({ type, value: part }) => [type, part])); return { day: Number(parts.day), month: parts.month }; };
const hebrewDaysIn = (text) => [...String(text || "").matchAll(HEBREW_DAY)].map((hit) => ({ day: DAY_NAMES[hit[1]] || letterDay(hit[1]), month: ENGLISH[MONTHS.indexOf(hit[2])], said: hit[0].trim() }));
const civilText = (md) => { const [month, day] = md.split("-"); return `${Number(day)}.${Number(month)}`; };

// נושא נרשם באחת משלוש צורות: רשימת ממצאים, ביטויים לבדם, או שורות של ביטוי ומספר. כולן נקראות כאן, וכל שוויון מחושב שוב.
const listOf = (card) => (Array.isArray(card.findings) ? card.findings : []);
const linesOf = (card) => { const own = card.findings; if (!own || Array.isArray(own) || typeof own !== "object") return []; const text = (one) => (typeof one === "string" ? one : one?.t);
  return [...(own.phrases || []).filter((one) => typeof one === "string").map((one) => `«${one}» = ${card.numbers?.[0]}`), ...(own.rows || []).filter((one) => one?.p && one?.v).map((one) => `«${one.p}» = ${one.v}`), ...(own.bullets || []).map(text).filter((one) => typeof one === "string")]; };
const isAuto = (card) => Boolean(card.findings?.auto) || /gap-?fill/iu.test(`${card.slug} ${card.created_by}`); // כרטיס שהמנוע פתח לבדו: אין לו מחבר, והוא עומד בהעמקה
const listedSums = (card, number) => { const sums = new Map(), missed = []; for (const text of linesOf(card)) { const read = findingClaim2029({ title: text, kindLabel: "טענת מחקר" }, number); for (const one of read.sums) if (!sums.has(bare(one.phrase))) sums.set(bare(one.phrase), one); if (read.missed && (card.findings.phrases || card.findings.rows)) missed.push(read.missed); } return { sums: [...sums.values()], missed }; };

/** מוקד הציר: המספר, הביטוי שחוזר בו, הימים שנכתבו עליו והצופן שנקרא בשמו. הכול מתוך הנושאים שכבר אושרו. */
export function revelationFocus2029(number, cards = []) {
  const sums = new Map(), days = new Map(), codes = new Map(), texts = [];
  let civil = null;
  // נושא מביא איתו יום וצופן רק כשהוא עוסק במספר עצמו: המספר ראשון בו או כתוב בשמו, או שהממצא של המספר נוקב באותו יום שבשם הנושא.
  const about = (card) => card.numbers?.[0] === number || new RegExp(`(?<!\\d)${number}(?!\\d)`).test(`${card.title} ${card.slug}`)
    || hebrewDaysIn(card.title).some((day) => listOf(card).some((one) => Number(one.n) === number && hebrewDaysIn(one.phrase).some((two) => two.day === day.day && two.month === day.month)));
  for (const card of cards) {
    const own = [card.title, card.subtitle, ...listOf(card).flatMap((one) => [one.phrase, one.text]), ...linesOf(card)].filter((one) => typeof one === "string");
    if (about(card)) texts.push(...own);
    for (const one of listedSums(card, number).sums) if (!sums.has(bare(one.phrase))) sums.set(bare(one.phrase), { ...one, topic: card.slug });
    for (const finding of listOf(card)) {
      if (Number(finding.n) !== number || typeof finding.phrase !== "string") continue;
      const named = String(finding.method || "").split(/[/·,]/u).map((name) => ENGINE.get(name.trim())).filter(Boolean);
      for (const piece of finding.phrase.split(/=|·|—|:|\.\s|[«»]/u)) {
        const said = ENGINE.get(/\(([^)]*)\)/u.exec(piece)?.[1]?.trim()), phrase = piece.replace(/\([^)]*\)/gu, " ").replace(/\s+/g, " ").trim();
        if (!/[א-ת]{2}/u.test(phrase) || /\d/.test(phrase)) continue;
        const method = (said ? [said] : named).find((one) => value(one, phrase) === number);
        if (method && !sums.has(bare(phrase))) sums.set(bare(phrase), { phrase, methods: [method.key], value: number, topic: card.slug });
      }
    }
  }
  const text = texts.join("\n");
  for (const hit of text.matchAll(/(?<![\d.,])(\d{1,2})\.(\d{1,2})(?![\d]|\.\d)/gu)) if (Number(hit[1] + hit[2]) === number && Number(hit[2]) <= 12 && Number(hit[1]) <= 31) civil = `${hit[2].padStart(2, "0")}-${hit[1].padStart(2, "0")}`;
  for (const one of hebrewDaysIn(text)) { const key = `${one.day} ${one.month}`; days.set(key, { ...one, times: (days.get(key)?.times || 0) + 1 }); }
  for (const hit of text.matchAll(/הצופן\s+[«״"]([^»״"]{4,60})[»״"]/gu)) codes.set(bare(hit[1]), hit[1].trim());
  const repeated = [...days.values()].sort((a, b) => b.times - a.times)[0];
  const often = (phrase) => text.split(phrase).length;
  const phrases = [...sums.values()].sort((a, b) => often(b.phrase) - often(a.phrase));
  return { number, numbers: [number], title: phrases[0] || null, sums: phrases, day: civil ? { civil, text: civilText(civil) } : null, hebrew: repeated?.times > 1 ? { day: repeated.day, month: repeated.month, text: `${hebrewWord(repeated)}` } : null,
    codes: [...codes.values()], posts: uniq(cards.flatMap((card) => listOf(card).filter((one) => one.type === "post" && Number.isSafeInteger(one.id)).map((one) => one.id))) };
}
/** תובנה אחת כמוקד: המספרים שנכתבו בה ואומתו, הביטויים שהובאו בה במירכאות ויום האירוע. שום מילה אינה משתנה ואינה מתווספת לה. */
export function insightFocus2029(kase) {
  const sums = insightSums2029(kase.original), numbers = uniq(sums.map((one) => one.value)), md = kase.event?.iso.slice(5) || null;
  return { number: numbers[0], numbers, title: null, sums, day: md ? { civil: md, text: civilText(md) } : null, hebrew: null, posts: [], codes: uniq([...String(kase.original).matchAll(/[״"]([^״"\n]+)[״"]/gu)].map((hit) => hit[1].trim()).filter((one) => /\S\s+\S/u.test(one))),
    words: kase.original, name: kase.name, status: kase.status, center: "insight" };
}
/** התובנה והאירוע שלה כפריטים של הציר. הסיבות שנוספו הן השכבה הנפרדת: כל אחת בדרגה שלה, ומחוץ למילים. */
export function insightItems2029(kase, focus) {
  const iso = kase.event?.iso || "", base = { iso, precision: iso ? "day" : null, picture: null, href: null, tags: [], topics: [], people: [] };
  return [{ ...base, id: "insight", type: "insight", basis: "היום שעליו נכתבה התובנה", title: "", words: kase.original, numbers: focus.numbers, sums: focus.sums.map((one) => ({ phrase: one.phrase, methods: [one.method], value: one.value })), spread: true,
    why: [...focus.sums.map((one) => ({ kind: "sum", text: `${one.phrase} = ${one.value}`, sum: { phrase: one.phrase, methods: [one.method], value: one.value } })), ...(kase.whys || []).map(({ sum, ...one }) => (sum ? { ...one, kind: "sum", text: `${sum[0]} = ${sum[1]}`, sum: { phrase: sum[0], methods: ["רגיל"], value: sum[1] } } : one))].filter((one) => !one.sum || value(ENGINE.get(one.sum.methods[0]), one.sum.phrase) === one.sum.value) },
  ...(kase.event ? [{ ...base, id: "event", type: "event", basis: "היום שבו התקיים האירוע", title: kase.event.say, words: "", numbers: [], sums: [], sources: kase.event.sources, why: [{ kind: "fact", text: kase.event.fact || kase.event.say }] }] : [])];
}
const hebrewWord = ({ day, month }) => `${day === 10 ? "עשרה" : formatDay(day)} ב${MONTHS[ENGLISH.indexOf(month)]}`;
const formatDay = (day) => { const letters = day === 15 ? "טו" : day === 16 ? "טז" : `${["", "י", "כ", "ל"][Math.floor(day / 10)]}${day % 10 ? UNITS[day % 10 - 1] : ""}`; return letters.length === 1 ? `${letters}׳` : `${letters.slice(0, -1)}״${letters.slice(-1)}`; };

/** מה הלוח אומר על שני הימים, בכל שנה מהשנים שעל הציר. חשבון של לוח בלבד: מתי הם אותו יום, ומתי לא. */
export function revelationCalendar2029(focus, years) {
  if (!focus.day || !focus.hebrew) return [];
  return years.map((year) => {
    const civil = `${year}-${focus.day.civil}`, own = hebrewDay2029(civil), same = own.day === focus.hebrew.day && own.month === focus.hebrew.month;
    if (same) return { year, civil, hebrew: civil, same };
    for (let step = 1; step <= 25; step += 1) for (const way of [-1, 1]) {
      const iso = new Date(Date.parse(`${civil}T12:00:00Z`) + way * step * 864e5).toISOString().slice(0, 10), at = hebrewDay2029(iso);
      if (at.day === focus.hebrew.day && at.month === focus.hebrew.month) return { year, civil, hebrew: iso, same };
    }
    return { year, civil, hebrew: null, same };
  });
}

// הקורא המשותף מחזיר גם שיטה שהכותב נקב בה והמנוע לא אישר. כאן כל שוויון מחושב שוב: מה שיצא שווה הוא מאומת, ומה שלא נשמר לבדו ונאמר כמו שהוא.
const partsSums = (text, listed = false, missed = []) => { const seen = new Map(); for (const row of String(text || "").split("\n")) for (const part of researchTextParts2029(row, { sum: listed })) if (part.expression && part.method && Number.isSafeInteger(part.value)) {
    const own = value(ENGINE.get(part.method), part.phrase);
    if (own === part.value) seen.set(`${bare(part.phrase)}|${part.value}`, { phrase: part.phrase.trim(), methods: [part.method], value: part.value });
    else missed.push({ phrase: part.phrase.trim(), value: part.value, own });
  }
  // "2212 = זמן גאולתנו (משולש)": השיטה נכתבה בסוגריים, והמנוע בודק בדיוק אותה
  for (const hit of String(text || "").matchAll(/(?<![\d.])(\d{2,6})\s*=\s*([\u0590-\u05EA"״'׳ ]{3,60}?)\s*\(([^)\n]{2,20})\)/gu)) { const method = ENGINE.get(hit[3].trim()), key = `${bare(hit[2])}|${hit[1]}`; if (method && !seen.has(key) && value(method, hit[2]) === Number(hit[1])) seen.set(key, { phrase: hit[2].trim(), methods: [method.key], value: Number(hit[1]) }); }
  return [...seen.values()]; };
const EDGE = /^["״«»'׳\s]+|["״«»'׳\s]+$/gu;
const cleanSum = (one) => ({ ...one, phrase: one.phrase.replace(EDGE, "") });
/** השוויונות שנכתבו בטקסט, ורק אלה שהמנוע חישב וקיבל בדיוק את המספר שנכתב לידם. משמש גם את זרם המציאות. */
export const writtenSums2029 = (text) => partsSums(text, true).map(cleanSum);
const byText = (text) => { const hit = /(?:^|[\n|(\s])מאת\s*:?\s*([\u0590-\u05EA]+["״'׳]?[\u0590-\u05EA]+(?:\s+[\u0590-\u05EA]+["״'׳]?[\u0590-\u05EA]+){0,2}?)\s*(?=[:.,\n|)]|\s-|$)/u.exec(String(text || "")); return hit ? hit[1].replace(/^["״'׳]+|["״'׳]+$/gu, "").trim() : ""; };
const person = (name) => (publicAuthorName(name) === SYSTEM_BYLINE ? null : publicCreditName(name) || null); // המערכת, הבעלים וסוכנים אינם כותב נפרד
const people = (text) => { const said = byText(text), names = /^(\S+)\s+ו(\S+)$/u.exec(said)?.slice(1) || [said]; return names.map(person).filter(Boolean); };

// הקובץ של תמונה ישנה יושב בתיקיית החודש שבו הועלה. זו עובדה על הקובץ ולא תאריך של התיעוד, והיא נאמרת כך. כשהתמונה מראה תאריך מאוחר יותר, התיקייה נפסלת והתמונה נשארת בלי מקום בזמן.
const uploaded = (url, text) => {
  const month = /\/(?:uploads|image|video)\/(20\d\d)\/(0[1-9]|1[0-2])\//u.exec(url || "");
  if (!month) return null;
  const at = `${month[1]}-${month[2]}`;
  return writtenDates2029(text).some((day) => day.iso.slice(0, 7) > at) ? null : { iso: at, precision: "month", basis: "החודש שבו הועלתה התמונה לאתר. תאריך התיעוד לא נרשם" };
};
const MONTH_NAMES = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
/** התאריך כפי שמותר לומר אותו: יום מלא בשני הלוחות, חודש העלאה, או שלא נרשם. */
export function revelationWhen2029(item) {
  if (!item.iso) return { text: "תאריך לא נרשם", basis: item.basis || null };
  if (item.precision === "month") return { text: `הועלה ב${MONTH_NAMES[Number(item.iso.slice(5, 7)) - 1]} ${item.iso.slice(0, 4)}`, basis: item.basis };
  const both = formatFullContentCardDate(item.iso);
  return { text: both.hebrew, civil: both.gregorian, basis: item.basis };
}

const firstLine = (text, max = 120) => { const one = String(text || "").split("\n").map((row) => row.trim()).find(Boolean) || ""; return one.length > max ? `${one.slice(0, one.lastIndexOf(" ", max - 1))}…` : one; };
function pictureItems(rows, cards, focus) {
  const galleries = new Map(rows.filter((row) => row.gallery).map((row) => [row.gallery.id, row.gallery]));
  const byId = new Map(rows.map((row) => [row.id, row]));
  return buildTreasuryDocs2029({ gals: [...galleries.values()], imgs: rows, extras: rows, ocr: rows, cards }).map((doc) => {
    const raw = doc.ids.map((id) => byId.get(id)).filter(Boolean), ocr = raw.map((row) => row.ocr_text || "").find(Boolean) || "";
    const words = publicMediaCaption(doc.description).replace(/\\t/gu, " "), name = line(doc.name), all = `${name}\n${words}`;
    const inside = focus.numbers.flatMap((n) => pictureSums2029(ocr, n)).map(cleanSum), missed = [], written = partsSums(all, true, missed).map(cleanSum);
    const own = inside.filter((one) => !written.some((two) => bare(two.phrase) === bare(one.phrase)));
    const when = doc.date.iso ? { iso: doc.date.iso, precision: "day", basis: doc.date.basis } : uploaded(doc.url, `${all}\n${ocr}`) || { iso: "", precision: null, basis: "לא נרשם תאריך שאפשר לסמוך עליו" };
    return { id: doc.id, type: doc.url ? "picture" : "insight", ...when, title: name, words, picture: doc.url, thumb: doc.thumbUrl, href: doc.href, sums: [...own, ...written], missed, numbers: uniq([...doc.primaries, ...doc.values]), primaries: doc.primaries,
      people: people(all), tags: doc.tags, topics: doc.chosenFor.map((card) => card.slug), rated: doc.rated, code: ocr };
  });
}
const postItem = (row) => { const title = line(row.title); return { id: `post-${row.id}`, post: row.id, type: "post", iso: String(row.date || "").slice(0, 10), precision: "day", basis: "היום שבו פורסם הפוסט", title, words: "", picture: null, href: publicPostHref(row),
  sums: partsSums(title).map(cleanSum), numbers: uniq([...title.matchAll(/(?<![\d.,/-])\d{2,5}(?![\d]|[.,/-]\d)/gu)].map((hit) => Number(hit[0]))), people: uniq([...people(title), person(row.author)].filter(Boolean)), tags: Array.isArray(row.tags) ? row.tags : [], topics: [], said: row.said || [] }; };
/** השדות שנקראים מצופן. שם הכותב עובר כאן, ורק כאן, דרך publicIdentity. */
export const REVELATION_CIPHER_COLUMNS_2029 = "id,slug,title,search_term,skip_distance,primary_number,anchor_numbers,author_name,description,image_url,created_at,library_published_at";
const cipherItem = (row) => ({ id: `cipher-${row.id}`, type: "cipher", iso: String(row.library_published_at || row.created_at || "").slice(0, 10), precision: "day", basis: "היום שבו נכנס הצופן לספרייה באתר", title: line(row.search_term || row.title), words: line(row.description), skip: row.skip_distance, picture: row.image_url || null,
  href: `/codes/${encodeURIComponent(row.slug)}`, sums: [], numbers: uniq([row.primary_number, row.skip_distance, ...(row.anchor_numbers || [])].filter(Number.isSafeInteger)), people: [person(row.author_name)].filter(Boolean), tags: [], topics: [] });
// שדה הקרדיט של הודעה נושא לפעמים שם של ערוץ או כותרת. רק שם של אדם נעשה כותב.
const credited = (name) => { const said = publicCreditName(name) || ""; return !/^[\u0590-\u05EA"״'׳ -]{2,40}$/u.test(said) || Object.values(NOW_PUBLIC_CHANNELS_2029).includes(said) ? null : person(said); };
// הציר אוסף גם מהגילוי היומי, שהוא ערוץ ציבורי של חוקרים. הוא אינו נכנס בכך לזרם, ולכן נפתח בכתובת השידור הקיימת שלו.
const CHANNELS = Object.freeze({ ...STREAM_MESSAGE_CHANNELS_2029, "gilui-yomi": NOW_PUBLIC_CHANNELS_2029["gilui-yomi"] });
const messageItem = (row, now) => { const one = streamMessage2029(row, { now, words: !row.image_url, channels: CHANNELS }); if (!one) return null; return { id: one.id, type: "message", iso: one.day, precision: "day", basis: `היום שבו פורסם ב${one.source.label.replace(/^ה/u, "")}`, title: "", words: one.text, picture: one.url || null, thumb: one.thumbUrl, href: STREAM_MESSAGE_CHANNELS_2029[row.channel] ? `/reality#look=book&doc=${one.id}` : `/broadcasts?${new URLSearchParams({ c: row.channel, u: one.id })}`,
  sums: partsSums(one.text, true).map(cleanSum), numbers: one.values, people: uniq([...people(one.text), credited(row.credit)].filter(Boolean)), tags: one.tags, topics: [] }; };
const topicName = (card) => topicShortName2029(line(card.title)).replace(/\s*→.*$/u, "");
const topicItem = (card, number) => ({ id: `topic-${card.slug}`, type: "topic", iso: String(card.approved_at || "").slice(0, 10), precision: "day", basis: "היום שבו נפתח הנושא", title: topicName(card), words: line(card.subtitle), picture: null, href: `/topic/${encodeURIComponent(card.slug)}`, ...listedSums(card, number), numbers: (card.numbers || []).filter(Number.isSafeInteger),
  people: isAuto(card) ? [] : uniq(String(card.findings?.writer || card.created_by || "").split("·").map((name) => person(name.trim())).filter((name) => name && /^[\u0590-\u05EA][\u0590-\u05EA ]*(?:\([^)]*\))?$/u.test(name))), tags: [], topics: [card.slug], auto: isAuto(card), text: linesOf(card).join("\n"), concept: listOf(card).find((one) => one.type === "concept")?.text || "" });

// למה הפריט על הציר. כל סיבה עומדת בפני עצמה, ובדרגה שלה.
function whyOf(item, focus) {
  const why = [], add = (kind, text, more = {}) => why.push({ kind, text, ...more }), all = `${item.title}\n${item.words}\n${item.text || ""}\n${item.tags.join("\n")}`;
  const exact = item.sums.filter((one) => focus.numbers.includes(one.value)), main = focus.numbers.find((n) => item.primaries?.includes(n)), inside = focus.numbers.find((n) => item.numbers.includes(n)), tagged = focus.numbers.find((n) => item.tags.some((tag) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(tag)));
  for (const one of exact) add("sum", `${one.phrase} = ${one.value}`, { sum: one });
  for (const one of item.missed || []) if (focus.numbers.includes(one.value) && !exact.some((sum) => bare(sum.phrase) === bare(one.phrase))) add("link", `כתוב בו ${one.phrase} = ${one.value}. בכתיב הזה המנוע מחשב ${one.own}, ולכן הוא לא סומן כמאומת`, { missed: true, short: `${one.phrase}: כתוב ${one.value}, והמנוע מחשב ${one.own}` });
  if (item.iso && item.precision === "day") {
    const own = hebrewDay2029(item.iso);
    if (focus.day && item.iso.slice(5) === focus.day.civil) add("date", `נרשם ב־${focus.day.text}`);
    if (focus.hebrew && own.day === focus.hebrew.day && own.month === focus.hebrew.month) add("date", `נרשם ב${focus.hebrew.text}`);
  }
  if (!why.some((one) => one.kind === "date")) {
    if (focus.day && new RegExp(`(?<![\\d./])${focus.day.text.replace(".", "[./]")}(?![\\d])`, "u").test(all)) add("date", `כתוב בו התאריך ${focus.day.text}`);
    else if (focus.hebrew && hebrewDaysIn(all).some((one) => one.day === focus.hebrew.day && one.month === focus.hebrew.month)) add("date", `כתוב בו ${focus.hebrew.text}`);
  }
  const code = focus.codes.find((term) => bare(all).includes(bare(term)));
  if (code) add(item.type === "cipher" ? "fact" : "link", item.type === "cipher" ? `הצופן עצמו, בדילוג ${item.skip}` : `עוסק בצופן ${code}`, { code });
  for (const one of item.said || []) if (one.code ? one.code !== code : !exact.length) add("link", one.code ? `הצופן ${one.code} נזכר בתוך הפוסט` : `בתוך הפוסט ${one.phrase} כתוב ליד ${focus.number}`, one.code ? { code: one.code } : {});
  if (item.attached) add("link", "צורף לנושא בידי מי שבנה אותו");
  for (const one of item.near || []) add(one.kind, one.text);
  if (item.type === "finding") { for (const one of item.claims.filter((claim) => claim.about)) add(one.kind, one.text); if (!why.length) add("link", `החוקר רשם את ההודעה ליד ${focus.number}. בממצאים הציבוריים שלה הקשר למספר לא כתוב`, { bare: true }); }
  else if (item.type === "topic") { if (inside && !exact.length) add("link", `המספר ${focus.numbers.filter((n) => item.numbers.includes(n)).join(" ו־")} רשום בנושא`); if (item.concept) add("read", firstLine(item.concept.split(/(?<=[.;])\s/u)[0], 180)); }
  else if (main && !exact.length) add("link", `${main} נרשם כמספר הראשי. הביטוי שבתמונה לא נקרא ולכן לא אומת כאן`);
  else if (!exact.length && inside && !why.some((one) => one.missed)) add("link", item.type === "picture" ? `${inside} מופיע בתמונה, בלי חישוב שאומת` : `${inside} כתוב בו`);
  else if (!exact.length && tagged) add("link", `מתויג ${tagged}`);
  const said = revelationWhen2029(item);
  if (item.iso) add("fact", item.precision === "month" ? `${said.text}. תאריך התיעוד לא נרשם` : item.type === "post" ? `פורסם ב${said.text}, ${said.civil}` : item.type === "cipher" ? `נכנס לספריית הצפנים ב${said.text}, ${said.civil}` : `${item.basis}: ${said.text}, ${said.civil}`);
  return why.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}
// מי פתוח לקריאה ראשונה: מי שיש לו גימטריה מאומתת, צופן, יום או שיוך מפורש. מי שרק נושא את המספר נשאר בהעמקה, ואינו נעלם.
const isOpen = (item) => item.pending || item.auto ? false : item.type === "finding" ? item.why.some((one) => one.kind === "sum" || one.missed) : item.type === "event" || item.type !== "picture" ? item.type === "event" || item.why.some((one) => one.kind !== "fact" || item.type === "cipher") : item.why.some((one) => one.kind === "sum" || one.kind === "date" || one.code || item.near) && Boolean(item.title || item.words || item.why.some((one) => one.sum));

// הביטוי שבלב הציר הוא זה שנרשם ביותר רישומים נפרדים מכל ביטוי אחר. כשכמה ביטויים שווים, אף אחד מהם אינו נבחר במקום האחרים.
function titleOf(focus, items) {
  const times = new Map(), first = new Map(focus.sums.map((one) => [bare(one.phrase), one]));
  for (const one of items) for (const key of new Set([...one.sums.filter((sum) => sum.value === focus.number).map((sum) => { const own = bare(sum.phrase); if (!first.has(own)) first.set(own, sum); return own; }), ...focus.sums.filter((sum) => one.type === "topic" && one.topics.includes(sum.topic)).map((sum) => bare(sum.phrase))])) times.set(key, (times.get(key) || 0) + 1);
  const [top, next] = [...times].sort((a, b) => b[1] - a[1]);
  return top && top[1] > (next?.[1] || 0) ? first.get(top[0]) : null;
}
/** כל החומר של הציר, כל פריט פעם אחת, מהישן לחדש. findings: מה שהחזיר הקורא הציבורי של ממצאי החוקרים. */
export function buildRevelation2029(given) {
  const { number, cards = [], pictures = [], posts = [], ciphers = [], messages = [], findings = [], insight = null, now = Date.now() } = given, focus = insight ? insightFocus2029(insight) : revelationFocus2029(number, cards), attached = new Set(focus.posts);
  // הודעה שכבר עומדת על הציר מהערוץ הציבורי שלה נשארת רישום אחד, והממצאים שנרשמו ממנה מצטרפים אליה
  const spoken = messages.map((row) => messageItem(row, now)).filter(Boolean), found = findingItems2029(findings, number), joined = new Map(found.map((one) => [one.id.slice(5), one]));
  const items = [...pictureItems(pictures, cards, focus), ...posts.map(postItem).filter((one) => one.href && one.title).map((one) => ({ ...one, attached: attached.has(one.post) })), ...ciphers.map(cipherItem), ...spoken.map((one) => { const own = joined.get(one.id); return own && !own.pending ? { ...one, sums: [...one.sums, ...own.sums.filter((sum) => !one.sums.some((two) => bare(two.phrase) === bare(sum.phrase)))], missed: [...(one.missed || []), ...own.missed] } : one; }), ...found.filter((one) => !spoken.some((two) => two.id === one.id.slice(5))), ...cards.map((card) => topicItem(card, number)), ...(insight ? insightItems2029(insight, focus) : [])];
  const near = new Map((insight?.near || []).map((one) => [one.id, one.why])); // קשר שהוצע במפורש לפריט אחד, עם הנימוק שלו
  const seen = new Set(), files = new Set(), known = new Set([...cards.flatMap((card) => card.numbers || []), ...focus.numbers].filter((n) => n > 99));
  const kept = items.filter((one) => { if (seen.has(one.id) || (one.picture && files.has(one.picture))) return false; seen.add(one.id); if (one.picture) files.add(one.picture); return true; });
  // צופן ששמו נקרא בנושא, או שהמספר הוא הראשי שלו. עוגן משותף לבדו אינו קשר.
  const belongs = (one) => one.type !== "cipher" || ciphersOf(one, focus);
  const all = kept.filter(belongs).map((one) => (near.has(one.id) ? { ...one, near: near.get(one.id) } : one)).map((one) => { const why = one.why || whyOf(one, focus); return { ...one, why, open: false, source: SOURCES[one.type], verses: versesIn2029(`${one.title}\n${one.words}\n${one.text || ""}`) }; }).map((one) => ({ ...one, open: isOpen(one) })).filter((one) => one.why.some((two) => two.kind !== "fact" || one.type === "cipher" || one.type === "event"));
  all.sort((a, b) => (a.iso || "9999").localeCompare(b.iso || "9999") || a.id.localeCompare(b.id));
  const shared = new Map();
  for (const one of all) for (const n of one.numbers) if (n !== focus.number && n > 99 && !(n >= 1990 && n <= 2040)) shared.set(n, (shared.get(n) || 0) + 1);
  const companions = [...shared].filter(([n, times]) => times > 1 && (known.has(n) || times > 2)).sort((a, b) => Number(known.has(b[0])) - Number(known.has(a[0])) || b[1] - a[1] || a[0] - b[0]).slice(0, 8).map(([n]) => n);
  const years = uniq(all.map((one) => one.iso.slice(0, 4)).filter(Boolean)).sort();
  if (!insight) { focus.title = titleOf(focus, all.filter((one) => !one.pending && !one.auto)); const named = cards.find((card) => !isAuto(card) && card.numbers?.[0] === number); focus.topic = !focus.title && named ? { name: topicName(named).replace(new RegExp(`^${number}\\s*[—–:-]\\s*`), ""), href: `/topic/${encodeURIComponent(named.slug)}` } : null; }
  return { given, focus, items: all, companions, years, calendar: revelationCalendar2029(focus, years), topics: cards.map((card) => ({ slug: card.slug, name: topicName(card) })), rated: insight ? [] : cards.filter((card) => card.numbers?.[0] === number && !isAuto(card)).map((card) => ({ slug: card.slug, name: topicName(card), href: `/topic/${encodeURIComponent(card.slug)}`, quality: card.quality ?? null, meter: card.meter_score ?? null, highlights: card.highlight_numbers || [], numbers: card.numbers })) };
}
const ciphersOf = (one, focus) => focus.codes.some((term) => bare(term) === bare(one.title)) || focus.numbers.includes(one.numbers[0]) || focus.numbers.includes(one.skip);

/** אותו ציר דרך עדשה אחת: הערכים שיש בה, ומי שייך לכל ערך. */
export function revelationLens2029(axis, lens, items = axis.items) {
  const groups = new Map(), put = (key, label, id) => { if (!key) return; if (!groups.has(key)) groups.set(key, { key: String(key), label: String(label), ids: [] }); groups.get(key).ids.push(id); };
  for (const one of items) {
    if (lens === "time") put(one.iso.slice(0, 4), one.iso.slice(0, 4), one.id);
    if (lens === "number") for (const n of axis.companions) if (one.numbers.includes(n) || one.sums.some((sum) => sum.value === n)) put(n, n, one.id);
    if (lens === "topic") for (const topic of axis.topics) if (one.topics.includes(topic.slug) || (one.attached && topic.slug === axis.topics[0].slug)) put(topic.slug, topic.name, one.id);
    if (lens === "cipher") for (const reason of one.why) if (reason.code) put(reason.code, reason.code, one.id);
    if (lens === "verse") for (const verse of one.verses || []) put(verse.key, verse.label, one.id);
    if (lens === "source") put(one.source, one.source, one.id);
    if (lens === "author") for (const name of one.people.length ? one.people : [SYSTEM_BYLINE]) put(name, name, one.id);
  }
  const rows = [...groups.values()];
  return lens === "time" ? rows.sort((a, b) => a.key.localeCompare(b.key)) : lens === "number" ? rows : rows.sort((a, b) => b.ids.length - a.ids.length);
}

/** מה נכנס למחקר בכל שנה: ביטוי, צופן, מספר או כותב שלא היו בו קודם. */
export function revelationGrowth2029(axis, items = axis.items) {
  const seen = { sum: new Set(), code: new Set(), number: new Set(), person: new Set() }, years = [];
  const fresh = (kind, key) => { if (!key || seen[kind].has(key)) return false; seen[kind].add(key); return true; };
  for (const year of uniq(items.map((one) => one.iso.slice(0, 4)).filter(Boolean))) {
    const own = items.filter((one) => one.iso.startsWith(year)), next = { year, items: own, sums: [], codes: [], numbers: [], people: [] };
    for (const one of own) {
      for (const sum of one.sums) if (axis.focus.numbers.includes(sum.value) && fresh("sum", bare(sum.phrase))) next.sums.push(sum);
      for (const reason of one.why) if (reason.code && fresh("code", reason.code)) next.codes.push(reason.code);
      for (const n of axis.companions) if ((one.numbers.includes(n) || one.sums.some((sum) => sum.value === n)) && fresh("number", n)) next.numbers.push(n);
      for (const name of one.people) if (fresh("person", name)) next.people.push(name);
    }
    years.push(next);
  }
  return years;
}

/** התכנסויות בתוך הציר: יום שחוזר, צופן שממשיכים אותו, מספר שמלווה. כל פריט נספר בהתכנסות אחת, והחזקה היא המפורשת: יום, אחריו צופן, אחריו מספר.
    אין כאן ציון. מוצג רק מה נפגש: כמה שנים, כמה מקורות שונים, כמה כותבים. */
export function revelationMeetings2029(axis, items = axis.items) {
  const { focus } = axis, taken = new Set(focus.center ? [focus.center] : []), out = []; // התובנה שבמרכז אינה עוד פריט בתוך התכנסות
  const meet = (key, kind, title, own) => {
    const rows = own.filter((one) => !taken.has(one.id)), years = uniq(rows.map((one) => one.iso.slice(0, 4)).filter(Boolean)).sort();
    if (rows.length < 2 || uniq(rows.map((one) => one.source)).length + years.length < 3) return; // שני רישומים מאותו מקור ומאותה שנה הם המשך, לא התכנסות
    rows.forEach((one) => taken.add(one.id));
    out.push({ key, kind, title, items: [...rows].sort((a, b) => b.iso.localeCompare(a.iso)), years, sources: uniq(rows.map((one) => one.source)), people: uniq(rows.flatMap((one) => one.people)) });
  };
  for (const code of focus.codes) meet(`code-${code}`, "cipher", `הצופן ${code}`, items.filter((one) => one.why.some((reason) => reason.code === code)));
  if (focus.day || focus.hebrew) meet("day", "date", [focus.day?.text, focus.hebrew?.text].filter(Boolean).join(" · "), items.filter((one) => one.why.some((reason) => reason.kind === "date")));
  for (const n of focus.numbers) meet(`sums-${n}`, "sum", `ביטויים שונים, אותו מספר: ${n}`, items.filter((one) => one.sums.some((sum) => sum.value === n)));
  for (const n of axis.companions) meet(`number-${n}`, "number", `${n} לצד ${focus.number}`, items.filter((one) => one.numbers.includes(n) || one.sums.some((sum) => sum.value === n)));
  const rest = items.filter((one) => !taken.has(one.id) && one.iso);
  return { meetings: out.sort((a, b) => b.items[0].iso.localeCompare(a.items[0].iso)), rest: rest.sort((a, b) => b.iso.localeCompare(a.iso)) };
}

// אותו ביטוי שנרשם כמה פעמים הוא שורה אחת, וכל הרישומים שלו נשמרים איתה. ביטוי שנרשם ביותר רישומים נפרדים עומד קודם, ואחריו החדש יותר. אין כאן ציון.
const once = (rows) => { const seen = new Map(); for (const row of rows) { const key = row.why.sum ? bare(row.why.sum.phrase) : row.own || row.claim ? bare(row.why.text) : row.item.id; if (!seen.has(key)) seen.set(key, { ...row, more: [] }); else if (seen.get(key).item !== row.item && !seen.get(key).more.includes(row.item)) seen.get(key).more.push(row.item); } return [...seen.values()]; };
/** ההתכנסות סביב המוקד: אותו חומר לפי דרגת הראיה. פריט עומד בדרגה החזקה שלו, פעם אחת. הודעה של חוקר ונושא שהוא רשימת ביטויים נושאים כמה ממצאים, וכל ממצא עומד בדרגה שלו. */
export function revelationRays2029(axis, items = axis.items) {
  const rank = ["sum", "date", "link", "read", "fact"];
  const place = (one) => rank.find((kind) => one.why.some((reason) => reason.kind === kind));
  const rays = Object.fromEntries(ORDER.map((kind) => [kind, []]));
  for (const one of items) {
    if (one.spread) { for (const why of one.why) rays[why.kind].push({ item: one, why, own: true }); continue; } // לתובנה שבמרכז אין שורה: כל סיבה שלה עומדת בדרגה שלה
    if (one.type === "finding" || (one.type === "topic" && one.sums.length)) { for (const why of [...one.why].reverse()) if (why.kind !== "fact") rays[why.kind].push({ item: one, why, claim: true }); continue; }
    const kind = one.type === "cipher" ? "fact" : one.type === "topic" && !one.near ? (one.concept ? "read" : "link") : place(one); rays[kind].push({ item: one, why: one.why.find((reason) => reason.kind === kind) || one.why[0] });
  }
  return REVELATION_KINDS_2029.map((kind) => { const rows = once(rays[kind.key].filter((row) => !row.own).reverse()); return { ...kind, rows: [...rays[kind.key].filter((row) => row.own), ...(kind.key === "sum" ? rows.sort((a, b) => b.more.length - a.more.length) : rows)] }; });
}

/** שלושה חתכים של אותו חומר: מה שקשור ישירות למספר, מה שהתחדש, וכל מה שנושא אותו. */
export const REVELATION_CUTS_2029 = Object.freeze([["direct", "קשור ישירות"], ["new", "מה התחדש"], ["all", "עוד עם המספר"]]);
const MONTH_BACK = 30 * 864e5;
export function revelationCut2029(axis, cut, now = Date.now()) {
  if (cut === "all") return { items: axis.items, say: "כל מה שנושא את המספר, גם מה שהחישוב שבו עוד לא אומת או שהקשר שלו לא נכתב." };
  const open = axis.items.filter((one) => one.open);
  if (cut !== "new") return { items: open, say: "מה שיש לו גימטריה מאומתת, צופן, יום או שיוך מפורש למספר." };
  const dated = open.filter((one) => one.iso && one.precision === "day").reverse(), from = new Date(now - MONTH_BACK).toISOString().slice(0, 10), fresh = dated.filter((one) => one.iso >= from);
  return fresh.length ? { items: fresh, say: "מה שנרשם בשלושים הימים האחרונים, מהחדש לישן." } : { items: dated.slice(0, 5), say: "בשלושים הימים האחרונים לא נרשם כאן דבר חדש. אלה הרישומים האחרונים." };
}
/** צירוף של בחירות: בתוך אותה עדשה כל אחת מהן מספיקה, ובין עדשה לעדשה כולן נדרשות. picks: [{lens, key}]. except: עדשה שאינה נספרת, כדי שהמספרים שלידה יאמרו מה ייפתח. */
export function revelationPicked2029(axis, items, picks, except = null) {
  const lenses = uniq(picks.map((one) => one.lens)).filter((lens) => lens !== except);
  return lenses.reduce((rows, lens) => { const own = new Set(revelationLens2029(axis, lens, items).filter((value) => picks.some((one) => one.lens === lens && one.key === value.key)).flatMap((value) => value.ids)); return rows.filter((one) => own.has(one.id)); }, items);
}
/** על מה המחקר נשען, בספירות בלבד: ביטויים שונים שאומתו, רישומים, סוגי מקור, כותבים ושנים. ספירה אינה ציון, וכמות אינה עצמאות. */
export function revelationGround2029(axis) {
  const items = axis.items.filter((one) => one.open), sums = new Set(items.flatMap((one) => one.why.filter((why) => why.sum).map((why) => bare(why.sum.phrase)))), people = uniq(items.flatMap((one) => one.people)), [name, times] = people.map((who) => [who, items.filter((one) => one.people.includes(who)).length]).sort((a, b) => b[1] - a[1])[0] || [];
  return { sums: sums.size, items: items.length, sources: uniq(items.map((one) => one.source)), people, years: uniq(items.map((one) => one.iso.slice(0, 4)).filter(Boolean)), missed: new Set(items.flatMap((one) => one.why).filter((why) => why.missed).map((why) => why.short)).size, sole: people.length === 1 && items.every((one) => one.people.length) ? people[0] : null, top: times * 2 > items.length ? { name, count: times } : null };
}
