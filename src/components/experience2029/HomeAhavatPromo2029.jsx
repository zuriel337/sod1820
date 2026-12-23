// A royal taste of the book "Ahavat Torah" on the Home front (ZURIEL 23.12.2026). The pictures are frames of the Books session's own walk, and the words are its words.
// One light picture is read when the row comes near; each other picture waits for its step. The walk itself (three.js) opens only on a press, in the same place.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { detectWebGLSupport } from "../../lib/spatial/gpuCapability.js";
import { useThemePreset } from "../../lib/themePreset2029.js";
import { STOPS } from "../../../scripts/royal-books/walk/words.js";
import "./homeAhavatPromo2029.css";

const PICTURES = import.meta.glob("./media/ahavat/*.webp", { eager: true, query: "?url", import: "default" });
const picture = (name, light, size) => PICTURES[`./media/ahavat/${name}-${light}-${size}.webp`];
const BOOK = "/book/ahavat-torah";
// Each step is a stop of the walk: the book on its stand, the page with the missing letter, the tower of the Name.
const STEPS = [
  { at: 4, name: "book", tab: "הספר", title: "התורה נספרה ביד", alt: "הספר אהבת תורה עומד על כן אבן, ומאחוריו ספרי המדור" },
  { at: 5, name: "letter", tab: "האות החסרה", title: STOPS[5].title, alt: "עמוד 40 בדפוס המקורי, והאות ר׳ שחסרה בו מוארת בזהב" },
  { at: 7, name: "tower", tab: "מגדל השם", title: STOPS[7].title, alt: "מגדל של 1,820 אבנים בחמישה צבעים, צבע לכל חומש" },
];

function Walk({ light, step, apart, onReady, onStep, onFault }) {
  const host = useRef(null), walk = useRef(null), now = useRef(step), said = useRef({});
  now.current = step;
  said.current = { onReady, onStep, onFault };
  useEffect(() => {
    let on = true, made = null;
    Promise.all([import("../../../scripts/royal-books/walk/walkScene.js"), import("../books2029/royal/torahRoom2029.js")]).then(([{ createWalk }, { loadTorahRoom }]) => {
      if (!on) return undefined;
      made = createWalk(host.current, { light, calm: false, start: STEPS[now.current].at, room: loadTorahRoom(),
        // The hand may walk further than this taste goes; the row keeps to its three stops.
        onRest: n => { const i = STEPS.findIndex(s => s.at === n); if (!on || !made) return; if (i < 0) made.go(STEPS[now.current].at); else if (i !== now.current) said.current.onStep(i); } });
      walk.current = made;
      return made.ready.then(() => on && said.current.onReady());
    }).catch(() => on && said.current.onFault());
    return () => { on = false; made?.stop(); walk.current = null; };
  }, [light]);
  useEffect(() => { walk.current?.go(STEPS[step].at); }, [step]);
  useEffect(() => { walk.current?.setApart(apart ? 1 : 0); }, [apart, step]);
  return <div ref={host} className="ahp-walk" data-side="1" aria-hidden="true" />;
}

export default function HomeAhavatPromo2029() {
  const light = useThemePreset(), [step, setStep] = useState(0), [apart, setApart] = useState(false), [live, setLive] = useState(null), [seen, setSeen] = useState([0]);
  const [deep] = useState(() => detectWebGLSupport() && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const here = STEPS[step], stop = STOPS[here.at];
  const go = n => { setApart(false); setStep(n); setSeen(list => (list.includes(n) ? list : [...list, n])); };
  const frames = STEPS.flatMap((s, i) => (seen.includes(i) ? [{ ...s, i, on: i === step && !(s.name === "tower" && apart) }] : []));
  if (seen.includes(2)) frames.push({ ...STEPS[2], name: "apart", i: 2, on: step === 2 && apart, alt: "המגדל מופרד לחמשת החומשים" });
  return <section className="ahp" aria-labelledby="ahp-title" data-step={step} data-live={live || undefined}>
    <div className="ahp-stage">
      {frames.map(f => <picture key={f.name} className="ahp-frame" data-frame={f.name} data-on={f.on || undefined} data-past={f.i < step || undefined}>
        <source media="(max-width:660px)" srcSet={picture(f.name, light, "t")} width="760" height="779" />
        <img src={picture(f.name, light, "w")} width="1200" height="747" alt={f.on ? f.alt : ""} aria-hidden={f.on ? undefined : true} decoding="async" draggable="false" />
      </picture>)}
      {live && <Walk {...{ light, step, apart }} onStep={go} onReady={() => setLive("ready")} onFault={() => setLive("fault")} />}
      {live === "loading" && <div className="ahp-wait"><CanonicalProgress compact title="פותח את המעבר החי" /></div>}
    </div>
    <div className="ahp-say">
      <h2 id="ahp-title">אהבת תורה</h2>
      <div className="ahp-words" aria-live="polite"><strong>{here.title}</strong><p>{stop.text}</p></div>
      <div className="ahp-do">
        <Link className="ahp-enter" to={BOOK}>להיכנס לספר</Link>
        {stop.apart ? <button type="button" aria-pressed={apart} onClick={() => setApart(!apart)}>{apart ? "להחזיר למקום" : stop.apart}</button>
          : deep && !live ? <button type="button" onClick={() => setLive("loading")}>למעבר החי</button> : null}
      </div>
    </div>
    <div className="ahp-steps" role="group" aria-label="טעימות מהספר">{STEPS.map((s, i) => <button key={s.name} type="button" aria-pressed={i === step} onClick={() => go(i)}><i aria-hidden="true" />{s.tab}</button>)}</div>
  </section>;
}
