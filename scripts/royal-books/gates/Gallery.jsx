// The gallery of gates: one stage, six studies, three lights. A review page; it is not a route and holds no decision.
import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FOOT, GATES, HEAD, LIGHTS } from "./kit.jsx";
import { VERDICTS, WAYS, BLENDS, PICK, ROUTE } from "./verdict.js";
import { light as lamp } from "../lamp.js";
import "./gates.css";
const load = { song: () => import("./SongWall.jsx"), letter: () => import("./OpenLetter.jsx"), stand: () => import("./Standpoint.jsx"), lamp: () => import("./LampLight.jsx"), paper: () => import("./PaperPalace.jsx"), wheel: () => import("./LetterWheel.jsx") };
const Scene = Object.fromEntries(Object.entries(load).map(([id, get]) => [id, lazy(get)]));
const SIGN = { song: "M3 5h7M14 5h7M3 10h3M9.5 10h5M18 10h3M3 15h7M14 15h7M3 20h3M9.5 20h5M18 20h3", letter: "M5 5H19V17Q19 20 16 20H8Q5 20 5 17V5M9 9H15V16H9Z", stand: "M5 6h0M10 4h0M15 5h0M19 8h0M7 11h0M12 10h0M17 13h0M5 17h0M10 16h0M14 19h0M19 18h0", lamp: "M12 3Q17 9 15.5 13A4 4 0 0 1 8.5 13Q7.5 9 12 3M9 20H15", paper: "M3 20H21M6 20V9H18V20M9 9V5H15V9M12 20V14", wheel: "M12 3A9 9 0 1 1 12 21A9 9 0 1 1 12 3M12 3L18.5 18.5M12 3L5.5 18.5M3 12L18.5 18.5M21 12L5.5 18.5" };
const Sign = ({ id }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={SIGN[id]} /></svg>;
const LAMPS = { dark: "M19 14.5A7.5 7.5 0 1 1 9.5 5A6 6 0 0 0 19 14.5Z", parchment: "M7 4H17Q19 4 19 6V18Q19 20 17 20H8Q5 20 5 17.5H15M9 9H15M9 13H15", light: "M12 8A4 4 0 1 1 12 16A4 4 0 1 1 12 8M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7 7M17 17L18.7 18.7M18.7 5.3L17 7M7 17L5.3 18.7" };
const pickOf = (list, value, first) => (list.some(x => x.id === value) ? value : first);
export default function Gallery({ base, search = window.location.search, lights: held, dock = null, lead = null }) {
  const [asked] = useState(() => new URLSearchParams(search));
  const [way, setWay] = useState(() => pickOf(WAYS, asked.get("way"), (asked.get("route") === "1" && ROUTE.find(([g]) => g === asked.get("gate"))?.[1]) || "song")), [gate, setGate] = useState(() => pickOf(GATES, asked.get("gate"), "section")), own = useState(() => pickOf(LIGHTS, asked.get("light"), "dark")), [light, setLight] = held || own, [open, setOpen] = useState(asked.get("open") === "1"), [view, setView] = useState(asked.get("view") || "stage");
  const [calm, setCalm] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches), stage = useRef(null), [size, setSize] = useState(null), here = WAYS.findIndex(w => w.id === way), [note, setNote] = useState(null), say = WAYS[here].say[light]?.[gate] || WAYS[here].say[gate], [route, setRoute] = useState(asked.get("route") === "1"), step = ROUTE.findIndex(([g]) => g === gate), next = route ? GATES.find(g => g.id === ROUTE[step + 1]?.[0]) : GATES[GATES.findIndex(g => g.id === gate) + 1];
  useEffect(() => { const q = window.matchMedia("(prefers-reduced-motion: reduce)"), on = () => setCalm(q.matches); q.addEventListener("change", on); return () => q.removeEventListener("change", on); }, []);
  useLayoutEffect(() => lamp(light), [light]);
  useLayoutEffect(() => { if (view !== "stage") return undefined; const el = stage.current, see = () => setSize({ w: el.clientWidth, h: el.clientHeight }); see(); const watch = new ResizeObserver(see); watch.observe(el); return () => watch.disconnect(); }, [view]);
  const go = (to = {}) => { const on = to.route ?? (route && !to.way && !to.view); setRoute(on); setOpen(false); if (to.way) setWay(to.way); if (to.gate) { setGate(to.gate); if (on) setWay(ROUTE.find(([g]) => g === to.gate)[1]); } if (to.light) setLight(to.light); setView(to.view || "stage"); };
  const onBook = () => go({ gate: "book" }), Stage = Scene[way];
  // A sideways stroke on the words moves to the next study; the stage itself belongs to the gate.
  const from = useRef(null), stroke = { onPointerDown: e => { from.current = [e.clientX, e.clientY]; }, onPointerUp: e => { if (!from.current) return; const dx = e.clientX - from.current[0], dy = e.clientY - from.current[1]; from.current = null; if (Math.abs(dx) > 60 && Math.abs(dy) < 50) go({ way: WAYS[(here + (dx > 0 ? 1 : 5)) % 6].id }); } };
  const lights = <div className="rg-lights" role="group" aria-label="ערכת תאורה">{LIGHTS.map(l => <button key={l.id} type="button" aria-pressed={light === l.id} onClick={() => setLight(l.id)} aria-label={l.label} title={l.label}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={LAMPS[l.id]} /></svg></button>)}</div>;
  return <div className="rg29" style={{ "--room": `${size ? size.h - HEAD - FOOT : 480}px` }} data-view={view} data-way={way} data-still={asked.get("still") ?? undefined}>
    <header className="rg-top"><h1>{view === "stage" ? <><small>{route ? `השילוב, שער ${step + 1} מתוך 4` : `חלופה ${here + 1} מתוך 6`}</small>{WAYS[here].title}</> : view === "compare" ? "זו ליד זו" : "הדירוג"}</h1>{lights}</header>
    {view === "stage" && <><main className="rg-stage" ref={stage} data-light={light} aria-label={`${WAYS[here].title}, ${GATES.find(g => g.id === gate).title}`}>{size && <Suspense fallback={<p className="rg-wait" role="status">השער נבנה…</p>}><Stage key={way} {...{ gate, light, open, setOpen, calm, onBook, blend: route, tell: setNote, w: size.w, h: size.h }} /></Suspense>}</main>
      <section className="rg-say" {...stroke}><h2>{GATES.find(g => g.id === gate).title}</h2><p aria-live="polite">{note?.text || say[open ? 1 : 0]}</p><div className="rg-do"><button type="button" className="rg-main" onClick={() => setOpen(!open)}>{open ? "לסגור" : note?.act || say[2]}</button>{open && next && <button type="button" className="rg-next-gate" onClick={() => go({ gate: next.id })}>{next.to}</button>}</div></section></>}
    {view !== "stage" && <main className="rg-sheet" key={view}><div className="rg-gates" role="group" aria-label="מה להציג"><button type="button" aria-pressed={view === "compare"} onClick={() => go({ view: "compare" })}>תמונות זו ליד זו</button><button type="button" aria-pressed={view === "rank"} onClick={() => go({ view: "rank" })}>דירוג והמלצה</button></div>{view === "compare" ? <Compare {...{ gate, setGate, go, lead }} /> : <Rank {...{ go, base, light }} />}</main>}
    <nav className="rg-dock" aria-label="הגלריה">
      {view === "stage" && <div className="rg-gates" role="group" aria-label="ארבעת השערים">{(route ? ROUTE.map(([id]) => GATES.find(g => g.id === id)) : GATES).map(g => <button key={g.id} type="button" aria-pressed={gate === g.id} onClick={() => go({ gate: g.id })}>{g.short}</button>)}</div>}
      <div className="rg-ways"><div role="group" aria-label="שש החלופות">{WAYS.map(w => <button key={w.id} type="button" aria-pressed={view === "stage" && way === w.id} onClick={() => go({ way: w.id })}><Sign id={w.id} />{w.short}</button>)}</div>
        <button type="button" aria-pressed={view !== "stage"} onClick={() => go({ view: "compare" })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4H9V20H4ZM15 4H20V20H15Z" /></svg>השוואה</button></div>
    {dock}</nav></div>;
}
function Compare({ gate, setGate, go, lead }) {
  const [opened, setOpened] = useState(false);
  return <><div className="rg-pick"><div className="rg-gates" role="group" aria-label="איזה שער להשוות">{GATES.map(g => <button key={g.id} type="button" aria-pressed={gate === g.id} onClick={() => setGate(g.id)}>{g.short}</button>)}</div><div className="rg-gates" role="group" aria-label="מצב השער"><button type="button" aria-pressed={!opened} onClick={() => setOpened(false)}>סגור</button><button type="button" aria-pressed={opened} onClick={() => setOpened(true)}>פתוח</button></div></div>
    {lead?.(gate)}<p className="rg-note">כל שורה היא חלופה אחת בלילה, בקלף וביום. נגיעה בתמונה פותחת אותה חיה באותה תאורה.</p>
    {WAYS.map(w => <section key={w.id} className="rg-row"><h2>{w.title}</h2><div>{LIGHTS.map(l => <button key={l.id} type="button" onClick={() => go({ way: w.id, light: l.id, gate })} aria-label={`${w.title}, ${l.label}`}><img src={`./shots/${w.id}-${gate}-${opened ? "open" : "shut"}-${l.id}.webp`} alt="" width="390" height="500" loading="lazy" /><span>{l.label}</span></button>)}</div></section>)}
  </>;
}
function Rank({ go, base, light }) {
  return <div className="rg-rank"><section className="rg-lead"><h2>{PICK.title}</h2>{PICK.text.slice(0, 1).map(t => <p key={t}>{t}</p>)}<button type="button" className="rg-main" onClick={() => go({ route: true, gate: ROUTE[0][0] })}>לעבור את השילוב, שער אחרי שער</button>{PICK.text.slice(1).map(t => <p key={t}>{t}</p>)}</section>
    <ol>{VERDICTS.map(v => { const w = WAYS.find(x => x.id === v.id); return <li key={v.id}><button type="button" className="rg-shot" onClick={() => go({ way: v.id })} aria-label={`לפתוח את ${w.title}`}><img src={`./shots/${v.id}-${v.gate}-${v.open ? "open" : "shut"}-${light}.webp`} alt="" width="390" height="500" loading="lazy" /></button><div><h3>{w.title}<b>{v.score.toFixed(1)}</b></h3><p>{v.good}</p><p className="less">{v.less}</p></div></li>; })}</ol>
    <section className="rg-blends"><h2>איך אפשר לשלב</h2><dl>{BLENDS.map(b => <div key={b.title}><dt>{b.title}</dt><dd>{b.text}</dd></div>)}</dl></section>
    <section><h2>חלופת הבסיס</h2><p>ההיכל והמוזיאון שנבנו קודם נשמרו כמו שהם, עם כל העדשות והמחקרים.</p><a href={base} target="_blank" rel="noreferrer">לפתוח את חלופת הבסיס</a></section></div>;
}
