// 337 · ציר ההתגלות, התיעודים האחרונים לפי יום: אותם תיעודים של הזרם, כל אחד פעם אחת, ביום שבו קרה.
// כשהיום לא נרשם התיעוד עומד ביום שבו נוסף, וזה נאמר. הסדר והתאריך הכפול באים מציר הזמן המשותף (timeline2029.js).
import React from "react";
import { Link } from "react-router-dom";
import { buildPublicTimeline, formatBilingualDate } from "../../lib/research/timeline2029.js";
import { revelationDays2029 } from "../../lib/research/revelationDays2029.js";
import { NumberLink2029 } from "./ResearchNumbers2029.jsx";
import "./revelationDays2029.css";

const ROLE = { occurred: "קרה", recorded: "התאריך שנרשם על התיעוד", admitted: "היום שבו נוסף. תאריך האירוע לא נרשם" };
const Day = ({ iso }) => { const both = formatBilingualDate(iso); return both ? <>{both.hebrew} <bdi>{both.gregorian}</bdi></> : null; };
export default function RevelationDays2029({ docs }) {
  const more = new Map(revelationDays2029(docs).map((one) => [one.id, one])), rows = buildPublicTimeline([...more.values()]);
  return <ol className="rv29-days" aria-label="התיעודים האחרונים, מהחדש לישן">{rows.map((row) => { const one = more.get(row.id);
    return <li key={row.id} data-temporal-role={one.temporalRole || undefined}>
      {row.dates ? <time dateTime={one.date}>{row.dates.hebrew} <bdi>{row.dates.gregorian}</bdi></time> : <span className="rv29-nodate">תאריך לא ידוע</span>}
      <Link to={one.href}>{row.label}</Link>
      <small>{ROLE[one.temporalRole]}{one.added && <>. נוסף <Day iso={one.added} /></>}</small>
      {one.numbers.map((n) => <NumberLink2029 key={n} value={n} />)}</li>; })}</ol>;
}
