// The private lab of the royal number journey: examples to choose from. Never imported by a product entry point.
import React, { StrictMode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { loadTorahRoom } from "../../src/components/books2029/royal/torahRoom2029.js";
import { setThemePreset, useThemePreset } from "../../src/lib/themePreset2029.js";
import { DESIGN_V2_PALETTES } from "../../src/lib/paletteTokens2029.js";
import { royalRoomVars } from "../../src/lib/royalRoom2029.js";
import "../../src/components/experience2029/royal2029.css";
import "../../src/components/books2029/royal/royalMuseum2029.css";
import "./lab.css";
import Gate, { GATES } from "./gates.jsx";
import { buildStations } from "./stations.jsx";
import { CAPABILITIES } from "./capabilities.js";
import { NUMBERS, SAMPLES, TAKEN } from "./data.js";
import { he, torahPlaces, trueVerses } from "./value.js";

// The preview is served from a folder: the two files of the Torah room stay beside the page.
const real = window.fetch.bind(window);
window.fetch = (input, init) => real(typeof input === "string" && input.startsWith("/book-data/") ? `.${input}` : input, init);

const LIGHTS = [["dark", "לילה"], ["parchment", "קלף"], ["light", "יום"]];
const KEY = "royal-number-lab";
const readStore = () => { try { return new Map(JSON.parse(sessionStorage.getItem(KEY) || "[]")); } catch { return new Map(); } };
const fromHash = () => { const m = /^#n-(\d{1,6})(?:-([a-z]+))?$/.exec(window.location.hash); return m ? { n: Number(m[1]), station: m[2] || null } : null; };
const setHash = h => { try { window.history.replaceState(window.history.state, "", h); } catch { /* the frame keeps its own address */ } };

function useCalm() { const [calm, set] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches); useEffect(() => { const q = window.matchMedia("(prefers-reduced-motion: reduce)"), on = () => set(q.matches); q.addEventListener("change", on); return () => q.removeEventListener("change", on); }, []); return calm; }

/* A station is built only when it comes near; its room is kept for it so nothing jumps. */
function Station({ s, index, force, props, onSeen }) {
  const box = useRef(null), [near, setNear] = useState(false);
  useEffect(() => {
    const load = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); load.disconnect(); } }, { rootMargin: "500px 0px" });
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) onSeen(s.id); }, { rootMargin: "-45% 0px -50% 0px" });
    load.observe(box.current); seen.observe(box.current);
    return () => { load.disconnect(); seen.disconnect(); };
  }, [s.id, onSeen]);
  return <section ref={box} id={`station-${s.id}`} className="rn-station" data-station={s.id} aria-labelledby={`h-${s.id}`}>
    <header><h2 id={`h-${s.id}`} className="arb29-display">{s.name}</h2></header>
    <div className="rn-body">{near || force ? s.render(props) : <p className="rn-wait">נבנה כשמתקרבים…</p>}</div>
    <dl className="rn-four">
      <div><dt>מה רואים</dt><dd>{s.see}</dd></div><div><dt>איך חושב</dt><dd>{s.how}</dd></div><div><dt>מה המקור</dt><dd>{s.from}</dd></div>
    </dl>
  </section>;
}

function Lab() {
  const light = useThemePreset(), calm = useCalm();
  const store = useRef(null); if (!store.current) store.current = readStore();
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify([...store.current])); } catch { /* private mode */ } };
  const [n, setN] = useState(() => fromHash()?.n || 358), [kind, setKind] = useState("stones"), [view, setView] = useState(() => (window.location.hash === "#map" ? "map" : "journey"));
  const [room, setRoom] = useState(null), [fault, setFault] = useState(false), [seen, setSeen] = useState(null), [force, setForce] = useState(false), [trail, setTrail] = useState([]), [typed, setTyped] = useState("");
  const pending = useRef(fromHash()?.station ? { station: fromHash().station, offset: -56 } : null);
  useEffect(() => { loadTorahRoom().then(setRoom, () => setFault(true)); }, []);
  useEffect(() => { window.addEventListener("pagehide", save); const t = setInterval(save, 1500); return () => { window.removeEventListener("pagehide", save); clearInterval(t); }; }, []); // eslint-disable-line
  const data = NUMBERS[n] || null, places = useMemo(() => (room ? torahPlaces(room, n, trueVerses(n, data?.verses)) : null), [room, n, data]);
  const stations = useMemo(() => buildStations({ n, data, room, places }), [n, data, room, places]);
  const onSeen = useCallback(id => setSeen(id), []);
  const top = id => { const el = document.getElementById(`station-${id}`); return el ? el.getBoundingClientRect().top + window.scrollY : 0; };
  const jump = useCallback((station, offset = -56) => { setView("journey"); setForce(true); pending.current = { station, offset }; setHash(`#n-${n}-${station}`); setTrail(t => [...t]); }, [n]);
  // A jump or a return lands after the stations are built, on the same station at the same place in it.
  useLayoutEffect(() => {
    const p = pending.current; if (!p || !room || view !== "journey") return;
    if (!force) { setForce(true); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => { window.scrollTo({ top: top(p.station) + p.offset, behavior: "auto" }); }));
    pending.current = null;
  }, [room, view, force, trail, stations]);
  const enter = (m, station = null) => { setForce(false); setSeen(null); setN(m); setHash(`#n-${m}`); if (!station) window.scrollTo(0, 0); };
  const go = (m, from) => { setTrail(t => [...t, { n, station: from, offset: window.scrollY - top(from) }]); enter(m); };
  const back = () => { const last = trail.at(-1); pending.current = { station: last.station, offset: last.offset }; setTrail(t => t.slice(0, -1)); setView("journey"); setForce(true); setN(last.n); setHash(`#n-${last.n}-${last.station}`); };
  const submit = e => { e.preventDefault(); const m = Number(typed); if (Number.isInteger(m) && m >= 2 && m <= 100000) { setTrail([]); enter(m); setTyped(""); } };
  const props = { n, data, room, store: store.current, calm, go };
  const name = id => stations.find(s => s.id === id)?.name;
  return <div className="arb29 rn" dir="rtl" style={royalRoomVars(DESIGN_V2_PALETTES[light])}>
    <header className="rn-top">
      <div className="rn-choose" role="group" aria-label="מספר לדוגמה">{SAMPLES.map(m => <button key={m} type="button" className="r29-btn" aria-pressed={n === m} onClick={() => { setTrail([]); enter(m); setView("journey"); }}>{he(m)}{m === 1041 ? " · דל" : m === 358 ? " · עשיר" : ""}</button>)}</div>
      <form onSubmit={submit}><label htmlFor="rn-n">מספר אחר</label><input id="rn-n" placeholder="מספר אחר" inputMode="numeric" pattern="[0-9]*" value={typed} onChange={e => setTyped(e.target.value)} /><button className="r29-btn" type="submit">להיכנס</button></form>
      <div className="rn-choose" role="group" aria-label="ערכת תאורה">{LIGHTS.map(([id, label]) => <button key={id} type="button" className="r29-btn" aria-pressed={light === id} onClick={() => setThemePreset(id)}>{label}</button>)}
        <button type="button" className="r29-btn" aria-pressed={view === "map"} onClick={() => { const next = view === "map" ? "journey" : "map"; setView(next); setHash(next === "map" ? "#map" : `#n-${n}`); window.scrollTo(0, 0); }}>מפת היכולות</button></div>
    </header>
    {view === "map" ? <main className="rn-map"><h1 className="arb29-display">כל היכולות של דף המספר, ואיפה הן</h1>
      <p>נקרא מקוד דף המספר ב־main. ״בדף המספר״ פירושו שלא נבנה כאן: היכולת נשארת שם ולא נעלמת.</p>
      {CAPABILITIES.map(g => <section key={g.group}><h2 className="arb29-display">{g.group}</h2><ul>{g.items.map(([what, where, note]) => <li key={what}><span>{what}{note && <small>{note}</small>}</span>{where === "page" ? <a href={`https://sod1820.co.il/number/${n}`} target="_blank" rel="noreferrer">בדף המספר</a> : name(where) ? <button type="button" className="r29-btn" onClick={() => jump(where)}>בתחנה ״{name(where)}״</button> : <em>אין ל־{he(n)} חומר לתחנה הזאת</em>}</li>)}</ul></section>)}
    </main> : <>
      <div className="rn-gates" role="group" aria-label="שלוש דוגמאות לכניסה"><p>שלוש כניסות לבחירה:</p>{GATES.map(([id, label]) => <button key={id} type="button" className="r29-btn" aria-pressed={kind === id} onClick={() => setKind(id)}>{label}</button>)}</div>
      <main>
        {fault && <p className="rn-none" role="alert">נוסח התורה לא נטען. רענון הדף ינסה שוב.</p>}
        <Gate kind={kind} n={n} room={room} places={places || []} calm={calm} stations={stations} onEnter={id => jump(id)} />
        {!data && <p className="rn-none">לפריוויו נשמרו נתונים רק ל־358, 1,820 ו־1,041. ל־{he(n)} מוצג מה שהמנוע מחשב מתוך התורה והחשבון.</p>}
        <nav className="rn-spine" aria-label={`התחנות של ${he(n)}`}>{stations.map(s => <button key={s.id} type="button" aria-current={seen === s.id ? "step" : undefined} onClick={() => jump(s.id)}>{s.name}</button>)}</nav>
        <div className="rn-journey">{room && stations.map((s, i) => <Station key={`${n}:${s.id}`} s={s} index={i} force={force} props={props} onSeen={onSeen} />)}</div>
        <p className="rn-taken">נתוני דוגמה נקראו ב־{TAKEN}. הפריוויו אינו מחובר למסד.</p>
      </main></>}
    {trail.length > 0 && <button type="button" className="rn-back r29-btn is-primary" onClick={back}>חזרה ל־{he(trail.at(-1).n)}, לאותה תחנה</button>}
  </div>;
}

createRoot(document.getElementById("root")).render(<StrictMode><Lab /></StrictMode>);
