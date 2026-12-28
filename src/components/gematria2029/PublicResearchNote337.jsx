// What a public search means, said before the search (337, 26.12.2026). It stands beside the one private-research switch of the site (CalculatorPrivate337.jsx, privacy.js) and adds no switch of its own.
import React, { useEffect, useState } from "react";
import { holdNotice } from "../../lib/publicNotice337.js";
import { isAnon, onAnonChange } from "../../lib/privacy.js";
import "../gauges2029/searchWall337.css";
export default function PublicResearchNote337() {
  const [on, setOn] = useState(isAnon);
  useEffect(() => onAnonChange(setOn), []);
  useEffect(() => holdNotice(), []);
  return <details className="pr337"><summary>{on ? "החיפוש לא יופיע בקיר החיפושים" : "החיפוש יופיע בקיר החיפושים, בלי שם"}</summary>
    <p>פסוק מזוהה וביטוי שכבר פורסם באתר מוצגים במלואם. כל דבר אחר מוצג כ״חישוב חדש״, עם הערך בלבד. בלי שם, בלי שעה מדויקת, ולא יותר מ־24 שעות. מסע החיים לעולם אינו עולה לקיר. במחקר פרטי נספרת רק הפעולה, בלי הביטוי, המספר או הצופן.</p></details>;
}
