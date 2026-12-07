// The discovery ticker: one scene at a time (776 four ways + the year, 1335), moved by the visitor's own buttons and, when motion is allowed, every few seconds.
// Quiet by default: it pauses on hover/focus and never moves under reduced motion. The reserved block size keeps CLS at 0 (scenes are bounded to one fixed size).
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { publicPostUnitHref } from "../../lib/publicPostUrls.js";
import { DISCOVERY_SCENES, DISCOVERY_POST } from "./discoveryScenes2029.js";
import "./discoveryTicker2029.css";

const STEP_MS = 7000;
// The regular method needs no name on the front; any other method is named in a quiet line under the equation (Design V2 §14.14).
const REGULAR = "רגיל";
const reducedMotion = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function DiscoveryTicker2029({ scenes = DISCOVERY_SCENES, post = DISCOVERY_POST }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = scenes.length;
  useEffect(() => {
    if (paused || count < 2 || reducedMotion()) return undefined;
    const timer = setInterval(() => setIndex(value => (value + 1) % count), STEP_MS);
    return () => clearInterval(timer);
  }, [paused, count]);
  if (!count) return null;
  const scene = scenes[index % count];
  const href = publicPostUnitHref(post, scene.station);
  const go = step => setIndex(value => (value + step + count) % count);
  return <div className="dt29" role="group" aria-roledescription="carousel" aria-label="גילויים אחרונים" data-discovery-ticker={scene.id}
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <button type="button" className="dt29-nav" onClick={() => go(-1)} aria-label="הגילוי הקודם">›</button>
    <div className="dt29-scene" aria-live="off">
      <span className="dt29-value" dir="ltr">{scene.value}</span>
      <div className="dt29-body">
        {scene.words.map(word => <p key={word.text} className="dt29-word"><b>{word.text}</b><span> = {word.value}</span>{word.method !== REGULAR ? <small className="dt29-method">{word.method}</small> : null}</p>)}
        {scene.join ? <div className="dt29-join"><span>{scene.join.lead}</span>{scene.join.words.map(word => <p key={word.text} className="dt29-word is-join"><b>{word.text}</b><span> = {word.value}</span></p>)}</div> : null}
        {scene.hint ? <p className="dt29-hint">{scene.hint}</p> : null}
        <p className="dt29-meta">{scene.credit}{href ? <> · <Link to={href}>לגילוי בפוסט</Link></> : null}</p>
      </div>
    </div>
    <button type="button" className="dt29-nav" onClick={() => go(1)} aria-label="הגילוי הבא">‹</button>
    <p className="dt29-count" dir="ltr" aria-hidden="true">{(index % count) + 1} / {count}</p>
  </div>;
}
