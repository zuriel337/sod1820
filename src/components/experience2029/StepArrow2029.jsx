// "קדימה ואחורה" in every room (ZURIEL 337, 24.12.2026): the one drawn arrow, its direction and its keys. The button, its words and its look stay the room's.
// Right to left: back stands on the right and points right, on stands on the left and points left. `ltr` is only for a text that is read the other way.
import React, { useEffect, useRef } from "react";

const LINE = { next: "M19 12H5m6-6-6 6 6 6", previous: "M5 12h14m-6-6 6 6-6 6", up: "M12 19V5m-6 6 6-6 6 6", down: "M12 5v14m-6-6 6 6 6-6" };
const LOOK = { width: "1.25em", height: "1.25em", verticalAlign: "-.28em", flex: "none", fill: "none" };

// The row that holds the two buttons.
const rowOf = el => {
  const near = el.closest("nav,form");
  if (near) return near;
  for (let at = el.closest("button,a")?.parentElement, up = 0; at && up < 3; at = at.parentElement, up++) if (at.querySelector('[data-step="previous"]')) return at;
  return null;
};
// The left arrow key goes on, the right arrow key goes back. At the end the focus moves to the other button, never to the page.
function onKeys(event) {
  const row = event.currentTarget, to = { ArrowLeft: "next", ArrowRight: "previous" }[event.key];
  if (!to || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.target.closest("input,select,textarea,[role=radio],[role=tab]")) return;
  const way = getComputedStyle(row).direction === "ltr" ? { next: "previous", previous: "next" }[to] : to;
  const button = name => row.querySelector(`[data-step="${name}"]`)?.closest("button,a"), press = button(way);
  if (!press || press.disabled) return;
  event.preventDefault(); press.focus(); press.click();
  requestAnimationFrame(() => { if (press.disabled || !press.isConnected) button(way === "next" ? "previous" : "next")?.focus(); });
}

export default function StepArrow2029({ to, down = false, ltr = false }) {
  const mark = useRef(null), forward = to === "next";
  useEffect(() => {
    const row = forward && !down && mark.current?.closest ? rowOf(mark.current) : null;
    row?.addEventListener("keydown", onKeys);
    return () => row?.removeEventListener("keydown", onKeys);
  });
  return <svg ref={mark} data-step={to} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={LOOK} aria-hidden="true"><path d={down ? LINE[forward ? "down" : "up"] : LINE[forward !== ltr ? "next" : "previous"]} /></svg>;
}
