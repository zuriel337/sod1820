// The activity hall of /stats: the scene, its names and its card (ZURIEL 337, 25.12.2026). It comes only after a press, reads through the readers of the page (one shared answer each),
// draws while it is on screen, and leaves nothing behind when it is closed.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { readResearchPulse } from "../../lib/researchPulse2029.js";
import { readOpenActivity } from "../../lib/researchOpenActivity2029.js";
import { prefersReducedMotion } from "../../lib/spatial/gpuCapability.js";
import { HALL_STATIONS, HALL_WINDOWS, hallLabels, hallModel, hallWords } from "./activityHallModel2029.js";
import { createHall } from "./activityHallScene2029.js"; // this whole file is loaded after a press; a second split only adds bytes to the entry
import "./activityHall2029.css";

const LIGHT = Object.freeze({ dark: "night", light: "day", parchment: "parchment" });
const themeOf = el => LIGHT[el.closest("[data-frame-theme-preset]")?.dataset.frameThemePreset] || "night";
const quiet = read => Promise.resolve().then(read).catch(() => null);

export default function ActivityHall2029({ hours, latest, sections, bots, exact = false, onClose }) {
  const stage = useRef(null), canvas = useRef(null), hall = useRef(null), marks = useRef([]), names = useRef(null);
  const [data, setData] = useState(null), [phase, setPhase] = useState("read"), [station, setStation] = useState("site"), [win, setWin] = useState(hours), [card, setCard] = useState(null);
  const given = useRef({ latest, sections, bots });

  useEffect(() => {
    let live = true;
    (async () => {
      const [day, week, month, trends, open] = await Promise.all([...HALL_WINDOWS.map(([h]) => quiet(() => readResearchPulse(h))), quiet(() => readResearchPulse(336)), quiet(() => readOpenActivity("week"))]);
      const model = hallModel({ pulses: { 24: day, 168: week, 720: month }, trends, open, ...given.current });
      if (!live) return;
      if (!model) { setPhase("failed"); return; }
      setWin(w => (model.windows[w] ? w : model.hours[0])); setData(model); setPhase("build");
    })();
    return () => { live = false; };
  }, []);
  useEffect(() => { if (data?.windows[hours]) setWin(hours); }, [hours, data]);

  // The scene lives as long as this component. A failure of the canvas leaves the words of the page as they are.
  useEffect(() => {
    if (!data) return undefined;
    let live = true, made = null, off = [];
    const calm = prefersReducedMotion();
    const follow = () => {
      const box = stage.current; if (!made || !box) return;
      const used = [], wide = box.clientWidth, high = box.clientHeight;
      for (const m of marks.current) {
        const p = made.project(m.kind, m.i), x = Math.min(Math.max(p.x - m.w / 2, 6), wide - m.w - 6), y = p.y - m.h, r = [x - 3, y - 2, x + m.w + 3, y + m.h + 2];
        const ok = p.z < 1 && y > 6 && y + m.h < high - 8 && Math.abs(x + m.w / 2 - p.x) < m.w * .6 && !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]);
        m.el.style.visibility = ok ? "visible" : "hidden"; if (ok) { used.push(r); m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
      }
    };
    Promise.resolve().then(() => {
      if (!live) return;
      const box = stage.current, el = canvas.current;
      made = hall.current = createHall({ canvas: el, data, calm, light: themeOf(box), onFrame: follow });
      const size = () => made.resize(box.clientWidth, box.clientHeight, 0), watch = new ResizeObserver(size); size(); watch.observe(box);
      made.go("site", true); setPhase("ready");
      let seen = true; const run = () => made.run(seen && !document.hidden), near = new IntersectionObserver(list => { seen = list.at(-1).isIntersecting; run(); }); near.observe(box);
      document.addEventListener("visibilitychange", run);
      const frame = box.closest("[data-frame-theme-preset]"), theme = new MutationObserver(() => made.setLight(themeOf(box))); if (frame) theme.observe(frame, { attributes: true, attributeFilter: ["data-frame-theme-preset"] });
      const lost = () => setPhase("failed"); el.addEventListener("webglcontextlost", lost);
      let p = null; const at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      const down = e => { p = { x: e.clientX, y: e.clientY, moved: 0, mouse: e.pointerType === "mouse" }; try { el.setPointerCapture(e.pointerId); } catch { /* a pointer that already left */ } };
      const move = e => { if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.moved += Math.abs(dx) + Math.abs(dy); if (p.moved > 6) made.turn(dx, p.mouse ? dy : 0); p.x = e.clientX; p.y = e.clientY; };
      const up = e => { if (p && p.moved <= 6) { const hit = made.pick(...at(e)); tell.current(hit?.kind, hit?.i); } p = null; }, drop = () => { p = null; };
      for (const [type, fn] of [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", drop]]) el.addEventListener(type, fn);
      off = [() => watch.disconnect(), () => near.disconnect(), () => theme.disconnect(), () => document.removeEventListener("visibilitychange", run), () => el.removeEventListener("webglcontextlost", lost)];
    }).catch(() => { if (live) setPhase("failed"); });
    return () => { live = false; off.forEach(f => f()); hall.current = null; made?.dispose(); };
  }, [data]);

  const ready = phase === "ready", tell = useRef(() => {});
  tell.current = (kind, i) => {
    if (!kind) { setCard(null); hall.current?.focus(); return; }
    const [title, line, href] = hallWords(data, win, kind, i, kind === "candle" ? hall.current?.candle(i)?.item : null, exact);
    setCard({ title, line, href, id: `${kind}:${i}` }); hall.current?.focus(kind, i);
  };
  const labels = ready ? hallLabels(data, win, station, exact) : [];
  useEffect(() => { if (ready) hall.current.setWindow(win); }, [ready, win]);
  useEffect(() => { if (ready) { hall.current.go(station); hall.current.focus(); } }, [ready, station]);
  useEffect(() => {
    if (!ready) return;
    marks.current = labels.map(([kind, i], k) => { const el = names.current.children[k]; return { kind, i, el, w: el.offsetWidth, h: el.offsetHeight }; });
    hall.current.focus();
  }, [ready, win, station]);
  const go = id => { setCard(null); setStation(id); };

  return <div className="ah337" data-hall-phase={phase}>
    <div ref={stage} className="ah337-stage">
      <canvas ref={canvas} role="img" aria-label="היכל הפעילות בתלת־ממד. כל הנתונים כתובים גם בדף." />
      <div ref={names} className="ah337-names">{labels.map(([kind, i, name, figure, to]) => <button key={`${station}:${win}:${kind}:${i}`} type="button" tabIndex={-1} aria-pressed={card?.id === `${kind}:${i}`} onClick={() => (to ? go(to) : tell.current(kind, i))}><bdi>{name}</bdi>{figure ? <b>{figure}</b> : null}</button>)}</div>
      {phase === "read" || phase === "build" ? <div className="ah337-wait"><CanonicalProgress compact title="פותח את היכל הפעילות" phase={phase === "read" ? "קורא את הנתונים" : "מקים את העמודים והנרות"} /></div> : null}
      {phase === "failed" ? <p className="ah337-wait" role="status">ההיכל לא נפתח במכשיר הזה. כל הנתונים שלו מופיעים בהמשך הדף.</p> : null}
      {card ? <div className="ah337-card" role="status"><strong>{card.title}</strong><span>{card.line}</span>{card.href ? <Link to={card.href}>לפתוח</Link> : null}</div> : null}
    </div>
    {data ? <div className="ah337-foot">
      <div className="ah337-tabs" role="group" aria-label="תחנות בהיכל">{HALL_STATIONS.map(([id, name]) => <button key={id} type="button" data-station={id} aria-pressed={id === station} onClick={() => go(id)}>{name}</button>)}</div>
      <p>{HALL_STATIONS.find(([id]) => id === station)[2]}</p>
      <div className="ah337-tabs is-time" role="group" aria-label="טווח הזמן בהיכל">{HALL_WINDOWS.filter(([h]) => data.windows[h]).map(([h, name]) => <button key={h} type="button" aria-pressed={h === win} onClick={() => { setCard(null); setWin(h); }}>{name}</button>)}<button type="button" onClick={onClose}>לסגור את ההיכל</button></div>
    </div> : null}
  </div>;
}
