// The royal astrolabe: twelve houses of the realm around one core. The core says how many things wait for the owner; touching a
// house reads its number there; choosing it opens the number's source. Only this object moves on its own (one ambient focus,
// Design V2 §14.17), and not at all under reduced motion.
import React, { useState } from "react";
import NavigationIcon2029 from "../../experience2029/NavigationIcon2029.jsx";
import { DOMAINS, LEVELS, ROOM_GROUPS, showValue } from "../../../lib/admin2029/adminRoom2029.js";
import { Level } from "./RoomViz2029.jsx";

const GROUP_ANGLE = { people: 45, mind: 135, realm: 225, fort: 315 };
const SPREAD = 28;
const HOUSE_RADIUS = 40; // percent of the square
const angleOf = domain => {
  const group = ROOM_GROUPS.find(row => row.id === domain.group);
  return GROUP_ANGLE[domain.group] + (group.domains.indexOf(domain.id) - 1) * SPREAD;
};
const point = (angle, radius) => {
  const rad = (angle * Math.PI) / 180;
  return [500 + radius * Math.sin(rad), 500 - radius * Math.cos(rad)];
};
const arc = (from, to, radius) => {
  const [x1, y1] = point(from, radius), [x2, y2] = point(to, radius);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${radius} ${radius} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
};
const TICKS = Array.from({ length: 90 }, (_, i) => i * 4);

export default function Astrolabe2029({ domains, urgent, loading, onOpen, onCore }) {
  const [peek, setPeek] = useState(null);
  const shown = peek && domains?.[peek] ? domains[peek] : null;
  const unread = domains ? Object.values(domains).filter(row => row?.level === "unknown").length : 0;

  return <div className="cr-astro" data-admin-astrolabe="true">
    <svg viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="cr-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" className="cr-glow-a" />
          <stop offset="0.62" className="cr-glow-b" />
          <stop offset="1" className="cr-glow-c" />
        </radialGradient>
      </defs>
      <circle className="cr-astro-glow" cx="500" cy="500" r="300" fill="url(#cr-core-glow)" />
      <g className="cr-astro-ticks">
        {TICKS.map(a => {
          const long = a % 20 === 0;
          const [x1, y1] = point(a, long ? 470 : 476), [x2, y2] = point(a, 486);
          return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} className={long ? "is-long" : undefined} />;
        })}
      </g>
      <circle className="cr-ring is-outer" cx="500" cy="500" r="458" />
      {ROOM_GROUPS.map(group => <path key={group.id} className={`cr-arc is-${group.id}`} d={arc(GROUP_ANGLE[group.id] - SPREAD - 9, GROUP_ANGLE[group.id] + SPREAD + 9, 458)} />)}
      <circle className="cr-ring" cx="500" cy="500" r="400" />
      <circle className="cr-ring is-dashed" cx="500" cy="500" r="290" />
      <circle className="cr-ring is-core" cx="500" cy="500" r="190" />
      {DOMAINS.map(d => {
        const level = domains?.[d.id]?.level;
        if (level !== "attention" && level !== "critical") return null;
        const [x1, y1] = point(angleOf(d), 196), [x2, y2] = point(angleOf(d), 342);
        return <line key={d.id} className={`cr-thread is-${level}${peek === d.id ? " is-peek" : ""}`} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
    </svg>

    {ROOM_GROUPS.map(group => <span key={group.id} className={`cr-astro-group is-${group.id}`} aria-hidden="true">{group.label}</span>)}

    {DOMAINS.map(d => {
      const domain = domains?.[d.id];
      const level = domain?.level || "unknown";
      const [x, y] = point(angleOf(d), HOUSE_RADIUS * 10);
      return <button type="button" key={d.id} className={`cr-house is-${level}`} style={{ "--x": `${x / 10}%`, "--y": `${y / 10}%` }}
        onClick={() => onOpen(d.id)} onPointerEnter={() => setPeek(d.id)} onPointerLeave={() => setPeek(null)} onFocus={() => setPeek(d.id)} onBlur={() => setPeek(null)}
        aria-label={`${d.label}: ${domain ? showValue(domain) : "קורא"} ${domain?.unit || ""} · ${LEVELS[level].label}`} data-admin-house={d.id} data-level={level}>
        <span className="cr-house-orb" aria-hidden="true">
          <NavigationIcon2029 name={d.icon} size={22} />
          {level === "attention" || level === "critical" ? <i className="cr-house-mark">!</i> : null}
        </span>
        <span className="cr-house-name" aria-hidden="true">{d.label}</span>
        <span className="cr-house-value" dir="ltr" aria-hidden="true">{domain ? showValue(domain) : "…"}</span>
      </button>;
    })}

    <button type="button" className={`cr-core${urgent ? " is-urgent" : ""}`} onClick={shown ? () => onOpen(shown.id) : onCore}
      aria-label={shown ? `${shown.label}: פתיחת המקור` : urgent ? `${urgent} דברים דורשים אותך. מעבר לסדר העדיפויות` : "מעבר לסדר העדיפויות"}>
      {shown ? <>
        <span className="cr-core-label">{shown.label}</span>
        <span className="cr-core-value" dir="ltr">{showValue(shown)}</span>
        <span className="cr-core-unit">{shown.unit}</span>
        <Level level={shown.level} />
      </> : loading || !domains ? <>
        <span className="cr-core-value" aria-hidden="true">…</span>
        <span className="cr-core-unit">קורא את הממלכה</span>
      </> : <>
        <span className="cr-core-value" dir="ltr">{urgent}</span>
        <span className="cr-core-label">{urgent === 1 ? "דבר דורש אותך" : urgent ? "דברים דורשים אותך" : "אין דבר דחוף"}</span>
        {unread ? <span className="cr-core-unit">{unread} תחומים לא נקראו</span> : null}
      </>}
    </button>
  </div>;
}
