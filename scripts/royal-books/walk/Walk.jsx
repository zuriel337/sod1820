// The recommended way as one unbroken walk. A study for the owner's choice; no route of the product leads here.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { loadTorahRoom } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { detectWebGLSupport } from "../../../src/lib/spatial/gpuCapability.js";
import { Dock, Lights, to, useCalm } from "./frame.jsx";
import { PLACES, STOPS } from "./words.js";
import { createWalk } from "./walkScene.js";
let kept = 0; // the stop is remembered while the preview is open, also after a visit to a lens
export default function Walk({ light, setLight, search }) {
  const asked = new URLSearchParams(search).get("stop"), calm = useCalm(), host = useRef(null), scene = useRef(null), labels = useRef(null), [stop, setStop] = useState(() => (asked != null && STOPS[Number(asked)] ? Number(asked) : kept)), [near, setNear] = useState(null), [apart, setApart] = useState(false), [ready, setReady] = useState(false), [fault, setFault] = useState(() => !detectWebGLSupport()), stopNow = useRef(stop), shut = new URLSearchParams(search).has("still");
  stopNow.current = stop; kept = stop;
  useEffect(() => {
    if (fault) return undefined; setReady(false); let on = true, walk;
    try { walk = createWalk(host.current, { light, calm: calm || shut, start: stopNow.current, room: loadTorahRoom(), onRest: n => { if (on) { setStop(n); setNear(null); } }, onMove: t => { const box = labels.current; if (!box) return; const show = Math.max(0, 1 - Math.abs(t - 6) * 4); box.style.opacity = show; box.style.visibility = show ? "visible" : "hidden"; if (show) walk.where().forEach(([x, y], i) => { const el = box.children[i]; if (el) { el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`; } }); } }); } catch { setFault(true); return undefined; }
    scene.current = walk; walk.ontap((slug, name) => { if (!on) return; if (slug === "ahavat-torah") go(4); else if (slug) setNear({ slug, name }); else setNear(null); });
    walk.ready.then(() => on && setReady(true), () => on && setFault(true));
    return () => { on = false; walk.stop(); scene.current = null; };
  }, [light, calm, fault]); // eslint-disable-line
  const go = useCallback(n => { setApart(false); setNear(null); setStop(n); scene.current?.go(n); }, []);
  useEffect(() => { window.__walk = { go: (n, jump) => scene.current?.go(n, jump), t: () => scene.current?.t, apart: v => scene.current?.setApart(v) }; const key = e => { if (e.target.closest?.("input,button,a") && !/^Arrow/.test(e.key)) return; if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageDown") { e.preventDefault(); go(Math.min(STOPS.length - 1, stopNow.current + 1)); } if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageUp") { e.preventDefault(); go(Math.max(0, stopNow.current - 1)); } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [go]);
  const wheel = useRef(0), here = STOPS[stop], leave = { back: { to: to("walk", `stop=${stop}`), name: here.title } }, place = PLACES.reduce((a, [, n], i) => (stop >= n ? i : a), 0);
  return <div className="rg29 rw" data-still={shut ? "" : undefined}>
    <header className="rg-top"><h1><small>המעבר המומלץ</small>{PLACES[place][0]}</h1><Lights light={light} setLight={setLight} /></header>
    <main className="rg-stage" aria-label={`המעבר, ${here.title}`}>
      <div className="rw-view" ref={host} data-ready={ready ? 1 : 0} onWheel={e => { const now = performance.now(); if (Math.abs(e.deltaY) < 12 || now - wheel.current < 900) return; wheel.current = now; go(Math.max(0, Math.min(STOPS.length - 1, stop + (e.deltaY > 0 ? 1 : -1)))); }} />
      {!ready && !fault && <p className="rg-wait" role="status">ההיכל נבנה…</p>}
      {fault && <div className="rg-wait rw-flat"><p>המעבר הזה צריך תלת־ממד, והדפדפן הזה לא פתח אותו. אותו שילוב קיים גם בלי תלת־ממד.</p><Link to={to("gates", "route=1&gate=hall")}>לשילוב בלי תלת־ממד</Link></div>}
      <div className="rw-signs" ref={labels}>{STOPS.slice(7).map((s, i) => <button key={s.id} type="button" tabIndex={stop === 6 ? 0 : -1} onClick={() => go(7 + i)}>{s.title}</button>)}</div>
    </main>
    <section className="rg-say rw-say"><h2>{near ? near.name : here.title}</h2><p aria-live="polite">{near ? "הספר הזה פתוח בהיכל הספרים, עם העמודים והנושאים שלו." : here.text}{!near && here.world && here.apart && <>{" "}<Link className="rw-out-link" to={to("world", `from=${here.world}`)} state={leave}>לאן זה מוביל</Link></>}</p>
      <div className="rg-do">{near ? <Link className="rg-main" to={to("hall", `shelf=${near.slug}`)}>לפתוח בהיכל הספרים</Link> : <>
        {here.apart && <button type="button" className="rw-second" aria-pressed={apart} onClick={() => { scene.current?.setApart(apart ? 0 : 1); setApart(!apart); }}>{apart ? "להחזיר למקום" : here.apart}</button>}
        {here.to && <Link className="rg-main" to={to("museum", here.to)}>להיכנס למחקר</Link>}{here.models && <Link className="rg-main" to={to("models", `model=${here.models}`)}>לפתוח את ההדגמה</Link>}
        {here.act && <button type="button" className="rg-main" onClick={() => go(stop + 1)}>{here.act}</button>}
        {here.world && !here.apart && <Link className="rg-next-gate" to={to("world", `from=${here.world}`)} state={leave}>לאן זה מוביל</Link>}
        {here.gate && !here.world && <Link className="rg-next-gate" to={to("gates", `view=compare&gate=${here.gate}`)}>החלופות לשער</Link>}</>}</div>
      <nav className="rw-line" aria-label="תחנות המעבר"><button type="button" className="rw-step" aria-label="לתחנה הקודמת" disabled={!stop} onClick={() => go(stop - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19" /></svg></button>
        <ol>{PLACES.map(([name, n], i) => { const end = PLACES[i + 1]?.[1] ?? STOPS.length; return <li key={name}><button type="button" aria-current={place === i ? "step" : undefined} onClick={() => go(n)}><i>{Array.from({ length: end - n }, (_, k) => <u key={k} data-on={stop >= n + k ? 1 : undefined} />)}</i>{name}</button></li>; })}<li><Link to={to("world", `from=${here.world || "sotah"}`)} state={leave}><i><u /></i>העולם</Link></li></ol>
        <button type="button" className="rw-step" aria-label="לתחנה הבאה" disabled={stop === STOPS.length - 1} onClick={() => go(stop + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5L8 12L15 19" /></svg></button></nav></section>
    <Dock now="walk" /></div>;
}
