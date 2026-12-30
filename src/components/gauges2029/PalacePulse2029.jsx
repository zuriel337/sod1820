// The seat of "דופק הארמון" in the command room (ZURIEL 25.12.2026, 337). This is all that the room imports; the gauges and their readers come later, and the seat keeps its height from the first frame.
import React from "react";
import RoyalGaugeSlot2029, { gaugeDrawing } from "./RoyalGaugeSlot2029.jsx";
import "./palacePulse2029.css";
const Gauges = gaugeDrawing(() => import("./PalaceGauges2029.jsx"));
export default function PalacePulse2029() { return <div className="pp337-room"><div className="pp337-seat"><RoyalGaugeSlot2029 screen="home" drawing={Gauges} height="100%" /></div></div>; }
