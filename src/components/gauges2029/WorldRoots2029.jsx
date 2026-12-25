// The gauges at the roots of the World's tree (ZURIEL 337, 25.12.2026: "העץ כפי שהוא, עם המדים מתחתיו", "באנימציה עדינה כאשר קיימת פעילות אמיתית").
// The same two lines as at the head of any other room, with the same open sheet. They stand under the tree, so the tree keeps its place and its drawing.
// The light breathes only when the public reader names the calculators or the cipher as active in the last 24 hours, above its own floor. A failed, an old or an empty answer: no motion and no words.
import React from "react";
import RoyalGaugeTop2029 from "./RoyalGaugeTop2029.jsx";
import { useHallLights } from "./HallPulse2029.jsx";
import { lightWords } from "./hallLights2029.js";
import "./worldRoots2029.css";

export default function WorldRoots2029({ screen, readers }) {
  const words = lightWords(useHallLights(), ["gematria", "cipher"]);
  return <div className="wt337" data-live={words ? "" : undefined}>
    <div className="wt337-lines"><RoyalGaugeTop2029 screen={screen} readers={readers} form="trends" only /><RoyalGaugeTop2029 screen={screen} readers={readers} /></div>
    <p className="wt337-words">{words}</p>
  </div>;
}
