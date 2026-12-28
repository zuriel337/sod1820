import React, { useEffect } from "react";
import { use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import { applySeo, SITE_BRAND } from "../lib/seo.js";
import "../components/experience2029/royal2029.css";
import "./accessibilityStatement.css";

// The accessibility statement (ZURIEL 28.12.2026, journal 4af9eb65). It says only what is known: what a visitor can turn on, what is checked, and what is
// still missing. It makes no claim of conformity to a standard, because none was proven. The way to write is the site's one contact form.
const UPDATED = "28 בדצמבר 2026";

export default function AccessibilityStatementPage() {
  const { openIssueReport, openPalace } = use2029Shell();
  useEffect(() => {
    applySeo({
      title: "הצהרת נגישות",
      description: "התאמות התצוגה באתר סוד 1820, מה נבדק, מה עדיין חסר ואיך לפנות.",
      path: "/accessibility",
    });
  }, []);
  return <article className="access-statement" dir="rtl">
    <header>
      <h1>הצהרת נגישות</h1>
      <p>האתר ״{SITE_BRAND}״ פתוח לקריאה, לחיפוש ולמחקר לכל אדם. העבודה על הנגישות נמשכת, וכאן כתוב מה כבר קיים ומה עדיין חסר.</p>
    </header>

    <section aria-labelledby="access-adjust">
      <h2 id="access-adjust">התאמת האתר אליכם</h2>
      <p>ההתאמות פתוחות לכולם, בלי הרשמה, ונשמרות בדפדפן שלכם.</p>
      <ul className="access-statement-words">
        <li>שלוש תאורות: יום, קלף ולילה</li>
        <li>שלושה גדלים של טקסט</li>
        <li>ניגודיות גבוהה</li>
        <li>הפחתת תנועה</li>
        <li>ביטול שקיפות</li>
        <li>מצב קריאה</li>
      </ul>
      {openPalace ? <button data-action-id="access.display" className="r29-btn is-primary" type="button" onClick={openPalace}>פתיחת התאמות התצוגה</button> : null}
      <p>מי שהמכשיר שלו מוגדר להפחתת תנועה מקבל זאת גם כאן.</p>
    </section>

    <section aria-labelledby="access-checked">
      <h2 id="access-checked">מה נבדק</h2>
      <p>בדיקה אוטומטית עוברת על החדרים הראשיים, בטלפון ובמחשב: שמות של כפתורים ושדות, ניגודיות של טקסט ומבנה הדף. בדיקה אוטומטית מוצאת רק חלק מהקשיים.</p>
    </section>

    <section aria-labelledby="access-missing">
      <h2 id="access-missing">מה עדיין חסר</h2>
      <p>האתר לא עבר בדיקה של מומחה נגישות מוסמך, ולכן אין כאן הצהרה על עמידה בתקן.</p>
      <p>ייתכן שתפגשו טקסט קטן בניגודיות נמוכה, תמונות ותיקות בלי תיאור, סרטונים בלי כתוביות, והמחשות שקשה להפעיל מהמקלדת.</p>
    </section>

    <section aria-labelledby="access-write">
      <h2 id="access-write">נתקלתם בקושי?</h2>
      <p>כתבו לנו באיזה דף הייתם, מה ניסיתם לעשות ובאיזה מכשיר או קורא מסך השתמשתם.</p>
      <button data-action-id="access.write" className="r29-btn is-quiet" type="button" onClick={() => openIssueReport()}>פנייה בנושא נגישות</button>
    </section>

    <footer>עודכן ב־{UPDATED}</footer>
  </article>;
}
