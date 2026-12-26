import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useThemePreset } from "../../lib/themePreset2029.js";
import { carry } from "../../lib/palaceNav2029/palaceMap.js";
import { usePalaceLights } from "../../lib/palaceNav2029/lights.js";
import { set, usePalaceNav } from "../../lib/palaceNav2029/usePalaceNav.js";
import PalaceMap2029 from "./PalaceMap2029.jsx";
import "./palaceMap2029.css";

/** The map of the palace, over the page and apart from the menu. */
export default function PalaceOver2029() {
  const k = usePalaceNav(), lights = usePalaceLights(k.kingdom, k.place), theme = useThemePreset(), navigate = useNavigate(), box = useRef(null), root = document.querySelector(".sod29-root"), close = () => set({ over: false });
  useEffect(() => { const back = document.activeElement, on = e => { if (e.key === "Escape") return close(); if (e.key !== "Tab" || !box.current) return undefined;
    const all = [...box.current.querySelectorAll("a,button,summary")].filter(x => x.offsetParent), at = document.activeElement, first = all[0], last = all[all.length - 1]; if (!box.current.contains(at) || (e.shiftKey ? at === first || at === box.current : at === last)) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); } return undefined; };
    document.documentElement.classList.add("kg-still"); window.addEventListener("keydown", on); box.current?.focus({ preventScroll: true }); return () => { document.documentElement.classList.remove("kg-still"); window.removeEventListener("keydown", on); back?.focus?.({ preventScroll: true }); }; }, []);
  // A part of a page (the verses of a number) is drawn late; the page is brought to it when it is there.
  const go = href => { close(); const to = carry(href, k.address), part = to.split("#")[1]; navigate(to); if (!part) return; let left = 40; const find = () => { const el = document.getElementById(part); if (el) el.scrollIntoView({ block: "start" }); else if (left--) setTimeout(find, 150); }; setTimeout(find, 60); };
  if (!root) return null;
  return createPortal(<div className="kg-over" role="dialog" aria-modal="true" aria-label="מפת הארמון" tabIndex={-1} ref={box} data-theme={theme}><header><strong>מפת הארמון</strong><button type="button" className="kg-x" onClick={close} aria-label="סגירת המפה"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" /></svg></button></header>
    {k.store.inside ? <PalaceMap2029 {...k} lights={lights} go={go} close={close} /> : <p className="kg-wait" role="status">הארמון נפתח…</p>}</div>, root);
}
