import React from "react";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { useExperienceMode, setExperienceMode, EXPERIENCE_MODES } from "../../lib/experiencePreset2029.js";
import { useThemePreset, setThemePreset } from "../../lib/themePreset2029.js";
import "./myPalace2029.css";

// "הארמון שלי" (ZURIEL 337, 17.12.2026): the personal display centre, open to everyone, no sign-in, saved in this browser.
// EXTEND_EXISTING: a section of the existing "עוד" panel (MorePanel2029). It only sets the two existing preference owners:
//   experiencePreset2029.js (Royal / Observatory) and themePreset2029.js (Day / Parchment / Night). The two are independent.
// Changing a preference never starts a calculation, a navigation or a model request. A signed-in cloud copy is NOT part of this
// preview: it needs a preference owner and an approved SQL step (reported as an open gap).
const EXPERIENCES = Object.freeze({
  royal: { label: "מלכות", hint: "אור זהוב, עומק וצבע לכל חדר", icon: "kingdom" },
  observatory: { label: "מצפה", hint: "כלי מחקר ונתונים במרכז, פחות תנועה", icon: "research" },
});
const LIGHTS = Object.freeze([
  { id: "dark", label: "לילה" },
  { id: "light", label: "יום" },
  { id: "parchment", label: "קלף" },
]);

export default function MyPalace2029() {
  const experience = useExperienceMode();
  const light = useThemePreset();
  return <section className="pa29-group sod29-palace" data-more-section="palace" aria-labelledby="sod29-more-palace">
    <h3 id="sod29-more-palace" className="pa29-h is-centered"><span className="r29-rule" aria-hidden="true">◆</span>הארמון שלי<span className="r29-rule" aria-hidden="true">◆</span></h3>
    <p className="sod29-palace-note">פתוח לכולם · נשמר בדפדפן הזה</p>
    <div className="sod29-palace-group" role="group" aria-label="חוויה">
      <strong className="sod29-palace-label">חוויה</strong>
      <div className="sod29-palace-options">
        {EXPERIENCE_MODES.map((id) => <button key={id} type="button" className="r29-btn sod29-palace-option" aria-pressed={experience === id}
          data-palace-experience={id} onClick={() => setExperienceMode(id)}>
          <NavigationIcon2029 name={EXPERIENCES[id].icon} size={18} /><span>{EXPERIENCES[id].label}</span>
        </button>)}
      </div>
      <small className="sod29-palace-hint">{EXPERIENCES[experience].hint}</small>
    </div>
    <div className="sod29-palace-group" role="group" aria-label="תאורה">
      <strong className="sod29-palace-label">תאורה</strong>
      <div className="sod29-palace-options is-three">
        {LIGHTS.map((item) => <button key={item.id} type="button" className="r29-btn sod29-palace-option" aria-pressed={light === item.id}
          data-palace-light={item.id} onClick={() => setThemePreset(item.id)}><span>{item.label}</span></button>)}
      </div>
      <small className="sod29-palace-hint">התאורה אינה תלויה בחוויה: אפשר מלכות ביום ומצפה בלילה.</small>
    </div>
  </section>;
}
