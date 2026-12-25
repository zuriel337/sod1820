// The palace in space, opened only on request. The drawing stays the first view, and the list under it reaches every lit chapter without 3D.
import React, { useEffect, useRef, useState } from "react";
import { detectWebGLSupport } from "../../../lib/spatial/gpuCapability.js";
import { createPalace } from "./palaceScene.js";
export default function PalaceScene({ light, lit, both, at, pick, heat = null, shown = null }) {
  const host = useRef(null), palace = useRef(null), act = useRef(pick), [fault, setFault] = useState(() => !detectWebGLSupport()), [ready, setReady] = useState(false); act.current = pick;
  useEffect(() => { if (fault) return undefined; let on = true, one; setReady(false); try { one = createPalace(host.current, { light, calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches, onPick: i => on && act.current(i) }); } catch { setFault(true); return undefined; } palace.current = one; one.ready.then(() => on && setReady(true), () => on && setFault(true)); return () => { on = false; one.stop(); palace.current = null; }; }, [light, fault]);
  useEffect(() => { const top = heat?.size ? Math.max(...heat.values()) : 0; palace.current?.show({ lit, both, at, shown, heat: top ? new Map([...heat].map(([i, h]) => [i, Math.sqrt(h / top)])) : null }); }, [lit, both, at, light, ready, heat, shown]);
  if (fault) return <p className="pa-wait">הדפדפן הזה לא פתח תלת־ממד. הרשימה שלמטה מגיעה לכל הפרקים.</p>;
  return <><div className="pa-stage" ref={host} data-ready={ready ? 1 : 0} role="img" aria-label="הארמון בתלת־ממד. אפשר לסובב בגרירה, ולגעת בחלון מואר." /><p className="pa-hint">גררו כדי לסובב. געו בחלון מואר.</p></>;
}
