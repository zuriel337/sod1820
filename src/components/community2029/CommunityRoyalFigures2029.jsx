// Three figures from the Royal Statistics library, set beside the community's findings (ZURIEL 24.12.2026): the week clock (pulse-week),
// the four-year board (people-nights) and the conversation spiral (people-spiral). They accompany the findings; they are not a dashboard.
// REAL public aggregates, frozen by the library on 23.12.2026 (no names, no text, no admin data) — never live, and said so on screen.
// Drawing only: geometry comes from communityGateway2029.js, colour from the royal roles, motion is a finite entrance.
import React, { useMemo } from "react";
import { weekClockView, fourYearBoardView, spiralView, SPIRAL_TIERS } from "../../lib/community/communityGateway2029.js";
import lab from "../../lib/community/communityLabSnapshot2029.json";
import "./communityGateway2029.css";

const nf = n => n.toLocaleString("he-IL");
const DMY = new Intl.DateTimeFormat("he-IL", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const dmy = key => DMY.format(new Date(key + "T12:00:00Z"));
const MONTHS = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];

function Caption({ name, line, limit, quiet }) {
  return <figcaption><b>{name}</b><span>{line}</span>{limit && !quiet && <small>{limit}</small>}</figcaption>;
}

export function WeekClock({ quiet = false }) {
  const v = useMemo(() => weekClockView(lab), []);
  return <figure className="cr-fig cr-clock" data-representation="pulse-week">
    <svg viewBox="-54 -54 108 108" role="img" aria-label={`שעון השבוע: ${nf(v.total)} תגובות ציבוריות מאושרות לפי יום ושעה. העמוס ביותר: ${v.busiest.label}`}>
      <circle className="cr-clock-halo" r="52" />
      {v.cells.map(c => <path key={c.day + "-" + c.hour} d={c.d} className="cr-clock-cell" style={{ "--l": c.level.toFixed(3) }} data-shabbat={c.day === 6 || undefined}><title>{`יום ${v.dayLabels[c.day].name}, ${String(c.hour).padStart(2, "0")}:00 · ${nf(c.value)} תגובות`}</title></path>)}
      {v.labels.map(l => <text key={l.hour} x={l.at[0]} y={l.at[1]} className="cr-fig-tick" textAnchor="middle" dominantBaseline="middle">{l.hour}</text>)}
      {v.dayLabels.map(l => <text key={l.day} x={l.at[0]} y={l.at[1]} className={"cr-fig-day" + (l.day === 6 ? " is-shabbat" : "")} textAnchor="middle" dominantBaseline="middle">{l.name}</text>)}
    </svg>
    <Caption quiet={quiet} name="שעון השבוע" line={`הדיון נדלק ב${v.busiest.label.replace("יום ", "")}, ושותק כמעט לגמרי בשבת: ${nf(v.shabbat)} תגובות בארבע שנים בין יום שישי בשבע בערב לשבת בחמש אחר הצהריים.`} limit={`${nf(v.total)} תגובות ציבוריות מאושרות, ינואר 2023 עד ${dmy(lab.provenance.frozenAt)}, שעון ישראל.`} />
  </figure>;
}

export function FourYearBoard({ quiet = false, marks = null }) {
  const v = useMemo(() => fourYearBoardView(lab), []);
  const W = 54, H = 8;
  return <figure className="cr-fig cr-board" data-representation="people-nights">
    <div className="cr-board-years" role="img" aria-label={`לוח ארבע השנים: תגובות ציבוריות לפי יום, ${v.years[v.years.length - 1]} עד ${v.years[0]}. היום העמוס ביותר: ${dmy(v.peak.date)}, ${v.peak.value} תגובות`}>
      {v.rows.map(r => <div key={r.year} className="cr-board-year">
        <b className="cr-board-label">{r.year}</b>
        <div className="cr-board-months" aria-hidden="true">{[0, 3, 6, 9].map(m => <span key={m} style={{ insetInlineStart: `${(Math.floor((Date.UTC(r.year, m, 1) - Date.UTC(r.year, 0, 1)) / 86400000 / 7) / W) * 100}%` }}>{MONTHS[m]}</span>)}</div>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          {r.dots.map(d => <circle key={d.date} cx={W - d.week - 0.5} cy={0.5 + d.weekday} r={d.r} className="cr-board-dot" style={{ "--l": d.level.toFixed(3) }} data-peak={d.date === v.peak.date || undefined}>{d.value ? <title>{`${dmy(d.date)} · ${nf(d.value)} תגובות`}</title> : null}</circle>)}
          {marks && r.dots.filter(d => marks.has(d.date)).map(d => <circle key={"m" + d.date} className="cr-board-mark" cx={W - d.week - 0.5} cy={0.5 + d.weekday} r={Math.max(d.r, 0.34) + 0.32} />)}
        </svg>
      </div>)}
    </div>
    <Caption quiet={quiet} name="לוח ארבע השנים" line={`כל נקודה היא יום. היום הסוער ביותר: ${dmy(v.peak.date)}, עם ${nf(v.peak.value)} תגובות.`} limit="יום ריק הוא יום בלי תגובה מאושרת. בין סוף ספטמבר לסוף אוקטובר 2026 כמעט אין תגובות: תקופת המעבר מ־OpenWeb לקהילת האתר." />
  </figure>;
}

export function ConversationSpiral({ quiet = false }) {
  const v = useMemo(() => spiralView(lab), []);
  return <figure className="cr-fig cr-spiral" data-representation="people-spiral">
    <svg viewBox={`0 0 ${v.size} ${v.size}`} role="img" aria-label={`ספירלת השיחות: ${nf(v.threads)} שיחות ציבוריות, ${nf(v.busy)} מהן עם עשר תשובות או יותר`}>
      <circle className="cr-spiral-halo" cx={v.c} cy={v.c} r={v.R} />
      {v.years.map(y => <g key={y.year}><circle className="cr-spiral-ring" cx={v.c} cy={v.c} r={y.r} /><text className="cr-fig-year" x={v.c} y={v.c - y.r - 0.8} textAnchor="middle">{y.year}</text></g>)}
      {v.paths.map(p => <path key={p.tier} d={p.d} className="cr-spiral-dot" data-tier={p.tier} />)}
    </svg>
    <Caption quiet={quiet} name="ספירלת השיחות" line={`${nf(v.threads)} שיחות נפתחו, ו־${nf(v.busy)} מהן קיבלו עשר תשובות או יותר.`} limit={`נקודה היא שיחה ציבורית אחת, וגודלה הוא מספר התשובות; אין שמות. סיבוב שלם הוא שנה. המרכז הוא ינואר 2023, והקצה החיצוני הוא ${dmy(v.frozenAt)}.`} />
  </figure>;
}

export default function CommunityRoyalFigures2029({ quiet = false }) {
  return <section className="cr-figures" aria-label="הקהילה בשעות ובשנים" data-frozen={lab.provenance.frozenAt}>
    <header className="cr-figures-head">
      <h2>הקהילה בשעות, בימים ובשנים</h2>
      {!quiet && <p>נתוני אמת ציבוריים וקפואים מספריית הסטטיסטיקה, נכון ל־{dmy(lab.provenance.frozenAt)}. אינם חיים, ואינם ממצאים: הם מלווים אותם.</p>}
    </header>
    <div className="cr-figures-field">
      <ConversationSpiral quiet={quiet} />
      <WeekClock quiet={quiet} />
      <FourYearBoard quiet={quiet} />
    </div>
    {!quiet && <p className="cr-figures-note">{lab.provenance.limit}</p>}
  </section>;
}
export { SPIRAL_TIERS };
