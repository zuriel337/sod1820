// "דופק הארמון" (ZURIEL 25.12.2026, 337): the drawing of the command room at /admin. Four royal gauges side by side, with the facts, the floors, the drawings and the sheet of every other room.
// Nothing is counted here, and the full board stays on /stats. It is loaded by the seat, PalacePulse2029.jsx, after the readable content and when a reader is near.
import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import RoyalGauge2029 from "./RoyalGauges2029.jsx";
import { GAUGE_SCREENS, formsFor, gaugeSentence } from "./gaugeModels2029.js";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import "./royalGauges2029.css";

const Depth = lazy(() => import("./RoyalGaugeDepth2029.jsx"));
// The gauge, the screen of the family it is read as, and its name. What people do first, then what became of it, then the community.
export const PALACE_GAUGES = Object.freeze([
  ["searches", "home", "חיפושים"],
  ["people", "home", "חוקרים"],
  ["stages", "home", "מהקליטה ועד הפרסום"],
  ["week", "community", "הקהילה השבוע"],
]);
const DRAWN = 620;   // under this width (the same as in the CSS) a gauge is one line: a small drawing beside its sentence

export default function PalaceGauges2029({ readers }) {
  const facts = { home: useGaugeFacts("home", { readers, open: true }).facts, community: useGaugeFacts("community", { readers }).facts };
  const [open, setOpen] = useState(null), [line, setLine] = useState(null), ref = useRef(null);
  useEffect(() => {
    const el = ref.current, read = () => setLine(el.clientWidth < DRAWN), watch = new ResizeObserver(read);
    read(); watch.observe(el); return () => watch.disconnect();
  }, []);
  const depth = open ? PALACE_GAUGES.find(row => row[0] === open) : null, spec = depth ? GAUGE_SCREENS[depth[1]] : null;
  return <div ref={ref} className="rg29 pp337" data-admin-gauges="true">
    {PALACE_GAUGES.map(([form, screen, name]) => {
      const mine = facts[screen], has = Boolean(mine && formsFor(mine, [form]).length);
      return has ? <button type="button" key={form} className="pp337-gauge" data-gauge={form} aria-haspopup="dialog" aria-label={`${name}: ${gaugeSentence(form, mine)}. לפתיחת הנתונים`} onClick={() => setOpen(form)}>
        <strong>{name}</strong>
        <span className="pp337-gauge-draw">{line === null ? null : <RoyalGauge2029 form={form} facts={mine} size={line ? "line" : "panel"} />}</span>
        <small>{gaugeSentence(form, mine)}</small>
      </button> : <p key={form} className="pp337-gauge is-quiet"><strong>{name}</strong><small>{mine ? "אין כרגע נתון ציבורי להציג" : "קורא…"}</small></p>;
    })}
    {depth ? <Suspense fallback={null}><Depth screen={depth[1]} facts={facts[depth[1]]} forms={formsFor(facts[depth[1]], [open, spec.top, ...spec.deep])} first={open} onClose={() => setOpen(null)} /></Suspense> : null}
  </div>;
}
