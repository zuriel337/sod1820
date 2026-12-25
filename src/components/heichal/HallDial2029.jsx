// The dial of the open number, at the head of every room of the Hall that holds one (ZURIEL 25.12.2026: "a gauge like that at the top too", as on the number page).
// The number stands in it from the first frame. What is known about it is the site's own gauge infrastructure (screen "number"): the ring fills with the findings
// that were approved, and a press opens the site's own sheet of the number. A read that fails leaves the number alone in the ring.
import React from "react";
import RoyalGaugeSlot2029, { gaugeDrawing } from "../gauges2029/RoyalGaugeSlot2029.jsx";
import { fmt } from "../../lib/research/textMethods2029/model.js";
import "./hallDial2029.css";

const Facts = gaugeDrawing(() => import("./HallDialFacts2029.jsx"));
export default function HallDial2029({ number }) {
  return <div className="hall-dial" data-long={String(number).length > 4 || undefined}>
    <svg viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="53" /><circle className="hall-dial-ticks" cx="56" cy="56" r="47" /></svg>
    <b dir="ltr">{fmt(number)}</b>
    <RoyalGaugeSlot2029 key={number} screen="number" value={number} drawing={Facts} height="100%" />
  </div>;
}
