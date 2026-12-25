// Royal Community tour v2 — the information sheet, on request (337, 24.12.2026). PREVIEW ONLY.
// Everything the face no longer says lives here: what the material is, when it was photographed, how to read the figures, what the three ways to place
// the statistics mean. The reader and measurement notes are the manager's.
import React from "react";
import { Sheet } from "./RoyalTourRhythm2029.jsx";
import { tourPhoto, STAT_MODES, ALTERNATIVES } from "../../lib/community/communityRoyalTour2029.js";

const DAY = new Intl.DateTimeFormat("he-IL", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const frozen = DAY.format(new Date(tourPhoto.frozenOn + "T12:00:00Z"));

export default function InfoSheet({ onClose, manager }) {
  return <Sheet title="מידע על התצוגה" onClose={onClose}>
    <section><h3>החומר</h3>
      <p>שורות ציבוריות אמיתיות, שצולמו ב־{frozen}. זה מדגם של הפריטים האחרונים מכל מקור, ולא כל הארכיון. הוא אינו מתעדכן מעצמו.</p>
      </section>
    <section><h3>הציורים</h3>
      <p>שעון השבוע, לוח ארבע השנים וספירלת השיחות הם ציורי ספריית הסטטיסטיקה, על תגובות ציבוריות מאושרות. הם קפואים ל־23 בדצמבר 2026. יום ריק הוא יום בלי תגובה מאושרת. בין סוף ספטמבר לסוף אוקטובר 2026 כמעט אין תגובות: זו תקופת המעבר מ־OpenWeb לקהילת האתר.</p>
      <p>מספרי הספרייה קפואים לאותו צילום. מדדי הממצאים עצמם יופיעו כשהקורא של חבילה 20א יופעל, ועד אז הם אינם מוצגים.</p></section>
    <section><h3>שלוש דרכים להציב את הסטטיסטיקה</h3>
      <ul>{STAT_MODES.map(m => <li key={m.id}><b>{m.label}</b> {m.about}</li>)}</ul></section>
    <section><h3>שלוש חלופות לקהילה</h3>
      <ul>{ALTERNATIVES.map(a => <li key={a.id}><b>{a.label}</b> {a.ask}</li>)}</ul></section>
    {manager && <section className="rt-admin-block"><h3>למנהל</h3>
      <p>{tourPhoto.mode}.</p>
      <p>מקורות ופערים מול הקוראים הקנוניים: בשולחן המנהל בתחתית העמוד.</p></section>}
  </Sheet>;
}
