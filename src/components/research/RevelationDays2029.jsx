// 337 · ציר ההתגלות, התיעודים האחרונים לפי יום: אותם תיעודים של הזרם, כל אחד פעם אחת, ביום שבו קרה.
// כשהיום לא נרשם התיעוד עומד ביום שבו נוסף, וזה נאמר. הסדר בא מציר הזמן המשותף (timeline2029.js), והתאריך המלא כמו בזרם.
import React from "react";
import { Link } from "react-router-dom";
import { buildPublicTimeline } from "../../lib/research/timeline2029.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { revelationDays2029 } from "../../lib/research/revelationDays2029.js";
import { DAY_NAMES_2029, momentWhen2029 } from "../../lib/research/realityMoments2029.js";
import { NumberLink2029 } from "./ResearchNumbers2029.jsx";
import "./revelationDays2029.css";

// אותם שמות של ימים כמו בזרם: יום האירוע, יום העדכון או הפרסום, ויום ההוספה לזרם אינם אותו יום
const dayName = (one, doc) => (one.temporalRole === "admitted" ? `${DAY_NAMES_2029.added}. ${DAY_NAMES_2029.unknown}` : one.temporalRole && doc ? momentWhen2029(doc).say : null);
const Day = ({ iso }) => { const both = formatFullContentCardDate(iso); return both ? <>{both.hebrew} <bdi>{both.gregorian}</bdi></> : null; };
export default function RevelationDays2029({ docs, here = null, label = "התיעודים האחרונים, מהחדש לישן" }) {
  const more = new Map(revelationDays2029(docs).map((one) => [one.id, one])), rows = buildPublicTimeline([...more.values()]), byId = new Map(docs.map((doc) => [doc.id, doc]));
  return <ol className="rv29-days" aria-label={label}>{rows.map((row) => { const one = more.get(row.id);
    return <li key={row.id} data-here={row.id === here || undefined} data-temporal-role={one.temporalRole || undefined}>
      {row.dates ? <time dateTime={one.date}><Day iso={one.date} /></time> : <span className="rv29-nodate">תאריך לא ידוע</span>}
      {one.href ? <Link to={one.href}>{row.label}</Link> : <span className="rv29-words">{row.label}</span>}{one.credit && <span className="rv29-by">{one.credit}</span>}
      <small>{dayName(one, byId.get(one.id))}{one.added && <>. {DAY_NAMES_2029.added} <Day iso={one.added} /></>}{one.discovered && <>. נמצא <Day iso={one.discovered} /></>}</small>
      {one.numbers.map((n) => <NumberLink2029 key={n} value={n} />)}</li>; })}</ol>;
}
