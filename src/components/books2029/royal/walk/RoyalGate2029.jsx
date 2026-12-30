// The gate of a royal page: one still of the approved walk, and the walk itself in the same place when it is asked for.
// The still is a picture (nothing of three.js is read with the page); a press opens the walk, and the address keeps the stop.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import CanonicalProgress from "../../../CanonicalProgress.jsx";
import { AHAVAT_BOOK_PATH, AHAVAT_MUSEUM_PATH } from "../../../../data/ahavatParts2029.js";
import { detectWebGLSupport, prefersReducedMotion } from "../../../../lib/spatial/gpuCapability.js";
import { useThemePreset } from "../../../../lib/themePreset2029.js";
import { PLACES, STOPS } from "./words.js";
import "./royalGate2029.css";

const STILLS = import.meta.glob("./stills/*.webp", { eager: true, query: "?url", import: "default" });
const still = (name, light, size) => STILLS[`./stills/${name}-${light}-${size}.webp`];
const Turn = ({ back }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={back ? "M9 5L16 12L9 19" : "M15 5L8 12L15 19"} /></svg>;

function Live({ light, stop, apart, onStop, onTap, onReady, onFault }) {
  const host = useRef(null), walk = useRef(null), signs = useRef(null), said = useRef({}), now = useRef(stop);
  now.current = stop; said.current = { onStop, onTap, onReady, onFault };
  useEffect(() => {
    let on = true, made = null;
    import("./walkScene.js").then(({ createWalk, loadTorahRoom }) => {
      if (!on) return undefined;
      made = createWalk(host.current, { light, calm: prefersReducedMotion(), start: now.current, room: loadTorahRoom(), onRest: n => { if (on && n !== now.current) said.current.onStop(n); },
        // The six bodies carry their names while the walk stands among them.
        onMove: t => { const box = signs.current; if (!box) return; const show = Math.max(0, 1 - Math.abs(t - 6) * 4); box.style.opacity = show; box.style.visibility = show ? "visible" : "hidden"; if (show && made) made.where().forEach(([x, y], i) => { const el = box.children[i]; if (el) { el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`; } }); } });
      walk.current = made; made.ontap((slug, name) => on && said.current.onTap(slug, name));
      return made.ready.then(() => on && said.current.onReady());
    }).catch(() => on && said.current.onFault());
    return () => { on = false; made?.stop(); walk.current = null; };
  }, [light]);
  useEffect(() => { walk.current?.go(stop); }, [stop]);
  useEffect(() => { walk.current?.setApart(apart ? 1 : 0); }, [apart, stop]);
  return <><div ref={host} className="arg29-live" aria-hidden="true" /><div className="arg29-signs" ref={signs}>{STOPS.slice(7).map((s, i) => <button key={s.id} type="button" tabIndex={stop === 6 ? 0 : -1} onClick={() => onStop(7 + i)}>{s.title}</button>)}</div></>;
}

/** `onBook` gets a book that was pressed in the live walk; the page then leaves the walk and shows the book in one step of its own address.
 *  `picture` names the still, `at` is the stop of the walk that it shows, `children` are the page's own words beside it. */
export default function RoyalGate2029({ picture, at, alt, onBook, beside, bookOpen = true, enter, children }) {
  const light = useThemePreset(), location = useLocation(), navigate = useNavigate(), asked = new URLSearchParams(location.search).get("walk"), stop = asked != null && /^\d+$/.test(asked) && STOPS[Number(asked)] ? Number(asked) : null;
  const [state, setState] = useState("still"), [apart, setApart] = useState(false), words = useRef(null), live = stop != null, here = live ? STOPS[stop] : null;
  const to = useCallback((n, replace) => { const q = new URLSearchParams(location.search); if (n == null) q.delete("walk"); else q.set("walk", n); const text = q.toString(); navigate(`${location.pathname}${text ? `?${text}` : ""}${location.hash}`, { replace, state: location.state, preventScrollReset: true }); }, [location, navigate]);
  const go = n => { setApart(false); to(Math.max(0, Math.min(STOPS.length - 1, n)), true); };
  useEffect(() => { setState(live ? (detectWebGLSupport() ? "loading" : "fault") : "still"); }, [live]);
  useEffect(() => { if (live) words.current?.focus({ preventScroll: true }); }, [live]);
  // `bookOpen`: a book that was closed keeps its place in the hall, and no door is offered into it.
  const atBook = bookOpen && stop === 4 && location.pathname !== AHAVAT_BOOK_PATH, place = live ? PLACES.reduce((a, [, n], i) => (stop >= n ? i : a), 0) : 0;
  return <section className="arg29" data-live={live || undefined} aria-label={live ? `מעבר חי: ${here.title}` : undefined}>
    <div className="arg29-stage">
      <picture data-on={state !== "ready" || undefined}><source media="(max-width:760px)" srcSet={still(picture, light, "t")} width="780" height="860" /><img src={still(picture, light, "w")} width="1320" height="780" alt={live ? "" : alt} fetchPriority="high" decoding="async" draggable="false" /></picture>
      {live && state !== "fault" && <Live {...{ light, stop, apart }} onStop={go} onTap={(slug) => { if (slug === "ahavat-torah") go(Math.max(4, stop)); else if (slug) onBook?.(slug); }} onReady={() => setState("ready")} onFault={() => setState("fault")} />}
      {state === "loading" && <div className="arg29-wait"><CanonicalProgress compact title="פותח את המעבר החי" /></div>}
    </div>
    {!live ? <div className="arg29-say">{children}<div className="arg29-open"><button className={enter && "r29-btn is-primary"} type="button" onClick={() => { to(at, false); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V10Q5 3 12 3Q19 3 19 10V21M9 21V12Q9 9 12 9Q15 9 15 12V21" /></svg>{enter ? enter : "ללכת בתוך ההיכל"}</button>{beside}</div></div>
      : <div className="arg29-say arg29-walk">
        <h2 ref={words} tabIndex={-1} className="arb29-display">{here.title}</h2>
        <p aria-live="polite">{state === "fault" ? "הדפדפן הזה לא פתח תלת־ממד. המילים והדרך נשארות כאן." : here.text}</p>
        <div className="arb29-actions">
          {bookOpen && here.to && <Link className="r29-btn is-primary arg29-main" to={`${AHAVAT_MUSEUM_PATH}?${here.to}`}>להיכנס למחקר</Link>}
          {atBook && <Link className="r29-btn is-primary arg29-main" to={AHAVAT_BOOK_PATH}>לעמוד הספר</Link>}
          {here.act && <button type="button" className={(bookOpen && here.to) || atBook ? "r29-btn" : "r29-btn is-primary"} onClick={() => go(stop + 1)}>{here.act}</button>}
          {here.apart && state !== "fault" && <button type="button" className="r29-btn" aria-pressed={apart} onClick={() => setApart(!apart)}>{apart ? "להחזיר למקום" : here.apart}</button>}
        </div>
        <nav className="arg29-line" aria-label="תחנות המעבר"><button type="button" aria-label="לתחנה הקודמת" disabled={!stop} onClick={() => go(stop - 1)}><Turn back /></button>
          <ol>{PLACES.map(([name, n], i) => { const end = PLACES[i + 1]?.[1] ?? STOPS.length; return <li key={name} style={{ "--steps": end - n }}><button type="button" aria-current={place === i ? "step" : undefined} onClick={() => go(n)}><i aria-hidden="true">{Array.from({ length: end - n }, (_, k) => <u key={k} data-on={stop >= n + k || undefined} />)}</i>{name}</button></li>; })}</ol>
          <button type="button" aria-label="לתחנה הבאה" disabled={stop === STOPS.length - 1} onClick={() => go(stop + 1)}><Turn /></button></nav>
        <div className="hall-beside"><button type="button" className="arg29-close" onClick={() => to(null, false)}>לצאת מן המעבר</button>{beside}</div>
      </div>}
  </section>;
}
