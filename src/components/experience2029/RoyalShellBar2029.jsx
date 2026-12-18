import React from "react";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { useExperienceMode, setExperienceMode, EXPERIENCE_MODES } from "../../lib/experiencePreset2029.js";

// The two controls the approved shell puts in its top bar: the experience switch (Royal / Observatory) and "הארמון שלי".
// Both only reach the existing owners (experiencePreset2029 and the More panel's palace section); nothing new is stored or fetched.
const LABELS = Object.freeze({ royal: ["מלכות", "kingdom"], observatory: ["מצפה", "research"] });

export default function RoyalShellBar2029({ onOpenPalace, inDrawer = false }) {
  const experience = useExperienceMode();
  return <div className={`rs-bar${inDrawer ? " in-drawer" : ""}`} data-royal-shell-bar>
    <div className="rs-modes" role="group" aria-label="חוויה">
      {EXPERIENCE_MODES.map((id) => <button key={id} type="button" aria-pressed={experience === id} onClick={() => setExperienceMode(id)}>
        <NavigationIcon2029 name={LABELS[id][1]} size={18} /><span>{LABELS[id][0]}</span>
      </button>)}
    </div>
    <button type="button" className="rs-palace" aria-haspopup="dialog" onClick={onOpenPalace} aria-label="הארמון שלי">
      <NavigationIcon2029 name="settings" size={18} /><span>הארמון שלי</span>
    </button>
  </div>;
}
