import { channelUpdateOccurrenceId } from "./worldContributorSourceLocator.js";

export function worldExactSourceHref(ref) {
  const id = channelUpdateOccurrenceId(ref);
  if (!id || ref !== `channel_updates:${id}`) return null;
  return `/world?${new URLSearchParams({ view: "source-occurrence", sourceRef: ref })}#source-occurrence-${id}`;
}

export const exactSourceGapLabels = {
  read_failed: "תקלה טכנית · קריאת המקור נכשלה",
  no_public_row: "המקור לא התקבל בקורא הציבורי. נדרשת בדיקת הרשאה או קיום הרשומה",
  missing_record: "חסר מידע · המזהה אינו מחזיר רשומת מקור",
  missing_content: "חסר מידע · אין טקסט או מדיה זמינים ברשומת המקור",
  media_unavailable: "פער מדיה · למקור יש הפניה שמורה, אך אין ממנה קובץ שניתן לפתוח בקורא הציבורי",
  access_filtered: "הרשאה מכוונת · הרשומה מוחרגת מקריאת העולם או אינה זמינה לפרסום",
  unsupported_reference: "חסר קישור · לסוג המזהה הזה אין כתובת מקור מדויקת בקורא הקיים",
};
