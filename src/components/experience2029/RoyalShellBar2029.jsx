import React from "react";

// One entry to the More panel's existing personal display centre.
export default function RoyalShellBar2029({ onOpenPalace, inDrawer = false }) {
  return <button type="button" data-royal-shell-bar className={inDrawer ? "rs-display in-drawer" : "rs-display"}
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
}
