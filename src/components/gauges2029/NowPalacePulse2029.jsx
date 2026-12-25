// "הדופק החי של הארמון" at the head of "עכשיו" (ZURIEL 337, 25.12.2026). One measure at a time, in the drawings of the one family, with the facts of the one hook.
// It changes by itself, by a swipe, by the keyboard and by its two buttons; it waits while someone looks at it, and rests after a change by hand. A press opens the depth of a research
// measure, or the publications of the same window for what the palace added. Nothing is read for a measure: the pulse and the trends of the window, and the feed it already holds.
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import RoyalGauge2029 from "./RoyalGauges2029.jsx";
import { useTurning } from "./RoyalGaugeStage2029.jsx";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import { formsFor, he, nowMeasures } from "./gaugeModels2029.js";
import { relativeTimeLabel } from "../../lib/relativeTime2029.js";
import "./royalGauges2029.css";
import "./nowPalacePulse2029.css";

const Depth = lazy(() => import("./RoyalGaugeDepth2029.jsx"));
export const MEASURE_MS = 7000, REST_MS = 20000;
const KEY = "sod2029:now-measure", SWIPE = 34;
const kept = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } }, keep = id => { try { sessionStorage.setItem(KEY, id); } catch { /* works without a memory */ } };
/** The round starts one measure after the last one that was seen, so another opening of the window is another beginning. */
export const firstMeasure = (list, last) => { const i = list.findIndex(m => m.id === last); return i < 0 ? 0 : (i + 1) % list.length; };

const Chevron = ({ to }) => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={to === "next" ? "M14 6l-6 6 6 6" : "M10 6l6 6-6 6"} /></svg>;
const Mark = ({ m, facts }) => m.image ? <img className="np337-image" src={m.image} alt="" width="52" height="52" decoding="async" /> : <RoyalGauge2029 form={m.form} facts={{ ...facts, lead: m.lead || null, rays: m.rays }} size="line" />;
const words = m => [m.value === null ? "" : he(m.value), m.label, m.at ? `${m.under}, ${relativeTimeLabel(m.at)}` : m.under].filter(Boolean).join(" ");

/** The dome: the measures stand as lamps on one arc, and the arc turns until the chosen lamp is at the top. */
function Dome({ list, index }) {
  const n = list.length, step = Math.min(26, 150 / Math.max(5, n));
  return <span className="np337-dome" aria-hidden="true"><span className="np337-arc" />{list.map((m, i) => { let k = ((i - index) % n + n) % n; if (k > n / 2) k -= n; return <i key={m.id} data-top={k ? undefined : ""} style={{ "--turn": `${-k * step}deg`, "--far": Math.min(1, Math.abs(k) / 3.4) }} />; })}</span>;
}

const WOVEN = 3;
export default function NowPalacePulse2029({ readers, design = "thread", stream = null, at = null, onSource = null, onGo = null }) {
  const ref = useRef(null), start = useRef(null), moved = useRef(false);
  const [open, setOpen] = useState(null), [index, setIndex] = useState(null), [way, setWay] = useState(1), [over, setOver] = useState(false), [paused, setPaused] = useState(false), [byHand, setByHand] = useState(false);
  const { spec, facts } = useGaugeFacts("now", { readers, open: Boolean(open) });
  // The seats inside the river hold measures 1 to WOVEN, so its head does not repeat them.
  // A measure that stands inside the river speaks of the research; what the palace added is already the river itself.
  const fixed = at !== null, list = useMemo(() => {
    const all = facts ? nowMeasures(facts, stream || {}) : [], woven = all.filter(m => m.press.depth);
    return fixed ? woven : design === "river" ? all.filter(m => !woven.slice(1, 1 + WOVEN).includes(m)) : all;
  }, [facts, stream, fixed, design]), n = list.length;
  // A measure that joins later (the feed lands after the pulse) never moves the one on screen.
  const [first] = useState(kept), shown = n ? list[fixed ? at % n : (index === null ? firstMeasure(list, first) : Math.max(0, list.findIndex(m => m.id === index)))] : null, place = shown ? list.indexOf(shown) : 0;
  const { turning, still } = useTurning(ref, fixed || Boolean(open) || over || paused || n < 2);
  const turn = useCallback((by, hand) => { if (n < 2) return; const next = list[((place + by) % n + n) % n]; setWay(by); setIndex(next.id); keep(next.id); setByHand(hand); }, [list, n, place]);
  useEffect(() => { if (!turning) return undefined; const t = setTimeout(() => turn(1, false), byHand ? REST_MS : MEASURE_MS); return () => clearTimeout(t); }, [turning, turn, byHand]);
  const close = useCallback(() => setOpen(null), []);
  // One root for every state: what decides whether the round may turn watches this element.
  const root = { ref, "data-now-pulse": design, "aria-label": "הדופק החי של הארמון" };
  if (!shown) return <section {...root} className={`rg29 np337 ${facts ? "is-empty" : "is-waiting"}`} aria-busy={!facts}>{facts ? <a href="/stats" onClick={e => { if (onGo) { e.preventDefault(); onGo("/stats"); } }}>לסטטיסטיקת האתר</a> : <i />}</section>;
  const press = () => { if (moved.current) return; const p = shown.press; if (p.depth) setOpen(p.depth); else if (p.source && onSource) onSource(p.source); else onGo?.(p.href || "/stats"); };
  const swipe = fixed ? {} : { onPointerDown: e => { start.current = [e.clientX, e.clientY]; moved.current = false; }, onPointerUp: e => { const s = start.current; start.current = null; if (!s) return; const dx = e.clientX - s[0], dy = e.clientY - s[1];
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.4) { moved.current = true; turn(dx > 0 ? 1 : -1, true); setTimeout(() => { moved.current = false; }, 60); } }, onPointerCancel: () => { start.current = null; } };
  const arrows = e => { if (e.key === "ArrowLeft") { e.preventDefault(); turn(1, true); } else if (e.key === "ArrowRight") { e.preventDefault(); turn(-1, true); } };
  // Escape closes the depth, and only the depth: the window under it stays.
  const inside = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  const near = by => list[((place + by) % n + n) % n], button = (by, named) => <button type="button" className={`np337-step is-${by > 0 ? "next" : "back"}`} aria-label={`${by > 0 ? "למדד הבא" : "למדד הקודם"}: ${near(by).name}`} onClick={() => turn(by, true)}>{by > 0 ? null : <Chevron to="back" />}{named ? <small aria-hidden="true">{near(by).name}</small> : null}{by > 0 ? <Chevron to="next" /> : null}</button>;
  const measure = <button key={shown.id} type="button" className="np337-measure" data-measure={shown.id} data-way={way > 0 ? "next" : "back"} aria-haspopup={shown.press.depth ? "dialog" : undefined} onClick={press} aria-label={`${words(shown)}. ${shown.press.depth ? "לפתיחת הנתונים" : shown.press.source ? "להצגת הפרסומים" : "למעבר לדף"}`}>
    <span className="np337-mark"><Mark m={shown} facts={facts} /></span>
    <span className="np337-say"><span className="np337-head">{shown.value === null ? null : <bdi>{he(shown.value)}</bdi>}<b>{shown.label}</b></span><span className="np337-under">{shown.at ? <><time dateTime={shown.at}>{relativeTimeLabel(shown.at)}</time> {shown.under}</> : shown.under}</span></span>
  </button>;
  const pause = !still && n > 1 ? <button type="button" className="np337-step is-pause" aria-pressed={paused} aria-label={paused ? "להמשיך להחליף מדדים" : "לעצור את החלפת המדדים"} onClick={() => setPaused(p => !p)}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">{paused ? <path d="M16 6l-9 6 9 6z" /> : <path d="M9 7v10M15 7v10" />}</svg></button> : null;
  const run = turning && !byHand;
  return <><section {...root} className="rg29 np337" onPointerEnter={e => { if (e.pointerType === "mouse") setOver(true); }} onPointerLeave={() => setOver(false)}
    onFocus={e => { if (e.target.matches(":focus-visible")) setOver(true); }} onBlur={() => setOver(false)} onKeyDown={fixed ? undefined : arrows} {...swipe}>
    {fixed ? measure : design === "river" ? <>{measure}<span className="np337-hands">{pause}</span></> : design === "dome" ? <><Dome list={list} index={place} />{measure}<span className="np337-hands">{button(-1, true)}{pause}{button(1, true)}</span></>
      : <>{measure}<span className="np337-hands">{pause}</span>
        <span className="np337-thread" role="group" aria-label="בחירת מדד">{list.map(m => <button key={m.id} type="button" aria-label={m.name} title={m.name} aria-pressed={m === shown} onClick={() => { setWay(list.indexOf(m) >= place ? 1 : -1); setIndex(m.id); keep(m.id); setByHand(true); }}><i key={m === shown ? `${m.id}-${run}` : m.id} data-run={m === shown && run ? "" : undefined} style={{ "--ms": `${MEASURE_MS}ms` }} /></button>)}</span></>}
  </section>{open ? <span onKeyDown={inside}><Suspense fallback={null}><Depth screen="now" facts={{ ...facts, lead: shown.lead || null }} forms={formsFor(facts, [open, spec.top, ...spec.deep])} first={open} onClose={close} /></Suspense></span> : null}</>;
}
