import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { afterReadableContent2029 } from "../../lib/publicReadingRelease2029.js";
import ErrorBoundary2029 from "../experience2029/ErrorBoundary2029.jsx";
// The only piece a screen imports. It holds its height from the first frame (no layout shift), waits for the readable content and for the reader to come near it, and then loads the gauge and its readers.
// A failure inside it leaves the reserved line empty and never reaches the page (the same rule as SectionPulseSlot2029).
/** A drawing of a room: any design it likes, loaded on demand, with the canonical readers. Named once at the top of a module: `const Thread = gaugeDrawing(<the import of its file>)`, then `<RoyalGaugeSlot2029 screen="…" drawing={Thread} height={64} />`. */
export const gaugeDrawing = load => lazy(async () => {
  const [{ default: Gauge }, { gaugeReaders2029 }] = await Promise.all([load(), import("./gaugeReaders2029.js")]);
  return { default: props => <Gauge readers={gaugeReaders2029} {...props} /> };
});
const Line = gaugeDrawing(() => import("./RoyalGaugeTop2029.jsx")), Stage = gaugeDrawing(() => import("./RoyalGaugeStage2029.jsx")), Roots = gaugeDrawing(() => import("./WorldRoots2029.jsx"));
// The World has two lines and their words under its tree: 120px on a phone, 76px from 760px.
// The Home and "Now" have a stage of 64px. On a phone the latest expressions of the Home stand on a second line (the switch is at 700px, the same as in the CSS).
export const GAUGE_HEIGHT = 44, STAGE_HEIGHT = Object.freeze({ now: "64px", home: "clamp(64px, calc((700px - 100vw) * 999), 112px)", world: "clamp(76px, calc((760px - 100vw) * 999), 120px)" });
export default function RoyalGaugeSlot2029({ inline = false, start = false, drawing = null, height = null, ...props }) {
  const [ready, setReady] = useState(false), ref = useRef(null), Tag = inline ? "span" : "div", stage = STAGE_HEIGHT[props.screen], Gauge = drawing || (props.screen === "world" ? Roots : stage ? Stage : Line);
  useEffect(() => {
    let watch = null;
    const stop = afterReadableContent2029(window.location.pathname, () => {
      if (!window.IntersectionObserver || !ref.current) { setReady(true); return; }
      watch = new IntersectionObserver(list => { if (list.some(e => e.isIntersecting)) { watch.disconnect(); setReady(true); } }, { rootMargin: "320px" });
      watch.observe(ref.current);
    });
    return () => { stop?.(); watch?.disconnect(); };
  }, []);
  return <Tag ref={ref} style={{ display: inline ? "inline-flex" : "flex", justifyContent: start ? "flex-start" : "center", minWidth: 0, maxWidth: "100%", height: height || stage || GAUGE_HEIGHT, ...(props.screen === "home" && { marginBlock: "4px 22px" }) }} data-gauge-slot={props.screen}>
    {ready ? <ErrorBoundary2029 fallback={null}><Suspense fallback={null}><Gauge {...props} /></Suspense></ErrorBoundary2029> : null}
  </Tag>;
}
