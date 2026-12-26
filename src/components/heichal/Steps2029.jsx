// Back and forward in the Hall, one behaviour in the walk, in the calculation spaces and between the rooms (ZURIEL 24.12.2026, journal fa3f7676): back
// stands on the right and points right, forward stands on the left and points left, the arrow keys do the same, each button says where it leads, and at
// the end it says so. The arrow is the site's own (StepArrow2029).
import React, { useEffect, useRef } from "react";
import StepArrow2029 from "../experience2029/StepArrow2029.jsx";
import "./steps2029.css";

// The one drawn arrow of the site; only its size and its gold belong to the Hall.
export const Arrow = ({ back }) => <span className="hall-arrow"><StepArrow2029 to={back ? "previous" : "next"} /></span>;
const TYPING = "input,textarea,select,[contenteditable=true],[role=slider],[role=tablist]";
/** `back` and `next` are { title, go }, or nothing at the edge. `first` and `last` are what is said there. */
export default function Steps2029({ label, back, next, first = "ההתחלה", last = "הסוף", children }) {
  const nav = useRef(null), now = useRef({}); now.current = { back, next };
  useEffect(() => {
    const on = event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !["ArrowRight", "ArrowLeft"].includes(event.key)) return;
      // The keys belong to the Hall only while the visitor stands in it: nothing is focused, or something of this room is, and it is not a field.
      const at = document.activeElement, home = nav.current?.closest("section,[data-steps-home]"); if (at && at !== document.body && (!home?.contains(at) || at.matches(TYPING))) return;
      const side = event.key === "ArrowRight" ? now.current.back : now.current.next; if (side) { event.preventDefault(); side.go(); }
    };
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on);
  }, []);
  return <nav className="hall-steps" aria-label={label} ref={nav}>
    <button type="button" data-step="back" aria-label={back ? `אחורה, אל ${back.title}` : `אחורה: ${first}`} aria-disabled={!back || undefined} onClick={() => back?.go()}><Arrow back /><span>{back ? back.title : first}</span></button>
    <div>{children}</div>
    <button type="button" data-step="next" aria-label={next ? `קדימה, אל ${next.title}` : `קדימה: ${last}`} aria-disabled={!next || undefined} onClick={() => next?.go()}><span>{next ? next.title : last}</span><Arrow /></button>
  </nav>;
}
/** The two neighbours of a place in a list of { id, title }. */
export const around = (list, id, go) => { const i = list.findIndex(x => x.id === id), side = x => x && { title: x.title, go: () => go(x.id) }; return i < 0 ? {} : { back: side(list[i - 1]), next: side(list[i + 1]) }; };
