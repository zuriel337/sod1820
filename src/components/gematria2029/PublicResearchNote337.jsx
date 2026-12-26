// What a public search means, said before the search (337, 26.12.2026), with the one existing private-research switch of the site (privacy.js, this browser tab only). No second mechanism.
import React, { useEffect, useState } from "react";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { holdNotice } from "../../lib/publicNotice337.js";
import { isAnon, onAnonChange, setAnon } from "../../lib/privacy.js";
import "../gauges2029/searchWall337.css";
export default function PublicResearchNote337() {
  const [on, setOn] = useState(isAnon);
  useEffect(() => onAnonChange(setOn), []);
  useEffect(() => holdNotice(), []);
  return <div className="pr337" data-on={on || undefined}>
    <button type="button" className="pr337-switch" role="switch" aria-checked={on} aria-label="מחקר פרטי" onClick={() => setAnon(!on)}>
      <NavigationIcon2029 name={on ? "privacy" : "community"} size={18} />
      <span><b>{on ? "מחקר פרטי" : "מחקר ציבורי"}</b><small>{on ? "לא יופיע בקיר החיפושים" : "יופיע בקיר החיפושים, בלי שם"}</small></span><i aria-hidden="true" />
    </button>
    <details><summary>מה רואים?</summary><p>פסוק מזוהה וביטוי שכבר פורסם באתר מוצגים במלואם. כל דבר אחר מוצג כ״חישוב חדש״, עם הערך בלבד. בלי שם, בלי שעה מדויקת, ולא יותר מ־24 שעות. מסע החיים לעולם אינו עולה לקיר. במחקר פרטי נספרת רק הפעולה, בלי הביטוי, המספר או הצופן.</p></details>
  </div>;
}
