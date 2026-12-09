import React, { useCallback, useEffect, useRef, useState } from "react";
import { calculationButtonLabel, gridColumnCount } from "../../lib/research/calculationStageModel2029.js";
import "./calculationStageHost2029.css";

// The small "חישוב" button (ZURIEL 8.12.2026). It owns no calculation and no look beyond its own size: it only reports a press. The host decides what opens
// (CalculationStageHost2029) and where; it is always a SIBLING of a link, never inside one (an interactive element inside a link is invalid and unreachable by keyboard).
// Reusable on any surface that shows a method result; the stage it opens is the same one everywhere.
export default function CalculationButton2029({ methodKey, methodLabel, open = false, controlsId, onToggle, disabled = false, className = "" }) {
  return <button
    type="button"
    className={`r29-btn is-strip sod29-calc-btn${open ? " is-open" : ""}${className ? " " + className : ""}`}
    data-calculation-button={methodKey}
    aria-expanded={open}
    aria-controls={open ? controlsId : undefined}
    aria-label={calculationButtonLabel(methodLabel, open)}
    disabled={disabled}
    onClick={(event) => { event.stopPropagation(); onToggle?.(methodKey, event); }}
  >חישוב</button>;
}

/**
 * One stage open at a time. `key` is whatever identifies the thing the stage belongs to (a method key). `resetKey` closes it when the subject changes (a new expression).
 * Closing from the stage returns the focus to the button that opened it.
 */
export function useOneOpenCalculation2029(resetKey = "") {
  const [openKey, setOpenKey] = useState(null);
  const lastTrigger = useRef(null);
  useEffect(() => { setOpenKey(null); }, [resetKey]);
  const toggle = useCallback((key, event) => {
    if (event?.currentTarget) lastTrigger.current = event.currentTarget;
    setOpenKey((current) => current === key ? null : key);
  }, []);
  const close = useCallback(({ restoreFocus = true } = {}) => {
    setOpenKey(null);
    const trigger = lastTrigger.current;
    if (restoreFocus && trigger && typeof requestAnimationFrame === "function") requestAnimationFrame(() => { if (trigger.isConnected) trigger.focus?.(); });
  }, []);
  return { openKey, toggle, close };
}

/** How many tracks the (auto-fill) grid has right now, so the stage can open right after the row of the pressed tile. Measured, never guessed; two while unknown.
 *  Takes the grid ELEMENT (from a callback ref held in state): the grid mounts and unmounts with the results, so a plain ref would be read once, too early. */
export function useGridColumns2029(el) {
  const [columns, setColumns] = useState(2);
  useEffect(() => {
    if (!el || typeof window === "undefined") return undefined;
    const read = () => setColumns((current) => {
      const next = gridColumnCount(window.getComputedStyle(el).gridTemplateColumns);
      return next === current ? current : next;
    });
    read();
    if (typeof ResizeObserver === "undefined") { window.addEventListener("resize", read); return () => window.removeEventListener("resize", read); }
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [el]);
  return columns;
}
