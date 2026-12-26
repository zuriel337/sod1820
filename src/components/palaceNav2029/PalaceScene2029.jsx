// The palace in space. A component of its own, as the other scenes of the site, so the library of space stays in the file it already has and nothing is added to the entry.
import React, { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../../lib/spatial/gpuCapability.js";
import { createPalace } from "./palaceScene2029.js";
export default function PalaceScene2029({ kingdom, light, lights, focus, look, pick, onFrame, onFault }) {
  const host = useRef(null), scene = useRef(null), now = useRef({}); now.current = { focus, lights, look, pick, onFrame, onFault };
  useEffect(() => {
    try { const one = scene.current = createPalace(host.current, { light, calm: prefersReducedMotion(), kingdom, lights: now.current.lights, onFrame: at => now.current.onFrame(at), onPick: node => now.current.pick(node) }); one.aim(now.current.focus); one.look(now.current.look); host.current.dataset.ready = ""; } catch { now.current.onFault(); }
    return () => { scene.current?.stop(); scene.current = null; }; }, [light, kingdom]);
  useEffect(() => { scene.current?.show(lights); }, [lights]);
  useEffect(() => { scene.current?.aim(focus); }, [focus]);
  useEffect(() => { scene.current?.look(look); }, [look]);
  return <div className="kg-canvas" ref={host} />;
}
