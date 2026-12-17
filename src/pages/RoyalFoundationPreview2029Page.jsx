import React, { useEffect } from "react";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import RoyalTile2029 from "../components/experience2029/RoyalTile2029.jsx";
import RoyalRow2029 from "../components/experience2029/RoyalRow2029.jsx";
import MyPalace2029 from "../components/experience2029/MyPalace2029.jsx";
import { RoyalHeading } from "../components/number2029/RoyalMethods2029.jsx";
import { applySeo } from "../lib/seo.js";
import { useExperienceMode } from "../lib/experiencePreset2029.js";
import "../components/experience2029/royal2029.css";
import "../components/experience2029/personalArea2029.css";
import "./royalFoundationPreview2029.css";

// ROYAL FOUNDATION · live component library (ZURIEL 337, 17.12.2026). Preview only (compiled out of production by VITE_ROYAL_FOUNDATION_PREVIEW).
// EXTEND_EXISTING: this page owns nothing. Every example is the real shared component from its canonical owner, shown with the
// rule of when to use it, so an agent (or a future surface, including Posts) reads "which component, where, in which states" in one place
// before designing. A new component is added here only after a live owner scan finds no existing one to extend.
const LIBRARY = [
  { id: "tile", name: "RoyalTile2029", owner: "src/components/experience2029/RoyalTile2029.jsx", use: "אריח פעולה או יעד: square (רשת), wide (שורה מלאה), compact (רשימות). כפתור או קישור אמיתי עם שם נגיש.",
    states: "רגיל · מושבת · מורחב (aria-expanded)", surfaces: "מסגרת, חלונית עוד, בית, חדרים" },
  { id: "row", name: "RoyalRow2029", owner: "src/components/experience2029/RoyalRow2029.jsx", use: "שורת יעד קטנה עם מדליון, כותרת ורמז. מצב סגור הוא סטטוס מתויג עם הסיבה האמיתית, לא כפתור מת.",
    states: "live · locked · building · unavailable", surfaces: "האזור האישי, עוד, רשימות כניסה" },
  { id: "buttons", name: "r29-btn · r29-btn-group", owner: "src/components/experience2029/royal2029.css", use: "ששת משפחות הכפתורים: ראשי, משני, שקט, אייקון, בלוק וקבוצה. 44px מינימום, תווית גלויה.",
    states: "רגיל · פעיל (aria-pressed) · מושבת · מיקוד", surfaces: "כל משטח" },
  { id: "badge", name: "r29-badge · r29-medal · r29-coin", owner: "src/components/experience2029/royal2029.css", use: "תגית מצב (חדש/עודכן/נעוץ), מדליון סמל וגלולת ערך. הערך הגימטרי תמיד לצד הביטוי.",
    states: "is-new · is-updated · is-pinned", surfaces: "שורות, כרטיסים, תוצאות" },
  { id: "heading", name: "RoyalHeading", owner: "src/components/number2029/RoyalMethods2029.jsx", use: "סמל רזיאל (ליבה סגולה) עם התווית הקנונית של המשטח. התווית אינה נקבעת כאן: כל משטח משתמש בשמו הקנוני.",
    states: "—", surfaces: "ניתוח AI בדף המספר ובמחשבון" },
  { id: "palace", name: "MyPalace2029", owner: "src/components/experience2029/MyPalace2029.jsx", use: "מרכז ההעדפות האישי: מלכות/מצפה ויום/קלף/לילה. כותב רק לבעלי ההעדפות הקיימים, בלי חישוב, ניווט או פנייה למודל.",
    states: "aria-pressed לכל בחירה", surfaces: "חלונית עוד" },
];

export default function RoyalFoundationPreview2029Page() {
  const experience = useExperienceMode();
  useEffect(() => { applySeo({ title: "Royal Foundation · ספריית רכיבים", description: "ספריית הרכיבים החיה של האתר (תצוגה לבדיקה)", path: "/2029/royal-foundation", noindex: true }); }, []);
  return <Sod2029Shell title="Royal Foundation" surface="world" introVariant="compact" status="תצוגה לבדיקה" wide>
    <div className="rfp29 r29" dir="rtl" data-r29-kind="site">
      <section className="rfp29-intro">
        <h2>ספריית הרכיבים הקנונית</h2>
        <p>כל דוגמה כאן היא הרכיב האמיתי מבעליו. לפני עיצוב משטח חדש: מצאו כאן רכיב קיים, השתמשו בו או הרחיבו אותו כווריאציה משותפת. אל תשכפלו.</p>
        <p className="rfp29-mode" role="status">חוויה פעילה: <b>{experience === "observatory" ? "מצפה" : "מלכות"}</b> · אפשר להחליף ב"הארמון שלי" למטה ולראות את כל הרכיבים משתנים יחד.</p>
      </section>
      <section aria-labelledby="rfp29-live"><h3 id="rfp29-live">דוגמאות חיות</h3>
        <div className="rfp29-live">
          <div className="rfp29-sample"><RoyalTile2029 variant="square" icon="calculator" title="מחשבון" hint="מספר, ביטוי ושיטות" testId="rfp-square" /><RoyalTile2029 variant="wide" icon="number" title="דף המספר" hint="עומק לכל מספר" action="פתח" testId="rfp-wide" /><RoyalTile2029 variant="compact" icon="search" title="חיפוש" testId="rfp-compact" /></div>
          <div className="rfp29-sample"><RoyalRow2029 icon="number" title="גימטריה" hint="מספר, ביטוי ושיטות חישוב" /><RoyalRow2029 icon="heichal" title="היכל" hint="מעבדת הגימטריה המלכותית" state="building" reason="בבנייה" /><RoyalRow2029 icon="world" title="העולם" hint="רמזים חזקים ועוד" state="locked" reason="נעול כרגע" /></div>
          <div className="rfp29-sample is-buttons"><div className="r29-btn-group"><button type="button" className="r29-btn is-primary">פעולה ראשית</button><button type="button" className="r29-btn">משנית</button><button type="button" className="r29-btn is-quiet">שקטה</button></div>
            <span className="r29-badge is-new">חדש</span><span className="r29-badge is-updated">עודכן</span><RoyalHeading label="ניתוח AI · דוגמה" /></div>
        </div>
      </section>
      <section aria-labelledby="rfp29-rules"><h3 id="rfp29-rules">מי הבעלים, מתי משתמשים, באילו מצבים</h3>
        <div className="rfp29-table" role="table" aria-label="רישום הרכיבים">
          {LIBRARY.map((item) => <article key={item.id} className="rfp29-row" role="row" data-library-item={item.id}>
            <h4>{item.name}</h4><p>{item.use}</p><dl><dt>בעלים</dt><dd dir="ltr">{item.owner}</dd><dt>מצבים</dt><dd>{item.states}</dd><dt>משטחים</dt><dd>{item.surfaces}</dd></dl>
          </article>)}
        </div>
      </section>
      <section aria-labelledby="rfp29-palace"><h3 id="rfp29-palace">הארמון שלי · בקרות החוויה</h3><MyPalace2029 /></section>
      <p className="rfp29-note">תצוגה לבדיקה בלבד: לא מאונדקסת, אינה משנה דבר באתר החי ואינה שער פתיחה.</p>
    </div>
  </Sod2029Shell>;
}
