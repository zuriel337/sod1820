import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { readAdaptivePulse, readRecentNumbersPulse, readResearchPulse, pulseCount, pulseUsable, pulseLevels2029, recentNumbers2029 } from "../../lib/researchPulse2029.js";
import { behaviourTrends } from "../../lib/weeklyTrend2029.js";
import "./sectionPulse2029.css";

// Per-section strip (ZURIEL 21.11.2026): each section shows only its own real numbers from the one public
// reader, in the adaptive window, and links to /stats. Without data it is a quiet link, never an empty box.
// The public pulse masks what is not a list: `computed` is a total only ({ mask, events }, never a list of values; researchPulse2029.js
// and /stats read it that way). A section strip reads a list only when the server sent a list: any other shape is "no list", never an
// error, so one changed field of a statistics line can never take a whole page down (incident 8.12.2026, /number/*).
const listOf = value => Array.isArray(value) ? value : [];
function numberItems(d, value) {
  const items = [];
  const self = value ? listOf(d.numbers).find(x => x.n === Number(value)) : null;
  if (self) items.push({ key: "self", b: pulseCount(self.events), s: `פתיחות של ${Number(value).toLocaleString("he-IL")}` });
  const computed = value ? listOf(d.computed).find(x => x.n === Number(value)) : null;
  if (computed) items.push({ key: "computed", b: pulseCount(computed.events), s: "חישובים של הערך" });
  const ever = value ? listOf(d.history?.top_values).find(x => x.n === Number(value)) : null;
  // One reading (ZURIEL 29.11.2026): never "the old site" / "the new site"; the server says whether the list already joins both measurements.
  if (ever) items.push({ key: "ever", b: pulseCount(ever.count), s: d.history?.combined ? "חישובים של הערך מאז תחילת המדידה" : "חישובים של הערך מיוני 2026" });
  // Crawler counts appear only on /stats (ZURIEL 21.11.2026): never in section lines or Now.
  // The other numbers opened most recently, newest first, with a level (never a count: ZURIEL 29.11.2026).
  const others = recentNumbers2029(listOf(d.numbers)).filter(x => x.n !== Number(value)).slice(0, 4), levels = pulseLevels2029(others);
  for (const x of others) items.push({ key: "n" + x.n, b: x.n.toLocaleString("he-IL"), s: `נפתח לאחרונה · ${levels.get(x)[1]}`, to: "/number/" + x.n });
  return items;
}
function elsItems(d) {
  const items = [];
  const searches = d.totals?.human?.els_searches;
  if (pulseCount(searches)) items.push({ key: "s", b: pulseCount(searches), s: "חיפושים בצופן" });
  if (pulseCount(d.publications?.public_ciphers)) items.push({ key: "c", b: pulseCount(d.publications.public_ciphers), s: "צפנים שפורסמו", to: "/codes" });
  if (pulseCount(d.added?.codes)) items.push({ key: "a", b: pulseCount(d.added.codes), s: "צפנים חדשים" });
  const view = listOf(d.sections).find(x => x.section === "els");
  if (view) items.push({ key: "v", b: pulseCount(view.views), s: "צפיות במדור" });
  return items;
}
// Calculators (ZURIEL 21.11.2026: above the calculator row): values calculated now, values the old site calculated
// most (values only, never typed text, from 30 calculations), and the calculator's activity count.
function calculatorItems(d) {
  const items = [];
  // Computations, not every calculator action (ZURIEL 24.12.2026): the number a reader can understand, with its window.
  const computes = d.totals?.human?.computes;
  const span = d.hours === 168 ? " השבוע" : d.hours === 720 ? " ב־30 יום" : "";
  if (pulseCount(computes)) items.push({ key: "a", b: pulseCount(computes), s: "חישובים" + span });
  for (const x of listOf(d.computed).slice(0, 3)) items.push({ key: "c" + x.n, b: x.n.toLocaleString("he-IL"), s: `${pulseCount(x.events)} חישובים עכשיו`, to: "/number/" + x.n });
  const since = d.history?.combined ? "מאז תחילת המדידה" : "מיוני 2026";
  for (const x of listOf(d.history?.top_values).slice(0, 4)) items.push({ key: "h" + x.n, b: x.n.toLocaleString("he-IL"), s: `${pulseCount(x.count)} חישובים ${since}`, to: "/number/" + x.n });
  return items;
}
const BUILD = { number: numberItems, els: elsItems, calculator: calculatorItems };
// Exported for the acceptance test: the strip for one section from one public pulse answer.
export const sectionPulseItems2029 = (section, data, value = null) => (BUILD[section]?.(data, value) || []).filter(x => x.b);
// The number strip lists recently opened numbers, so it reads the 30-day list; the other strips keep the adaptive window.
const READ = { number: () => readRecentNumbersPulse() };
const readWeekly = () => readResearchPulse(168).then(data => pulseUsable(data) ? { data } : null);

function WeeklySectionPulse({ section, week }) {
  const link = useRef(null);
  const [month, setMonth] = useState(null);
  const cipher = section === "els";
  const human = week?.totals?.human;
  const count = pulseCount(cipher ? human?.els_searches : human?.computes);
  useEffect(() => {
    if (!count || month) return undefined;
    const element = link.current;
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    let active = true;
    const observer = new ResizeObserver(() => {
      if (getComputedStyle(element).getPropertyValue("--s29-week-comparison").trim() !== "1") return;
      observer.disconnect();
      readResearchPulse(720).then(data => {
        if (active && pulseUsable(data)) setMonth(data);
      }, () => {});
    });
    observer.observe(element);
    return () => { active = false; observer.disconnect(); };
  }, [count, month]);
  const trend = behaviourTrends(week, month, { requireMatchingTotals: true })
    .find(item => item.key === (cipher ? "els" : "compute"));
  const previous = pulseCount(trend?.earlier);
  const metric = cipher ? "חיפושים" : "חישובים";
  const description = `${metric} ב־7 הימים האחרונים`;
  const label = count ? `${count} ${description}` : "לנתוני הפעילות";
  const accessibleLabel = previous ? `${label}. ${previous} ממוצע שבועי קודם` : label;
  return <Link ref={link} className="sectionpulse29-week" to="/stats" aria-label={accessibleLabel} title={accessibleLabel}>
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 4v16h18M6 15l4-5 4 3 6-7" />
    </svg>
    {count ? <>
      <bdi>{count}</bdi>
      <span className="sectionpulse29-week-metric">{description}</span>
      {previous ? <span className="sectionpulse29-week-average">
        <bdi>{previous}</bdi> ממוצע שבועי קודם
      </span> : null}
    </> : null}
  </Link>;
}

export default function SectionPulse2029({ section, value = null, weekly = false, read = weekly ? readWeekly : READ[section] || readAdaptivePulse }) {
  const [r, setR] = useState(null);
  useEffect(() => { let live = true; read().then(x => live && setR(x), () => {}); return () => { live = false; }; }, [read]);
  if (weekly) return <WeeklySectionPulse section={section} week={r?.data} />;
  const items = r?.data ? sectionPulseItems2029(section, r.data, value) : [];
  return <aside className="sectionpulse29" dir="rtl" aria-label="נתוני המדור">
    {items.length ? <ul>{items.slice(0, 6).map(x => <li key={x.key}>{x.to ? <Link to={x.to}><b>{x.b}</b><small>{x.s}</small></Link> : <span><b>{x.b}</b><small>{x.s}</small></span>}</li>)}</ul> : null}
    <Link className="sectionpulse29-more" to="/stats">{items.length && r ? `כל הסטטיסטיקות · ${r.label}` : "סטטיסטיקה"}</Link>
  </aside>;
}
