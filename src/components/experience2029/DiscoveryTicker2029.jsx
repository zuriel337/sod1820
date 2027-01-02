import { useDisplayPreferences } from "../../lib/experiencePreset2029.js";
import StepArrow2029 from "./StepArrow2029.jsx";
// The discovery ticker: one scene at a time (776 four ways + the year, 1335), moved by the visitor's own buttons and, when motion is allowed, every few seconds.
// Quiet by default: it pauses on hover/focus and never moves under reduced motion. The reserved block size keeps CLS at 0 (scenes are bounded to one fixed size).
import React, { useEffect, useState } from "react";
import River16Story2029 from "./River16Story2029.jsx";
import RunningTicker2029 from "./RunningTicker2029.jsx";
import { Link, useLocation } from "react-router-dom";
import { publicPostUnitHref } from "../../lib/publicPostUrls.js";
import { DISCOVERY_SCENES, DISCOVERY_POST } from "./discoveryScenes2029.js";
import { GemExpression2029, GemValue2029 } from "./GemOperand2029.jsx";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import "./discoveryTicker2029.css";

const STEP_MS = 7000;
// The regular method needs no name on the front; any other method is named in a quiet line under the equation (Design V2 §14.14).
const REGULAR = "רגיל";
const reducedMotion = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function DiscoveryTicker2029({ scenes = DISCOVERY_SCENES, post = DISCOVERY_POST, compact = false, storyRoute = false }) {
  const { motion: reduce } = useDisplayPreferences();
  const feed = React.useContext(SystemFeedContext2029);
  const rows = feed?.discoveryRows;
  // A missing gallery row must not collapse the frame under a streamed article.
  // Until admission, use the same public discovery controls within the reserved slot.
  const family = storyRoute && rows?.find(row => row.family);
  const expandedFallback = storyRoute && !family;
  const [browse, setBrowse] = useState(false);
  // ZURIEL 28.12.2026: the frame shows one running bar on every page. The stream opens only at its own address (/#river16).
  const deep = /^#river16(?:-|$)/.test(useLocation().hash);
  const river = deep && family && !browse;
  const visible = React.useMemo(() => compact && rows?.length ? [...rows, ...scenes] : scenes, [compact, rows, scenes]);
  const [stopped, setStopped] = useState(false);
  const [inactive, setHidden] = useState(false);
  const hidden = inactive || reduce;
  useEffect(() => {
    if (typeof document === "undefined") return;
    const m = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const update = () => setHidden(document.hidden || m?.matches);
    update();
    document.addEventListener("visibilitychange", update);
    m?.addEventListener?.("change", update);
    return () => { document.removeEventListener("visibilitychange", update); m?.removeEventListener?.("change", update); };
  }, []);
  const [current, setCurrent] = useState(null);
  const index = Math.max(0, visible.findIndex(row => row.id === current));
  const [paused, setPaused] = useState(false);
  const count = visible.length;
  useEffect(() => {
    if ((compact && !browse) || river || paused || stopped || hidden || count < 2 || reducedMotion()) return undefined;
    const timer = setInterval(() => setCurrent(visible[(index + 1) % count].id), STEP_MS);
    return () => clearInterval(timer);
  }, [compact, browse, river, paused, stopped, hidden, count, index, visible]);
  if (river) return <River16Story2029 family={family} hidden={hidden} still={reduce || reducedMotion()} browse={() => setBrowse(true)} />;
  if (compact && !browse) return <RunningTicker2029 hidden={hidden} still={reduce || reducedMotion()} />;
  if (!count) return null;
  const scene = visible[index % count];
  const href = scene.href || publicPostUnitHref(post, scene.station);
  const go = step => setCurrent(id => {
    const previous = Math.max(0, visible.findIndex(row => row.id === id));
    return visible[(previous + step + count) % count].id;
  });
  if (compact) return <div className={expandedFallback ? "dt29-strip r16-wait" : "dt29-strip"} role="group" aria-roledescription="carousel"
    style={expandedFallback ? { minHeight: "inherit" } : undefined}
    aria-label="גילויים אחרונים" data-discovery-ticker={scene.id}
    onMouseEnter={e => { if (e.nativeEvent?.sourceCapabilities?.firesTouchEvents !== true) setPaused(true); }}
    onMouseLeave={() => setPaused(false)} onFocus={e => { if (e.target.matches(":focus-visible")) setPaused(true); }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}>
    {family ? <button type="button" onClick={() => setBrowse(false)}>↩ 16</button> : <Link to="/#hl29-now" className="dt29-brand" onClick={event => {
      const target = document.getElementById("hl29-now");
      if (target && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault(); target.querySelector("[data-time-open]")?.click(); target.scrollIntoView({block:"start"});
      }
    }}>העת הזאת</Link>}
    {scene.value ? <GemValue2029 className="dt29-primary" value={scene.value} phrase={scene.words?.[0]?.text} method={scene.words?.[0]?.method}/> : null}
    <Link className="dt29-link" to={href} title={scene.headline} aria-live="off">
      {scene.code && <small>קוד המציאות · </small>}{scene.family ? "סוד הזוג והבבואה" : scene.headline}
      {scene.words?.[0]?.method === "מסתתר" && <small> · מסתתר</small>}
    </Link>
    <button type="button" onClick={() => go(-1)} aria-label="הגילוי הקודם"><StepArrow2029 to="previous" /></button>
    <button type="button" className="dt29-stop" disabled={hidden} onClick={() => { setStopped(!stopped); setPaused(false); }}
      aria-label={hidden ? "החלפה אוטומטית מופסקת" : stopped ? "המשך החלפה אוטומטית" : "השהה החלפה אוטומטית"} aria-pressed={stopped || hidden}>{stopped || hidden ? "◀" : "Ⅱ"}</button>
    <button type="button" onClick={() => go(1)} aria-label="הגילוי הבא"><StepArrow2029 to="next" /></button>
  </div>;
  return <div className="dt29" role="group" aria-roledescription="carousel" aria-label="גילויים אחרונים" data-discovery-ticker={scene.id}
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <button type="button" className="dt29-nav" onClick={() => go(-1)} aria-label="הגילוי הקודם"><StepArrow2029 to="previous" /></button>
    <div className="dt29-scene" aria-live="off">
      <GemValue2029 className="dt29-value" dir="ltr" value={scene.value} phrase={scene.words[0]?.text} method={scene.words[0]?.method} />
      <div className="dt29-body">
        {scene.words.map(word => <p key={word.text} className="dt29-word"><b><GemExpression2029 phrase={word.text} value={word.value} method={word.method} /></b><span> = <GemValue2029 value={word.value} phrase={word.text} method={word.method} /></span>{word.method !== REGULAR ? <small className="dt29-method">{word.method}</small> : null}</p>)}
        {scene.join ? <div className="dt29-join"><span>{scene.join.lead}</span>{scene.join.words.map(word => <p key={word.text} className="dt29-word is-join"><b><GemExpression2029 phrase={word.text} value={word.value} method={word.method} /></b><span> = <GemValue2029 value={word.value} phrase={word.text} method={word.method} /></span></p>)}</div> : null}
        {scene.hint ? <p className="dt29-hint">{scene.hint}</p> : null}
        <p className="dt29-meta">{scene.credit}{href ? <> · <Link to={href}>לגילוי בפוסט</Link></> : null}</p>
      </div>
    </div>
    <button type="button" className="dt29-nav" onClick={() => go(1)} aria-label="הגילוי הבא"><StepArrow2029 to="next" /></button>
    <p className="dt29-count" dir="ltr" aria-hidden="true">{(index % count) + 1} / {count}</p>
  </div>;
}
