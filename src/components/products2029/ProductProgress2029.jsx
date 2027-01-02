// The preparation line of a product: one segment for every counted stage, filled by what is recorded. Pressing it shows what is ready and
// what is still being prepared. With nothing to count it says so in words and draws no line (an empty bar would look like a measured zero).
import React, { useId, useState } from "react";
import { useAuth } from "../../lib/AuthContext.jsx";
import { UNMEASURED } from "../../lib/productLifecycle2029.js";
import "./productProgress2029.css";

/** The words beside a product. A reader is told whether a book can be read, and a manager (`manage`) how far its preparation has come. Until the count has been read, only what is already known is said. */
export const progressWords = (state, waiting, manage = true) => (!manage ? state?.reading || "בהכנה" : waiting && state?.label === UNMEASURED ? "בהכנה" : state?.label);
const amount = step => (step.completed === null ? "טרם נבדק" : step.total === 1 ? (step.completed ? "הושלם" : "בהכנה") : `${step.completed} מתוך ${step.total}`);

// `waiting`: the count is still being read. It is not said to be missing, and its place is already kept, so nothing below it moves when it arrives.
export default function ProductProgress2029({ state, title, size = "row", waiting = false }) {
  const id = useId(), [open, setOpen] = useState(false), { isAdmin } = useAuth(), { work, label } = state;
  if (state.parent === "product:books" && !isAdmin) return <p className="pp29-none">{progressWords(state, waiting, false)}</p>;
  if (work.percent === null && waiting) return <div className="pp29" data-size={size} aria-busy="true"><div className="pp29-line"><span className="pp29-say"><b>{progressWords(state, true)}</b></span><span className="pp29-track" aria-hidden="true" /></div></div>;
  if (work.percent === null) return state.open ? null : <p className="pp29-none">{UNMEASURED}</p>;
  return <div className="pp29" data-size={size} data-ready={work.ready || undefined}>
    <button type="button" className="pp29-line" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} aria-label={`${title}: ${label}. מה מוכן ומה בהכנה`}>
      <span className="pp29-say"><b>{label}</b><i aria-hidden="true">{open ? "לסגור" : "מה כבר מוכן?"}</i></span>
      <span className="pp29-track" aria-hidden="true">{work.steps.map(step => <span key={step.id || step.label} style={{ "--done": (step.completed || 0) / step.total }} />)}</span>
    </button>
    <div id={id} className="pp29-more" hidden={!open}>{open && <>
      {work.done.length > 0 && <><h4>כבר מוכן</h4><ul>{work.done.map(step => <li key={step.id || step.label} data-done=""><span>{step.label}</span><bdi>{amount(step)}</bdi></li>)}</ul></>}
      {work.open.length > 0 && <><h4>בהכנה עכשיו</h4><ul>{work.open.map(step => <li key={step.id || step.label}><span>{step.label}</span><bdi>{amount(step)}</bdi></li>)}</ul></>}
      <p>האחוז נספר מעבודה מתועדת: כל שלב שווה אותו משקל, ושלב שטרם נבדק נספר כאפס.</p></>}
    </div>
  </div>;
}
