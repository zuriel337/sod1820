// The Hall of Books: order, character and the relations between the eight books. A projection over the existing manifests
// (bookReader2029.js), internal maps and page texts. It holds no publication decision and nothing here is canonical.
import { getAllBookReaderManifests } from "./bookReader2029.js";
import { booksInWords } from "./bookIntake.js";

const PLACED = getAllBookReaderManifests().filter(book => book.intake);
export const LIBRARY_METADATA = Object.freeze({ title: "היכל הספרים · ספריית הספרים המלכותית", description: `${booksInWords(getAllBookReaderManifests().length)} על מדף אחד: אהבת תורה, ספר יצירה, הבהיר, רזיאל המלאך, הפליאה ועוד. ליד כל ספר כתוב אם הוא פתוח לקריאה או בהכנה.`, path: "/books", image: "/book-data/royal-library.share.jpg" });
// The order of the library (ZURIEL 29.12.2026): the book that leads it, the Tanakh (LIBRARY_TANAKH), and after it the shelves below. Which book stands where is written once, in the
// record of the book itself (`intake.shelf` in bookReader2029.js).
export const LIBRARY_SHELVES = Object.freeze([
  { id: "flagship", title: "ספר הדגל", line: "הספר שמוביל את הספרייה" },
  { id: "foundation", title: "ספרי היסוד והקבלה", line: "אותיות, שמות והיכלות" },
  { id: "wisdom", title: "ספרי חכמה ועיון", line: "שיחה ודרשה" },
  { id: "mind", title: "תודעה ובינה", line: "מסעות אל פנים האדם" },
].map(shelf => ({ ...shelf, books: PLACED.filter(book => book.intake.shelf[0] === shelf.id).sort((a, b) => a.intake.shelf[1] - b.intake.shelf[1]).map(book => book.slug) })));
// What a book looks like when it is itself: one drawn sign, made of its own numbers, and the colour of its leather (`coat`), the same in the walk and in the Hall.
export const LIBRARY_CHARACTER = Object.freeze({
  "ahavat-torah": { coat: [22, 66, 138], sign: "tower", line: "1,820 פעמים השם, 26 בשורה ו־70 שורות.", door: "לעלות במגדל" },
  "sefer-yetzirah": { coat: [126, 34, 48], sign: "gates", line: "22 אותיות. כל זוג הוא שער, ויחד 231 שערים. הלוח השלם בעמוד 203.", door: "להיכנס לשערים", page: 203 },
  "sefer-habahir": { coat: [30, 92, 74], sign: "lights", line: "90 יחידות קצרות במפת הקריאה: שאלה, משל, מאמר ומהלך. כל אחת נקודת אור.", door: "לקרוא בספר" },
  "sefer-hapliah": { coat: [150, 88, 26], sign: "palaces", line: "327 עמודים ב־11 שערי קריאה. עובי כל קשת הוא מספר העמודים שלה.", door: "לקרוא בספר" },
  "sefer-raziel-hamalach": { coat: [92, 48, 132], sign: "names", line: "שמות של 72, של 42 ושל 22, בעמודים 47 עד 58.", door: "לקרוא בספר", page: 48 },
  "daat-tevunot": { coat: [32, 98, 124], sign: "voices", line: "שיחה בין הנשמה לשכל. כל קו הוא תור אחד, לפי הסדר.", door: "להקשיב לשיחה" },
  "maamar-esther": { coat: [116, 44, 92], sign: "scroll", line: "מגילה פתוחה: פתיחה ועשרה פרקים, לפי אורכם בספר.", door: "לפתוח את המגילה" },
  "bentov-brief-tour-higher-consciousness": { coat: [66, 76, 92], short: "סיור קצר בתודעה", sign: "shells", line: "מערכת בתוך מערכת: כל טבעת היא חלק בספר, ועוביה מספר העמודים.", door: "לצאת למסע" },
});
// A book that has a manifest and no place of its own yet: it stands on the shelf by itself, drawn from its own chapters.
export const LIBRARY_NEW_SHELF = Object.freeze({ id: "new", title: "נוספו למדף", line: "ספרים שההכנה שלהם התחילה" });
export const characterOf = manifest => LIBRARY_CHARACTER[manifest.slug] || { coat: [66, 76, 92], sign: "scroll", line: manifest.introduction, door: "לקרוא בספר" };
export const shelvesFor = slugs => { const placed = new Set(LIBRARY_SHELVES.flatMap(shelf => shelf.books)), rest = slugs.filter(slug => !placed.has(slug)); return [...LIBRARY_SHELVES.map(shelf => ({ ...shelf, books: shelf.books.filter(slug => slugs.includes(slug)) })), ...(rest.length ? [{ ...LIBRARY_NEW_SHELF, books: rest }] : [])]; };
// The twenty-four books, before any page of them is here: one place for each, under the identity that already stands for it in the tree (inactive rows of
// type `book`). They are named and counted from here only, and none of them is a door.
export const LIBRARY_TANAKH = Object.freeze([
  ["תורה", [["bereshit", "בראשית"], ["shmot", "שמות"], ["vayikra", "ויקרא"], ["bamidbar", "במדבר"], ["devarim", "דברים"]]],
  ["נביאים", [["yehoshua", "יהושע"], ["shoftim", "שופטים"], ["shmuel", "שמואל"], ["melachim", "מלכים"], ["yeshayahu", "ישעיהו"], ["yirmiyahu", "ירמיהו"], ["yechezkel", "יחזקאל"], ["trei-asar", "תרי עשר"]]],
  ["כתובים", [["tehilim", "תהלים"], ["mishlei", "משלי"], ["iyov", "איוב"], ["shir-hashirim", "שיר השירים"], ["rut", "רות"], ["eicha", "איכה"], ["kohelet", "קהלת"], ["ester", "אסתר"], ["daniel", "דניאל"], ["ezra-nechemia", "עזרא ונחמיה"], ["divrei-hayamim", "דברי הימים"]]],
]);
// Pages whose printed line was looked at in the scan on 23.12.2026 and carries the subject. Anything else in the index is a candidate.
const YZ = "sefer-yetzirah", RZ = "sefer-raziel-hamalach", PL = "sefer-hapliah", BH = "sefer-habahir", AT = "ahavat-torah", DT = "daat-tevunot";
export const LIBRARY_SEEN = Object.freeze({
  yetzirah: { [AT]: [19, 96], [RZ]: [3, 15, 16, 22, 27], [DT]: [8] },
  letters: { [AT]: [19], [BH]: [29], [RZ]: [20, 29, 54, 56, 58, 59, 61, 62, 63], [PL]: [18, 54, 203] },
  paths: { [BH]: [18, 22, 25], [RZ]: [21, 54] },
  sefirot: { [AT]: [73], [RZ]: [16, 19, 48, 52, 53, 54, 55, 58], [PL]: [113, 131] },
  names72: { [BH]: [22, 23, 26], [RZ]: [48, 53, 57, 85], [PL]: [177] },
  name: { [AT]: [17], [BH]: [26], [RZ]: [27, 28, 48, 59, 65, 76, 79], [PL]: [9, 37, 48, 96, 135, 153, 154, 159, 167, 168] },
  chariot: { [AT]: [11], [BH]: [18, 29, 32, 36, 37, 38], [RZ]: [2, 12, 21, 30, 32, 37, 47, 50, 52, 55, 56, 63, 65, 75, 79, 89], [PL]: [9, 54, 91, 93, 98, 99, 165, 184, 194, 198, 215, 265, 311, 312, 313, 321] },
  limbs: { [AT]: [16, 69, 70], [BH]: [7], [PL]: [43, 66, 71, 72, 80, 135, 196, 211, 222, 227, 305, 313] },
  mitzvot: { [AT]: [53], [BH]: [29, 38], [RZ]: [2], [PL]: [43] },
});
// Looked at and refused: the letters are there, the subject is not.
export const LIBRARY_REFUSED = Object.freeze({
  letters: { [RZ]: { 23: "בדפוס ״ב׳ אותיות״", 89: "שם בן כ״ב אותיות, לא האלף־בית" } },
  names72: { [AT]: { 11: "בדפוס ״ב׳ שמות״ ומניינים אחרים" }, [RZ]: { 3: "בדפוס ״שמות הקדושים״" }, [PL]: { 210: "בדפוס ״השמות האלו״" } },
  limbs: { [AT]: { 39: "ספירה בטבלת אותיות", 40: "ספירה בטבלת אותיות", 41: "ספירה בטבלת אותיות" } },
});
// What the books say to one another. `sum` is recomputed in the tests; the wording is what the page prints.
export const LIBRARY_RELATIONS = Object.freeze([
  { id: "root", title: "שלושה ספרים מצטטים את ספר יצירה בשמו", text: "רזיאל המלאך בחמישה עמודים, אהבת תורה בשניים ודעת תבונות באחד. בעמוד 19 כתב הורוויץ ״כי ידוע מספר יצירה שהצרופים נקראו״.", subject: "yetzirah", pages: [[AT, 19], [RZ, 16], [DT, 8]] },
  { id: "abraham", title: "אברהם הוא 248 בשני דפוסים", text: "בפליאה ״ואברהם מספרו רמ״ח״, ובפירוש אור הגנוז שעל הבהיר ״ואברהם גימטריא רמ״ח כמנין איבריו של אדם״. החשבון נכון. מי קיבל ממי לא נבדק.", subject: "limbs", pages: [[PL, 313], [BH, 7]], sum: ["אברהם", 248], ask: "אברהם" },
  { id: "names", title: "72 שמות הם 216 אותיות", text: "כך מונה רזיאל המלאך בעמוד 85: ״ע״ב שמות שהם רי״ו אותיות״, שלוש אותיות בכל שם. 216 הוא גם ערך המילה גבורה.", subject: "names72", pages: [[RZ, 85], [BH, 26], [PL, 177]], sum: ["גבורה", 216], ask: "גבורה" },
  { id: "paths", title: "ל״ב נתיבות: כאן מלך וחדרים, כאן לב", text: "הבהיר מספר על מלך שישב בחדרי חדרים, ל״ב חדרים ונתיב לכל אחד. רזיאל קורא את הל״ב כלב.", subject: "paths", pages: [[BH, 18], [RZ, 21]], sum: ["לב", 32], ask: "לב" },
]);
export const LIBRARY_SOURCE_NOTES = Object.freeze({ [YZ]: "החילוץ מהצילום של ספר יצירה כמעט אינו קריא. נושא שלא נמצא בו עדיין יכול להיות שם." });
export const pagesOf = (index, slug, subject) => {
  const refused = LIBRARY_REFUSED[subject]?.[slug] || {}, seen = LIBRARY_SEEN[subject]?.[slug] || [];
  return { seen, maybe: (index.books[slug]?.at[subject] || []).filter(page => !seen.includes(page) && !refused[page]) };
};
export async function loadRoyalLibrary() {
  const read = async name => { const response = await fetch(`/book-data/${name}`); if (!response.ok) throw new Error(`${name} ${response.status}`); return response.json(); };
  const [index, lines] = await Promise.all([read("royal-library.index.json"), read("royal-library.lines.json")]);
  return { ...index, lines };
}
