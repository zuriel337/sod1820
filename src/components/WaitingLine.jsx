import React, { useEffect, useState } from "react";
import { CANONICAL_PROGRESS_TIMING } from "../lib/canonicalProgressModel.js";

// The one-line form of CanonicalProgress, for a part of a room that is still arriving: the words that say what is being done, the seconds that passed and
// the moving meter of CanonicalProgress itself (canonicalProgress.css), as a thin gold line at the foot of the words. It never invents a percentage and
// adds no height: the seconds keep their place from the start, and they and the line are seen only once a wait can be felt. `as` and `className` keep the
// element of the room it stands in.
const words = { position: "relative", display: "inline-block", maxInlineSize: "100%", inlineSize: "fit-content", justifySelf: "start", margin: 0, padding: 0 };
const time = { fontSize: ".86em", fontStyle: "normal", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };
const line = { position: "absolute", insetInline: 0, insetBlockEnd: -1, display: "block", height: 2, border: 0, background: "none",
  "--cp-accent-btn": "linear-gradient(90deg,transparent,var(--r29-gold,var(--s29-brand-gold,currentColor)),transparent)" };

export default function WaitingLine({ as: Tag = "p", className = "", children, ...rest }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  const slow = seconds * 1000 >= CANONICAL_PROGRESS_TIMING.engageAfterMs;
  return <Tag role="status" aria-busy="true" {...rest} className={`waiting-line${className ? ` ${className}` : ""}`}>
    <span className="waiting-line-words" style={words}>{children} <i className="waiting-line-time" aria-hidden="true" style={seconds ? time : { ...time, visibility: "hidden" }}>{seconds} שנ׳{slow ? " · לוקח יותר מהרגיל" : ""}</i>
      {seconds ? <span className="sod-canonical-progress-meter is-indeterminate" aria-hidden="true" style={line}><i /></span> : null}</span>
  </Tag>;
}
