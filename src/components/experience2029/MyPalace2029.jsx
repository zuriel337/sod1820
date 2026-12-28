import React from "react";
import { Link } from "react-router-dom";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { useDisplayPreferences, setDisplayPreference, resetDisplayPreferences, useCrownPlacement, setCrownPlacement, useExperienceMode, setExperienceMode, EXPERIENCE_MODES } from "../../lib/experiencePreset2029.js";
import { useThemePreset, setThemePreset } from "../../lib/themePreset2029.js";
import { useDisplayAccount } from "../../lib/displayAccount.js";
import "./myPalace2029.css";

// "הארמון שלי" (ZURIEL 337, 17.12.2026): the personal display centre, open to everyone, no sign-in, saved in this browser;
// a signed-in person's choices also follow the account to their other devices (displayAccount.js).
const EXPERIENCES = Object.freeze({
  royal: { label: "מלכות", hint: "אור זהוב, עומק וצבע לכל חדר", icon: "kingdom" },
  observatory: { label: "מצפה", hint: "כלי מחקר ונתונים במרכז, פחות תנועה", icon: "research" },
});
const LIGHTS = Object.freeze([
  { id: "light", label: "יום" },
  { id: "parchment", label: "קלף" },
  { id: "dark", label: "לילה" },
]);

const ACCESS = [
  ["contrast","ניגודיות גבוהה"], ["motion","הפחתת תנועה"],
  ["opaque","ביטול שקיפות"], ["reading","מצב קריאה"],
];
const LAYOUTS = [["auto","אוטומטית"],["browse","גלישה"],["research","מחקר"],["focus","מיקוד"]];
const SIZES = [["normal","רגיל"],["large","גדול"],["larger","גדול מאוד"]];

const KEPT = Object.freeze({ device: "הבחירות נשמרות במכשיר הזה", saving: "שומר בחשבון…", saved: "הבחירות נשמרו בחשבון ויופיעו גם במכשירים האחרים",
  failed: "הבחירה פעילה כאן. היא עוד לא נשמרה בחשבון, וננסה שוב בביקור הבא" });

function Choices({ label, field, value, items }) {
  return <div className="sod29-palace-group" role="group" aria-label={label}>
    <strong className="sod29-palace-label">{label}</strong>
    <div className="sod29-palace-options">
      {items.map(([id,name]) => <button data-action-id="display.choice" key={id} type="button" className="r29-btn sod29-palace-option"
        aria-pressed={value === id} onClick={() => setDisplayPreference(field, id)}>{name}</button>)}
    </div>
  </div>;
}

export default function MyPalace2029({ railPinned, onPinRail }) {
  const [reset, setReset] = React.useState(false);
  function restore() {
    resetDisplayPreferences();
    setThemePreset("dark");
    if (railPinned) onPinRail();
    setReset(true);
  }
  const prefs = useDisplayPreferences();
  const experience = useExperienceMode();
  const light = useThemePreset();
  const placement = useCrownPlacement();
  const kept = useDisplayAccount();
  return <section onClickCapture={() => setReset(false)} className="pa29-group sod29-palace" data-more-section="palace" aria-labelledby="sod29-more-palace">
    <h3 id="sod29-more-palace" className="pa29-h is-centered"><span className="r29-rule" aria-hidden="true">◆</span>הארמון שלי<span className="r29-rule" aria-hidden="true">◆</span></h3>
    <div className="sod29-palace-group" role="group" aria-label="תאורה">
      <strong className="sod29-palace-label">תאורה</strong>
      <div className="sod29-palace-options is-three">
        {LIGHTS.map((item) => <button data-action-id="display.light" key={item.id} type="button" className="r29-btn sod29-palace-option" aria-pressed={light === item.id}
          data-palace-light={item.id} onClick={() => setThemePreset(item.id)}><i aria-hidden="true" /><span>{item.label}</span></button>)}
      </div>
    </div>
    <div className="sod29-palace-group" role="group" aria-label="חוויה">
      <strong className="sod29-palace-label">חוויה</strong>
      <div className="sod29-palace-options">
        {EXPERIENCE_MODES.map((id) => <button data-action-id="display.experience" key={id} type="button" className="r29-btn sod29-palace-option" aria-pressed={experience === id}
          data-palace-experience={id} onClick={() => setExperienceMode(id)}>
          <NavigationIcon2029 name={EXPERIENCES[id].icon} size={18} /><span>{EXPERIENCES[id].label}</span>
        </button>)}
      </div>
      <small className="sod29-palace-hint">{EXPERIENCES[experience].hint}</small>
    </div>
    <Choices label="גודל טקסט" field="text" value={prefs.text} items={SIZES} />
    <div className="sod29-palace-group" role="group" aria-label="נגישות">
      <strong className="sod29-palace-label">נגישות</strong>
      {ACCESS.map(([id,label]) => <button data-action-id="display.access" className="pa29-switch" key={id} type="button" role="switch"
        aria-checked={prefs[id]} onClick={() => setDisplayPreference(id, !prefs[id])}>
        {label}<i aria-hidden="true" />
      </button>)}
      <small className="sod29-palace-hint pa29-system-motion">המכשיר מוגדר להפחתת תנועה.</small>
    </div>
    <details>
      <summary data-action-id="display.advanced">הגדרות מתקדמות</summary>
      <Choices label="פריסה" field="layout" value={prefs.reading ? null : prefs.layout} items={LAYOUTS} />
      {prefs.reading && <p className="sod29-palace-hint">מצב קריאה פעיל. בחירת פריסה אחרת תסיים את הקריאה.</p>}
      <div className="sod29-palace-group">
        <button data-action-id="display.topbar" className="pa29-switch" type="button" role="switch" aria-checked={prefs.pinned}
          onClick={() => setDisplayPreference("pinned", !prefs.pinned)}>הצמדת הסרגל העליון בנייד<i aria-hidden="true" /></button>
        <button data-action-id="display.rail" className="pa29-switch" type="button" role="switch" aria-checked={railPinned}
          onClick={onPinRail}>הצמדת תפריט הניווט במחשב<i aria-hidden="true" /></button>
      </div>
    <div className="sod29-palace-group" role="group" aria-label="מיקום הכתר">
      <strong className="sod29-palace-label">מיקום הכתר</strong>
      <div className="sod29-palace-options is-three">
        {["מרכז בכניסה","ימין","מרכז"].map((label,i)=><button data-action-id="display.crown" className="r29-btn sod29-palace-option" key={label} type="button" aria-pressed={placement===i+1} onClick={()=>setCrownPlacement(i+1)}>{label}</button>)}
      </div>
      <small className="sod29-palace-hint">במצב ״מרכז בכניסה״ הכתר עובר לימין כשמתחילים לחקור.</small>
    </div>
      <Choices label="איכות המחשות" field="quality" value={prefs.quality}
        items={[["auto","אוטומטית"],["full","איכות מרבית"],["fast","ביצועים מרביים"]]} />
      <small className="sod29-palace-hint">הגדרות הנגישות והחיסכון בנתונים קודמות לבחירת האיכות.</small>
    </details>
    <div className="pa29-preference-footer">
      <button data-action-id="display.reset" type="button" onClick={restore}>איפוס התצוגה והנגישות</button>
      <Link data-action-id="display.contact" to="/contact">פנייה בנושא נגישות</Link>
    </div>
    <p role="status" className="sod29-palace-note">{reset ? "ברירות המחדל שוחזרו" : KEPT[kept]}</p>
  </section>;
}
