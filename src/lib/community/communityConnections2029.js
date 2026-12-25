// Future connections of the Royal Community — DATA ONLY (337, design period). Nothing here fetches, subscribes, writes or renders a panel.
// It names the slots the community will hand context to, who owns each side, what may cross, and what must be verified before it does.
// The owners stay the owners: the community never copies their data and never builds a second mechanism (EXTEND_EXISTING).
import { discussionSubject, hereContext } from "./communityHub2029.js";
import { mentionedValues } from "./communityRoyal2029.js";

export const COMMUNITY_CONNECTION_SLOTS = Object.freeze({
  here: Object.freeze({ label: "חלונית כאן", owner: "SystemFrame2029 / hereContext (קוראי כאן קיימים)", sends: ["scope", "surface", "filter", "subjectRef"], receives: [], gate: "הקשר בלבד; החלונית עצמה לא משתנה" }),
  now: Object.freeze({ label: "עכשיו", owner: "NowPublications2029 / useSystemFeed2029 (royal-integration-337-20261217, GPT)", sends: ["ref", "sourceRef", "credit", "arrivalAt", "visibility"], receives: [], gate: "מוקפא עד קבלת קהילת הרמז המלכותית; לאמת מזהה מקור ומופע, קרדיט, הרשאה, זמן פרסום ועדכון; לא להעתיק פריטים ולא לבנות מנגנון עדכונים" }),
  treasury: Object.freeze({ label: "אוצר המחקרים", owner: "מרחב המחקר והעולם (עץ ידע אחד)", sends: ["ref", "subjectRef", "mentionedValues"], receives: [], gate: "ערך שנזכר הוא טקסט שחולץ, לא ממצא; הכנסה לאוצר רק דרך Human Gate" }),
  journeys: Object.freeze({ label: "המסעות", owner: "מסעות המחקר (research_workspace_law v5)", sends: ["ref", "subjectRef", "threadKey"], receives: [], gate: "חזרה מדויקת למקור ולשרשור; בלי מצב אישי בכתובת" }),
  statistics: Object.freeze({ label: "Royal Statistics", owner: "ANALYTICS_337_20261129 / Traffic Intelligence", sends: ["scope", "kind"], receives: [], gate: "סיווג חזותי בלבד לפי סוג המרחב; אין איסוף, פס או שאילתה חדשים בלי החלטה. מספר חוקרים: entity_collective_count בלבד, בכל מסך (חבילה 7, תלויה בחבילה 20); שלושה ציורים מהספרייה (שעון השבוע, לוח ארבע השנים, ספירלת השיחות) בפריוויו בלבד מנתון קפוא, השאר בחבילה 20" }),
  languages: Object.freeze({ label: "שפות", owner: "content_translation_law v4", sends: ["ref", "lang"], receives: [], gate: "שפה מקורית נשמרת; תרגום מקושר לאותה זהות; בלי ירושת גימטריה ובלי פיצול דיון" }),
});

// The context an item hands to any slot. One identity (the existing discussion subject), the existing "here" scope, and the item's own facts.
export function communityContext(item, { pathname = "/community", search = "" } = {}) {
  if (!item) return null;
  return Object.freeze({
    ref: item.id, sourceRef: item.sourceRef, kind: item.kind, credit: item.credit, source: item.source, lang: item.lang || "he",
    arrivalAt: item.arrivalAt, visibility: item.visibility, threadKey: item.threadKey || null,
    discussion: discussionSubject(item), here: hereContext(pathname, search),
    mentionedValues: mentionedValues(item.text), example: item.example === true,
  });
}
export const COMMUNITY_CONNECTION_IDS = Object.freeze(Object.keys(COMMUNITY_CONNECTION_SLOTS));
