// Royal Journeys · the first flagship journey, 1237, as a DRAFT (337).
// ZURIEL (24.12.2026): the composition of 1237 is set after the World session completes its research.
// So this is a proposal the studio opens, not a published journey: the stations follow the studio prototype
// (topic 1237, eight stations) and reference existing public material only. No value is written as a result:
// each phrase names its expression and method, and the engine computes on view.
import { makeStation, stationHref } from "./journeyModel2029.js";

export const FLAGSHIP_1237 = Object.freeze({
  title: "מסע 1237",
  summary: "קורונה, תשובה ודוד, מתוך הטופיק הקיים. המספרים שבידיעות הם עובדות, ערכי הביטויים הם חישוב, והחיבור ביניהם הוא פירוש.",
  house: "royal",
  status: "draft-pending-world-research",
});

export function flagship1237Stations() {
  const house = FLAGSHIP_1237.house;
  const s = (key, args) => makeStation({ ...args, house, stationKey: `st-1237-${key}` });
  return [
    s("open", { type: "image", ref: "467caeeb-85d9-40f8-acc5-3cb25c6ba873", label: "המסמך הראשון", href: "/topic/1237", mark: "source", art: "frame",
      reason: "כאן הטופיק מתחיל: תמונה מיום 24.5.2020." }),
    s("phrase", { type: "phrase", ref: "נגיף קורונה תשובה דוד", label: "נגיף קורונה תשובה דוד", href: stationHref({ type: "phrase", value: 1237 }),
      selection: { expression: "נגיף קורונה תשובה דוד", method: "רגיל", resultValue: 1237, focusKind: "expression" }, mark: "verified", art: "letters",
      reason: "ארבע מילים נבנות זו לצד זו. נגיעה באות מראה את חלקה." }),
    s("equal", { type: "convergence", ref: "1237", label: "אותו גובה", href: "/number/1237", selection: { resultValue: 1237, focusKind: "convergence" },
      mark: "verified", art: "towers", reason: "כל מגדל בנוי מאותיות אחרות, וכולם נעצרים באותו גג." }),
    s("turn", { type: "phrase", ref: "התגלות", label: "התגלות", href: stationHref({ type: "phrase", value: 1237 }),
      selection: { expression: "התגלות", method: "מסתתר", resultValue: 1237, focusKind: "expression" }, mark: "verified", art: "prism",
      reason: "מילה אחת, כמה דרכי קריאה. מסתתר נוחת על 1237." }),
    s("time", { type: "event", ref: "topic:1237", label: "נהר הזמן", href: "/topic/1237", mark: "source", art: "river",
      reason: "המסמכים לפי סדר הזמן." }),
    s("verse", { type: "verse", ref: "שמות 1:20", label: "שמות א, כ", href: "/number/1237",
      selection: { expression: "וייטב אלהים למילדת וירב העם ויעצמו מאד", method: "רגיל", resultValue: 1237, focusKind: "verse" }, mark: "verified", art: "scroll",
      reason: "וייטב אלהים למילדת וירב העם ויעצמו מאד" }),
    s("map", { type: "topic", ref: "1237", label: "הממצא, 1237", href: "/topic/1237", mark: "research", art: "stars",
      reason: "כל ענף הוא קשר ששמור כבר בעץ." }),
    s("bridge", { type: "number", ref: "776", label: "המעבר אל 776", href: "/number/776", treeEdge: "f102e96b-9eac-4e76-a4d5-e73fea7b650d",
      selection: { expression: "מלכות דויד לעולם ועד", method: "רגיל", resultValue: 776, crossingPartner: "1237", focusKind: "crossing" },
      mark: "interpretation", art: "gate", reason: "״מלכות דויד לעולם ועד״ הוא 776 ברגיל ו־1237 באלבם. החוט הזה שמור בעץ; הקריאה בו היא פירוש." }),
  ];
}
