// Direction 1, the clock of the heavens: every documented day is a ray on one ring, as long as what it holds. Turning the ring brings a day to the light and opens it.
import React, { useDeferredValue, useRef, useState } from "react";
import { bilingualDateLabel } from "../../../lib/relativeTime2029.js";
import { DayWorks, Title, When, countWords, reducedMotion } from "./HallParts2029.jsx";
import "./hallClock2029.css";

const monthOf = (day) => (bilingualDateLabel(day.date) || "").split(" · ")[0].replace(/^\S+\s+ב?/u, "").replace(/\s+\S+$/u, "");
export default function HallClock2029({ model }) {
  const { days, discoveries } = model, [at, setAt] = useState(0), shown = useDeferredValue(at), drag = useRef(null);
  if (!days.length) return <Title model={model} />;
  const STEP = 360 / Math.max(days.length, 1), months = days.map((day, index) => [monthOf(day), index]).filter(([month, index]) => month && (!index || monthOf(days[index - 1]) !== month));
  const most = Math.max(...days.map((day) => day.items.length)), go = (next) => setAt(Math.max(0, Math.min(days.length - 1, next)));
  const down = (event) => { drag.current = { x: event.clientX, at }; event.currentTarget.setPointerCapture?.(event.pointerId); };
  const move = (event) => { if (drag.current) go(drag.current.at + Math.round((event.clientX - drag.current.x) / Math.max(6, STEP * 3))); };
  const tap = (event) => { const start = drag.current; drag.current = null; if (!start || Math.abs(event.clientX - start.x) > 6) return;
    const box = event.currentTarget.getBoundingClientRect(), angle = Math.atan2(event.clientX - (box.left + box.width / 2), (box.top + box.width / 2) - event.clientY) * 180 / Math.PI; go(at + Math.round(-angle / STEP)); };
  return <div className="rh-clock">
    <div className="rh-clock-sky">
      <svg className="rh-clock-ring" viewBox="-500 -500 1000 1000" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={tap} onPointerCancel={() => { drag.current = null; }}>
        <circle r="452" className="rh-clock-band" /><circle r="368" /><circle r="360" className="rh-clock-thin" />
        <g style={{ transform: `rotate(${at * STEP}deg)`, transition: reducedMotion() ? "none" : undefined }} className="rh-clock-turn">
          {days.map((day, index) => { const length = 14 + 70 * Math.sqrt(day.items.length / most); return <line key={day.date} data-on={index === at || undefined} x1="0" x2="0" y1="-368" y2={-368 - length} transform={`rotate(${-index * STEP})`} />; })}
          {months.map(([month, index]) => <text key={`${month}${index}`} y="-458" transform={`rotate(${-index * STEP})`}>{month}</text>)}
        </g>
        <path d="M0-350l-7 14h14z" className="rh-clock-hand" />
      </svg>
      <div className="rh-clock-heart"><Title model={model} /><When at={days[at].date} className="rh-clock-now" /></div>
    </div>
    <div className="rh-clock-control">
      <button data-action-id="clock.newer" type="button" onClick={() => go(at - 1)} disabled={!at}>לחדש יותר</button>
      <input type="range" min="0" max={days.length - 1} value={at} onChange={(event) => go(Number(event.target.value))} aria-label="יום בשעון המחקר" aria-valuetext={`${bilingualDateLabel(days[at].date)}, ${countWords(days[at].items.length, "פריט אחד", "פריטים")}`} />
      <button data-action-id="clock.older" type="button" onClick={() => go(at + 1)} disabled={at === days.length - 1}>לישן יותר</button>
    </div>
    <div className="rh-clock-day" aria-live="polite"><DayWorks key={days[shown].date} day={days[shown]} discoveries={discoveries} eager /></div>
  </div>;
}
