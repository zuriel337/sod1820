// "העת הזאת": the curated, time-bound discoveries of the current year window, and the approved additions to source messages
// (ZURIEL 23.12.2026, journal 806521a7). Pure data: every value was read from the canonical engine (fn_method_value) before it was written
// here; nothing is computed in the browser. The front shows the phrase and the result only; a method is named only when it is not רגיל.
// Another writer's words are never copied here: the message itself always comes from the public source reader.

import { yearAnchors2029 } from "./gematriaTime2029.js";

const YANIV_UNIT = "yamin-smol-2026-5787-1237-1158";
const POST_5107 = "/post/sharshar-elections-redemption-hints-draft?unit=" + YANIV_UNIT + "#" + YANIV_UNIT;
const POST_5110 = "/post/remzei-geula-ai-sod-hashir";
const POST_5112 = "/post/flydubai-fz1073-363-14000-remzei-geula";
export const YAAKOV_SOURCE_REF = "channel_updates:808af881-ea80-4be6-9c6a-c4323cf6b963";
// The community locator of that message; it opens once the community package is released.
export const YAAKOV_HREF = "/community/chat#groups/808af881-ea80-4be6-9c6a-c4323cf6b963/1797968932000";

export const YEAR_ANCHORS = Object.freeze(yearAnchors2029()); // נגזר מהלוח, בלי עדכון שנתי

/** Order: the newest time link first. `verse` is shown whole under the phrase; `reading` marks an interpretive context. */
export const TIME_DISCOVERIES = Object.freeze([
  Object.freeze({ id: "zman-geulatenu", phrase: "זמן גאולתנו", value: 2212, method: "משולש", date: "2026-12-22",
    why: "היום שבו נכתבה ההודעה בגילוי היומי", day: "22.12", addition: true, href: YAAKOV_HREF, source: "להודעה בקהילה" }),
  Object.freeze({ id: "hishbati", phrase: "השבעתי", value: 787, method: "רגיל", date: "2026-09-24",
    why: "787 = תשפ״ז. הגר״א רמז במילה ״השבעתי״ לשנה הזאת", reading: true,
    verse: "״השבעתי אתכם בנות ירושלם בצבאות או באילות השדה אם תעירו ואם תעוררו את האהבה עד שתחפץ״ · שיר השירים ב׳, ז׳",
    href: POST_5110, source: "למקור בפוסט" }),
  Object.freeze({ id: "yamin-milui", phrase: "ימין ושמאול תפרצי", value: 2026, method: "מילוי", date: "2026-12-06",
    why: "השנה הלועזית 2026 · ישעיהו נ״ד, ג׳ · גילוי של יניב לוי", href: POST_5107, source: "למקור בפוסט" }),
  Object.freeze({ id: "tifrotzi-ribua", phrase: "תפרצי בתשפז", value: 5787, method: "ריבוע", date: "2026-12-06",
    why: "השנה העברית 5787 · גילוי של יניב לוי", href: POST_5107, source: "למקור בפוסט" }),
  Object.freeze({ id: "ushpizin", phrase: "אושפיזין", value: 787, method: "מילוי", date: "2026-09-30",
    why: "סוכות תשפ״ז, ימי טיסת FZ1073", addition: true, href: POST_5112, source: "לרקע בפוסט" }),
  Object.freeze({ id: "simcha", phrase: "ושמחת בחגך", value: 787, method: "רגיל", date: "2026-09-30",
    why: "רמזי תשפ״ז · שמחה והודיה, סביב טיסת FZ1073", href: POST_5112, source: "למקור בפוסט" }),
  Object.freeze({ id: "gomel", phrase: "מי שגמלך כל טוב הוא יגמלך כל טוב סלה", value: 787, method: "רגיל", date: "2026-09-30",
    why: "לשון ברכת הגומל · רמז תשפ״ז סביב טיסת FZ1073", href: POST_5112, source: "למקור בפוסט" }),
  Object.freeze({ id: "fz", phrase: "FZ · פז · תשפז", value: 787, method: "רגיל", valuePhrase: "תשפז", date: "2026-09-30",
    why: "אותיות הטיסה FZ כרמז לפ״ז. קריאה פרשנית, לא קוד החברה", reading: true, href: POST_5112, source: "למקור בפוסט" }),
]);

/** Approved additions to a public source message, keyed by the message's own reference. */
export const SOURCE_ADDITIONS = Object.freeze({
  [YAAKOV_SOURCE_REF]: Object.freeze({ phrase: "זמן גאולתנו", method: "משולש", value: 2212, day: "22.12",
    letters: Object.freeze([["ז", 28], ["מ", 145], ["ן", 195], null, ["ג", 6], ["א", 1], ["ו", 21], ["ל", 105], ["ת", 1495], ["נ", 195], ["ו", 21]]) }),
});

/** The documentation picture of the draw: one picture for every surface. It is not kept in the repository; the media address is given at
 *  build time, and without it no picture is shown. The facts are the ones read in that picture (official site not reachable from here). */
const PICTURE_SRC = import.meta.env?.VITE_DRAW_787_PICTURE || "";
export const DRAW_787_PICTURE = PICTURE_SRC ? Object.freeze({ src: PICTURE_SRC, alt: "7 8 7 · 243,600",
  caption: "123 · הגרלה 8507 · 22.12.2026 · 18:00", credit: "צילום מסך מאתר מפעל הפיס", href: "https://www.pais.co.il/123/" }) : null;

/** A discovery's own development, station by station. It is not part of family 16 and never mixes with it. */
export const DISCOVERY_SEQUENCES = Object.freeze([Object.freeze({
  id: "seq-787-2212", title: "רצף הגילוי · 22.12", lead: "787", end: "2212", sourceRef: YAAKOV_SOURCE_REF, sourceHref: YAAKOV_HREF,
  picture: DRAW_787_PICTURE,
  stations: Object.freeze([
    Object.freeze({ kind: "record", label: "התיעוד" }),
    Object.freeze({ kind: "draw", value: 787, phrase: "תשפז", label: "המספר היומי בפיס · שנת תשפ״ז" }),
    Object.freeze({ kind: "split", value: 243600, label: "סך הפרסים", note: "הקריאה: 243 ו־600 · פרשנות",
      parts: Object.freeze([Object.freeze({ phrase: "גמר", value: 243 }), Object.freeze({ phrase: "שקר", value: 600 })]) }),
    Object.freeze({ kind: "addition", value: 2212, phrase: "זמן גאולתנו", method: "משולש", label: "22.12", note: "תוספת" }),
  ]),
})]);
