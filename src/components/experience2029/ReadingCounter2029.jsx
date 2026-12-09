// A manual reading counter for a Post that asks for a fixed number of readings (ZURIEL 9.12.2026, journal 5733e21f item 3: the seven readings of the Akedah).
// Round, 0/7 to 7/7: one numbered circle per reading around a ring, gold filling in step by step, the big progress number at the centre,
// "I finished a reading" and "reset the counter" (the canonical Royal button family: .r29-btn-group, .r29-btn is-primary / is-quiet, royal2029.css). LOCAL ONLY: the count lives in this browser (localStorage, one key per Post), nothing is sent, nothing needs
// an account, no network request is made. It counts a press of the button, not scrolling, and it never says that a person prayed.
// Loaded only when the reader nears it (toolOnApproach2029 in Post2029Page): the opening bundle does not grow.
import { useCallback, useEffect, useMemo, useState } from "react";
import "./royal2029.css";
import "./readingCounter2029.css";

const KEY = (postId, total) => `sod2029:reading-counter:${postId}:${total}`;
const clamp = (n, total) => Math.max(0, Math.min(total, Number.isFinite(n) ? Math.trunc(n) : 0));
const readStored = (key, total) => { try { return clamp(Number(window.localStorage.getItem(key)), total); } catch (_) { return 0; } };
const writeStored = (key, value) => { try { window.localStorage.setItem(key, String(value)); } catch (_) { /* a browser without storage still counts in this page */ } };

export default function ReadingCounter2029({ postId, total = 7, label = "מונה קריאות" }) {
  const key = KEY(postId, total);
  const [done, setDone] = useState(() => readStored(key, total));
  useEffect(() => { setDone(readStored(key, total)); }, [key, total]);
  const set = useCallback((next) => { const value = clamp(next, total); setDone(value); writeStored(key, value); }, [key, total]);

  const size = 280, centre = size / 2, ringRadius = 108, dotRadius = 22;
  const dots = useMemo(() => Array.from({ length: total }, (_, i) => {
    const angle = (-90 + (360 / total) * i) * (Math.PI / 180);   // the first circle at the top, then clockwise
    return { n: i + 1, x: centre + ringRadius * Math.cos(angle), y: centre + ringRadius * Math.sin(angle) };
  }), [total]);
  const complete = done >= total;

  return (
    <section className="sod29-reading-counter" data-reading-counter-state={complete ? "complete" : "counting"} aria-label={label}>
      <svg className="sod29-reading-counter__ring" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`נקראו ${done} מתוך ${total}`}>
        <circle className="sod29-reading-counter__track" cx={centre} cy={centre} r={ringRadius} />
        {dots.map((dot) => (
          <g key={dot.n} className="sod29-reading-counter__dot" data-filled={dot.n <= done ? "true" : "false"}>
            <circle cx={dot.x} cy={dot.y} r={dotRadius} />
            <text x={dot.x} y={dot.y} textAnchor="middle" dominantBaseline="central">{dot.n}</text>
          </g>
        ))}
        <text className="sod29-reading-counter__value" x={centre} y={centre - 6} textAnchor="middle" dominantBaseline="central">{done}/{total}</text>
        <text className="sod29-reading-counter__caption" x={centre} y={centre + 34} textAnchor="middle" dominantBaseline="central">{complete ? "הושלמו כל הקריאות" : "קריאות"}</text>
      </svg>
      <div className="r29-btn-group sod29-reading-counter__actions">
        <button type="button" className="r29-btn is-primary" onClick={() => set(done + 1)} disabled={complete}>סיימתי קריאה</button>
        <button type="button" className="r29-btn is-quiet" onClick={() => set(0)} disabled={done === 0}>איפוס המונה</button>
      </div>
      <p className="sod29-reading-counter__note">המונה הוא עזר אישי: הספירה נשמרת בדפדפן הזה בלבד, ללא התחברות, ואינה נשלחת לשום מקום.</p>
      <p className="sod29-reading-counter__live" role="status" aria-live="polite">{done === 0 ? "" : complete ? `נספרו ${total} קריאות מתוך ${total}` : `נספרו ${done} קריאות מתוך ${total}`}</p>
    </section>
  );
}
