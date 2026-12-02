import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { thumb } from "../../lib/img.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import "./homeRollingWindow2029.css";

const ROLL_MS = 5500;

// Image law (ZURIEL 2.12.2026): a window card is small, so it gets ONE prepared small image (the rendition of a storage image, the video's own poster or a ready
// thumbnail); it never falls back to the original. A slide that is not on show (and not the next one) holds no image at all, so a hidden slide costs no bytes.
function Cover({ item, show }) {
  const [failed, setFailed] = useState(false);
  const source = show && item.imageUrl ? thumb(item.imageUrl, 480, 60) : null;
  if (!source || failed) return <span className="h29-cw-empty" aria-hidden="true"><NavigationIcon2029 name="posts" size={34} /></span>;
  return <img src={source} alt="" width="480" height="300" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}

// The rolling window of the reality map card (ZURIEL 2.12.2026): the videos the owner uploaded to the system roll in ONE window, in the place of the old "BERESHIT = 86" sample.
// It rolls by itself every few seconds, stops while the pointer or keyboard focus is inside it, while the tab is hidden and for anyone who asked for reduced motion (then they stay
// stacked and readable); the dots are real buttons (44px) and every slide has the same fixed frame, so a roll never moves the page. While its data is on its way it keeps its final frame.
export default function HomeRollingWindow2029({ items = [], family = null, loading = false, label = "", linkLabel = "לכל הפוסטים", itemLabel = "פריט" }) {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [calm, setCalm] = useState(false);
  const rootRef = useRef(null);
  useEffect(() => {
    const query = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
    const apply = () => setCalm(Boolean(query?.matches));
    apply();
    query?.addEventListener?.("change", apply);
    return () => query?.removeEventListener?.("change", apply);
  }, []);
  const count = items.length;
  useEffect(() => {
    if (count < 2 || held || calm) return undefined;
    const timer = setInterval(() => { if (document.visibilityState === "visible") setIndex(current => (current + 1) % count); }, ROLL_MS);
    return () => clearInterval(timer);
  }, [count, held, calm]);
  const go = useCallback(next => setIndex(((next % count) + count) % count), [count]);
  const title = label || family?.label || "";
  if (loading && !count) return <section className="h29-cw r29 is-loading" aria-busy="true" aria-label={title}>
    <header className="h29-cw-head"><h3>{title}</h3></header>
    <div className="h29-cw-stage"><div className="h29-cw-slide r29-card" data-active><span className="h29-cw-image" /><strong aria-hidden="true">&nbsp;<br />&nbsp;</strong><small aria-hidden="true">&nbsp;</small></div></div>
    <div className="h29-cw-dots" aria-hidden="true" />
  </section>;
  if (!count) return null;
  const at = Math.min(index, count - 1);
  return <section ref={rootRef} className="h29-cw r29" aria-roledescription="carousel" aria-label={title} data-home-rolling-window={count} data-calm={calm || undefined}
    onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={event => { if (!rootRef.current?.contains(event.relatedTarget)) setHeld(false); }}>
    <header className="h29-cw-head"><h3>{title}</h3>{family?.href ? <Link to={family.href}>{linkLabel} <span aria-hidden="true">←</span></Link> : null}</header>
    <div className="h29-cw-stage" aria-live={held || calm ? "polite" : "off"}>
      {items.map((item, position) => <Link key={item.sourceRef || item.id} className="h29-cw-slide r29-card" to={item.href} aria-hidden={calm ? undefined : position === at ? undefined : "true"} tabIndex={calm || position === at ? undefined : -1}
        data-active={position === at || calm || undefined} data-home-window-item={item.id}>
        <span className="h29-cw-image"><Cover item={item} show={calm || position === at || position === (at + 1) % count} /></span>
        <strong>{item.title}</strong>
        <small>{item.author ? <>{item.author} · </> : null}{item.publishedAt ? <time dateTime={item.publishedAt}>{recordTimeLabel(item.publishedAt, "relative")}</time> : null}</small>
      </Link>)}
    </div>
    {count > 1 && !calm ? <div className="h29-cw-dots" role="group" aria-label={`בחירת ${itemLabel}`}>
      {items.map((item, position) => <button key={item.sourceRef || item.id} type="button" className="h29-cw-dot" aria-label={`${itemLabel} ${position + 1} מתוך ${count}: ${item.title}`} aria-pressed={position === at} onClick={() => go(position)}><i aria-hidden="true" /></button>)}
    </div> : null}
  </section>;
}
