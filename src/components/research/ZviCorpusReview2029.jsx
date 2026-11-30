import React, { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";

const numbers = new Intl.NumberFormat("he-IL");
const census = [
  ["כרטיסי ממצא בחתך הקורא המאושר", 6599, 6364],
  ["כרטיסים בלי נושא ציבורי מקושר", 1970, 1905],
  ["תמונות בתוך 24 הקבוצות המאומתות", 52, 24],
  ["הופעות מקור בתמונות האלה", 52, 52],
];

export default function ZviCorpusReview2029() {
  const { isAdmin, loading } = useAuth();
  const { hash } = useLocation();
  const anchor = useRef(null);
  useEffect(() => {
    if (loading || !isAdmin || hash !== "#zvi-corpus-review") return;
    anchor.current?.focus({ preventScroll: true });
    anchor.current?.scrollIntoView({ block: "start" });
  }, [hash, loading, isAdmin]);
  if (loading || !isAdmin) return null;
  return <section className="sod29-section" id="zvi-corpus-review" aria-label="קבלת איחוד קורפוס צבי" ref={anchor} tabIndex={-1}>
    <h3>קבלת איחוד קורפוס צבי</h3>
    <p>צילום קבלה מ־30.11.2026. המדד לממצאים מבוסס על הקורא האנונימי של הודעות חיות ועל תנאי ההצגה של רשימת הממצאים המאושרים.</p>
    <ul className="sod29-list">{census.map(([label, before, after]) => <li className="sod29-row" key={label}>
      <span>{label}</span><span>לפני {numbers.format(before)} · אחרי {numbers.format(after)}</span>
    </li>)}</ul>
    <p>במסירת 29.11 נספרו 2,167 ממצאים בלי נושא בחתך רחב יותר. 16 קבוצות ממצאים כוללות הופעות עם שיוך והופעות בלעדיו. בדיקת הראיות לא סיפקה בסיס להוסיף שיוך לרשומה.</p>
    <details><summary>בדיקת 1,905 הכרטיסים ללא נושא</summary>
      <ul>
        <li>360 כרטיסים עם דרך מבוססת לדף מספר. ל־342 יש צומת מתועד, ול־18 נוספים חישוב מאומת שהביטוי שלו נמצא בהודעה.</li>
        <li>1,545 כרטיסים נותרו ללא קשר מספרי שעומד בבדיקה. 88 התאמות מונח לנושא ו־60 מועמדים לישות נשמרו לעיון.</li>
        <li>87 זוגות של נוסחים דומים ב־130 כרטיסים. 11 זוגות חולקים הודעת מקור. הכרטיסים והקישורים להופעות נשמרו.</li>
      </ul>
      <Link className="sod29-action" to="/world?finding=0d10051c-00dd-4c1c-99c7-4c1403eb5f98">דוגמה לחישוב ולשתי הופעות מקור · 620</Link>
    </details>
    <div className="sod29-actions">
      <Link className="sod29-action" to="/world?finding=00729a96-d4a7-4efe-87fe-ae5f4653cef2">ממצא עם שתי הופעות · 170</Link>
      <Link className="sod29-action" to="/number/170">דף המספר 170</Link>
    </div>
    <details><summary>ממתינים להכרעה</summary><ul>
      <li>תיקון זהות ל־11 הודעות שאומתו ונבדקו בעותק מבודד. 52 ממצאים מצביעים על ההודעות האלה. מצב הגישה שלהן נשמר.</li>
      <li>קשת ותיקה מופיעה בשתי רשומות זהות. שינוי הרשומות מחייב אישור ושחזור מוכח.</li>
      <li>לצילום בכרטיס 228ba2dd חסרה ראיית שיוך לנכס.</li>
    </ul></details>
  </section>;
}
