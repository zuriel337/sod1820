import React, { lazy, Suspense } from "react";

// The one place a host mounts Royal Pulse. The component loads on demand (Speed Law: nothing in the shell), into a box of a FIXED height
// (compact: strip 44 + 2 + feed 82 = 128px) so neither the load nor the rotating feed moves the page (CLS 0). Host: the calculator only, for now.
const RoyalPulse2029 = lazy(() => import("./RoyalPulse2029.jsx"));
export const ROYAL_PULSE_COMPACT_HEIGHT = 128;

export default function RoyalPulseSlot2029({ mode = "compact", section = "calculator" }) {
  return <div className="sod29-royal-pulse-slot" data-royal-pulse-slot={mode} style={mode === "compact" ? { minHeight: ROYAL_PULSE_COMPACT_HEIGHT } : undefined}>
    <Suspense fallback={null}><RoyalPulse2029 mode={mode} section={section} /></Suspense>
  </div>;
}
