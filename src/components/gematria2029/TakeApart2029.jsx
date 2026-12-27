// The take-apart of one calculation: the value comes apart letter by letter and is built again, step by step.
// Loaded on demand from TakeApartEntry2029. It receives the live, verified engine trace and owns no calculation.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildTakeApartPlan } from "../../lib/spatial/takeApartPlan.js";
import { prefersReducedMotion } from "../../lib/spatial/gpuCapability.js";
import { MethodSymbol } from "./RoyalMethods2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { createTakeApartScene } from "./takeApartScene.js";
import "./takeApart2029.css";

const fmt = n => Number(n).toLocaleString("he-IL");
const BEAT_MS = 1150;

export default function TakeApart2029({ expression, methodKey, trace, onClose = null, onFallback = null }) {
  const rootRef = useRef(null), stageRef = useRef(null), sceneRef = useRef(null), beatRef = useRef(0);
  const [narrow, setNarrow] = useState(() => (typeof window === "undefined" ? false : window.innerWidth < 640));
  const [beat, setBeat] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState(null);
  const [part, setPart] = useState(null);
  const [reduced] = useState(() => prefersReducedMotion());
  const plan = useMemo(() => buildTakeApartPlan({ trace, expression, methodKey, narrow }), [trace, expression, methodKey, narrow]);
  const planRef = useRef(plan); planRef.current = plan;
  const ready = plan.state === "ready";
  const last = ready ? plan.beats.length - 1 : 0;

  const goTo = useCallback(next => {
    setPicked(null);
    sceneRef.current?.to(next);
  }, []);
  const stop = useCallback(() => setPlaying(false), []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(([entry]) => { if (entry.contentRect.width) setNarrow(entry.contentRect.width < 640); });
    observer.observe(el);
    // A theme change repaints the parts with the new palette.
    const themes = new MutationObserver(() => sceneRef.current?.repaint());
    for (let node = el.parentElement; node; node = node.parentElement) themes.observe(node, { attributes: true, attributeFilter: ["style", "class", "data-theme-2029", "data-theme"] });
    return () => { observer.disconnect(); themes.disconnect(); };
  }, [ready]);

  useEffect(() => {
    if (!ready) return undefined;
    let scene;
    try {
      scene = createTakeApartScene(stageRef.current, {
        reduced,
        onBeat: k => { beatRef.current = k; setBeat(k); },
        onPick: setPicked,
        onComponent: i => setPart(i),
        onLost: () => onFallback?.("context_lost"),
      });
    } catch { onFallback?.("render_error"); return undefined; }
    sceneRef.current = scene;
    return () => { sceneRef.current = null; scene.dispose(); };
  }, [ready, reduced, onFallback]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || plan.state !== "ready") return;
    let cancelled = false;
    // The letters are drawn on the parts, so the faces wait for the fonts.
    const fonts = typeof document !== "undefined" && document.fonts ? Promise.all([document.fonts.load("700 160px Rubik", "אבג"), document.fonts.ready]) : Promise.resolve();
    fonts.catch(() => {}).then(() => { if (!cancelled && sceneRef.current === scene) scene.load(planRef.current, beatRef.current); });
    return () => { cancelled = true; };
  }, [plan]);

  // Opening the take-apart is the request to see it move; it plays once, and stops at the first touch.
  useEffect(() => { setBeat(0); beatRef.current = 0; setPart(null); setPlaying(ready && !reduced); }, [expression, methodKey, trace, ready, reduced]);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      const scene = sceneRef.current; if (!scene) return;
      const next = Math.round(scene.depth) + 1;
      if (next >= last) setPlaying(false);
      scene.to(Math.min(next, last));
    }, BEAT_MS);
    const hidden = () => { if (document.hidden) setPlaying(false); };
    const seen = typeof IntersectionObserver === "function" ? new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) setPlaying(false); }) : null;
    seen?.observe(stageRef.current);
    document.addEventListener("visibilitychange", hidden);
    return () => { clearInterval(timer); seen?.disconnect(); document.removeEventListener("visibilitychange", hidden); };
  }, [playing, last]);

  if (!ready) {
    return <p className="sod29-take-apart__note" role="status">{plan.state === "too_long"
      ? "הפירוק התלת־ממדי זמין לביטויים של עד 24 אותיות. פירוט החישוב המלא מופיע כאן למטה."
      : "אין כרגע פירוט מאומת מהמנוע לביטוי ולשיטה האלה."}</p>;
  }

  const now = plan.beats[Math.min(beat, last)];
  const phases = [...new Set(plan.beats.map(b => b.phase))];
  const phaseEnd = phase => plan.beats.reduce((at, b, i) => (b.phase === phase ? i : at), 0);
  const inner = part == null ? null : plan.components[part];

  return <section ref={rootRef} className="sod29-take-apart" dir="rtl" data-experience-capability="gematria-take-apart" data-method-key={methodKey} data-trace-kind={plan.kind} aria-label={`פירוק ${plan.label} של ${expression}`}>
    <header className="sod29-take-apart__head">
      <span className="sod29-take-apart__symbol"><MethodSymbol methodKey={methodKey} /></span>
      <p><strong><GemExpression2029 phrase={expression} value={plan.result} method={methodKey}>{expression}</GemExpression2029></strong><small>פירוק לפי {plan.label}</small></p>
      {onClose ? <button type="button" className="r29-btn is-quiet" onClick={onClose}>סגירה</button> : null}
    </header>
    <div className="sod29-take-apart__readout">
      <p className="sod29-take-apart__value">
        <b dir="rtl">{now.final ? <GemValue2029 value={plan.result} phrase={expression} method={methodKey}>{fmt(plan.result)}</GemValue2029> : now.value == null ? "" : fmt(now.value)}</b>
        <small>{now.label ?? ""}</small>
      </p>
      <p className="sod29-take-apart__caption" aria-live="polite">{picked ?? now.caption}</p>
    </div>
    <div ref={stageRef} className="sod29-take-apart__stage">
      <canvas role="img" aria-label={`${plan.label}: ${now.caption}`} />
      <div className="sod29-take-apart__tags" data-take-apart-tags="true" />
    </div>
    <div className="sod29-take-apart__controls">
      <button type="button" className="r29-btn" disabled={beat <= 0} onClick={() => { stop(); goTo(beat - 1); }}>הצעד הקודם</button>
      <span className="sod29-take-apart__count" dir="ltr">{beat} / {last}</span>
      <button type="button" className="r29-btn" disabled={beat >= last} onClick={() => { stop(); goTo(beat + 1); }}>הצעד הבא</button>
      {reduced ? null : <button type="button" className="r29-btn is-quiet" aria-pressed={playing}
        onClick={() => { if (playing) return stop(); if (beat >= last) sceneRef.current?.scrub(0); setPicked(null); setPlaying(true); }}>{playing ? "עצירה" : "לנגן"}</button>}
    </div>
    <label className="sod29-take-apart__slider"><span>לפרק לאט</span>
      <input type="range" min="0" max={last * 100} value={Math.round(beat * 100)} onChange={e => { stop(); setPicked(null); sceneRef.current?.scrub(e.target.value / 100); }} />
    </label>
    <div className="sod29-take-apart__phases" role="group" aria-label="שלבי הפירוק">
      {phases.map(phase => <button type="button" key={phase} className="r29-btn is-quiet" aria-pressed={now.phase === phase} onClick={() => { stop(); goTo(phaseEnd(phase)); }}>{phase}</button>)}
    </div>
    {plan.components.length ? <div className="sod29-take-apart__phases" role="group" aria-label="לפרק רכיב">
      {plan.components.map((c, i) => c.trace ? <button type="button" key={c.methodKey} className="r29-btn" aria-expanded={part === i} onClick={() => { stop(); setPart(part === i ? null : i); }}><MethodSymbol methodKey={c.methodKey} /> לפרק את {c.label}</button> : null)}
    </div> : null}
    {inner?.trace ? <TakeApart2029 expression={expression} methodKey={inner.methodKey} trace={inner.trace} onClose={() => setPart(null)} onFallback={onFallback} /> : null}
    {plan.kind === "LETTER_LEDGER" && methodKey.startsWith("מילוי") ? <p className="sod29-take-apart__boundary">שמות האותיות מובאים להמחשה. ערכי האותיות והסכום מגיעים מהמנוע.</p> : null}
  </section>;
}
