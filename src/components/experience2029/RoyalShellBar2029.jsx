import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { SURPRISE_DESTINATIONS_2029, nextSurprise2029 } from "../../lib/surprise2029.js";

const TURN_MS = 520;
let lastSurprise = null; // of this visit, so a page change never brings the same place twice in a row

// "הפתיעו אותי": a die that takes the reader to one of the site's own number pages.
function Surprise({ onLeave }) {
  const navigate = useNavigate();
  const [turning, setTurning] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const roll = () => {
    if (turning) return;
    let here = window.location.pathname.split("/").pop();
    try { here = decodeURIComponent(here); } catch { /* keep the address as it is */ }
    const next = nextSurprise2029(SURPRISE_DESTINATIONS_2029, [lastSurprise, here]);
    lastSurprise = next;
    const href = "/number/" + encodeURIComponent(next);
    const leave = () => { setTurning(false); onLeave?.(href); navigate(href); };
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-s29-motion");
    if (still) { leave(); return; }
    setTurning(true);
    timer.current = setTimeout(leave, TURN_MS);
  };
  return <button type="button" className="rs-die" data-turning={turning || undefined} title="הפתיעו אותי" aria-label="הפתיעו אותי" onClick={roll}>
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M16 3.5 27 9.6v12.8L16 28.5 5 22.4V9.6Z M5 9.6l11 6 11-6M16 15.6v12.9" stroke="var(--gold,currentColor)"/>
      <g fill="currentColor" stroke="none">
        <ellipse cx="16" cy="9.6" rx="2" ry="1.25"/>
        <ellipse cx="8.6" cy="15.6" rx="1.15" ry="1.6"/><ellipse cx="12.4" cy="22.6" rx="1.15" ry="1.6"/>
        <ellipse cx="19.4" cy="18.8" rx="1.15" ry="1.6"/><ellipse cx="21.5" cy="20.2" rx="1.15" ry="1.6"/><ellipse cx="23.6" cy="15.9" rx="1.15" ry="1.6"/><ellipse cx="19.4" cy="24" rx="1.15" ry="1.6"/><ellipse cx="23.6" cy="21.4" rx="1.15" ry="1.6"/>
      </g>
    </svg>
  </button>;
}

// A room the owner keeps in the bar itself on a wide screen. On a phone both stay in the menu.
function Room({ to, name, label, pending, onLeave }) {
  return <Link className="rs-room" data-room-entry={name} to={to} state={{ sodEntryArrival: "internal" }} title={label} aria-label={label}
    data-pending={pending || undefined} tabIndex={pending ? -1 : undefined} onClick={() => onLeave?.(to)}>
    <NavigationIcon2029 name={name}/><span>{label}</span>
  </Link>;
}

// One entry to the More panel's existing personal display centre, and beside it in the top bar the die and the two rooms.
// `hall`: true = open to the public, false = closed, null = the switch is still being read (its place is kept).
export default function RoyalShellBar2029({ onOpenPalace, inDrawer = false, hall = false, onLeave }) {
  const display = <button type="button" data-royal-shell-bar className={inDrawer ? "rs-display in-drawer" : "rs-display"}
    title="תצוגה ונגישות" aria-label="תצוגה ונגישות" aria-haspopup="dialog" onClick={onOpenPalace}>
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <g stroke="var(--gold,currentColor)">
        <path d="M15 5a11 11 0 0 0 0 22M12 1.8l.3 1.3M5.8 5.5l1 1M2.1 12l1.4.4M2.1 20l1.4-.4M5.8 26.5l1-1M12 30.2l.3-1.3"/>
        <path d="M19 5.4a11 11 0 0 1 0 21.2 16.6 16.6 0 0 0 0-21.2Z" strokeWidth="1.4"/>
      </g>
      <circle cx="14.8" cy="10" r="2" fill="currentColor" stroke="none"/>
      <path d="M9.4 13.4q5.4 1.8 10.8 0M14.8 14.4v3.5m-3 4.6 3-4.6 3 4.6" strokeWidth="2.1"/>
    </svg>
    <span>תצוגה ונגישות</span>
  </button>;
  if (inDrawer) return display;
  return <>{display}<Surprise onLeave={onLeave}/>
    <Room to="/community/chat" name="community" label="קהילה" onLeave={onLeave}/>
    {hall !== false && <Room to="/heichal" name="heichal" label="היכל" pending={hall === null} onLeave={onLeave}/>}
  </>;
}
