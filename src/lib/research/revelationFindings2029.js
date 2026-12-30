// 337 · ממצאי החוקרים על ציר ההתגלות. הקריאה והרשאת התצוגה הן של הקורא הציבורי הקיים (worldPublicFindingReader): כאן רק מסדרים את מה שהוא החזיר.
// הודעה אחת של חוקר היא רישום אחד, גם כשנרשמו ממנה עשרה ממצאים. כל שוויון מחושב שוב במנוע, והנוסח של הממצא נשאר כלשונו.
import { DEPTH_METHODS, METHODS, methodLabel, normalizeForCalc } from "../gematria.js";
import { publicCreditName } from "../publicIdentity.js";
import { TANAKH_BOOK_MAP, verseIdentity } from "./tanakhVerseIdentity.js";

const ENGINE = [...METHODS, ...DEPTH_METHODS], REGULAR = ENGINE.find((method) => method.key === "רגיל");
const value = (method, phrase) => { try { return method.fn(normalizeForCalc(phrase)); } catch { return null; } };
const bare = (text) => String(text ?? "").normalize("NFKD").replace(/[\u0591-\u05C7]/gu, "").replace(/[^\p{L}\d ]/gu, "").replace(/\s+/g, " ").trim();
const uniq = (list) => [...new Set(list)];

// מה הובא במירכאות. גרש או גרשיים בתוך מילה (תשפ"ז, ח') אינם פותחים ציטוט ואינם סוגרים אותו.
const QUOTES = [/«([^»\n]{2,160})»/gu, /(?<![א-ת])["״](?=[א-ת])([^\n]{2,160}?)["״](?![א-ת])/gu, /(?<![א-ת])['׳](?=[א-ת])([^\n]{2,160}?)['׳](?![א-ת])/gu];
export function findingQuotes2029(text) {
  let rest = String(text || "");
  const found = [];
  for (const pattern of QUOTES) rest = rest.replace(pattern, (all, inside, at) => { if (/[א-ת]{2}/u.test(inside)) found.push({ at, text: inside.trim() }); return " ".repeat(all.length); });
  return found.sort((a, b) => a.at - b.at).map((one) => one.text);
}
// השיטה נבדקת רק כשהיא כתובה בממצא. בלי שם של שיטה נבדק רגיל, ולא מחפשים שיטה שתתאים.
const namedIn = (text) => ENGINE.filter((method) => method !== REGULAR && new RegExp(`(?<![א-ת])[בה]?(?:${[method.key, methodLabel(method.key)].map((name) => name.replace(/[^\p{L}\d ]/gu, ".")).join("|")})(?![א-ת])`, "u").test(text));
const says = (text, n) => new RegExp(`(?<![\\d.,])${n}(?![\\d]|[.,]\\d)`, "u").test(text);

const CALCULATES = /=|שוו|עול|גימטרי|ערך|חולק|מתכנס/u;
// מה הממצא מצטט: מה שבמירכאות, שני הצדדים של "א ↔ ב", ורק כשאין מירכאות גם "ביטוי = מספר". צירוף שנכתב «א»+«ב» הוא ביטוי אחד. תיאור ("הפסוק המלא", "סכום המילויים") אינו ביטוי.
const NAMED = /^(?:גימטריית|גימטריה של|הביטוי|המילה|הצירוף|השם|השנה|שנת)\s+/u, DESCRIBES = /פסוק|ביטוי|מילה|מילוי|גימטרי|סכום|ראשי|מספר|ערך/u, LETTERS_ONLY = /^[א-ת][א-ת"״'׳+ -]{1,80}$/u;
function phrasesOf(text) {
  const joined = text.replace(/(?:["״»]|(?<=[א-ת])['׳])\s*\+\s*["״«'׳](?=[א-ת])/gu, "+"), quoted = findingQuotes2029(joined), named = (part) => { let own = part.trim(); while (NAMED.test(own)) own = own.replace(NAMED, ""); return LETTERS_ONLY.test(own) && !DESCRIBES.test(own) && own.split(" ").length < 9 ? [own] : []; };
  const sides = joined.includes("↔") ? joined.replace(/\([^)]*\)?/gu, " ").split("↔").filter((side) => !findingQuotes2029(side).length).flatMap(named) : [], plain = quoted.length || sides.length ? [] : named(/^([^=\d]{2,90}?)\s*=\s*\d/u.exec(joined)?.[1] || "");
  return uniq([...quoted, ...sides, ...plain]);
}
/** ממצא אחד מול המספר של הציר: מה המנוע אישר, מה נכתב בו ולא יצא, או טענה שאינה חישוב. גימטריה מאומתת של מספר אחר נשמרת ליד. */
export function findingClaim2029(row, number) {
  const text = String(row.title || "").trim(), phrases = phrasesOf(text), others = uniq([...text.matchAll(/(?<![\d.,])\d{2,5}(?![\d]|[.,]\d)/gu)].map((hit) => Number(hit[0]))).filter((n) => n !== number), sums = [], beside = [], named = namedIn(text);
  for (const phrase of phrases) {
    const method = [...named, REGULAR].find((one) => value(one, phrase) === number), near = others.map((n) => ({ n, method: [...named, REGULAR].find((one) => value(one, phrase) === n) })).find((one) => one.method);
    if (method) sums.push({ phrase, methods: [method.key], value: number }); else if (near) beside.push({ phrase, methods: [near.method.key], value: near.n });
  }
  const kind = row.kindLabel, own = says(text, number), calculates = CALCULATES.test(text), whole = phrases.length > 0 && sums.length + beside.length === phrases.length;
  if (kind !== "השערה" && calculates && whole) return { text, sums, beside, why: null };
  if (kind === "טענת מחקר" && calculates && own && phrases.length === 1 && !named.length && !/[×*]|כפול|פעמיים|מילוי|ראשי/u.test(text)) return { text, sums, beside, why: null, missed: { phrase: phrases[0], value: number, own: value(REGULAR, phrases[0]) } };
  return { text, sums, beside, own: own || sums.length > 0, why: { kind: kind === "השערה" ? "read" : "link", text } };
}

// מראה מקום שנכתב במפורש: שם הספר, פרק ופסוק. מילה שאינה מספר באותיות אינה נחשבת פרק.
const NAMES = new Map(TANAKH_BOOK_MAP.flatMap((book) => [[book.hebrewLabel, book], ...(book.hebrewLabel === "תהלים" ? [["תהילים", book]] : book.hebrewLabel === "תהילים" ? [["תהלים", book]] : [])]));
const LETTERS = Object.fromEntries([..."אבגדהוזחטיכלמנסעפצקרשת"].map((letter, i) => [letter, i < 9 ? i + 1 : i < 18 ? (i - 8) * 10 : (i - 17) * 100]));
const numeral = (text) => { const said = text.replace(/["״'׳]/g, ""), marks = said !== text; if (!said || said.length > 4 || [...said].some((letter) => !LETTERS[letter])) return null; const parts = [...said].map((letter) => LETTERS[letter]); return parts.every((n, i) => !i || parts[i - 1] >= n || (n === 6 || n === 7) && parts[i - 1] === 9) ? { n: parts.reduce((sum, n) => sum + n, 0), marks } : null; };
const PLACE = new RegExp(`(?<![א-ת])[בהו]?(${[...NAMES.keys()].sort((a, b) => b.length - a.length).join("|")})\\s*,?\\s+(פרק\\s+)?([א-ת]{1,2}["״'׳]?[א-ת]?["״'׳]?)\\s*([,:]|\\s)\\s*(פסוק\\s+)?([א-ת]{1,2}["״'׳]?[א-ת]?["״'׳]?)(?![א-ת])`, "gu");
export function versesIn2029(text) {
  const found = new Map();
  for (const [, name, chapterWord, chapterText, mark, verseWord, verseText] of String(text || "").matchAll(PLACE)) {
    const chapter = numeral(chapterText), verse = numeral(verseText), book = NAMES.get(name);
    if (!chapter || !verse || verse.n > 176 || chapter.n > 150 || !(chapterWord || verseWord || /[,:]/.test(mark) || (chapter.marks && verse.marks))) continue;
    const at = verseIdentity({ bookIdx: book.bookIdx, chapter: chapter.n, verse: verse.n });
    if (at) found.set(at.verseIdentity, { key: at.verseIdentity, label: `${name} ${chapterText} ${verseText}`, href: `/world?${new URLSearchParams({ view: "access", family: "verse", book: at.corpusBookIndex, chapter: at.chapter, verse: at.verse })}` });
  }
  return [...found.values()];
}

/** כל הודעה של חוקר כרישום אחד: הביטויים שאומתו, מה שלא יצא, הקשרים וההשערות. ממצא שעוד לא אושר נאמר ככזה, והוא אינו נספר בתוך הודעה שיש בה ממצאים מאושרים. */
export function findingItems2029(rows, number) {
  const messages = new Map(), keep = (map, list, key) => { for (const one of list) if (!map.has(key(one))) map.set(key(one), one); };
  for (const row of rows) { const ref = String(row.sourceRef || "").split("#")[0]; if (!ref) continue; if (!messages.has(ref)) messages.set(ref, []); messages.get(ref).push(row); }
  return [...messages].map(([ref, all]) => {
    const approved = all.filter((row) => row.status !== "candidate"), used = approved.length ? approved : all, read = used.map((row) => ({ row, ...findingClaim2029(row, number) })), sums = new Map(), beside = new Map(), missed = new Map(), claims = new Map(), phrase = (one) => `${bare(one.phrase)}|${one.value}`;
    for (const one of read) { keep(sums, one.sums, phrase); keep(beside, one.beside, phrase); }
    for (const one of read) { if (one.missed && !sums.has(phrase(one.missed))) keep(missed, [one.missed], phrase); if (one.why) keep(claims, [{ ...one.why, about: one.own || [...sums.values()].some((sum) => one.text.includes(sum.phrase)) }], (why) => bare(why.text)); }
    const lead = (read.find((one) => one.sums.length) || read[0]).row, who = publicCreditName(lead.contributor) || "";
    return { ref, id: `find-${ref.split(":")[1]}`, type: "finding", finding: lead.id, iso: String(lead.sourceCreatedAt || "").slice(0, 10), precision: "day", basis: "היום שבו נכתבה ההודעה של החוקר", title: "", words: "", picture: null, href: lead.findingHref, sourceHref: lead.sourceHref || null,
      sums: [...sums.values(), ...beside.values()], missed: [...missed.values()], claims: [...claims.values()].sort((a, b) => Number(b.about) - Number(a.about) || Number(a.text.includes("?")) - Number(b.text.includes("?"))), text: used.map((row) => row.title).join("\n"), numbers: uniq([number, ...[...beside.values()].map((one) => one.value)]),
      people: who && !/ · AI$/u.test(who) ? uniq(who.split(" · ")) : [], tags: [], topics: [], pending: !approved.length, waiting: approved.length ? null : "הממצאים האלה טרם אומתו. הם מוצגים כאן כדי שאפשר יהיה לבדוק אותם." };
  });
}
