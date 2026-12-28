// 337 · פרשת השבוע של יום מתועד, לפי לוח ארץ ישראל. חשבון של לוח בלבד, מהספרייה שכבר בשימוש באתר. נטען רק אחרי שהזרם מוצג.
import { HDate } from "@hebcal/core";
import { Sedra } from "@hebcal/core/dist/esm/sedra";

const NAMES = ["בראשית", "נח", "לך לך", "וירא", "חיי שרה", "תולדות", "ויצא", "וישלח", "וישב", "מקץ", "ויגש", "ויחי", "שמות", "וארא", "בא", "בשלח", "יתרו", "משפטים", "תרומה", "תצוה", "כי תשא", "ויקהל", "פקודי",
  "ויקרא", "צו", "שמיני", "תזריע", "מצורע", "אחרי מות", "קדושים", "אמור", "בהר", "בחוקותי", "במדבר", "נשא", "בהעלותך", "שלח", "קרח", "חוקת", "בלק", "פינחס", "מטות", "מסעי",
  "דברים", "ואתחנן", "עקב", "ראה", "שופטים", "כי תצא", "כי תבוא", "ניצבים", "וילך", "האזינו", "וזאת הברכה"];
const years = new Map();

/** הפרשה של השבת הקרובה ליום הזה. שבת של חג, שאין בה פרשת שבוע, מחזירה null. */
export function parasha2029(iso) {
  const [year, month, day] = String(iso || "").split("-").map(Number);
  if (!day) return null;
  const date = new HDate(new Date(year, month - 1, day)), own = date.getFullYear();
  if (!years.has(own)) years.set(own, new Sedra(own, true));
  const week = years.get(own).lookup(date);
  if (week.chag || !week.num) return null;
  const nums = Array.isArray(week.num) ? week.num : week.parsha.length > 1 ? [week.num, week.num + 1] : [week.num];
  return { key: nums.join("-"), nums, name: nums.map((n) => NAMES[n - 1]).join("־") };
}
