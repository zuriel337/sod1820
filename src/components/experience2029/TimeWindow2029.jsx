// "העת הזאת": the year window. One time-bound discovery at a time — the result, the phrase and why it belongs to this time, with a link to
// its own source — moved by the visitor's arrows (and, when motion is allowed, every few seconds). "כל הגילויים" opens the whole sequence on
// the same spot; the open state and the current discovery live in this history entry, so coming back returns exactly here.
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { TIME_DISCOVERIES, YEAR_ANCHORS } from "../../lib/research/timeDiscoveries2029.js";
import { useDisplayPreferences } from "../../lib/experiencePreset2029.js";
import "./timeWindow2029.css";

const STEP_MS = 8000;

function Method({ item }) {
  return item.method === "רגיל" ? null : <small className="tw29-method">{item.method}</small>;
}
function Words({ item }) {
  return <>
    <p className="tw29-phrase">{item.phrase} <Method item={item} />{item.addition && <em className="tw29-add">תוספת</em>}</p>
    <p className="tw29-why">{item.why}{item.reading && <span> · הקשר פרשני</span>}</p>
    {item.verse && <blockquote className="tw29-verse">{item.verse}</blockquote>}
  </>;
}

export default function TimeWindow2029({ items = TIME_DISCOVERIES }) {
  const location = useLocation();
  const navigate = useNavigate();
  const kept = location.state?.tw29 || {};
  const index = Math.max(0, items.findIndex(item => item.id === kept.id));
  const open = kept.open === true;
  const { motion: reduce } = useDisplayPreferences();
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [away, setAway] = useState(false);
  const box = useRef(null);
  const [at, setAt] = useState(index);
  const item = items[at];
  const keep = next => navigate({ pathname: location.pathname, search: location.search, hash: location.hash },
    { replace: true, preventScrollReset: true, state: { ...location.state, tw29: { id: items[at].id, open, ...next } } });
  const move = step => setAt(current => (current + step + items.length) % items.length);
  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === "undefined") return undefined;
    const watch = new IntersectionObserver(entries => setAway(!entries[entries.length - 1].isIntersecting));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (paused || held || away || open || reduce || items.length < 2 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setInterval(() => { if (!document.hidden) move(1); }, STEP_MS);
    return () => clearInterval(timer);
  }, [paused, held, away, open, reduce, items.length]);
  if (!item) return null;
  return <section ref={box} className="tw29" dir="rtl" aria-label="העת הזאת · הבורא מדבר דרך הזמן" data-time-window={item.id}
    onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false); }}>
    <p className="tw29-lead"><strong>הבורא מדבר דרך הזמן</strong><span>{YEAR_ANCHORS.join("   ")}</span></p>
    <article className="tw29-stage" aria-live="off" key={item.id}>
      <p className="tw29-value" dir="ltr"><Link to={`/number/${item.value}`} onClick={() => keep({})}>{item.value}</Link></p>
      <div className="tw29-words"><Words item={item} />
        <Link className="tw29-source" to={item.href} onClick={() => keep({})}>{item.source} ←</Link></div>
    </article>
    <div className="tw29-controls">
      <button type="button" onClick={() => move(-1)} aria-label="הגילוי הקודם">›</button>
      <span aria-hidden="true" dir="ltr">{at + 1} / {items.length}</span>
      <button type="button" onClick={() => move(1)} aria-label="הגילוי הבא">‹</button>
      <button type="button" onClick={() => setPaused(!paused)} aria-pressed={paused} aria-label={paused ? "המשך החלפה אוטומטית" : "השהה החלפה אוטומטית"}>{paused ? "◀" : "Ⅱ"}</button>
      <button type="button" className="tw29-all" aria-expanded={open} onClick={() => keep({ open: !open })}>{open ? "סגירה" : `כל הגילויים (${items.length})`}</button>
    </div>
    {open && <ol className="tw29-list">{items.map((row, i) => <li key={row.id} data-current={i === at}>
      <Link className="tw29-num" dir="ltr" to={`/number/${row.value}`} onClick={() => keep({})}>{row.value}</Link>
      <div><Words item={row} /><Link className="tw29-source" to={row.href} onClick={() => keep({})}>{row.source} ←</Link></div>
    </li>)}</ol>}
  </section>;
}
