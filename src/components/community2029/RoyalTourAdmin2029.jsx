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
    <h3 className="rt-desk-sub">המלצת חיבור (בלי קורא מתחרה)</h3>
    <ol className="rt-desk-notes">
      <li><b>1 · קבוצות, כולל הגילוי היומי:</b> לאשר את ההצעה community_group_source_arrivals_v1 (קובץ 20261219000000 בתיקיית ההצעות של המסד, החלטות 6d29b53a, 295ba439, 7a384e3a). הקהילה כבר קוראת אותה קודם ונופלת ל־v2 (communityGroupStream2029.groupsPage), ולכן אין שינוי קוד. היא מוסיפה הודעות מוכחות מקבוצות המקור torat-haremez, gilui-yomi ו־ki-la-hamelucha-gematria, טקסט בלבד, ומשאירה את world_group_source_arrivals_v2 ואת עכשיו כמות שהם. נדרש אישור מפורש של ZURIEL להחלת ה־SQL.</li>
      <li><b>2 · ערוצים, זרם המציאות, פוסטים, צפנים והתכנסויות:</b> להרחיב את הקורא הקיים fetchSystemFeedPublicSources2029 (וה־fetchWorldDiscoveryStream) בייצוא של הפריטים המנורמלים שכבר בונה חלונית עכשיו, ולצרוך אותם בקהילה דרך המתאם הקיים. אותם מסננים, אותו סינון הרשאות (publicNowSourceHref, publicNowMediaHref) ואותו מפתח sourceRef לביטול כפילויות. אין קריאה חדשה למסד, אין עותק תוכן ואין מטמון מקביל.</li>
      <li><b>3 · רשימת ההתחלה לקבלה:</b> שני הצעדים אינם תלויים זה בזה ואינם תלויים בחבילה 20א. מגבלת ארבעת הכותבים נשארת בעולם בכוונה; הקהילה מרחיבה רק את שלה.</li>
      <li><b>מה נשאר פתוח:</b> ערוץ gilui-yomi עצמו ללא שורות ציבוריות חדשות מאז 21.11, ולכן ההמשך שלו בקהילה הוא בקבוצה (צעד 1), לא בערוץ. מדיה של כותבים נוספים עדיין דורשת עותק ציבורי נפרד.</li>
    </ol>
    <h3 className="rt-desk-sub">הפרדת מקורות בקהילה</h3>
    <ul className="rt-desk-notes">
      <li><b>פרסומי האתר</b> (פוסטים, אור הגאולה, עדכוני האתר, סוד החשמל, זרם המציאות) אינם תרומות קהילה ואינם נכנסים לזרם הקהילה. הם מופיעים בחלונית עכשיו ובחזית הבית, מסומנים. בלחצן "פרסומי האתר בזרם" אפשר להשוות.</li>
      <li><b>תרומות</b> (קבוצות, מכתבים, חוקרים, צפנים) הן החומר של הקהילה, לפי זהות המקור. <b>מקום בעץ</b> (התכנסות) מסומן בנפרד, ואינו ממצא בפני עצמו.</li>
      <li><b>פער הרמזים:</b> community_tree_hints ריק היום (0 שורות). הוא מתמלא רק כשמנהל מסמן הודעה ידנית, והוא קושר רק תרומות מסוג openweb או community_2029. הממצאים המאושרים יושבים ב־research_objects (6,907 אושרו, 981 קנוניים; 967 מהם כבר מקושרים לעץ) ובעיקר מקורם בערוצים. אין קשר בין שני המאגרים.</li>
    </ul>
    <ul className="rt-desk-notes">
      <li><b>תור הקליטה המוגן:</b> {queueCount()} ביטויים של יצחק שחר קנדרו (573 ו־1237). הטקסט שלהם אינו מוצג כאן, רק הספירה.</li>
      <li><b>הכלל:</b> חלונית עכשיו לא נוגעת עד הקבלה. הרענון אחריה יעבור רק דרך הקוראים הקיימים, עם בדיקת הרשאה, זהות, תאריך, קרדיט ומקור; בלי עותק תוכן ובלי עקיפת הקפאה.</li>
      <li><b>הקורא הרחב לקבוצות</b> (community_group_source_arrivals_v1) עדיין הצעה בלבד. מגבלת ארבעת הכותבים ב־world_group_source_arrivals_v2 היא הסיבה שהגילוי היומי כקבוצה אינו מופיע.</li>
      <li><b>הודעה 808af881:</b> אושרה לפרסום ולטיקר ואין להפוך את מצבה ל־live, כי הקורא הנוכחי של עכשיו קורא את הערוץ הזה ישירות. התמונה שלה עוד אינה מדיה ציבורית.</li>
    </ul>
  </section>;
}
