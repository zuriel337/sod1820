// The two places of the frame that read the map: the golden thread and the name in the bar. Both open the map of the palace, which stands in a layer of its
// own and is loaded only then. The menu of the site is not touched.
import React, { lazy, Suspense, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import StepArrow2029 from "../../../src/components/experience2029/StepArrow2029.jsx";
import { useThemePreset } from "../../../src/lib/themePreset2029.js";
import { beside, carry, threadOf } from "./kingdom.js";
import { set, useKingdom } from "./state.js";
import "./kingdom.css";
const PalaceMap = lazy(() => import("./PalaceMap.jsx")), open = () => set({ over: true }), said = n => (n.short && n.short !== n.title ? <><span className="kg-short">{n.short}</span><span className="kg-full">{n.title}</span></> : n.title);
const Down = () => <svg className="kg-down" viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5 6 6l4.5-4.5" /></svg>;

/** The name of the place, in the bar of the frame. It stays there while the page is scrolled, and opens the map. */
export function KingdomName() {
  const { kingdom, place } = useKingdom(), here = threadOf(kingdom, place).at(-1); if (!here || here.kind === "gate") return null;
  return <button type="button" className="kg-namebar" aria-haspopup="dialog" aria-label={`אתם ב${here.title}. פתיחת מפת הארמון`} onClick={open}><b>{here.short || here.title}</b><Down /></button>;
}
/** One thin golden line. Each word on it is a door to that step, the lit one is where you stand, and the line itself opens the map. */
export function KingdomThread({ preserveReturnFor }) {
  const { kingdom, place, address } = useKingdom(), line = useRef(null), links = threadOf(kingdom, place), end = links.length - 1, id = links[end]?.id;
  // The lit link is always in view. When the way is longer than the line, the side that hides something fades.
  useEffect(() => { const el = line.current; if (!el) return undefined; el.scrollLeft = -el.scrollWidth;
    const edge = () => { const far = el.scrollWidth - el.clientWidth, at = Math.abs(el.scrollLeft); el.toggleAttribute("data-more-start", far > 2 && at > 2); el.toggleAttribute("data-more-end", far > 2 && at < far - 2); }; edge();
    const watch = new ResizeObserver(() => { el.scrollLeft = -el.scrollWidth; edge(); }); watch.observe(el); el.addEventListener("scroll", edge, { passive: true }); return () => { watch.disconnect(); el.removeEventListener("scroll", edge); }; }, [id]);
  if (!links.length) return null;
  // The pages of a book already name the part before and the part after.
  const { back, next } = place.node.href.startsWith("/book/") ? {} : beside(kingdom, place.node), go = href => ({ to: carry(href, address), onClick: () => preserveReturnFor?.(href) });
  const side = (n, to) => n && <Link className="kg-side" {...go(n.href)} aria-label={`${to === "previous" ? "הקודם" : "הבא"}: ${n.title}`} title={n.title}><StepArrow2029 to={to} /></Link>;
  return <nav className="kg-thread" aria-label="איפה אני בארמון" onClick={e => { if (!e.target.closest("a,button")) open(); }}>{side(back, "previous")}
    <ol ref={line}>{links.map((n, i) => <li key={n.id}>{i === end ? <button type="button" aria-current="location" aria-haspopup="dialog" aria-label={`${n.title}, אתם כאן. פתיחת מפת הארמון`} onClick={open}>{said(n)}<Down /></button> : <Link {...go(n.href)}>{said(n)}</Link>}</li>)}</ol>
    {side(next, "next")}</nav>;
}
/** The map of the palace, over the page and apart from the menu. */
export function KingdomOver() {
  const k = useKingdom(), { store } = k, theme = useThemePreset(), navigate = useNavigate(), box = useRef(null), root = document.querySelector(".sod29-root"), close = () => set({ over: false });
  useEffect(() => { if (!store.over) return undefined; const back = document.activeElement, on = e => { if (e.key === "Escape") return close(); if (e.key !== "Tab" || !box.current) return undefined;
    const all = [...box.current.querySelectorAll("a,button,summary")].filter(x => x.offsetParent), at = document.activeElement, first = all[0], last = all[all.length - 1]; if (!box.current.contains(at) || (e.shiftKey ? at === first || at === box.current : at === last)) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); } return undefined; };
    document.documentElement.classList.add("kg-still"); window.addEventListener("keydown", on); box.current?.focus({ preventScroll: true }); return () => { document.documentElement.classList.remove("kg-still"); window.removeEventListener("keydown", on); back?.focus?.({ preventScroll: true }); }; }, [store.over]);
  // A part of a page (the verses of a number) is drawn late; the page is brought to it when it is there.
  const go = href => { close(); const to = carry(href, k.address), part = to.split("#")[1]; navigate(to); if (!part) return; let left = 40; const find = () => { const el = document.getElementById(part); if (el) el.scrollIntoView({ block: "start" }); else if (left--) setTimeout(find, 150); }; setTimeout(find, 60); };
  if (!root || !store.over) return null;
  return createPortal(<div className="kg-over" role="dialog" aria-modal="true" aria-label="מפת הארמון" tabIndex={-1} ref={box} data-theme={theme}><header><strong>מפת הארמון</strong><button type="button" className="kg-x" onClick={close} aria-label="סגירת המפה"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" /></svg></button></header>
    <Suspense fallback={<p className="kg-wait" role="status">הארמון נפתח…</p>}><PalaceMap {...k} go={go} close={close} /></Suspense></div>, root);
}
// Only for this preview: the ways to try, and two examples that are marked as examples.
const TRY = [["היכל המחקר", "/heichal"], ["מעבדת הגילוי", "/heichal?lab=methods&v=one&q=אהבה&in=letters"], ["דף המספר 358", "/number/358"], ["מחשבון", "/gematria?q=אהבה"], ["צופן", "/code"], ["פרשת נח באהבת תורה", "/book/ahavat-torah/noach"], ["כמסע, בתוך ההיכל", "/heichal?lab=methods&v=walk&walk=0"], ["העולם", "/world?view=connections"]];
export function KingdomExamples() {
  const { store } = useKingdom(), navigate = useNavigate(), root = document.querySelector(".sod29-root"), box = useRef(null);
  if (!root || store.over) return null;
  return createPortal(<details className="kg-choice" ref={box} open={!store.chosen || undefined}><summary>דוגמאות לבדיקה</summary><div>
    <ul>{TRY.map(([title, href]) => <li key={href}><button type="button" onClick={() => { set({ chosen: true }); box.current.open = false; navigate(href); }}>{title}</button></li>)}</ul>
    <label><input type="checkbox" checked={store.sample} onChange={e => set({ sample: e.target.checked })} /><span>להראות נעיצות אישיות לדוגמה במפה</span></label>
    <label><input type="checkbox" checked={store.journeys} onChange={e => set({ journeys: e.target.checked })} /><span>להוסיף אגף לדוגמה, היכל המסעות</span></label></div></details>, root);
}
