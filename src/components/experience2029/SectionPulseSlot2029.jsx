import React, { lazy, Suspense, useEffect, useState } from "react";
import { afterReadableContent2029 } from "../../lib/publicReadingRelease2029.js";
import ErrorBoundary2029 from "./ErrorBoundary2029.jsx";
// Fixed height before and after load (no layout shift); the strip itself is loaded on demand (Speed Law).
// Dense Row Law (ZURIEL 21.11.2026): one thin, content-wide line. "inline": an item inside an existing row (number page
// top row: way back, share, save, statistics) with its 36px height reserved, so nothing moves when it loads.
const Strip = lazy(() => import("./SectionPulse2029.jsx"));
export const SECTION_PULSE_HEIGHT = 44;
export default function SectionPulseSlot2029({ inline = false, weekly = false, ...props }) {
  const [ready, setReady] = useState(false);
  useEffect(() => afterReadableContent2029(window.location.pathname, () => setReady(true)), []);
  // A statistics line is never worth the page (incident 8.12.2026): a failure inside it leaves the reserved, empty slot and is reported once
  // through the one incident capture; the rest of the page keeps rendering.
  const content = ready && <ErrorBoundary2029 fallback={null}><Suspense fallback={null}><Strip {...props} weekly={weekly} /></Suspense></ErrorBoundary2029>;
  const weeklyClass = weekly ? "sod29-section-pulse-weekly" : undefined;
  return inline
    ? <span className={weekly ? "sod29-section-pulse-inline sod29-section-pulse-weekly" : "sod29-section-pulse-inline"}>{content}</span>
    : <div className={weeklyClass} style={{ height: SECTION_PULSE_HEIGHT, overflow: "hidden", margin: "8px 0" }}>{content}</div>;
}
