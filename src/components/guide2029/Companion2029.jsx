import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { cleanHebrew } from "../../lib/guide2029/letters.js";
import { parseRef } from "../../lib/guide2029/identities.js";
import { findTarget, labelOf, placeholdersOf, renderCopy } from "../../lib/guide2029/resolve.js";
import { useGuideCapability, useGuideTargets } from "./capability.jsx";

// Raziel's companion: deterministic guidance over the real screen (no AI, no chat, no cost). EXTENDS the parked
// RAZIEL_LIVE_GUIDANCE_337 pattern: same URL param, same «observe, never click» rule, plus back, skip, pause and resume.
// A step names a functional identity, so a moved or redesigned control is still found, and named by its current words.

const inputText = node => cleanHebrew(node?.value ?? node?.querySelector?.("input,textarea")?.value ?? "");

const READY = {
  typedHebrew: node => (inputText(node).match(/[א-ת]/g) || []).length >= 2,
  typedPele: node => inputText(node).includes("פלא"),
};

function useObserved(step, target, targets, active) {
  const [state, setState] = useState({ step: null, node: null, ready: false, rect: null, labels: {} });
  useEffect(() => {
    if (!active) return undefined;
    let frame = 0, marked = null;
    const names = placeholdersOf(step.text);
    const inspect = () => {
      const node = findTarget(target);
      const labels = {};
      for (const id of names) {
        const named = findTarget(targets[id]);
        if (named) labels[id] = labelOf(named, targets[id]);
      }
      if (marked !== node) {
        marked?.removeAttribute("data-guide-target");
        node?.setAttribute("data-guide-target", "");
        marked = node;
      }
      const ready = !step?.ready || Boolean(READY[step.ready]?.(node));
      const box = node?.getBoundingClientRect();
      const rect = box ? { top: Math.round(box.top), left: Math.round(box.left), width: Math.round(box.width), height: Math.round(box.height) } : null;
      setState(prev => prev.step === step && prev.node === node && prev.ready === ready && JSON.stringify([prev.rect, prev.labels]) === JSON.stringify([rect, labels]) ? prev : { step, node, ready, rect, labels });
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(inspect); };
    const observer = new MutationObserver(records => {
      if (records.every(r => r.target instanceof Element && r.target.closest("[data-guide-layer]"))) return;
      schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-label", "hidden", "open", "aria-expanded"] });
    for (const type of ["input", "scroll", "resize", "click"]) window.addEventListener(type, schedule, { capture: true, passive: true });
    const timer = window.setInterval(schedule, 700); // late lazy content without a mutation on an observed attribute
    inspect();
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      cancelAnimationFrame(frame);
      for (const type of ["input", "scroll", "resize", "click"]) window.removeEventListener(type, schedule, { capture: true });
      marked?.removeAttribute("data-guide-target");
    };
  }, [step, target, targets, active]);
  // never hand the previous step's place to the new step (it would scroll there and light it for a moment)
  return state.step === step ? state : { node: null, ready: false, rect: null, labels: {} };
}

function Presence({ size = 34 }) {
  return <svg className="g29-presence" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <circle className="g29-presence-ring" cx="20" cy="20" r="17" />
    <circle className="g29-presence-ring is-inner" cx="20" cy="20" r="11" />
    <path className="g29-presence-star" d="M20 9 L22.6 17.4 L31 20 L22.6 22.6 L20 31 L17.4 22.6 L9 20 L17.4 17.4 Z" />
  </svg>;
}
export { Presence };

export default function Companion2029({ lesson, index, paused, onGo, onIndex, onPause, onResume, onClose, onDone }) {
  const step = lesson.steps[index];
  const targets = useGuideTargets();
  const ref = parseRef(step.target);
  const target = ref ? targets[ref.id] || null : null;
  const stale = Boolean(ref) && target?.rev !== ref.rev;
  const capability = useGuideCapability(target?.flag);
  const shut = capability.blocked;
  const { node, ready, rect, labels } = useObserved(step, target, targets, !paused && !shut);
  const panel = useRef(null);
  const last = index === lesson.steps.length - 1;

  // A reserved scrollbar gutter shifts where fixed elements measure from. A fixed probe at 0,0 tells by how much.
  const probe = useRef(null);
  const [origin, setOrigin] = useState({ left: 0, top: 0 });
  useLayoutEffect(() => {
    const box = probe.current?.getBoundingClientRect();
    if (box && (box.left !== origin.left || box.top !== origin.top)) setOrigin({ left: box.left, top: box.top });
  });

  const point = useCallback(() => {
    if (!node) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const panelHeight = panel.current?.getBoundingClientRect().height || 0;
    const narrow = window.matchMedia("(max-width: 760px)").matches;
    const box = node.getBoundingClientRect();
    const free = window.innerHeight - (narrow ? panelHeight + 90 : 0);
    window.scrollBy({ top: box.top - Math.max(70, (free - box.height) / 2), behavior: reduce ? "instant" : "smooth" });
  }, [node]);

  // Bring the lit component into view when the step appears. Screens load lazily and push things down, so it
  // checks again for a few seconds, and stops the moment the person touches the screen: they scroll freely.
  const pointRef = useRef(point);
  pointRef.current = point;
  const found = Boolean(node);
  useEffect(() => {
    if (!found || paused) return undefined;
    let touched = false;
    const stop = () => { touched = true; };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    events.forEach(type => window.addEventListener(type, stop, { passive: true, capture: true }));
    const settle = () => {
      const target = document.querySelector("[data-guide-target]");
      if (touched || !target) return;
      const box = target.getBoundingClientRect();
      const sheet = panel.current?.getBoundingClientRect();
      const covered = sheet && window.matchMedia("(max-width: 760px)").matches && box.top < sheet.bottom && box.bottom > sheet.top
        && Math.min(box.bottom, sheet.bottom) - Math.max(box.top, sheet.top) > Math.min(box.height, 60) * 0.5;
      if (box.top < 60 || box.top > window.innerHeight * 0.6 || covered) {
        if (getComputedStyle(target).position !== "fixed" && !target.closest(".sod29-command-island")) pointRef.current();
      }
    };
    const timers = [120, 900, 2200, 3800].map(ms => window.setTimeout(settle, ms));
    return () => {
      timers.forEach(clearTimeout);
      events.forEach(type => window.removeEventListener(type, stop, { capture: true }));
    };
  }, [found, step, paused]);

  useEffect(() => {
    if (paused) return undefined;
    const onKey = event => { if (event.key === "Escape" && !event.defaultPrevented) onPause(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [paused, onPause]);

  if (paused) {
    return <div className="r29 g29-pill" data-guide-layer dir="rtl">
      <button type="button" className="g29-pill-resume" onClick={onResume}>
        <Presence size={28} /><span>המשך ההדרכה, צעד {index + 1}</span>
      </button>
      <button type="button" className="g29-pill-close" onClick={onClose} aria-label="סגירת ההדרכה">✕</button>
    </div>;
  }

  const next = () => {
    if (step.go && !shut) return onGo(step.go, last ? null : index + 1);
    if (last) return onDone();
    onIndex(index + 1);
  };

  return <>
    <i ref={probe} className="g29-probe" data-guide-layer aria-hidden="true" />
    {rect && !shut ? <div className="g29-light" data-guide-layer aria-hidden="true"
      style={{ insetBlockStart: rect.top - 8 - origin.top, left: rect.left - 8 - origin.left, inlineSize: rect.width + 16, blockSize: rect.height + 16 }} /> : null}
    <section ref={panel} className="r29 g29-companion" data-guide-layer dir="rtl" role="region" aria-label="הדרכה עם רזיאל">
      <header>
        <Presence />
        <span className="g29-companion-lesson"><NavigationIcon2029 name={lesson.icon} size={18} />רזיאל מדריך: {lesson.name}</span>
        <button type="button" className="g29-companion-x" onClick={onClose} aria-label="סגירת ההדרכה">✕</button>
      </header>
      <ol className="g29-beads" aria-label={`צעד ${index + 1} מתוך ${lesson.steps.length}`}>
        {lesson.steps.map((s, i) => <li key={s.title}><button type="button" aria-label={`צעד ${i + 1}: ${s.title}`}
          aria-current={i === index ? "step" : undefined} data-done={i < index} onClick={() => onIndex(i)}><i aria-hidden="true" /></button></li>)}
      </ol>
      <div aria-live="polite">
        <h2>{step.title}</h2>
        {shut ? <>
          <p className="g29-companion-shut">האזור הזה סגור כרגע. {capability.message}</p>
          <p>אפשר לדלג על הצעד ולחזור אליו כשייפתח.{capability.simulated ? " (הדמיה: הדגל האמיתי לא השתנה)" : ""}</p>
        </> : stale ? <p className="g29-companion-stale">ההסבר לצעד הזה ממתין לעדכון. מה שהכפתור עושה היום: {target?.summary || "היכולת הוסרה"}.</p>
          : <p>{renderCopy(step.text, { labels, targets })}</p>}
        {!shut && step.ready && ready ? <p className="g29-companion-ok">נראה מצוין.</p> : null}
        {!shut && step.target && !node ? <p className="g29-companion-wait">המקום שאאיר עדיין נטען, או שהוא אינו במסך הזה. אפשר להמשיך.</p> : null}
      </div>
      <div className="g29-companion-actions">
        <button type="button" className="r29-btn is-gold" onClick={next}>
          {shut ? "דלגו על הצעד" : step.go ? "לשם" : last ? "סיום" : step.ready && !ready ? "דלגו על הצעד" : "הבא"}
        </button>
        {node && !shut ? <button type="button" className="r29-btn is-quiet" onClick={point}>הראו לי</button> : null}
        {index > 0 ? <button type="button" className="r29-btn is-quiet" onClick={() => onIndex(index - 1)}>הקודם</button> : null}
        <button type="button" className="r29-btn is-quiet" onClick={onPause}>עצירה</button>
      </div>
    </section>
  </>;
}
