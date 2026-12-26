import React from "react";
import { setExperienceMode, useExperienceMode } from "../../../lib/experiencePreset2029.js";
import NavigationIcon2029 from "../../experience2029/NavigationIcon2029.jsx";
import { revealNumberSection } from "../numberSections2029.js";
import "../../experience2029/royal2029.css";
import "./numberModes2029.css";

// מלכות · מצפה · מסע, inside the number page (ZURIEL 24.12.2026). מלכות and מצפה are the two approved experience modes and
// use their one existing owner (experiencePreset2029); they are independent of day, parchment and night. מסע is a view of
// this page's own material. Switching changes presentation only: the page, its selection and its analysis stay mounted.
const MODES = [
  ["royal", "מלכות", "תצוגה אמנותית", "kingdom"],
  ["observatory", "מצפה", "דף לימוד", "research"],
  ["journey", "מסע", "תחנות המספר", "journey"],
];
const JUMPS = [["rf-text", "טקסט"], ["rf-calc", "חשבון"], ["rf-cross", "הצלבות"], ["number-verses", "מקורות"], ["number-content-live", "עוד"]];

export default function NumberModeBar2029({ view, onView }) {
  const experience = useExperienceMode();
  const active = view === "journey" ? "journey" : experience;
  const choose = (id) => {
    if (id === "journey") { onView("journey"); return; }
    setExperienceMode(id);
    onView("number");
  };
  const jump = (id) => (revealNumberSection(id), document.getElementById(id))?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return <div className="nm-bar" data-number-modes={active}>
    <div className="nm-switch" role="group" aria-label="מצב דף המספר">
      {MODES.map(([id, name, hint, symbol]) => <button type="button" key={id} data-number-mode={id} aria-pressed={active === id} onClick={() => choose(id)}>
        <NavigationIcon2029 name={symbol} size={24}/><strong>{name}</strong><small>{hint}</small></button>)}
    </div>
    {active === "observatory" ? <nav className="nm-jumps" aria-label="חלקי הדף">
      {JUMPS.map(([id, name]) => <button type="button" key={id} onClick={() => jump(id)}>{name}</button>)}
    </nav> : null}
  </div>;
}
