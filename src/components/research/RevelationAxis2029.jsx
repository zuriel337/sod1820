// 337 · ציר ההתגלות: תצוגה פנימית של "העת הזאת", ולא חדר נוסף. אותם תיעודים של הזרם, כל אחד פעם אחת, ביום שבו קרה.
// כשהיום לא נרשם התיעוד עומד ביום שבו נוסף, וזה נאמר. הסדר, התאריך הכפול והתפקידים באים מציר הזמן המשותף (timeline2029.js).
import React from "react";
import { Link } from "react-router-dom";
import { buildPublicTimeline, formatBilingualDate } from "../../lib/research/timeline2029.js";
import { revelationAxis2029 } from "../../lib/research/insight2029.js";
import { NumberLink2029 } from "./ResearchNumbers2029.jsx";
import "./insight2029.css";

const ROLE = { occurred: "קרה", recorded: "התאריך שנרשם על התיעוד", admitted: "היום שבו נוסף. תאריך האירוע לא נרשם" };
const Day = ({ iso }) => { const both = formatBilingualDate(iso); return both ? <>{both.hebrew} <bdi>{both.gregorian}</bdi></> : null; };
export default function RevelationAxis2029({ docs, here = null }) {
  const more = new Map(revelationAxis2029(docs).map((one) => [one.id, one])), rows = buildPublicTimeline([...more.values()]);
  return <ol className="in29-axis" aria-label="ציר ההתגלות, מהחדש לישן">{rows.map((row) => { const one = more.get(row.id);
    return <li key={row.id} data-here={row.id === here || undefined} data-temporal-role={one.temporalRole || undefined}>
      {row.dates ? <time dateTime={one.date}>{row.dates.hebrew} <bdi>{row.dates.gregorian}</bdi></time> : <span className="in29-nodate">תאריך לא ידוע</span>}
      {one.href ? <Link to={one.href}>{row.label}</Link> : <span className="in29-axis-words">{row.label}</span>}{one.credit && <span className="in29-by">{one.credit}</span>}
      <small>{ROLE[one.temporalRole]}{one.discovered && <>. נמצא <Day iso={one.discovered} /></>}{one.added && <>. נוסף <Day iso={one.added} /></>}</small>
      {one.numbers.map((n) => <NumberLink2029 key={n} value={n} />)}</li>; })}</ol>;
}
