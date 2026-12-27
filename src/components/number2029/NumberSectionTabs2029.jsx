import React, { useRef } from "react";
import "../experience2029/royal2029.css";
import "./numberSectionTabs2029.css";

// One row, one tab open. Arrow keys move in reading order (right to left).
export default function NumberSectionTabs2029({ tabs, active, onSelect }) {
  const row = useRef(null);
  const choose = (id) => {
    onSelect(id);
    // Stuck at the top: bring the new tab's first line into view instead of leaving the reader in the middle of it.
    const node = row.current;
    if (node && node.getBoundingClientRect().top <= 8) requestAnimationFrame(() => node.parentElement?.scrollIntoView({ block: "start" }));
  };
  const onKeyDown = (event) => {
    const step = event.key === "ArrowLeft" ? 1 : event.key === "ArrowRight" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.findIndex(([id]) => id === active) + step + tabs.length) % tabs.length][0];
    choose(next);
    row.current?.querySelector(`[data-lw-tab="${next}"]`)?.focus();
  };
  return <div className="nst-row" ref={row} role="tablist" aria-label="חלקי דף המספר" onKeyDown={onKeyDown} data-experience-capability="surface-page-map">
    {tabs.map(([id, label, ids]) => <button type="button" role="tab" key={id} data-lw-tab={id} aria-selected={id === active}
      aria-controls={ids.join(" ")} tabIndex={id === active ? 0 : -1} onClick={() => choose(id)}>{label}</button>)}
  </div>;
}
