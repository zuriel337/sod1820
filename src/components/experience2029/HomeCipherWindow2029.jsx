import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { homeCipherSplit } from "../../lib/homeCipherWindow2029.js";
import { readLatestCiphersShared2029 } from "../../lib/latestCiphersShared2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { thumb } from "../../lib/img.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { useApproach2029 } from "./useApproach2029.js";
import "./homeCipherWindow2029.css";

const ROLL_MS = 5500;

function Shape({ item }) {
  const [failed, setFailed] = useState([]);
  const sources = [item.matrixImage, item.image].flatMap(url => url ? [thumb(url, 640), url] : []).filter(Boolean);
  const source = sources.find(url => !failed.includes(url));
  if (!source) return <span className="h29-cw-empty" aria-hidden="true"><NavigationIcon2029 name="els" size={34} /></span>;
  return <img src={source} alt="" width="640" height="400" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(previous => [...previous, source])} />;
}

// Three newest public saved ciphers rolling in ONE window (the Royal hall's language: medallion, gold rule, cards; no new colour). It rolls by itself every few seconds, stops while the
// pointer or keyboard focus is inside it, while the tab is hidden and for anyone who asked for reduced motion (then the three stay stacked and readable); the dots are real buttons (44px)
// and a roll never moves the page (every slide has the same fixed frame). It draws nothing while there is nothing to show.
export default function HomeCipherWindow2029({ exclude = [] }) {
  const [items, setItems] = useState(null);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [calm, setCalm] = useState(false);
  const [slotRef, near] = useApproach2029(true);
  const rootRef = useRef(null);
  const excludeRef = useRef(exclude);
  excludeRef.current = exclude;
  const excludeKey = (Array.isArray(exclude) ? exclude : []).map(value => value?.id).join("|");
  useEffect(() => {
    if (!near) return undefined;   // read when the window approaches the screen (the same rule as the shelf below it)
    let live = true;
    const read = () => readLatestCiphersShared2029().then(all => { if (live) setItems(homeCipherSplit(all, excludeRef.current).window); }, () => { if (live) setItems(previous => previous || []); });
    read();
    const onVisible = () => { if (document.visibilityState === "visible") read(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { live = false; document.removeEventListener("visibilitychange", onVisible); };
  }, [excludeKey, near]);
  useEffect(() => {
    const query = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
    const apply = () => setCalm(Boolean(query?.matches));
    apply();
    query?.addEventListener?.("change", apply);
    return () => query?.removeEventListener?.("change", apply);
  }, []);
  const count = items?.length || 0;
  useEffect(() => {
    if (count < 2 || held || calm) return undefined;
    const timer = setInterval(() => { if (document.visibilityState === "visible") setIndex(current => (current + 1) % count); }, ROLL_MS);
    return () => clearInterval(timer);
  }, [count, held, calm]);
  const go = useCallback(next => setIndex(((next % count) + count) % count), [count]);
  // While the read is on its way the window keeps its final frame (same classes, same height), so its arrival moves nothing; with nothing to show it leaves quietly.
  if (items && !count) return <span ref={slotRef} hidden />;
  if (!items) return <section ref={slotRef} className="h29-cw r29 is-loading" aria-busy="true" aria-label="הצפנים האחרונים">
    <header className="h29-cw-head"><h3>הצפנים האחרונים</h3></header>
    <div className="h29-cw-stage"><div className="h29-cw-slide r29-card" data-active><span className="h29-cw-image" /><strong aria-hidden="true">&nbsp;<br />&nbsp;</strong><small aria-hidden="true">&nbsp;</small></div></div>
    <div className="h29-cw-dots" aria-hidden="true" />
  </section>;
  const at = Math.min(index, count - 1);
  return <section ref={node => { rootRef.current = node; slotRef.current = node; }} className="h29-cw r29" aria-roledescription="carousel" aria-label="הצפנים האחרונים" data-home-cipher-window={count} data-calm={calm || undefined}
    onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={event => { if (!rootRef.current?.contains(event.relatedTarget)) setHeld(false); }}>
    <header className="h29-cw-head"><h3>הצפנים האחרונים</h3><Link to="/codes">לספריית הצפנים <span aria-hidden="true">←</span></Link></header>
    <div className="h29-cw-stage" aria-live={held || calm ? "polite" : "off"}>
      {items.map((item, position) => {
        const dated = item.activity?.date || item.createdAt;
        return <Link key={item.id} className="h29-cw-slide r29-card" to={item.href} aria-hidden={calm ? undefined : position === at ? undefined : "true"} tabIndex={calm || position === at ? undefined : -1}
          data-active={position === at || calm || undefined} data-public-source-ref={item.sourceRef}>
          <span className="h29-cw-image"><Shape item={item} /></span>
          <strong>{item.title}</strong>
          <small>{item.skip != null ? <>דילוג <bdi>{item.skip}</bdi> · </> : null}{dated ? <time dateTime={dated}>{recordTimeLabel(dated, "relative")}</time> : null}</small>
        </Link>;
      })}
    </div>
    {count > 1 && !calm ? <div className="h29-cw-dots" role="group" aria-label="בחירת צופן">
      {items.map((item, position) => <button key={item.id} type="button" className="h29-cw-dot" aria-label={`צופן ${position + 1} מתוך ${count}: ${item.title}`} aria-pressed={position === at} onClick={() => go(position)}><i aria-hidden="true" /></button>)}
    </div> : null}
  </section>;
}
