// The depth behind a gauge: the same facts, one drawing at a time, in the one dialog of the Royal layer (RoyalSheet2029). What it needs beyond the top line is read by the seat when it opens.
import React, { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import RoyalSheet2029 from "../experience2029/RoyalSheet2029.jsx";
import { evaluateS4Capability } from "../../lib/spatial/gpuCapability.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import RoyalGauge2029 from "./RoyalGauges2029.jsx";
import { israelHour } from "./RoyalGaugeTop2029.jsx";
import { gaugeNote, gaugeSentence, he } from "./gaugeModels2029.js";
import { isAnon, onAnonChange } from "../../lib/privacy.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import { AwakeRows } from "./Awake2029.jsx";
import "./royalGauges2029.css";

const Hall = lazy(() => import("./StagesHall3D2029.jsx"));
const TITLES = Object.freeze({ calculator: "הפעילות במחשבון", number: "המחקר סביב המספר", els: "הפעילות בצופן התנ״כי", home: "החיפושים באתר", now: "החיפושים באתר", world: "התפתחות המחקר בעולם", heichal: "מה חוקרים עכשיו", community: "הקצב של הקהילה", researcher: "המחקר של החוקר" });

export default function RoyalGaugeDepth2029({ screen, facts: given, forms, first, onClose }) {
  const [word, setWord] = useState(given.word), facts = { ...given, word: word || given.word };
  const [hidden, setHidden] = useState(isAnon);
  useEffect(() => onAnonChange(setHidden), []);
  const asked = form => (form === "trends" ? [["מספרים", facts.trends.numbers], ["ביטויים", facts.trends.phrases]].filter(([, list]) => list.length) : []);
  const [form, setForm] = useState(first), [hall, setHall] = useState(false), can3D = form === "stages" && evaluateS4Capability().ok;
  const title = screen === "number" && facts.findings?.ref ? `המחקר סביב ${he(facts.findings.ref)}` : TITLES[screen];
  return <RoyalSheet2029 titleId="rg29-title" onClose={onClose} data-sheet="gauge">
    <h2 id="rg29-title">{title}</h2>
    {forms.length > 1 ? <div className="rg29 rg29-tabs" role="group" aria-label="איך להציג">{forms.map(g => <button key={g.id} type="button" className="rg29-tab" aria-pressed={g.id === form} onClick={() => { setForm(g.id); setHall(false); }}>{g.name}</button>)}</div> : null}
    {form === "awake" ? <AwakeRows awake={facts.awake} onGo={onClose} /> : <figure className="rg29 rg29-panel">
      {hall && can3D ? <Suspense fallback={<RoyalGauge2029 form="stages" facts={facts} />}><Hall facts={facts} fallback={<RoyalGauge2029 form="stages" facts={facts} />} /></Suspense> : <RoyalGauge2029 key={form} form={form} facts={facts} hour={form === "clock" ? israelHour() : null} />}
      <figcaption>{form === "states" || hall ? <span className="sr-only">{gaugeSentence(form, facts)}</span> : <b>{gaugeSentence(form, facts)}</b>}<span>{gaugeNote(form, facts)}</span></figcaption>
    </figure>}
    {asked(form).map(([name, list]) => <div key={name} className="rg29 rg29-pick" role="group" aria-label={`${name} שנחקרים עכשיו`}>{list.slice(0, 15).map(x => <Link key={x.phrase || x.n} to={x.phrase ? numberExpressionFocusHref(x.value, { expression: x.phrase }) : `/number/${x.n}`} onClick={onClose}>{x.phrase ? <span>{x.phrase}</span> : null} <bdi>{he(x.phrase ? x.value : x.n)}</bdi>{x.turn ? <i data-turn={x.turn} role="img" aria-label={x.turn > 0 ? "בעלייה" : "בירידה"} /> : null}</Link>)}</div>)}
    {["trends", "searches", "people"].includes(form) && hidden ? <p className="rg29 rg29-aside" role="status">מחקר פרטי פעיל. מה שמחפשים עכשיו אינו נכלל כאן.</p> : null}
    {form === "word" ? <div className="rg29 rg29-pick" role="group" aria-label="גימטריות אחרונות">{facts.words.map(w => <button key={w.phrase} type="button" aria-pressed={w.phrase === facts.word.phrase} onClick={() => setWord(w)}><span>{w.phrase}</span> <bdi>{he(w.value)}</bdi></button>)}</div> : null}
    {facts.aside && form !== "word" && form !== "awake" ? <p className="rg29 rg29-aside">{facts.aside.els ? <span><bdi>{he(facts.aside.els.value)}</bdi> {facts.aside.els.label} השבוע</span> : null}
      {facts.aside.numbers.length ? <span>נפתחו לאחרונה {facts.aside.numbers.map(n => <Link key={n} to={`/number/${n}`} onClick={onClose}>{he(n)}</Link>)}</span> : null}
      {facts.activity?.latestAt ? <span>פעילות אחרונה {recordTimeLabel(facts.activity.latestAt, "relative")}</span> : null}</p> : null}
    <div className="rg29-doors">
      {can3D ? <button type="button" className="r29-btn is-quiet" aria-pressed={hall} onClick={() => setHall(v => !v)}>{hall ? "חזרה לציור" : "אולם תלת־ממדי"}</button> : null}
      {form === "word" ? <Link className="r29-btn is-quiet" to={numberExpressionFocusHref(facts.word.value, { expression: facts.word.phrase })} onClick={onClose}>לדף המספר {he(facts.word.value)}</Link> : null}
      {screen === "els" ? <button type="button" className="r29-btn is-quiet" onClick={() => { onClose(); setTimeout(() => document.querySelector("[data-gauge-slot=ciphers]")?.scrollIntoView({ block: "center" }), 80); }}>לספריית הצפנים</button> : null}
      <Link className="r29-btn is-quiet" to="/stats">לכל הסטטיסטיקה</Link>
      <button type="button" className="r29-btn is-primary" onClick={onClose}>סגירה</button>
    </div>
  </RoyalSheet2029>;
}
