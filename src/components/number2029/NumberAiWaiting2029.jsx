import React from "react";
import "./numberAiWaiting2029.css";

// The wait for a number reading (ZURIEL 25.12.2026: show when the answer is coming). The number stands in the middle and the expressions of the same value
// go round it until the first sentence is written; then they fade behind the text. The three stations light only on what really happened in this request
// (still reading the page's facts, sent, first sentence arrived). No percentage and no guessed time.
const STATIONS = Object.freeze([["facts", "אוספים את הנתונים"], ["sent", "הניתוח בדרך"], ["writing", "נכתב עכשיו"]]);
const WORDS = 6;

export default function NumberAiWaiting2029({ root, words = [], phase, children = null }) {
  const shown = words.filter(Boolean).slice(0, WORDS);
  const at = STATIONS.findIndex(([key]) => key === phase);
  return <div className="sod29-ai-wait" data-phase={phase}>
    <ol className="sod29-ai-wait-stations">{STATIONS.map(([key, label], index) => <li key={key} data-state={index < at ? "done" : index === at ? "now" : "next"} aria-current={index === at ? "step" : undefined}>{label}</li>)}</ol>
    <div className="sod29-ai-wait-orbit" aria-hidden="true">
      <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" /><circle className="sod29-ai-wait-arc" cx="50" cy="50" r="46" pathLength="100" /></svg>
      <b>{root}</b>
      <div className="sod29-ai-wait-ring">{shown.map((word, index) => <span key={word} style={{ "--a": `${(360 / shown.length) * index}deg`, "--i": index }}><i><em>{word}</em></i></span>)}</div>
    </div>
    {children}
  </div>;
}
