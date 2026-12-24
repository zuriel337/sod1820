// The studies in order, and what a full look at each one left behind. Scores are the mean of three readings, two of them independent; a judgement, not a measurement.
import { say as song } from "./say/song.js";
import { say as letter } from "./say/letter.js";
import { say as stand } from "./say/stand.js";
import { say as lamp } from "./say/lamp.js";
import { say as paper } from "./say/paper.js";
import { say as wheel } from "./say/wheel.js";
export const WAYS = [
  { id: "song", short: "השירה", title: "חומת השירה", say: song },
  { id: "letter", short: "האות", title: "האות הפתוחה", say: letter },
  { id: "stand", short: "המבט", title: "נקודת המבט", say: stand },
  { id: "lamp", short: "האור", title: "האור שביד", say: lamp },
  { id: "paper", short: "הנייר", title: "הספר הקם", say: paper },
  { id: "wheel", short: "הגלגל", title: "רל״א שערים", say: wheel },
];
// The recommended blend can be walked, gate by gate, in the order a visitor meets them.
export const ROUTE = [["hall", "lamp"], ["section", "song"], ["book", "lamp"], ["research", "lamp"]];
export const PICK = {
  title: "חומת השירה פותחת, והאור מוביל פנימה",
  text: [
    "בהיכל החשוך אוחזים אור ומגלים את השער. המדור נפתח בחומת השירה. האור ממשיך אל הכריכה ואל הדף, ובסוף נופלת אליו הר׳ של האות הפתוחה: פ״ז נעשה רפ״ז.",
    "אם רוצים כיוון אחד בלבד, זו חומת השירה. רק בה הבניין עצמו עשוי מן הטקסט, ולכן היא שייכת לספרים האלה ולא לספרייה אחרת.",
    "הציון הוא ממוצע של שלוש קריאות: שתי ביקורות בלתי תלויות, ושלי. הביקורות נעשו לפני התיקונים האחרונים. זו דעה, לא מדידה.",
  ],
};
export const VERDICTS = [
  { id: "song", gate: "section", open: true, score: 8.3, good: "הטקסט הוא הבניין. השירה בנויה אריח על גבי לבנה, והקיר נחצה כמו הים.", less: "החומה הסגורה צפופה, ומי שנרתע מריבוי מסגרות ירגיש בכך. במעבר אל המחקר היא פחות טבעית." },
  { id: "lamp", gate: "hall", open: true, score: 7.9, good: "המלכותית ביותר במבט ראשון. האצבע מאירה את האבן, את הכריכה ואת המספר שבדף.", less: "השער המצולם יפה אבל כללי. הוא אינו שייך דווקא לספרים האלה." },
  { id: "letter", gate: "research", open: true, score: 7.4, good: "הברורה ביותר בטלפון. הר׳ החסרה מסבירה את הטעות טוב יותר מכל תרשים.", less: "נראית ככרזה חדשה יותר מאשר כארמון. אין בה אבן, עור או קלף." },
  { id: "paper", gate: "section", open: true, score: 6.1, good: "עובי הגב מראה את אורך הספר, והבניין קם מתוך הקיפול.", less: "נוטה אל ספר ילדים. הכריכה עשירה, והנייר שבתוכה שטוח לידה." },
  { id: "wheel", gate: "research", open: true, score: 5.9, good: "רל״א השערים הם תוכן של ספר יצירה, והספירות נעשו בתורה. אפשר לכתוב מילה ולראות את דרכה.", less: "שלושה שערים נגמרים באותה צורה. חזק ככלי מחקר, חלש כפתח." },
  { id: "stand", gate: "section", open: false, score: 5.3, good: "מילה אחת נעשית שמונה ספרים בצעד הצידה, וכל נקודה היא עמוד.", less: "המעבר מפתיע, והסוף הוא תרשים. בשער אהבת תורה נשאר מגדל נקודות בלי שם." },
];
export const BLENDS = [
  { title: "הכול בחומת השירה", text: "הפשוט ביותר לבנייה והאחיד ביותר. ההיכל נשאר מסביב לקיר הנפתח." },
  { title: "האות הפתוחה בהיכל", text: "נכנסים מן הפתח הקטן שבה׳, ובקצה ההיכל עומדת חומת השירה במקום הס׳." },
  { title: "הגלגל והנייר ככלים", text: "הגלגל נשאר בתוך המחקר, לבדיקת מילה. 54 הפרשיות מנייר יכולות להחליף את התרשים שבדף המואר." },
  { title: "מה חייב להחזיק כל שילוב", text: "אור אחד מן השער הראשון ועד האחרון, אבן אחת לחומה ולשער ההיכל, ורשימת ספרים אחת. היום הם עדיין שונים זה מזה." },
];
