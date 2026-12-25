// 337 · תובנה שהיא מילים בלבד. המילים הן התמונה: שלמות, ממורכזות וכלשונן, בלי כותרת שנוספה ובלי קיצור. המספרים שנכתבו בהן נפתחים כמו בכל תיעוד.
import React from "react";
import { Link } from "react-router-dom";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { ResearchText2029 } from "./ResearchNumbers2029.jsx";
import "./insight2029.css";

/** parts = הנוסח עם סימון של מה שתוקן, למסך האישור בלבד. live=false כשהמילים יושבות בתוך קישור. */
export default function InsightLeaf2029({ text, parts = null, numbers = [], live = true, as: Tag = "div", ...rest }) {
  const Line = Tag === "span" ? "span" : "p";
  if (parts) {
    const lines = [[]];
    for (const part of parts) part.text.split("\n").forEach((piece, i) => { if (i) lines.push([]); if (piece) lines.at(-1).push({ ...part, text: piece }); });
    return <Tag className="in29-leaf" {...rest}>{lines.filter((line) => line.length).map((line, i) => <Line key={i}>{line.map((part, k) => (part.id ? <ins key={k} title={`במקור: ${part.was}`}>{part.text}</ins> : <React.Fragment key={k}>{part.text}</React.Fragment>))}</Line>)}</Tag>;
  }
  return <Tag className="in29-leaf" {...rest}>{String(text || "").split("\n").filter((line) => line.trim()).map((line, i) => <Line key={i}><ResearchText2029 text={line} numbers={numbers} live={live} /></Line>)}</Tag>;
}
/** תיעוד של מילים בזרם: שלם, ולא כתמונה עם כיתוב. המספרים נפתחים, הקרדיט של מי שכתב נשאר לידו, ויום שלא נרשם נאמר כיום שבו נוסף. */
export function InsightSaid2029({ doc, by = null }) {
  const full = formatFullContentCardDate(doc.date.iso || doc.arrived);
  return <figure className="tr29-doc wr29-said">
    <InsightLeaf2029 text={doc.description} numbers={doc.values} />
    <figcaption>{doc.primaries[0] != null && <b dir="ltr"><GemValue2029 value={doc.primaries[0]} /></b>}{by && <span className="in29-by">{by}</span>}{doc.href && <Link to={doc.href}>לתיעוד בספר המציאות</Link>}
      {full ? <time dateTime={doc.date.iso || doc.arrived}><span>{doc.date.iso ? (doc.contribution ? "התאריך שמסר הכותב: " : "") : doc.contribution ? "נוסף " : "נוסף לזרם "}{full.hebrew}</span></time> : null}
      {doc.eventText && <small>התאריך כפי שנכתב: {doc.eventText}</small>}{doc.sourceLine && <small>המקור שמסר הכותב: {doc.sourceLine}</small>}</figcaption>
  </figure>;
}
/** במקום תמונה ממוזערת: המספר עצמו. */
export const InsightThumb2029 = ({ value }) => <span className="in29-thumb" aria-hidden="true"><bdi>{value ?? "״"}</bdi></span>;
