// The one door to the gematria take-apart. Small and static; the take-apart itself (and three) is loaded
// only after the person asks. A surface that already holds the verified trace passes it; a surface that
// does not passes expression and method, and the door asks the live engine.
import React, { lazy, Suspense, useCallback, useEffect, useState } from "react";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { evaluateS4Capability } from "../../lib/spatial/gpuCapability.js";
import { MethodSymbol } from "./RoyalMethods2029.jsx";
import "./takeApartEntry2029.css";

const TakeApart2029 = lazy(() => import("./TakeApart2029.jsx"));
// The trace kinds the take-apart draws. A method registered later with one of them needs no new code.
const KINDS = new Set(["LETTER_LEDGER", "SUBSTITUTION_LEDGER", "ADJACENT_DIFFERENCE", "CUMULATIVE_PREFIX", "POSITION_WEIGHTED", "COMPOSITE"]);
export const canTakeApart = trace => Boolean(trace && KINDS.has(trace.trace_kind));
const NOTES = {
  low_power: "מצב חיסכון באנרגיה פעיל, ולכן הפירוק התלת־ממדי כבוי. פירוט החישוב מופיע למטה.",
  no_webgl: "הדפדפן הזה לא מציג תלת־ממד. פירוט החישוב מופיע למטה.",
  context_lost: "התצוגה התלת־ממדית נעצרה. אפשר לפתוח אותה שוב.",
  render_error: "הפירוק לא נטען. אפשר לנסות שוב.",
  engine: "המנוע לא החזיר כרגע את פירוט החישוב. אפשר לנסות שוב.",
};

class Guard extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function TakeApartEntry2029({ expression, methodKey, trace = null }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(null);
  const [fetched, setFetched] = useState(null);
  const close = useCallback(() => setOpen(false), []);
  const fail = useCallback(reason => { setOpen(false); setNote(NOTES[reason] || NOTES.render_error); }, []);
  useEffect(() => { setOpen(false); setNote(null); setFetched(null); }, [expression, methodKey]);

  useEffect(() => {
    if (!open || trace) return undefined;
    let live = true;
    import("../../lib/research/gematriaTrace.js")
      .then(m => m.fetchGematriaMethodTrace(methodKey, expression))
      .then(finding => { if (!live) return; const raw = finding?.projection?.dimensions?.trace; if (raw) setFetched(raw); else fail("engine"); })
      .catch(() => { if (live) fail("engine"); });
    return () => { live = false; };
  }, [open, trace, expression, methodKey, fail]);

  const toggle = () => {
    if (open) return close();
    const capability = evaluateS4Capability();
    if (!capability.ok) return setNote(NOTES[capability.reason] || NOTES.render_error);
    setNote(null);
    setOpen(true);
  };
  const shown = trace ?? fetched;
  const waiting = <div className="sod29-take-apart-entry__wait"><CanonicalProgress compact title="פותחים את הפירוק" /></div>;

  return <div className="sod29-take-apart-entry" dir="rtl">
    <button type="button" className="r29-btn sod29-take-apart-entry__button" aria-expanded={open} data-take-apart-open="true" onClick={toggle}>
      <MethodSymbol methodKey={methodKey} /> {open ? "לסגור את הפירוק" : "לפרק את החישוב"}
    </button>
    {note ? <small role="status">{note}</small> : null}
    {open ? <Guard onFail={() => fail("render_error")}>
      {shown ? <Suspense fallback={waiting}><TakeApart2029 expression={expression} methodKey={methodKey} trace={shown} onClose={close} onFallback={fail} /></Suspense> : waiting}
    </Guard> : null}
  </div>;
}
