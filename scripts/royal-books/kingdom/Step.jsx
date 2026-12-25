// The step back. The room the visitor stands in moves away and becomes a lit window of the palace, still itself; beside it stand its neighbours, and one more
// step shows the whole space, and one more the whole palace. A window is a door: a touch goes in.
import React, { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "../../../src/components/experience2029/NavigationIcon2029.jsx";
import { prefersReducedMotion } from "../../../src/lib/spatial/gpuCapability.js";
import { planOf } from "./plan.js";
import { row } from "./kingdom.js";
import { Gem, Lights } from "./Tree.jsx";
const Palace = lazy(() => import("./Palace.jsx"));

// The pictures of the rooms that the Hall already has; a room without one keeps its sign and its lamp.
const PICTURES = ["gematria", "gatam", "math", "cross", "tanakh", "trials", "cipher", "calculator", "methods"];
const Window = ({ node, l, iconOf, live, onGo, small }) => <button type="button" className={`kg-win${small ? " is-small" : ""}${l.at ? " is-at" : ""}${l.building ? " is-building" : ""}`} data-live={live || undefined} disabled={l.building} onClick={() => onGo(node, live)}>
  <span className="kg-arch" data-picture={PICTURES.includes(node.id) || undefined} style={{ "--at": PICTURES.indexOf(node.id) }}>{!PICTURES.includes(node.id) && <Icon name={iconOf(node)} size={small ? 24 : 54} />}</span><span className="kg-win-name">{node.short && small ? node.short : node.title}</span><Lights l={l} /></button>;
export default function Step({ kingdom, place, lights, close, navigate }) {
  const node = place.node || kingdom.spaces[0], stage = useMemo(() => [...document.querySelectorAll(".sod29-main-stage,.sod29-content")].find(el => el.getBoundingClientRect().width > 0), []), box = useRef(null), calm = prefersReducedMotion();
  const first = node.kind === "room" ? 0 : node.kind === "family" ? 1 : node.families.length ? 1 : 2, [level, setLevel] = useState(first), [away, setAway] = useState(false), leaving = useRef(false), space = place.path[0] || node, family = node.kind === "room" ? node.up : null;
  const floors = useMemo(() => planOf(kingdom).buildings.find(b => b.space === space)?.floors || [], [kingdom, space]), iconOf = n => n.icon || n.up?.icon || space.icon;
  // The live room: the page itself, scaled into its window. Nothing is copied, and nothing is drawn again.
  const fit = target => { const s = stage.style, vw = window.innerWidth, top = document.querySelector(".sod29-header")?.getBoundingClientRect().bottom || 64; if (!fit.home) { const r = stage.getBoundingClientRect(); fit.home = { x: r.left, y: r.top }; } const { x, y } = fit.home, h = window.innerHeight - top;
    if (!target) { s.transform = "translate(0px,0px) scale(1)"; s.clipPath = `path("M${-x} ${top - y + h}L${-x} ${top - y}C${-x} ${top - y} ${-x} ${top - y} ${-x + vw / 2} ${top - y}C${vw - x} ${top - y} ${vw - x} ${top - y} ${vw - x} ${top - y}L${vw - x} ${top - y + h}Z")`; return; }
    const w = target.getBoundingClientRect(), k = Math.max(w.width / Math.min(vw, 760), w.height / h), seen = w.width / k, off = (vw - seen) / 2, tall = w.height / k, r = seen / 2, a = r * .62; s.transform = `translate(${w.left + (x - off) * k - x}px,${w.top + (y - top) * k - y}px) scale(${k})`;
    const L = off - x, R = L + seen, T = top - y, B = T + tall; s.clipPath = `path("M${L} ${B}L${L} ${T + r}C${L} ${T + r - a} ${L + r - a} ${T} ${L + r} ${T}C${L + r + a} ${T} ${R} ${T + r - a} ${R} ${T + r}L${R} ${B}Z")`; };
  const lay = useRef(fit); lay.current = lay.current.home ? Object.assign(fit, { home: lay.current.home }) : fit;
  useLayoutEffect(() => { document.documentElement.classList.add("kg-stepping", "kg-still"); const s = stage.style, kept = s.cssText; s.transformOrigin = "0 0"; lay.current(null); stage.getBoundingClientRect(); s.transition = calm ? "none" : "transform .72s cubic-bezier(.3,.75,.2,1),clip-path .72s cubic-bezier(.3,.75,.2,1),opacity .4s .18s"; requestAnimationFrame(() => setAway(true));
    return () => { s.cssText = kept; document.documentElement.classList.remove("kg-stepping", "kg-still"); }; }, [stage, calm]);
  useLayoutEffect(() => { if (!away || leaving.current) return undefined; const put = () => { const w = box.current?.querySelector("[data-live] .kg-arch"); w?.scrollIntoView({ block: "nearest", inline: "center" }); if (w) lay.current(w); stage.style.opacity = w && level === 0 ? 1 : 0; }; put(); const at = box.current?.querySelector(".kg-steps-body"); at?.addEventListener("scroll", put, { passive: true, capture: true }); window.addEventListener("resize", put); return () => { at?.removeEventListener("scroll", put, { capture: true }); window.removeEventListener("resize", put); }; }, [away, level, stage]);
  const home = () => { leaving.current = true; stage.style.opacity = 1; lay.current(null); setAway(false); setTimeout(close, calm ? 0 : 700); };
  const enter = (to, live) => { if (live) return home(); if (leaving.current) return undefined; leaving.current = true; const w = box.current?.querySelector(`[data-go="${CSS.escape(to.id)}"] .kg-arch`), r = w?.getBoundingClientRect(); if (r && !calm) { const el = box.current; el.style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`; el.style.transition = "transform .5s cubic-bezier(.5,0,.8,.5),opacity .5s ease-in"; el.style.transform = "scale(3.2)"; el.style.opacity = "0"; stage.style.opacity = 0; } setTimeout(() => { navigate(to.href); close(); }, calm || !r ? 0 : 430); return undefined; };
  useEffect(() => { const on = e => { if (e.key === "Escape") home(); }; window.addEventListener("keydown", on); box.current?.querySelector(".kg-steps button")?.focus({ preventScroll: true }); return () => window.removeEventListener("keydown", on); });
  const levels = [family && [0, family.short || family.title], space.families.length && [1, space.short || space.title], [2, "כל הארמון"]].filter(Boolean), win = (n, small) => <li key={n.id} data-go={n.id}><Window {...{ node: n, small, iconOf, l: lights(n), live: n === node, onGo: enter }} /></li>;
  return createPortal(<div className={`kg-stepback${away ? " is-on" : ""}`} role="dialog" aria-modal="true" aria-label="צעד אחורה" ref={box} data-level={level}>
    <div className="kg-steps"><button type="button" className="kg-return" onClick={home}>חזרה לחדר</button><ol>{levels.map(([i, title]) => <li key={i}><button type="button" aria-current={level === i ? "step" : undefined} onClick={() => setLevel(i)}><Gem l={level === i ? { at: true } : { here: true }} />{title}</button></li>)}</ol></div>
    <div className="kg-steps-body">{level === 0 ? <ul className="kg-row-of-windows">{row(kingdom, node).map(n => win(n))}</ul>
      : level === 1 ? <div className="kg-facade"><i className="kg-cupola" aria-hidden="true" />{node === space && <ul className="kg-floor is-gate">{win(node)}</ul>}{[...floors].reverse().map((f, i) => <section key={i}><h3>{f.family.title}</h3><ul className="kg-floor">{f.rooms.map(n => win(n, true))}</ul></section>)}</div>
        : <Suspense fallback={null}><Palace {...{ kingdom, place, lights }} go={(href, real) => { if (real !== undefined || href) enter({ id: href, href }); }} /></Suspense>}</div>
    {level < 2 && <button type="button" className="r29-btn is-gold kg-more" onClick={() => setLevel(level + 1)}>עוד צעד אחורה</button>}
  </div>, document.querySelector(".sod29-main") || stage.parentElement);
}
