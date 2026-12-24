// 337 · שנים אחרות: שורה אחת לכל האתר. בתצוגה המרכזית עומדות גימטריות בלי שנה וגימטריות של העת הזאת, וכאן פותחים כל שנה אחרת לפי בחירה.
// השיוך לשנה מגיע מ־gematriaTime2029.js. הרכיב רק מציג את השנים ומדווח מה נבחר.
import React from "react";
import "./gematriaYears2029.css";

/** הסימן שליד ביטוי תלוי שנה: שם השנה, ובמילים לקורא מסך מה היא */
export function YearMark2029({ time }) {
  if (!time || time.kind === "timeless") return null;
  return <span className="gy29-mark" data-kind={time.kind} title={time.source || undefined}>{time.kind === "now" ? `העת הזאת, ${time.label}` : `${time.ahead ? "שנה עתידית" : "שנת"} ${time.label}`}</span>;
}

export default function GematriaYears2029({ years = [], year = null, onYear, name = "גימטריות משנים אחרות" }) {
  if (!years.length) return null;
  return (
    <div className="gy29" role="group" aria-label={name}>
      <span>{name}</span>
      {years.map((one) => <button key={one.key} type="button" data-gem-year={one.key} aria-pressed={one.key === year} aria-label={`${one.label}, ${one.items.length === 1 ? "גימטריה אחת" : `${one.items.length} גימטריות`}${one.ahead ? ", שנה עתידית" : ""}`}
        onClick={() => onYear(one.key === year ? null : one.key)}>{one.label}<small>{one.items.length}</small></button>)}
    </div>
  );
}
