import React from "react";
import { ENTRY_METHODS_LEARNING_HREF, LEARN_SCOPE } from "../lib/entryLearn2029.js";
import LearnMark2029, { MethodsLearningLink } from "./experience2029/LearnMark2029.jsx";
import "./roomHelp.css";

// The one "?" beside the name of a room (ZURIEL 27.12.2026), and what it says: what is here, and what one can do. It arrives with the golden thread, after the readable content.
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
  hall: ["מרחב לחקור בו שאלה אחת: חישובים, השוואות ומקורות.", "בוחרים כלי, בודקים, וממשיכים מאותו מקום."],
  book: ["מקור אחד לקריאה וללימוד.", "פותחים חלק, קוראים, וחוזרים לעמוד המקור כדי לבדוק."],
  video: ["סרטון אחד, עם המקור והקרדיט שלו.", "לוחצים על הסרטון כדי לצפות."],
  start: ["הדף הראשון למי שחדש כאן.", "בוחרים לצפות, לנסות גימטריה או לגלות, וממשיכים משם."],
  map: ["כל דפי האתר במקום אחד.", "לוחצים על שם של דף כדי להיכנס אליו."],
});

// The box is drawn above everything (popover), under the name and centred on it, so no opening of a room can cut it. A browser without popover keeps the plain box.
function underTheName(words) {
  const node = words.parentNode.parentNode;
  if (!node.showPopover) return undefined;
  node.popover = "manual";
  node.showPopover();
  const place = () => {
    const name = node.closest(".room-title").getBoundingClientRect(), room = document.documentElement.clientWidth - node.offsetWidth - 12;
    node.style.left = `${window.scrollX + Math.max(12, Math.min(room, name.left + name.width / 2 - node.offsetWidth / 2))}px`;
    node.style.top = `${window.scrollY + Math.max(name.bottom, node.parentNode.getBoundingClientRect().bottom) + 4}px`;
  };
  place();
  window.addEventListener("resize", place);
  return () => window.removeEventListener("resize", place);
}

// A page without words of its own says those of its surface.
const SURFACES = { els: "codes", books: "book", heichal: "hall" };
// A room whose heading is a question its own button asks too: the "?" is named after the room, so each of the two is asked for by its own name.
const NAMES = { calculator: "המחשבון" };

export default function RoomHelp({ room, surface, title, onOpen }) {
  const [here, act, learn] = ROOM_HELP[room] || ROOM_HELP[SURFACES[surface]] || [];
  return <LearnMark2029 className="is-ring" actions={false} scope={LEARN_SCOPE.SURFACE} label={NAMES[room] || title} onOpen={onOpen}>
    <strong ref={underTheName}>{title}</strong>
    {here ? <p>{here}</p> : null}
    <p>{act || "אפשר להמשיך דרך הקישורים שבדף, ולחזור אחורה בחץ שבראש הדף."}</p>
    {learn ? <MethodsLearningLink href={ENTRY_METHODS_LEARNING_HREF} /> : null}
  </LearnMark2029>;
}
