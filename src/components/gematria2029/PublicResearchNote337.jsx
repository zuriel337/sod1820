// What a public search means, said before the search (337, 26.12.2026), with the one existing private-research switch of the site (privacy.js, this browser tab only). No second mechanism.
import React, { useEffect, useState } from "react";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { isAnon, onAnonChange, setAnon } from "../../lib/privacy.js";
import "../gauges2029/searchWall337.css";
export default function PublicResearchNote337() {
  const [on, setOn] = useState(isAnon);
  useEffect(() => onAnonChange(setOn), []);
  return <div className="pr337" data-on={on || undefined}>
    <button type="button" className="pr337-switch" role="switch" aria-checked={on} aria-label="מחקר פרטי" onClick={() => setAnon(!on)}>
      <NavigationIcon2029 name={on ? "privacy" : "community"} size={18} />
      <span><b>{on ? "מחקר פרטי" : "מחקר ציבורי"}</b><small>{on ? "החיפוש לא יופיע בקיר ולא ייכנס לשום מדד לפי תוכנו" : "החיפוש יופיע בקיר החיפושים, בלי שם. אפשר לעבור לפרטי"}</small></span><i aria-hidden="true" />
    </button>
    <details><summary>מה בדיוק רואים בקיר?</summary><p>את סוג החיפוש, את הערך, ואת המילים רק כשהביטוי כבר מוכר באתר או כתוב בתנ״ך. שם, טלפון, כתובת ומשפט אישי אינם מוצגים. מסע החיים לעולם אינו עולה לקיר.</p></details>
  </div>;
}
