// 337 · תובנה שהיא מילים בלבד. המילים הן התמונה: שלמות, ממורכזות וכלשונן, בלי כותרת שנוספה ובלי קיצור. המספרים שנכתבו בהן נפתחים כמו בכל תיעוד.
import React from "react";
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
/** במקום תמונה ממוזערת: המספר עצמו. */
export const InsightThumb2029 = ({ value }) => <span className="in29-thumb" aria-hidden="true"><bdi>{value ?? "״"}</bdi></span>;
