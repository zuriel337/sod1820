import React from "react";
import { ENTRY_METHODS_LEARNING_HREF, ENTRY_ORIENTATION_MANIFESTS } from "../lib/entryLearn2029.js";
import { MethodsLearningLink } from "./experience2029/LearnMark2029.jsx";

// What a room says when its "?" is pressed: what is here, and what one can do. Loaded on the first press only.
// Two short lines in the voice of the site; `learn` adds the way to the methods in the Beit Midrash where methods are what the room is about.
export const ROOM_HELP = Object.freeze({
  posts: ["סיפורים, רמזים וחיבורים שפורסמו באתר.", "מחפשים לפי שם, פותחים, ושומרים את מה שנגע."],
  number: ["כל מה שנאסף סביב המספר הזה: ביטויים, שיטות חישוב וקשרים.", "בוחרים ביטוי ואז שיטת חישוב. כרטיס החישוב מראה את הצעדים.", "learn"],
  calculator: ["כותבים שם, מילה או ביטוי, וכל שיטה מציגה את הערך שלה.", "בוחרים שיטה כדי לראות את הצעדים שלה.", "learn"],
  els: ["חיפוש מילים בתנ״ך באותיות שעומדות בדילוגים שווים.", "כותבים מילה, פותחים מופע, קוראים את הפסוקים שבו ושומרים להמשך."],
  codes: ["הצפנים שפורסמו באתר, עם הטקסט ומראה המקום שלהם.", "מחפשים לפי שם, ופותחים צופן כדי לראות אותו בתוך הטקסט."],
  stats: ["מה נחקר, נקרא ונסרק באתר. סיכומים בלבד: פעולות, לא אנשים.", "בוחרים טווח זמן, ופותחים נושא כדי לראות את הנתונים שלו."],
  books: ["ספרים סרוקים, עמוד אחר עמוד.", "לוחצים על ספר כדי לראות מה כבר מוכן בו, ועל נושא כדי לדעת באילו עמודים הוא מופיע."],
  community: ["שיחות, שאלות וגילויים, פתוח לכולם.", "קוראים ומחפשים בלי הרשמה. כדי לכתוב ולהגיב נרשמים או מתחברים."],
  gallery: ["אוספי תמונות וסיפורים שנאספו לאורך השנים.", "פותחים אוסף, ולוחצים על תמונה כדי לראות אותה מקרוב."],
  archive: ["חומרי התיעוד של האתר, לפי שנה ולפי נושא.", "כותבים שנה ולוחצים על ״הצגת השנה״, או בוחרים נושא מהרשימה."],
  name: ["כאן ייפתח מחקר השם. הוא עדיין בבנייה.", "בינתיים אפשר לחשב שם במחשבון הקהילה."],
  "or-geula": ["סרטונים, תמונות ומסרים מתוך ערוץ אור הגאולה.", "פותחים פריט כדי לצפות או לקרוא, עם המקור והקרדיט שלו."],
  map: ["כל דפי האתר במקום אחד.", "לוחצים על שם של דף כדי להיכנס אליו."],
});

export default function RoomHelp({ room, surface, title, description, orientationCopy }) {
  const [here, act, learn] = ROOM_HELP[room || (surface === "els" && "codes")] || [description, orientationCopy?.body || (surface !== "world" && ENTRY_ORIENTATION_MANIFESTS[surface]?.body)];
  return <>
    <strong>{title}</strong>
    {here ? <p>{here}</p> : null}
    <p>{act || "אפשר להמשיך דרך הקישורים שבדף, ולחזור אחורה בחץ שבראש הדף."}</p>
    {learn ? <MethodsLearningLink href={ENTRY_METHODS_LEARNING_HREF} /> : null}
  </>;
}
