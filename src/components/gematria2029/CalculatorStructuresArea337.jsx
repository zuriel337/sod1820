import React, { useEffect, useState } from "react";
import { hebrewWords, wordTriangle } from "../../../supabase/functions/_shared/wordTriangle.js";
import CalculatorHall337 from "./CalculatorHall337.jsx";
import "./calculatorStructuresArea337.css";

// Speed Law: the triangle and its reading load only when the reader opens them.
const CalculatorStructure2029 = React.lazy(() => import("./CalculatorStructure2029.jsx"));

// ZURIEL 26.12.2026: at the foot of the calculator, the area of structures: verses to search, and the way on to the hall.
// Each verse here has a number of words that stands as a triangle.
export const VERSES = Object.freeze([
  ["שמע ישראל", "שמע ישראל יהוה אלהינו יהוה אחד"],
  ["ואהבת", "ואהבת את יהוה אלהיך בכל לבבך ובכל נפשך ובכל מאדך"],
  ["ברכת כהנים", "יברכך יהוה וישמרך יאר יהוה פניו אליך ויחנך ישא יהוה פניו אליך וישם לך שלום"],
]);
// the hall's own spaces of the laboratory of methods, as the tools row above the calculator opens them
const DOORS = [["gatam", "space", "לאזור המבנים", "shapes"], ["tanakh", "chapters", "לחפש פסוק בתנ״ך", "books"]];
const doorHref = (expression, space) => "/heichal?" + new URLSearchParams({ lab: "methods", ...(expression && { q: expression }), in: space });

export default function CalculatorStructuresArea337({ expression, methodKey, label, value, point, open, onOpen, onVerse, canonical, locked, hebrew }) {
  const [rooms, setRooms] = useState([]);
  useEffect(() => {
    let alive = true;
    import("../heichal/royal20/destinations.js").then(({ labOpen }) => alive && setRooms(DOORS.filter(([room]) => labOpen(room) && labOpen("methods"))), () => {});
    return () => { alive = false; };
  }, []);
  const words = hebrew ? hebrewWords(expression) : null;
  const triangle = words && wordTriangle(words.length);
  return <section className="structures337" aria-labelledby="structures337-title">
    <h3 id="structures337-title">מבנים בפסוקים</h3>
    <p>חפשו פסוק: כתבו אותו למעלה, או בחרו אחד, וראו את המילים והערכים מסודרים כמשולש.</p>
    <div className="verses337">{VERSES.map(([name, verse]) => <button type="button" key={name} aria-pressed={expression === verse} onClick={() => onVerse(verse)}>{name}</button>)}</div>
    {triangle && <button type="button" className="toggle337" aria-expanded={!!open} onClick={() => onOpen(!open)}>
      {words.length} מילים במשולש {open ? "⌃" : "⌄"}</button>}
    {triangle && open && <React.Suspense fallback={<p role="status">פותח את המבנה…</p>}>
      <CalculatorStructure2029 words={words} canonical={canonical} locked={locked} /></React.Suspense>}
    {rooms.length > 0 && <div className="doors337">{rooms.map(([room, space, name, icon]) => <CalculatorHall337 key={room} room={room} tool={name} icon={icon}
      href={doorHref(expression, space)} expression={expression} methodKey={methodKey} label={label} value={value} point={point} />)}</div>}
  </section>;
}
