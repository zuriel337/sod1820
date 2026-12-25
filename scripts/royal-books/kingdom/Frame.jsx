// The places of the frame that read the map: the menu, the name in the bar, and the golden thread under it. The frame gives them their place and nothing else.
import React, { lazy, Suspense, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import StepArrow2029 from "../../../src/components/experience2029/StepArrow2029.jsx";
import { useThemePreset } from "../../../src/lib/themePreset2029.js";
import Tree, { Gem } from "./Tree.jsx";
import { beside } from "./kingdom.js";
import { set, useKingdom, VARIANTS } from "./state.js";
import "./kingdom.css";
const Palace = lazy(() => import("./Palace.jsx")), Step = lazy(() => import("./Step.jsx"));

const Legend = ({ sample, live }) => <details className="kg-legend"><summary>מה אומרים האורות</summary><ul>
  <li><i className="kg-gem is-at" />זהב בהיר: החדר שבו אתם נמצאים, והדרך אליו.</li>
  <li><i className="kg-mine" />תכלת: אישי, רק אתם רואים. חדרים שנעצתם בהם ממצא.{sample ? " כאן הנעיצות הן דוגמה." : ""}</li>
  <li><i className="kg-live" />ענבר נושם: ציבורי. נמדדה פעילות ביממה, בלי מספרים ובלי שמות. נקרא ב־{live}.</li>
  <li><i className="kg-gem is-building" />חלול: חדר בבנייה.</li>
  <li><i className="kg-plain" />אור חם שאינו זז: תאורה בלבד, בלי משמעות.</li></ul></details>;
// Three maps, one identity: where a thing stands, what it is tied to, and the way of the visitor.
const Three = ({ place, go }) => { const number = place.node?.id === "number" && place.leaf; return <ul className="kg-three">
  <li><b>עץ הממלכה</b><span>איפה הדברים נמצאים באתר</span></li>
  <li><Link to={number ? `/number/${number}` : "/world?view=connections"} onClick={() => go("/world")}><b>העץ האחד</b><span>{number ? `מה קשור ל־${number}` : "מה קשור למה במחקר"}</span></Link></li>
  <li><button type="button" onClick={() => { go("", false); setTimeout(() => document.querySelector(".sod29-dock-here")?.click(), 60); }}><b>כאן</b><span>הדרך שלי, השמירות והנעיצות</span></button></li></ul>; };

export function KingdomMenu({ fallback, onClose, preserveReturnFor, rail, expanded = true }) {
  const k = useKingdom(), { store } = k; if (store.variant === "today" || !expanded) return fallback;
  const go = href => { if (href) preserveReturnFor?.(href); set({ over: null }); onClose?.(); }, palace = !rail && (store.variant === "palace" || store.view === "palace");
  return <div className="kg-menu" data-view={palace ? "palace" : "tree"} data-rail={rail || undefined}>
    {store.variant !== "palace" && <div className="kg-switch" role="group" aria-label="תצוגת המפה"><button type="button" aria-pressed={!palace} onClick={() => set({ view: "tree" })}>עץ</button><button type="button" aria-pressed={palace} onClick={() => (rail ? set({ over: "palace", focus: null }) : set({ view: "palace" }))}>ארמון</button></div>}
    {rail && store.variant === "palace" && <button type="button" className="r29-btn is-gold kg-open" onClick={() => set({ over: "palace", focus: null })}>פתיחת הארמון</button>}
    {palace ? <Suspense fallback={<div className="kg-palace"><div className="kg-stage" /></div>}><Palace {...k} go={go} start={k.place.path[0]?.families?.length && store.focus ? k.place.path[0] : null} /></Suspense> : <Tree {...k} go={go} />}
    {!rail && <><Three place={k.place} go={go} /><Legend sample={k.sample} live={k.live} /></>}
  </div>;
}
const openAt = (store, wide) => () => { if (store.variant === "step") return set({ over: "step" }); if (store.variant === "palace" || wide) return set({ over: "palace", focus: true }); set({ view: "tree" }); document.querySelector(".sod29-mobile-menu-trigger")?.click(); return undefined; };
export function KingdomName() {
  const { place, store } = useKingdom(); if (store.variant === "today" || !place.node) return null;
  const name = place.leaf || place.node.short || place.node.title;
  return <button type="button" className="kg-namebar" title={place.path.map(n => n.title).join(" › ")} aria-label={`אתם ב${place.node.title}${place.leaf ? ` · ${place.leaf}` : ""}. ${store.variant === "step" ? "צעד אחורה" : "הצגה במפה"}`} onClick={openAt(store, window.innerWidth > 900)}><Gem l={{ at: true }} /><b>{name}</b></button>;
}
export function KingdomThread({ preserveReturnFor }) {
  const { kingdom, place, store } = useKingdom(), list = useRef(null); const id = place.node?.id;
  useEffect(() => { const el = list.current; if (el) el.scrollLeft = -el.scrollWidth; }, [id, store.variant]);
  if (store.variant === "today" || !place.node) return null;
  const { back, next } = beside(kingdom, place.node), side = (n, to) => (n ? <Link className="kg-side" to={n.href} onClick={() => preserveReturnFor?.(n.href)} aria-label={`${to === "previous" ? "החדר הקודם" : "החדר הבא"}: ${n.title}`} title={n.title}><StepArrow2029 to={to} /></Link> : <span className="kg-side is-end" aria-hidden="true"><StepArrow2029 to={to} /></span>);
  const steps = [{ id: "/", title: "הארמון", short: "הארמון", href: "/" }, ...place.path.filter((n, i, a) => i === a.length - 1 || (n.short || n.title) !== (a[i + 1].short || a[i + 1].title))], end = steps.length - 1;
  return <nav className="kg-thread" aria-label="איפה אני בארמון">{side(back, "previous")}<ol ref={list} data-long={steps.length > 3 || undefined}>{steps.map((n, i) => <li key={n.id}>{i === end ? <button type="button" aria-current="location" onClick={openAt(store, window.innerWidth > 900)}><Gem l={{ at: true }} /><span>{n.short || n.title}{place.leaf ? <em>{place.leaf}</em> : null}</span></button> : <Link to={n.href} onClick={() => preserveReturnFor?.(n.href)}><Gem l={{ here: true }} /><span>{n.short || n.title}</span></Link>}</li>)}</ol>{side(next, "next")}</nav>;
}
/** The palace over the whole page (a computer, or the name of the room), and the step back. */
export function KingdomOver() {
  const k = useKingdom(), { store } = k, theme = useThemePreset(), navigate = useNavigate(), box = useRef(null), root = document.querySelector(".sod29-root"), close = () => set({ over: null });
  useEffect(() => { if (store.over !== "palace") return undefined; const back = document.activeElement, on = e => { if (e.key === "Escape") return close(); if (e.key !== "Tab" || !box.current) return undefined;
    const all = [...box.current.querySelectorAll("a,button,summary")].filter(x => x.offsetParent), at = document.activeElement, first = all[0], last = all[all.length - 1]; if (!box.current.contains(at) || (e.shiftKey ? at === first || at === box.current : at === last)) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); } return undefined; }; document.documentElement.classList.add("kg-still"); window.addEventListener("keydown", on); box.current?.focus(); return () => { document.documentElement.classList.remove("kg-still"); window.removeEventListener("keydown", on); back?.focus?.(); }; }, [store.over]);
  if (!root || store.variant === "today") return null;
  if (store.over === "step") return <Suspense fallback={null}><Step {...k} close={close} navigate={navigate} /></Suspense>;
  return store.over === "palace" ? createPortal(<div className="kg-over" role="dialog" aria-modal="true" aria-label="הארמון החי" tabIndex={-1} ref={box} data-theme={theme}><button type="button" className="kg-x" onClick={close} aria-label="סגירה">×</button><Suspense fallback={null}><Palace {...k} go={close} start={store.focus && k.place.path[0]?.families.length ? k.place.path[0] : null} className="is-wide"><Three place={k.place} go={close} /><Legend sample={k.sample} live={k.live} /></Palace></Suspense></div>, root) : null;
}
/** Only for this preview: which reading of the map is on. */
export function KingdomChoice() {
  const k = useKingdom(), { store } = k, [, name] = VARIANTS.find(v => v[0] === store.variant), root = document.querySelector(".sod29-root"); const choice = useRef(null);
  if (!root || store.over) return null;
  return createPortal(<details className="kg-choice" ref={choice} open={!store.chosen || undefined}><summary>השוואה: <b>{name}</b></summary><div>
    <fieldset><legend>איך מתמצאים בארמון</legend>{VARIANTS.map(([id, title, line]) => <label key={id}><input type="radio" name="kg" checked={store.variant === id} onChange={() => set({ variant: id, view: "tree", chosen: true })} /><span><b>{title}</b><small>{line}</small></span></label>)}</fieldset>
    <label className="kg-check"><input type="checkbox" checked={store.journeys} onChange={e => set({ journeys: e.target.checked })} /><span>להוסיף אגף חדש לדוגמה, היכל המסעות</span></label>
    <label className="kg-check"><input type="checkbox" checked={store.sample} onChange={e => set({ sample: e.target.checked })} /><span>להראות נעיצות אישיות לדוגמה</span></label>
    <button type="button" className="r29-btn is-gold" onClick={() => { set({ chosen: true }); choice.current.open = false; if (window.innerWidth <= 900 && !["today"].includes(store.variant)) store.variant === "step" ? set({ over: "step" }) : document.querySelector(".sod29-mobile-drawer .kg-menu") || document.querySelector(".sod29-mobile-menu-trigger")?.click(); else if (store.variant !== "today") set({ over: store.variant === "step" ? "step" : "palace", focus: null }); }}>{store.variant === "today" ? "סגירה" : "פתיחה"}</button></div></details>, root);
}
