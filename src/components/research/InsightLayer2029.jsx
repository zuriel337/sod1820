// 337 · מה שרזיאל מוסיף לתובנה: שכבה נפרדת ומסומנת, מתחת למילים ולעולם לא בתוכן. כל שורה אומרת מאיפה היא ולמה היא כאן.
import React from "react";
import { Link } from "react-router-dom";
import { regular2029 } from "../../lib/research/insight2029.js";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import "./insight2029.css";

/** שורה של השכבה הנפרדת. את הגימטריות המנוע מחשב כאן מחדש, ושורה שאינה יוצאת לא מוצגת. */
export const LayerLine2029 = ({ one }) => <>{one.href ? <Link to={one.href}>{one.text}</Link> : <>{one.text}{one.sums && <span className="in29-lay">{one.sums.map(([phrase, value]) => <React.Fragment key={phrase}><GemExpression2029 phrase={phrase} value={value} method="רגיל" /> <GemValue2029 value={value} phrase={phrase} method="רגיל" /></React.Fragment>)}</span>}</>}<small>{[one.ref, one.why].filter(Boolean).join(". ")}</small></>;
export const soundLayer2029 = (one) => !one.sums || one.sums.every(([phrase, value]) => regular2029(phrase) === value);
export default function InsightLayer2029({ layer }) {
  const shown = layer.filter(soundLayer2029);
  if (!shown.length) return null;
  return <section className="in29-layer" aria-label="רזיאל מוסיף"><h4>רזיאל מוסיף</h4><p className="in29-quiet">שכבה נפרדת. אינה חלק מהמילים שלמעלה.</p>
    <ul>{shown.map((one) => <li key={one.id}><LayerLine2029 one={one} /></li>)}</ul></section>;
}
