// The words of the concept help. Only the two panels that show them load this file; the frame, which every page loads, does not carry them.
import { cleanConcept } from "./entryLearn2029.js";

export const LEARN_FRAGMENTS = Object.freeze({
  milui: Object.freeze({ version: 1, label: "איך קוראים את המילוי?", explain: "פתחו את כרטיס החישוב ובחרו אות. התצוגה מחברת בין האות, שמה המלא ותרומתה לסכום. בלשונית למד מופיעים כל הצעדים של הביטוי שלכם." }),
  mistater: Object.freeze({ version: 1, label: "מה מראים הקווים?", explain: "כל קו מחבר זוג אותיות סמוכות באותה מילה. המספר עליו הוא ההפרש שלהן. אפשר לפתוח תלת־ממד ולסובב את אותו מבנה." }),
  kadmi: Object.freeze({ version: 1, label: "איך בודקים משולש?", explain: "פתחו את שיטת משולש ובדקו את התרומה המוצגת לכל אות. פירוט החישוב ולשונית למד נשארים על הביטוי שבחרתם." }),
  anchor: Object.freeze({
    version: 1,
    label: "מה אנחנו חוקרים עכשיו?",
    explain: "עוגן הוא הדבר שסביבו מתמקדת הבדיקה כרגע — למשל מספר, ביטוי, פסוק, אדם, אירוע או מקור.",
  }),
  method: Object.freeze({
    version: 1,
    label: "איך זה עובד?",
    explain: "השיטה היא חלק מהטענה המספרית. אותו ביטוי יכול לקבל תוצאות שונות בשיטות שונות, ולכן תמיד בודקים ביטוי + שיטה + תוצאה יחד.",
  }),
  finding: Object.freeze({
    version: 1,
    label: "מה מצאנו?",
    explain: "ממצא הוא תוצאה או תצפית ששווה לבדוק. עצם היותו ממצא אינו הופך אותו לעובדה, ראיה עצמאית או פרשנות נכונה.",
  }),
  relation: Object.freeze({
    version: 1,
    label: "מה מתחבר למה?",
    explain: "קשר מתאר יחס מוגדר בין דברים. שוויון מספרי הוא קשר חישובי; הוא אינו אומר ששני הביטויים הם אותה משמעות.",
  }),
  verification: Object.freeze({
    version: 1,
    label: "מה באמת נבדק?",
    explain: "אימות מתאר מה המנוע בדק ומה הוא החזיר. אימות חישובי אינו אישור אנושי ואינו הוכחת משמעות.",
  }),
  evidence: Object.freeze({
    version: 1,
    label: "מה תומך בחיבור?",
    explain: "ראיה תומכת בקריאה או בטענה. חזרות של אותו מקור או אותו חישוב אינן הופכות אוטומטית לראיות עצמאיות.",
  }),
  convergence: Object.freeze({
    version: 1,
    label: "מתי זו התכנסות?",
    explain: "התכנסות דורשת כמה קווי תמיכה אחרי בדיקת תלות וכפילויות. התאמה אחת או ספירת התאמות לבדה אינן מספיקות.",
  }),
  interpretation: Object.freeze({
    version: 1,
    label: "מה מזה כבר פרשנות?",
    explain: "פרשנות מציעה משמעות לממצאים ולקשרים. היא נשארת מובחנת מהחישוב, מהמקור ומהאימות.",
  }),
});

export function getLearnFragment(conceptKey) {
  const key = cleanConcept(conceptKey);
  return key ? LEARN_FRAGMENTS[key] || null : null;
}

const LEARN_HELP_SEEDS = Object.freeze({
  method: "פתחתי את ההסבר על שיטת הגימטריה ועדיין לא היה לי ברור...",
  anchor: "פתחתי את ההסבר על מה אני רואה כאן ועדיין לא היה לי ברור...",
  finding: "פתחתי את ההסבר על הממצא ועדיין לא היה לי ברור...",
  relation: "פתחתי את ההסבר על הקשר ועדיין לא היה לי ברור...",
  verification: "פתחתי את ההסבר על האימות ועדיין לא היה לי ברור...",
  evidence: "פתחתי את ההסבר על הראיה ועדיין לא היה לי ברור...",
  convergence: "פתחתי את ההסבר על ההתכנסות ועדיין לא היה לי ברור...",
  interpretation: "פתחתי את ההסבר על הפרשנות ועדיין לא היה לי ברור...",
});

export function buildLearnHelpSeed(conceptKey) {
  const key = cleanConcept(conceptKey);
  return (key && LEARN_HELP_SEEDS[key]) || "פתחתי את ההסבר ועדיין לא היה לי ברור...";
}
