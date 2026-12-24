// Royal Journeys · the first flagship journey, 1237 "התגלות", as a DRAFT (337).
// Content: the topic ZURIEL accepted on 24.12.2026 and had the World session hand over
// (docs/reviews/royal-world-337-20261223/TOPIC-1237-ACCEPTED.md, commit a0653c554f, sha256 472a6ed1599a59c8; journal 2b28c616).
// Accepted: the content and its handover. NOT approved: the order of the eight stations (a proposal), publishing, 14a.
// No value is written as a result: each calculation names its expression and method and the engine computes it on view.
// The readings are interpretation and say so; the images are the site's own public gallery records, opened at their place.
import { makeStation } from "./journeyModel2029.js";
import { gallerySourceHref2029 } from "../research/gallerySourceHref2029.js";

export const FLAGSHIP_1237 = Object.freeze({
  title: "1237 — התגלות",
  summary: "מה שהיה מוסתר בין האותיות יוצא לאור. ההתגלות בתוך ההסתרה, כאן ועכשיו; ההתגלות והתיקון הפנימי; ושפת הרמזים דרך המקורות והתיעודים.",
  house: "royal",
  status: "draft",
  source: Object.freeze({ commit: "a0653c554f1ff8500212b68932460733df13499b", sha256: "472a6ed1599a59c8", journal: "2b28c616-71ef-4686-b1dd-43c5ea1b8fb6" }),
  orderApproved: false,
});

// The ten source records of the accepted topic; each is shown once. wp gallery ids as stored (read 24.12.2026).
const IMAGE = Object.freeze({
  hiding: ["5f64f048-1b0b-40af-a763-52a97de565b5", 29],
  behind: ["afa1be5c-6e2f-45d8-b84a-5cc91d542b89", 29],
  depth: ["ecbcf5dd-978c-4ee9-a8e0-5a03e52f0557", 92],
  corona: ["467caeeb-85d9-40f8-acc5-3cb25c6ba873", 29],
  dawn: ["40932f91-85e4-4879-a7eb-f20130d6fd7e", 29],
  redemption: ["6596f584-90dd-418a-80c8-6557213e52dc", 29],
  seal: ["9c58b475-7c10-4766-9a65-fe0bffb20363", 81],
});

export function flagship1237Stations() {
  const house = FLAGSHIP_1237.house;
  const s = (key, args) => makeStation({ ...args, house, stationKey: `st-1237-${key}` });
  const image = (key, label, calc, publicNote, mark = "source") => {
    const [id, gallery] = IMAGE[key];
    return s(key, { type: "image", ref: id, label, href: gallerySourceHref2029(gallery, id), art: "frame", mark,
      selection: calc ? { expression: calc[0], method: calc[1], focusKind: "expression" } : null, publicNote });
  };
  return [
    s("revealed", { type: "phrase", ref: "התגלות", label: "המספר שמסתתר", href: "/number/1237", art: "prism", mark: "verified",
      selection: { expression: "התגלות", method: "מסתתר", focusKind: "expression" },
      publicNote: "התגלות בשיטת מסתתר. השיטה הנסתרת נושאת את המספר, והנגלית (רגיל) נושאת אחר." }),
    image("hiding", "בתוך ההסתרה", ["מסרים של המשיח", "מסתתר"],
      "קריאה: ההתגלות אינה מחכה לסוף ההסתרה. היא כבר נמצאת בתוכה, בין האותיות, כאן ועכשיו."),
    image("behind", "וראית את אחרי", ["וראית את אחרי", "רגיל"],
      "שמות ל״ג, כ״א וכ״ג: ״הנה מקום אתי… וראית את אחרי״. קריאה: משה מבקש לראות ומקבל מקום לעמוד בו; את ההתגלות רואים מאחור, אחרי שעברה, ולכן היא גם תיקון פנימי של מי שמביט."),
    image("depth", "תמיד יש עוד עומק", ["יהוה הנה מקום", "קדמי"],
      "שיטת משולש, שבמנוע שמה קדמי: שלמות המושג. משמעות השיטות היא תיאוריה מחקרית של בעל האתר, לא חוק מוכח."),
    image("corona", "קורונה, תשובה, דוד", null,
      "התחנה נשענת על התיעוד בלבד: ״נגיף קורונה תשובה דוד״ אינו רשום כביטוי במאגר. קרדיט לפי הכיתוב: עמיחי."),
    image("dawn", "עלות השחר", ["עלות השחר", "מסתתר"],
      "קריאה: השעה שבה עדיין חשוך והאור כבר התחיל."),
    image("redemption", "התחלת הגאולה", ["התחלת הגאולה", "מסתתר"],
      "קריאה: עלות השחר והתחלת הגאולה נושאות את המספר בנסתר, כמו ההתגלות עצמה, והכתר כבר ניתן בנגלה."),
    image("seal", "תיקון כל התיקונים, החתימה", ["תיקון כל התיקונים", "רגיל"],
      "ולצדו ״מתוקן בעץ הדעת״, רגיל. מאת סלי מור. קריאה: מה שהיה נסתר מופיע כאן ברגיל, בנגלה. זאת החתימה. המשך: התגלות משיח, 1789."),
  ];
}
