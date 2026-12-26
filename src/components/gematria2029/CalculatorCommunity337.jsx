import React from "react";
import { Link } from "react-router-dom";

// ZURIEL 26.12.2026: one thin line of the community's life above the full calculator. The figures come from the site's
// own reader of approved public messages (community_rhythm_v1: whole days, up to yesterday); here they are only added up.
const DAYS = 30;
const addDays = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

function weekOf(rhythm) {
  if (rhythm?.version !== 1 || !rhythm.through) return null;
  // a day's list has one entry for every share that opened a conversation; replies are not counted as shares
  const bars = Array.from({ length: DAYS }, (_, i) => String(rhythm.threads?.[addDays(rhythm.through, i - DAYS + 1)] ?? "").split(",").filter(Boolean).length);
  const week = bars.slice(-7).reduce((sum, n) => sum + n, 0);
  return week ? { week, bars, top: Math.max(...bars) } : null;
}

export default function CalculatorCommunity337() {
  const [facts, setFacts] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    const load = () => import("../../lib/research/researchMetrics2029.js").then(reader => {
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
      return reader.readCommunityRhythm(addDays(today, -(DAYS + 1)));
    }).then(data => alive && setFacts(weekOf(data)), () => {});
    const idle = window.requestIdleCallback ? window.requestIdleCallback(load, { timeout: 2500 }) : window.setTimeout(load, 800);
    return () => { alive = false; (window.cancelIdleCallback || window.clearTimeout)(idle); };
  }, []);
  // The line keeps its height from the first frame, so nothing under it moves when the figure arrives.
  const count = facts && (facts.week === 1 ? "שיתוף אחד" : facts.week.toLocaleString("he-IL") + " שיתופים");
  return <p className="community337">
    {facts && <Link to="/community" aria-label={`קהילת תורת הרמז: ${count} בשבוע האחרון`}>
      <svg viewBox={`0 0 ${DAYS * 3} 20`} aria-hidden="true">{facts.bars.map((n, i) => <rect key={i} x={(DAYS - 1 - i) * 3} y={20 - Math.max(1.5, 20 * n / facts.top)} width="2" height={Math.max(1.5, 20 * n / facts.top)} rx="1" opacity={i >= DAYS - 7 ? 1 : .45}/>)}</svg>
      <span><strong>{facts.week.toLocaleString("he-IL")}</strong><i> {facts.week === 1 ? "שיתוף" : "שיתופים"}</i> בקהילה<i> השבוע</i> ←</span>
    </Link>}
  </p>;
}
