// The entrance of the laboratory: the hall and the gate of the approved walk, and behind the gate the subject that was asked, standing as three bodies.
// The door is a picture. The walk (three.js) is read only when somebody walks in, and the words and the numbers stand beside it with or without 3D.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { detectWebGLSupport, prefersReducedMotion } from "../../../lib/spatial/gpuCapability.js";
import { calcGem } from "../../../lib/gematriaCore.js";
import { hallOf } from "../../books2029/royal/walk/hallArt.js";
import { fmt } from "../../../lib/research/textMethods2029/model.js";
import { chapterOf, placeOf } from "../../../lib/research/textMethods2029/palace.js";
import { KIND, met, readTopic } from "../../../lib/research/textMethods2029/topic.js";
import { STANDING } from "../../../lib/research/textMethods2029/verify.js";
import { askedOf, cameOf, name } from "../../../lib/research/textMethods2029/words.js";
import { to } from "./address.js";
import { Clock, useWide } from "./Palace.jsx";
import { warm } from "./texts.js";
import { busyAt, nowDoing, useResearch } from "./useResearch.js";

const TRY = ["אור", "ענן, אש", "תהלים קיט", "כה אמר", "337"], PLACES = ["ההיכל", "השער", "חדר המחקר", "הערך", "הפרקים", "האימות"];
/** What the canonical calculator and the research say about a subject, in the shape that the bodies and the words share. */
export function saidOf(state, rule) {
  if (state.step !== "done") return null; const { topic, out, tanakh } = state, runs = out?.trace?.runs || [], letters = topic.words.length ? [...topic.words.join("")].map(c => [c, calcGem(c)]) : [], total = letters.length ? letters.reduce((n, [, v]) => n + v, 0) : topic.number;
  const map = tanakh && topic.words.length ? met({ topic, tanakh, rule }) : null, spots = [...topic.passages, ...runs.flatMap(({ run }) => (topic.words.length ? [] : [run.answer?.place, run.answer?.from]))].map(p => placeOf(String(p || "").split(",")[0])).filter(i => i >= 0);
  return { topic, runs, value: total ? { letters: letters.length ? letters : [["", total]], total } : null, lit: map ? map.lit : new Set(spots), both: map ? map.both : new Set(), met: map, results: runs.filter(r => r.stages.length).slice(0, 8).map(r => r.stages.map(s => s.state)) };
}
function Live({ light, stop, apart, said, onStop, onReady, onFault }) {
  const host = useRef(null), walk = useRef(null), make = useRef(null), now = useRef({}); now.current = { stop, said, onStop, onReady, onFault };
  useEffect(() => { let on = true; import("./labBodies.js").then(({ createWalk, bodiesOf }) => { if (!on) return undefined; make.current = bodiesOf; const one = createWalk(host.current, { light, calm: prefersReducedMotion(), start: 0, room: Promise.resolve(null), bodies: bodiesOf(now.current.said), onRest: n => on && n !== now.current.stop && now.current.onStop(n) }); walk.current = one; return one.ready.then(() => { if (!on) return; now.current.onReady(); one.go(now.current.stop); }); }).catch(() => on && now.current.onFault()); return () => { on = false; walk.current?.stop(); walk.current = null; }; }, [light]);
  useEffect(() => { walk.current?.go(stop); }, [stop]); useEffect(() => { walk.current?.setApart(apart ? 1 : 0); }, [apart, stop]); useEffect(() => { if (make.current) walk.current?.show(make.current(said)); }, [said]);
  return <div ref={host} className="en-live" aria-hidden="true" />;
}
const Turn = ({ back }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={back ? "M9 5L16 12L9 19" : "M15 5L8 12L15 19"} /></svg>;

export default function Entrance({ search, open, light }) {
  const go = useNavigate(), wide = useWide(), address = useMemo(() => Object.fromEntries(new URLSearchParams(search)), [search]), asked = address.q || "", live = /^[0-5]$/.test(address.walk || ""), stop = live ? Number(address.walk) : null, [typed, type] = useState(asked), topic = useMemo(() => readTopic(typed), [typed]), state = useResearch(address, open), said = useMemo(() => saidOf(state, "prefixed"), [state]), [stage, setStage] = useState("still"), [apart, setApart] = useState(false), room = useRef(null), busy = busyAt(state), art = hallOf(light, wide);
  const walk = (more, how) => { setApart(false); go(to("methods", new URLSearchParams(Object.entries({ v: "walk", q: asked, walk: stop ?? "", ...more }).filter(([, v]) => v !== "" && v !== undefined)).toString()), { preventScrollReset: true, ...how }); }, step = n => walk({ walk: Math.max(0, Math.min(5, n)) }, { replace: true }), ask = q => { type(q); walk({ q, walk: 2 }, { replace: live && !asked }); };
  useEffect(() => { type(asked); }, [asked]); useEffect(() => { setStage(live ? (detectWebGLSupport() ? "loading" : "fault") : "still"); }, [live, light]); useEffect(() => { warm(); }, []);
  // On a phone the words are below the room, so what was pressed is brought back into sight.
  useEffect(() => { const el = room.current; if (live && el && el.getBoundingClientRect().top < 40) el.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" }); }, [stop, apart]); // eslint-disable-line
  const subject = said && [said.topic.words.map(name).join(" "), said.topic.passages.join(" · "), said.topic.number ? fmt(said.topic.number) : ""].filter(Boolean).join(" · "), best = said?.runs.filter(r => r.run.answer) || [];
  const form = <form className="tp-ask en-ask" role="search" onSubmit={e => { e.preventDefault(); if (topic.kind !== "none") ask(typed.trim()); }}><label><span className="mt-hide">מה חוקרים?</span><input value={typed} onChange={e => type(e.target.value)} maxLength={90} dir="rtl" enterKeyHint="search" placeholder="מילה, ביטוי, פרק או מספר" /></label><button type="submit" className="r29-btn is-primary" disabled={topic.kind === "none" || busy}>{live ? "חקרו" : "להיכנס"}</button></form>;
  const tries = <div className="pa-try"><span>למשל</span>{TRY.map(t => <button key={t} type="button" onClick={() => ask(t)}>{t}</button>)}</div>, pick = asked && !said ? null : tries;
  const NONE = <p>{asked ? (busy ? "עוד רגע." : "אין כאן תוצאה לנושא הזה.") : "תנו נושא, והחדר יתמלא."}</p>;
  const says = {
    0: <p>בקצה ההיכל עומד השער, ומאחוריו חדר המחקר.</p>, 1: <p>הדלתות נפתחות לפניכם. תנו נושא, והוא יעמוד בחדר.</p>,
    2: said ? <><p className="en-line"><b>{subject}</b> {KIND[said.topic.kind]}</p><ul className="en-three">{[[3, "הערך", said.value ? fmt(said.value.total) : "אין"], [4, "פרקים", fmt(said.lit.size)], [5, "תוצאות", fmt(best.length)]].map(([n, title, big]) => <li key={n}><button type="button" onClick={() => step(n)}><b>{big}</b><span>{title}</span></button></li>)}</ul></> : NONE,
    3: said?.value ? <><p className="en-big">{fmt(said.value.total)}</p><p>{said.topic.words.length ? <>אבן לכל אחד מן הערך של ״{said.topic.words.map(name).join(" ")}״ בגימטריה רגילה, במנוע המחשבון של האתר.</> : "אבן לכל אחד מן המספר."}</p>{said.topic.words.length > 0 && <p className="en-sum">{said.value.letters.map(([c, v], i) => <span key={i}>{c} <b>{v}</b></span>)}</p>}<Link to={`/number/${said.value.total}`}>לדף המספר {said.value.total}</Link></> : said ? <p>לקטע שלם אין כאן ערך אחד. כתבו מילה או מספר.</p> : NONE,
    4: said ? <><p className="en-big">{fmt(said.lit.size)}</p><p>{said.topic.words.length ? (said.lit.size === 1 ? "פרק אחד שבו זה כתוב" : "פרקים שבהם זה כתוב") : "הפרקים שהמחקר הגיע אליהם"}, מתוך 929 פרקי התנ״ך.{said.met && !said.met.alone && ` ${fmt(said.met.where.length)} משותפים, ובמקרה ${fmt(said.met.usual)}.`}</p>{said.lit.size > 0 && <p className="en-sum">{[...(said.both.size ? said.both : said.lit)].sort((a, b) => a - b).slice(0, 6).map(i => <button key={i} type="button" onClick={() => ask([...said.topic.words, chapterOf(i).name].join(", "))}>{chapterOf(i).name}</button>)}</p>}</> : NONE,
    5: said ? <><p>עמוד לכל תוצאה, ושבעה שלבי אימות. זהב עבר, כהה ענה נגדה, דק לא נשאל, והטבעת מחכה להחלטה.</p><ol className="en-came">{best.slice(0, 8).map(({ run, standing }, i) => <li key={i}><span>{askedOf(run)}</span><b>{cameOf(run).head}</b><em>{STANDING[standing]}</em></li>)}</ol></> : NONE,
  }, APART = { 3: "להפריד לאותיות", 4: "להפריד לתורה, נביאים וכתובים", 5: "להפריד את השלבים" };
  return <section className="en" data-live={live || undefined} aria-label="הכניסה למעבדה"><div className="en-stage" ref={room}><img data-on={stage !== "ready" || undefined} src={art.src} alt={live ? "" : "היכל המחקר, ובקצהו שער מואר"} style={{ objectPosition: art.end }} decoding="async" draggable="false" />
    {live && stage !== "fault" && <Live {...{ light, stop, apart, said }} onStop={step} onReady={() => setStage("ready")} onFault={() => setStage("fault")} />}{stage === "loading" && <Clock key="walk">פותח את המעבר</Clock>}</div>
    <div className="en-say">{!live ? <><h2>מה חוקרים?</h2><p>תנו נושא, והשער נפתח: הערך שלו, הפרקים שבהם הוא כתוב, ומה נמצא ונבדק.</p>{form}{tries}<button type="button" className="en-quiet" onClick={() => walk({ walk: 0 })}>ללכת בהיכל בלי נושא</button></>
      : <><h2>{PLACES[stop]}</h2>{busy && <Clock key={asked}>{nowDoing(state)}</Clock>}{state.step === "failed" && <p role="alert">הטקסט לא נטען. <button type="button" className="en-quiet" onClick={() => go(0)}>נסו שוב</button></p>}{stage === "fault" && <p>הדפדפן הזה לא פתח תלת־ממד. החישוב והמילים כאן בכל מקרה.</p>}
        <div className="en-words" aria-live="polite">{says[stop]}</div>{stop <= 2 && form}{stop <= 2 && !said && pick}
        <div className="en-acts">{APART[stop] && said && stage !== "fault" && <button type="button" className="r29-btn" aria-pressed={apart} onClick={() => setApart(!apart)}>{apart ? "להחזיר למקום" : APART[stop]}</button>}{said && <Link to={to("methods", `v=topic&q=${encodeURIComponent(asked)}`)}>למחקר המלא</Link>}</div>
        <nav className="en-line29" aria-label="תחנות המעבר"><button type="button" aria-label="לתחנה הקודמת" disabled={!stop} onClick={() => step(stop - 1)}><Turn back /></button><ol>{PLACES.map((p, i) => <li key={p} aria-current={i === stop ? "step" : undefined} data-on={i <= stop || undefined}><span className="mt-hide">{p}</span></li>)}</ol><button type="button" aria-label="לתחנה הבאה" disabled={stop === 5} onClick={() => step(stop + 1)}><Turn /></button></nav>
        <button type="button" className="en-quiet" onClick={() => walk({ walk: "" })}>לצאת מן המעבר</button></>}</div></section>;
}
