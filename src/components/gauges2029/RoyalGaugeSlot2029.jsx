import React, { lazy, Suspense, useEffect, useState } from "react";
import { afterReadableContent2029 } from "../../lib/publicReadingRelease2029.js";
import ErrorBoundary2029 from "../experience2029/ErrorBoundary2029.jsx";
// The only piece a screen imports. It holds 44px from the first frame (no layout shift), waits for the readable content, and then loads the gauge and its readers.
// A failure inside it leaves the reserved line empty and never reaches the page (the same rule as SectionPulseSlot2029).
const Gauge = lazy(async () => {
  const [{ default: Top }, { gaugeReaders2029 }] = await Promise.all([import("./RoyalGaugeTop2029.jsx"), import("./gaugeReaders2029.js")]);
  return { default: props => <Top readers={gaugeReaders2029} {...props} /> };
});
export const GAUGE_HEIGHT = 44;
export default function RoyalGaugeSlot2029({ inline = false, start = false, ...props }) {
  const [ready, setReady] = useState(false), Tag = inline ? "span" : "div";
  useEffect(() => afterReadableContent2029(window.location.pathname, () => setReady(true)), []);
  return <Tag style={{ display: inline ? "inline-flex" : "flex", justifyContent: start ? "flex-start" : "center", minWidth: 0, maxWidth: "100%", height: GAUGE_HEIGHT }} data-gauge-slot={props.screen}>
    {ready ? <ErrorBoundary2029 fallback={null}><Suspense fallback={null}><Gauge {...props} /></Suspense></ErrorBoundary2029> : null}
  </Tag>;
}
