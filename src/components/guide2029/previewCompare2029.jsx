import React, { useState } from "react";

// PREVIEW ONLY (owner review): the historical «כאן מתחילים» next to the current one, and what to keep. Not part of the product.
const SHOTS = [
  { id: "legacy", name: "הדף הישן (Legacy, ‏f4a34fb1)", base: "compare/legacy" },
  { id: "current", name: "הדף הנוכחי באתר", base: "compare/current" },
];

const ROWS = [
  ["שלוש דלתות כוונה: ״חדש כאן״, ״יש לי מספר״, ״להעמיק״", "לשמר", "בדלת ״עם רזיאל״"],
  ["״איך זה עובד״ בכל תחנה", "לאחד", "בדף ״מה זה?״ של כל חדר"],
  ["הדגמת גימטריה חיה", "לשדרג", "אבני אותיות עם חוט אור אל הסכום"],
  ["סיפור מהשורש אל הלב", "לשמר", "סדר הדפים בספר החי"],
  ["סרטון הדגל", "לשמר", "בדף הראשון של הספר"],
  ["כלים, שבילי שפה, צפנים אחרונים, הרשמה", "לשמר", "נשארים מתחת לשער, כפי שהם היום"],
  ["מונים חיים (פוסטים, מילים, צפנים)", "להחלטה", "לא במסך הראשון"],
  ["עשרה כרטיסים ממוספרים עם תגיות ״חדש״", "לא להחזיר", "הוחלפו בשערים ובמפה"],
  ["קישורים לנתיבים שנסגרו (למשל /research, /journey)", "לא להחזיר", "רק יעדים פתוחים"],
  ["נתב חופשי בבינה מלאכותית בתשלום", "לא להחזיר", "ההדרכה פועלת בלי עלות"],
];

export default function PreviewCompare2029() {
  const [wide, setWide] = useState(false);
  return <section className="g29-compare" aria-labelledby="g29-compare-title">
    <h2 id="g29-compare-title">הדף הישן מול הנוכחי: מה לשמר</h2>
    <table>
      <thead><tr><th scope="col">מה היה</th><th scope="col">המלצה</th><th scope="col">איפה</th></tr></thead>
      <tbody>{ROWS.map(([what, verdict, where]) => <tr key={what}><th scope="row">{what}</th><td data-verdict={verdict}>{verdict}</td><td>{where}</td></tr>)}</tbody>
    </table>
    <div className="g29-row">
      <button type="button" className="r29-btn is-quiet" aria-pressed={!wide} onClick={() => setWide(false)}>צילום נייד</button>
      <button type="button" className="r29-btn is-quiet" aria-pressed={wide} onClick={() => setWide(true)}>צילום מחשב</button>
    </div>
    <div className="g29-shots" data-wide={wide}>
      {SHOTS.map(s => <figure key={s.id}>
        <figcaption>{s.name}</figcaption>
        <div className="g29-shot" tabIndex={0} aria-label={`צילום ${s.name}, אפשר לגלול`}>
          <img src={`${s.base}-${wide ? "1440" : "390"}.jpg`} alt={`צילום מלא של ${s.name}`} loading="lazy" />
        </div>
      </figure>)}
    </div>
  </section>;
}
