// Royal Community tour v2 — the manager's desk (337, 24.12.2026). PREVIEW ONLY, and drawn ONLY for the manager view: the visitor's page contains none
// of it. It answers one question: what the "now" window shows today, which reader serves it, and what the community's own readers still lack.
// It names the existing readers; it proposes no competing one, opens no private row, writes nothing.
import React from "react";
import { NOW_SOURCE_MAP, SOURCES, queueCount, tourPhoto } from "../../lib/community/communityRoyalTour2029.js";

export default function AdminDesk() {
  const have = tourPhoto.counts;
  return <section className="rt-desk" aria-labelledby="rt-desk-h">
    <h2 id="rt-desk-h">שולחן המלך · מיפוי עכשיו</h2>
    <p className="rt-fine">למנהל בלבד. מה שנקרא היום בחלונית עכשיו, ומה מזה קיים בקוראי הקהילה. הצילום מחזיק מדגם של השורות האחרונות מכל מקור.</p>
    <div className="rt-table" role="table" aria-label="מקורות חלונית עכשיו">
      <div role="row" className="rt-tr is-head"><span role="columnheader">מקור</span><span role="columnheader">קורא בעכשיו</span><span role="columnheader">קורא בקהילה</span><span role="columnheader">פער</span></div>
      {NOW_SOURCE_MAP.map(r => <div role="row" className="rt-tr" key={r.id}>
        <b role="cell">{SOURCES[r.id]?.label || r.id}{have[r.id] ? <small> · {have[r.id]} בצילום</small> : null}</b>
        <span role="cell">{r.now}</span><span role="cell">{r.community}</span><em role="cell">{r.gap}</em></div>)}
    </div>
    <ul className="rt-desk-notes">
      <li><b>תור הקליטה המוגן:</b> {queueCount()} ביטויים של יצחק שחר קנדרו (573 ו־1237). הטקסט שלהם אינו מוצג כאן, רק הספירה.</li>
      <li><b>הכלל:</b> חלונית עכשיו לא נוגעת עד הקבלה. הרענון אחריה יעבור רק דרך הקוראים הקיימים, עם בדיקת הרשאה, זהות, תאריך, קרדיט ומקור; בלי עותק תוכן ובלי עקיפת הקפאה.</li>
      <li><b>הקורא הרחב לקבוצות</b> (community_group_source_arrivals_v1) עדיין הצעה בלבד. מגבלת ארבעת הכותבים ב־world_group_source_arrivals_v2 היא הסיבה שהגילוי היומי כקבוצה אינו מופיע.</li>
      <li><b>הודעה 808af881:</b> אושרה לפרסום ולטיקר ואין להפוך את מצבה ל־live, כי הקורא הנוכחי של עכשיו קורא את הערוץ הזה ישירות. התמונה שלה עוד אינה מדיה ציבורית.</li>
    </ul>
  </section>;
}
