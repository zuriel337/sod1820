// 337 · תבנית חדר אחת לנושא, לחוקר ולחדרי העולם: מגילה, לב אחד באמצע, וחדרים שנתלים על אותו גזע.
// התבנית היא צורה בלבד. אין בה קריאה, חישוב, דירוג או כתובת: כל עמוד נותן לה את החומר שלו מהקוראים שלו, ורשאי להוסיף לה אופי משלו.
import React from "react";
import { Link } from "react-router-dom";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import WorldScroll2029 from "../research/WorldScroll2029.jsx";
import "../experience2029/royal2029.css";
import "../research/realityTreasury2029.css";
import "./royalRoom2029.css";

const digits = (value) => String(value).length;

/** מספר במדליון ספיר. עם כתובת הוא קישור לעמוד המספר. */
export const RoyalNumber2029 = ({ value, to, className = "", ...rest }) => {
  const inside = <bdi className="r29-medal" data-digits={digits(value)}><span>{value}</span></bdi>;
  return to ? <Link className={`rr29-number ${className}`} to={to} {...rest}>{inside}</Link> : <span className={`rr29-number ${className}`}>{inside}</span>;
};

/** הלב: מספר (או סימן כשאין מספר), שם אחד, משפט אחד. מה שעומד סביבו מגיע ב־around. */
export function RoyalHeart2029({ number, icon = "graph", title, near, around, children, ...rest }) {
  return <div className="rr29-heart" data-around={around ? "yes" : undefined} {...rest}>
    <header>
      {number || <span className="rr29-number"><i className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={icon} size={44} /></i></span>}
      <h1>{title}</h1>
      {near ? <div className="rr29-near">{near}</div> : null}
      {children}
    </header>
    {around}
  </div>;
}

/** חדר: סימן, שם בזהב, החומר, והדלתות שיוצאות ממנו. count הוא מספר פריטים אמיתי בלבד. */
export const RoyalRoom2029 = ({ title, icon = "graph", count, doors, children, className = "", ...rest }) => <section className={`rr29-room ${className}`} {...rest}>
  <header><i className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={icon} size={24} /></i><h2>{title}{count > 1 ? <> <bdi>{count}</bdi></> : null}</h2></header>
  {children}
  {doors ? <p className="rr29-doors">{doors}</p> : null}
</section>;

// ענפים של אור מכל שם אל הלב. השם העליון הכי קרוב, והתחתון עולה לאורך השול ומצטרף.
const beam = (i, n) => { const y = (i + .5) / n * 100; return `M0 ${y}C42 ${y} 30 14 100 14`; };
const Beams = ({ n }) => <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{Array.from({ length: n }, (_, i) => <path key={i} d={beam(i, n)} />)}</svg>;

/** שמות שווים שעומדים סביב הלב: במחשב משני צדיו, ובטלפון מתחתיו באמצע. rows הם רכיבים מוכנים, בסדר המקור. */
export function RoyalAround2029({ rows, title, more, ...rest }) {
  const half = Math.ceil(rows.length / 2), sides = [rows.slice(0, half), rows.slice(half)];
  return <section className="rr29-around" {...rest}>
    <h2>{title}</h2>
    {sides.map((side, s) => <div key={s} className="rr29-side" data-end={s ? "yes" : undefined}><ul>{side.map((row, i) => <li key={row.key ?? i}>{row}</li>)}</ul><Beams n={side.length} /></div>)}
    {more ? <div className="rr29-more">{more}</div> : null}
  </section>;
}

/** העמוד עצמו: המגילה והחומר שעליה. */
export default function RoyalSheet2029({ children, className = "", ...rest }) {
  return <><WorldScroll2029 /><article className={`r29 rr29 tr29 ${className}`} {...rest}>{children}</article></>;
}
