// The gauges at the roots of the World's tree (ZURIEL 337, 25.12.2026: "העץ כפי שהוא, עם המדים מתחתיו", "באנימציה עדינה כאשר קיימת פעילות אמיתית").
// The room only arranges the shared gauges: two lines from the one seat, with the same open sheet as at the head of any other room, and the light and the words of the Hall.
// The light breathes only when the public reader names the calculators or the cipher as active in the last 24 hours, above its own floor. A failed, an old or an empty answer: no motion and no words.
import React from "react";
import RoyalGaugeSlot2029 from "../gauges2029/RoyalGaugeSlot2029.jsx";
import { HallWords, useHallLights } from "../gauges2029/HallPulse2029.jsx";
import "./worldRoots2029.css";

export default function WorldRoots2029() {
  const lit = useHallLights(), tools = Object.keys(lit).map((id) => ({ id })); // the Hall names its own tools; the World takes whichever are lit
  return <div className="wt337" data-live={tools.length ? "" : undefined}>
    <div className="wt337-lines"><RoyalGaugeSlot2029 screen="world" form="trends" only /><RoyalGaugeSlot2029 screen="world" /></div>
    <HallWords lit={lit} rooms={tools} />
  </div>;
}
