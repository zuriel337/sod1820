// 337 · ניהול טופיק: טיוטה בלשונית של הדפדפן בלבד. שום דבר לא נכתב למסד ולא מתפרסם.
// הטיוטה נוגעת רק במה שעורך קובע: מהות, נבחרים, סדר, תמונת שער וקשרים. כל השאר נכנס לדף מעצמו, ולכן אינו נשמר בטיוטה.
// השדות הם השדות הקיימים של כרטיס הטופיק (title, subtitle, numbers, image_ids, findings), כך ששמירה עתידית אינה דורשת מבנה חדש.
import { SYSTEM_BYLINE } from "../publicIdentity.js";
const KEY = (slug) => `sod:topic-draft:${slug}`;
const FIELDS = ["title", "subtitle", "numbers", "image_ids", "findings"];

/** ההצעה ל־1237 לפי המחקר המרוכז (TOPIC-1237.md) והבחירה בעלות השחר. עשר תמונות המקור וכל שש התמונות של הכרטיס, כל קובץ פעם אחת. */
export const TOPIC_PROPOSALS_2029 = Object.freeze({
  1237: {
    title: "1237 — התגלות",
    subtitle: "מה שהיה מוסתר בין האותיות יוצא לאור",
    numbers: [1237, 450],
    image_ids: ["40932f91-85e4-4879-a7eb-f20130d6fd7e", "afa1be5c-6e2f-45d8-b84a-5cc91d542b89", "6596f584-90dd-418a-80c8-6557213e52dc", "c22b5594-0e1d-4f9a-ba38-d30f598fec1d",
      "5f64f048-1b0b-40af-a763-52a97de565b5", "ecbcf5dd-978c-4ee9-a8e0-5a03e52f0557", "84abb8ac-4633-45f6-adc7-2822c88a5232", "9c58b475-7c10-4766-9a65-fe0bffb20363", "a5373ccb-9cac-46cf-a6e6-5b80defc2f41",
      "467caeeb-85d9-40f8-acc5-3cb25c6ba873", "98d32015-00e3-46ea-8260-5b72bd124301", "c63c64fa-944b-4e4d-884a-8f9fc806b903", "84d4f578-0269-4b96-b0c0-1b1810d6847e", "5579cca1-ff12-4a9a-87ee-e32e89ca9af3", "3fbb81ba-002f-417b-be1b-6eed1feba3c8"],
    findings: {
      opening: { phrase: "התגלות", method: "מסתתר", value: 1237 },
      bullets: ["וראית את אחרי = 1237 (רגיל)", "עלות השחר = 1237 (מסתתר)", "התחלת הגאולה = 1237 (מסתתר)", "נגיף קורונה תשובה דוד = 1237 (רגיל)", "נתב״ג תשפ״ב = 1237 (רגיל)", "ווריאנט הודי אלפים עשרים ואחד = 1237 (מסתתר)", "אלוסטרה = 1237 (משולש)"],
      // משמעות השיטות: הקריאה המחקרית של בעל האתר. הערכים נבדקו במנוע, והמשמעות היא פרשנות.
      methods: { phrase: "התגלות", by: SYSTEM_BYLINE, rows: [["רגיל", 844, "נגלה"], ["מסתתר", 1237, "נסתר"], ["משולש", 3137, "שלמות המושג"], ["מילוי", 1026, "פנימיות"]],
        // איפה השורש, משמעות הביטוי והשיטה נפגשים. שלושתם 1237.
        meet: [
          { phrase: "וראית את אחרי", method: "רגיל", value: 1237, root: "ר־א־ה", says: "ההכרה הנגלית באה בדיעבד. רואים אחרי שהדבר עבר." },
          { phrase: "התגלות", method: "מסתתר", value: 1237, root: "ג־ל־ה", says: "המילה על הגילוי נושאת את המספר ברובד ההסתרה, בין האותיות." },
          { phrase: "יהוה הנה מקום", method: "משולש", value: 1237, root: "ק־ו־ם", says: "המקום שלם, וכל אות כוללת את כל מה שבא לפניה." },
        ] },
      // הפרקים של האסנס. בכל פרק שלושה דברים נפרדים: החישוב, הקריאה, והתיעודים.
      // ביטוי שאינו ציבורי במאגר מסומן לבד כממתין, והסימון יורד לבד כשהוא מתפרסם. note = המקור. idea = קריאה רעיונית של אותו מקור: מוצגת לידו, ואינה נספרת כחישוב נוסף.
      chapters: [
        { key: "hidden", title: "ההתגלות בתוך ההסתרה", calcs: [{ phrase: "התגלות", method: "מסתתר", value: 1237 }, { phrase: "מסרים של המשיח", method: "מסתתר", value: 1237 }, { phrase: "תורת הצופן", method: "רגיל", value: 1237 }, { phrase: "משיח מוצפן בתורה", method: "רגיל", value: 1237 }],
          reading: "ההתגלות אינה מחכה לסוף ההסתרה. היא כבר נמצאת בתוכה, בין האותיות, כאן ועכשיו.",
          image_ids: ["c22b5594-0e1d-4f9a-ba38-d30f598fec1d", "5f64f048-1b0b-40af-a763-52a97de565b5"] },
        { key: "place", title: "מקום ההתגלות", verse: { text: "״וַיֹּאמֶר יְהוָה הִנֵּה מָקוֹם אִתִּי״, ״וְרָאִיתָ אֶת אֲחֹרָי״", ref: "שמות ל״ג, כ״א וכ״ג" },
          calcs: [{ phrase: "וראית את אחרי", method: "רגיל", value: 1237 }, { phrase: "יהוה הנה מקום", method: "משולש", value: 1237, note: "שמות ל״ג, כ״א", idea: { phrase: "הנה מקום יהוה", note: "אותן מילים בסדר אחר, ולא פסוק נוסף או ראיה נוספת" } }],
          reading: "משה מבקש לראות, ומקבל מקום לעמוד בו. את ההתגלות רואים מאחור, אחרי שעברה, ולכן היא גם תיקון פנימי של מי שמביט.",
          image_ids: ["afa1be5c-6e2f-45d8-b84a-5cc91d542b89", "ecbcf5dd-978c-4ee9-a8e0-5a03e52f0557"] },
        { key: "dawn", title: "עלות השחר", calcs: [{ phrase: "עלות השחר", method: "מסתתר", value: 1237 }, { phrase: "התחלת הגאולה", method: "מסתתר", value: 1237 }, { phrase: "יתנו לך כתר מלוכה", method: "רגיל", value: 1237 }],
          reading: "השעה שבה עדיין חשוך והאור כבר התחיל. עלות השחר והתחלת הגאולה נושאות את 1237 בנסתר, כמו ההתגלות עצמה, והכתר כבר ניתן בנגלה.",
          image_ids: ["40932f91-85e4-4879-a7eb-f20130d6fd7e", "6596f584-90dd-418a-80c8-6557213e52dc", "84abb8ac-4633-45f6-adc7-2822c88a5232"] },
        { key: "repair", title: "תיקון כל התיקונים", calcs: [{ phrase: "תיקון כל התיקונים", method: "רגיל", value: 1237, credit: "סלי מור" }, { phrase: "מתוקן בעץ הדעת", method: "רגיל", value: 1237, credit: "סלי מור" }],
          reading: "מה שהיה נסתר מופיע כאן ברגיל, בנגלה. זאת החתימה.",
          next: { value: 1789, phrase: "התגלות משיח", method: "מסתתר" },
          image_ids: ["9c58b475-7c10-4766-9a65-fe0bffb20363"] },
      ],
      // קשרים משניים תקפים. הם נשמרים ומוסברים ליד עץ האחד, ולא בתצוגה הראשית.
      links: [{ value: 450, phrase: "גאולה", method: "איק בכר", why: "גאולה באיק בכר. נכתב לצד 1237 בתיעודים מאז 2019" }, { value: 2137, phrase: "מסרים של המשיח", method: "מילוי", why: "המילוי של ״מסרים של המשיח״, שהמסתתר שלו 1237" }],
      caveat: "\"1237 חיילים בבידוד\" הוא נתון מהחדשות ולא גימטריה. הקשר בין החדשות לביטויים הוא פרשנות.",
    },
    ciphers: ["e230e283-1f92-49ab-b8c3-4d156672269f"],
    // מסע: הצעה בלבד, על ציר 1237. הסדר ממתין לאישור, והתוכן יעבור לסשן המסעות רק אחרי קבלת הטופיק. 1789 הוא שער ההמשך ואינו תחנה.
    journey: [
      { title: "המספר שמסתתר", what: "התגלות", number: { value: 1237, phrase: "התגלות", method: "מסתתר" } },
      { title: "בתוך ההסתרה", what: "16.6.2020", doc: "5f64f048-1b0b-40af-a763-52a97de565b5" },
      { title: "וראית את אחרי", what: "מקום ההתגלות", doc: "afa1be5c-6e2f-45d8-b84a-5cc91d542b89" },
      { title: "תמיד יש עוד עומק", what: "מרץ 2024", doc: "ecbcf5dd-978c-4ee9-a8e0-5a03e52f0557" },
      { title: "קורונה, תשובה, דוד", what: "24.5.2020", doc: "467caeeb-85d9-40f8-acc5-3cb25c6ba873" },
      { title: "עלות השחר", what: "6.8.2022", doc: "40932f91-85e4-4879-a7eb-f20130d6fd7e" },
      { title: "התחלת הגאולה", what: "9.8.2022", doc: "6596f584-90dd-418a-80c8-6557213e52dc" },
      { title: "תיקון כל התיקונים", what: "החתימה, 27.5.2025", doc: "9c58b475-7c10-4766-9a65-fe0bffb20363" },
    ],
  },
});

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** הכרטיס כפי שיוצג: מה שבטיוטה גובר, וכל שדה שלא נגעו בו נשאר של הכרטיס */
export function applyTopicDraft2029(card, draft) {
  if (!draft) return { ...card, findings: card.findings || {}, hidden: [], added: [] };
  const out = { ...card };
  for (const key of FIELDS) if (draft[key] !== undefined) out[key] = key === "findings" ? { ...card.findings, ...draft.findings } : draft[key];
  return { ...out, findings: out.findings || {}, hidden: draft.hidden || [], added: draft.added || [] };
}

export const topicCover2029 = (card) => (card.image_ids || [])[0] || null; // שער = הנבחר הראשון. אין שדה נוסף ואין עותק.

export function moveTopicItem2029(list, from, to) {
  if (from < 0 || from >= list.length || to < 0 || to >= list.length) return list;
  const next = [...list], [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** מה ישתנה בכרטיס אם הטיוטה תאושר, במילים */
export function topicDraftChanges2029(card, view) {
  const was = card.image_ids || [], now = view.image_ids || [], added = now.filter((id) => !was.includes(id)).length, gone = was.filter((id) => !now.includes(id)).length;
  const numbersGone = (card.numbers || []).filter((n) => !view.numbers.includes(n)), numbersNew = view.numbers.filter((n) => !(card.numbers || []).includes(n));
  return [
    card.title !== view.title && `הכותרת: "${card.title}" תהפוך ל"${view.title}"`,
    card.subtitle !== view.subtitle && "משפט הפתיחה ישתנה",
    !same(card.findings?.opening, view.findings.opening) && view.findings.opening?.phrase && `הביטוי הפותח: ${view.findings.opening.phrase}`,
    !same(card.findings?.bullets, view.findings.bullets) && "רשימת הממצאים הכתובים תשתנה",
    !same(card.findings?.methods, view.findings.methods) && "תיווסף משמעות השיטות, כפרשנות מחקרית",
    !same(card.findings?.chapters, view.findings.chapters) && `האסנס ייכתב בפרקים: ${(view.findings.chapters || []).map((one) => one.title).join(", ")}`,
    !same(card.findings?.links, view.findings.links) && `הסבר לקשרים המשניים: ${(view.findings.links || []).map((one) => one.value).join(", ")}`,
    !same(card.findings?.years, view.findings.years) && "הבחירה איך מוצגות גימטריות משנים אחרות תשתנה",
    !same(card.findings?.caveat, view.findings.caveat) && "ההסתייגות תנוסח מחדש",
    added > 0 && (added === 1 ? "נבחר אחד יתווסף" : `${added} נבחרים יתווספו`),
    gone > 0 && (gone === 1 ? "נבחר אחד יוסר מהכרטיס, והתמונה תישאר בגלריה" : `${gone} נבחרים יוסרו מהכרטיס, והתמונות יישארו בגלריה`),
    !added && !gone && !same(was, now) && "סדר הנבחרים ישתנה",
    was[0] !== now[0] && now.length > 0 && "תמונת השער תתחלף",
    numbersGone.length > 0 && `יוסר ממספרי הטופיק: ${numbersGone.join(", ")}`,
    numbersNew.length > 0 && `יתווסף למספרי הטופיק: ${numbersNew.join(", ")}`,
    view.hidden.length > 0 && (view.hidden.length === 1 ? "קשר אחד לא יוצג בדף" : `${view.hidden.length} קשרים לא יוצגו בדף`),
    view.added.length > 0 && `קשרים חדשים למספרים: ${view.added.join(", ")}`,
  ].filter(Boolean);
}

export function readTopicDraft2029(slug, store = globalThis.sessionStorage) {
  try { const saved = JSON.parse(store.getItem(KEY(slug)) || "null"); return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : null; } catch { return null; }
}
export function writeTopicDraft2029(slug, draft, store = globalThis.sessionStorage) {
  try { if (draft) store.setItem(KEY(slug), JSON.stringify(draft)); else store.removeItem(KEY(slug)); return true; } catch { return false; }
}
