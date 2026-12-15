// The discovery ticker: one scene at a time (776 four ways + the year, 1335), moved by the visitor's own buttons and, when motion is allowed, every few seconds.
// Quiet by default: it pauses on hover/focus and never moves under reduced motion. The reserved block size keeps CLS at 0 (scenes are bounded to one fixed size).
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { publicPostUnitHref } from "../../lib/publicPostUrls.js";
import { DISCOVERY_SCENES, DISCOVERY_POST, tickerCopy2029 } from "./discoveryScenes2029.js";
import { GemExpression2029, GemValue2029 } from "./GemOperand2029.jsx";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import "./discoveryTicker2029.css";

const STEP_MS = 7000;
function Emblem({ art }) {
  // The crane replaces the seal completely, including on paused frames.
  if (art === "crane") return <svg aria-hidden="true" className="dt29-crane" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M2 10H42V13H2ZM2 10L34 2L42 10M34 2V41H29V13L34 18L29 24L34 30L29 36M22 41H41M39 13V18H42V13"/>
    <g><path d="M12 13V26L7 30H17L12 26"/><rect x="7" y="30" width="10" height="8" fill="currentColor"/></g>
  </svg>;
  if (art !== "ai" && art !== "matrix") return null;
  return <span className="dt29-medal" aria-hidden="true">{art === "ai" ? "AI" :
    Array.from("צאבתגודדהיפזלמכן").map((letter,i)=><i key={i}>{letter}</i>)}</span>;
}
// The regular method needs no name on the front; any other method is named in a quiet line under the equation (Design V2 §14.14).
const REGULAR = "רגיל";
const reducedMotion = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let finishJump;
export function openUpdatesForm(event) {
  const target = document.getElementById("home-newsletter");
  if (!target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  finishJump?.();
  const reveal = () => {
    if (!target.isConnected) return;
    const rect = target.getBoundingClientRect();
    if (rect.top < 180 || rect.bottom > window.innerHeight)
      target.scrollIntoView({block:"center", behavior:"instant"});
  };
  reveal();
  target.querySelector("input, button, a")?.focus({preventScroll:true});
  // The lazy Home sections above the form may grow after the tap. Yield on first user input.
  const events = ["wheel","pointerdown","touchstart","keydown","popstate"];
  const stop = () => {
    window.clearInterval(timer);
    events.forEach(name => window.removeEventListener(name,stop,true));
    finishJump = null;
  };
  let remaining = 20;
  const timer = window.setInterval(() => {
    if (!target.isConnected) return stop();
    reveal();
    if (--remaining === 0) stop();
  },200);
  finishJump = stop;
  events.forEach(name => window.addEventListener(name,stop,{capture:true,passive:true}));
}

export default function DiscoveryTicker2029({ scenes = DISCOVERY_SCENES, post = DISCOVERY_POST, compact = false }) {
  const feed = React.useContext(SystemFeedContext2029);
  const rows = feed?.weeklyRows;
  const [localEnglish, setLocalEnglish] = useState(false);
  const english = feed?.english ?? localEnglish;
  const setEnglish = feed?.setEnglish || setLocalEnglish;
  const invite = <a className="dt29-invite" href="/#home-newsletter" onClick={openUpdatesForm}>{english ? "Sign up for updates. Lots of surprises ahead!" : "הירשמו לעדכונים, הרבה הפתעות בדרך!"}</a>;
  const locale = <button type="button" className="dt29-language" aria-label={english ? "עברית" : "English"} onClick={()=>setEnglish(value=>!value)}>{english ? "עב" : "EN"}</button>;
  const notices = compact && feed?.siteUpdateSources?.notices;
  // A local expiry deadline is independent of rotation, pause and reduced motion.
  const [clock, tick] = useState(0);
  const visible = React.useMemo(() => {
    if (!compact) return scenes;
    const now = Date.now();
    return [...(notices || []), ...(rows || [])].filter(n => n.expires > now);
  }, [compact, rows, scenes, notices, clock]);
  useEffect(() => {
    const due = Math.min(...visible.map(n => n.expires).filter(Number.isFinite));
    if (!Number.isFinite(due)) return;
    const timer = setTimeout(() => tick(n => n + 1), Math.min(2147483647, Math.max(1, due - Date.now())));
    const resume = () => { if (Date.now() >= due) tick(n => n + 1); };
    document.addEventListener("visibilitychange", resume);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", resume); };
  }, [visible]);
  const [stopped, setStopped] = useState(false);
  const [hidden, setHidden] = useState(false);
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
    if (paused || stopped || hidden || count < 2 || reducedMotion()) return undefined;
    const timer = setInterval(() => setCurrent(visible[(index + 1) % count].id), compact ? 5500 : STEP_MS);
    return () => clearInterval(timer);
  }, [paused, stopped, hidden, count, index, visible, compact]);
  if (!count) return compact ? <div className="dt29-strip"><Link className="dt29-brand" to="/#hl29-now">{english ? "News" : "עדכונים"}</Link>{invite}{locale}</div> : null;
  const scene = visible[index % count];
  const primary = scene.value ? <GemValue2029 className={compact ? "dt29-primary" : "dt29-value"}
    dir="ltr" value={scene.value} phrase={scene.words?.[0]?.text} method={scene.words?.[0]?.method}/> : null;
  const copy = tickerCopy2029(scene, english);
  const href = scene.href || (scene.station && publicPostUnitHref(post, scene.station));
  const go = step => setCurrent(id => {
    const previous = Math.max(0, visible.findIndex(row => row.id === id));
    return visible[(previous + step + count) % count].id;
  });
  if (compact) return <div className="dt29-strip" role="group" aria-roledescription="carousel"
    aria-label={english ? "Weekly updates" : "עדכוני השבוע"} data-still={stopped || hidden || paused} data-discovery-ticker={scene.id}
    onMouseEnter={e => { if (e.nativeEvent?.sourceCapabilities?.firesTouchEvents !== true) setPaused(true); }}
    onMouseLeave={() => setPaused(false)} onFocus={e => { if (e.target.matches(":focus-visible")) setPaused(true); }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}>
    {locale}
    <Link to="/#hl29-now" className="dt29-brand" onClick={event => {
      const target = document.getElementById("hl29-now");
      if (target && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault(); target.scrollIntoView({block:"start"});
      }
    }}>{english ? "News" : "עדכונים"}</Link>
    <Emblem key={scene.id} art={copy.art}/>
    {primary}
    {copy.art === "invite" ? invite : href ? <Link className="dt29-link" to={href} dir="auto" title={copy.text} aria-live="off">{copy.text}</Link>
      : <span className="dt29-link" lang={copy.lang === "auto" ? undefined : copy.lang} dir="auto" title={copy.text}>{copy.text}</span>}
    <button type="button" onClick={() => go(-1)} aria-label={english ? "Previous" : "הגילוי הקודם"}>›</button>
    <button type="button" className="dt29-stop" onClick={() => { setStopped(!stopped); setPaused(false); }}
      aria-label={english ? (stopped ? "Play" : "Pause") : stopped ? "המשך החלפה אוטומטית" : "השהה החלפה אוטומטית"} aria-pressed={stopped}>{stopped ? "◀" : "❚❚"}</button>
    <button type="button" onClick={() => go(1)} aria-label={english ? "Next" : "הגילוי הבא"}>‹</button>
  </div>;
  return <div className="dt29" role="group" aria-roledescription="carousel" aria-label="עדכוני השבוע" data-discovery-ticker={scene.id}
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <button type="button" className="dt29-nav" onClick={() => go(-1)} aria-label="הגילוי הקודם">›</button>
    <div className="dt29-scene" aria-live="off">
      {primary}
      <div className="dt29-body">
        {scene.words.map(word => <p key={word.text} className="dt29-word"><b><GemExpression2029 phrase={word.text} value={word.value} method={word.method} /></b><span> = <GemValue2029 value={word.value} phrase={word.text} method={word.method} /></span>{word.method !== REGULAR ? <small className="dt29-method">{word.method}</small> : null}</p>)}
        {scene.join ? <div className="dt29-join"><span>{scene.join.lead}</span>{scene.join.words.map(word => <p key={word.text} className="dt29-word is-join"><b><GemExpression2029 phrase={word.text} value={word.value} method={word.method} /></b><span> = <GemValue2029 value={word.value} phrase={word.text} method={word.method} /></span></p>)}</div> : null}
        {scene.hint ? <p className="dt29-hint">{scene.hint}</p> : null}
        <p className="dt29-meta">{scene.credit}{href ? <> · <Link to={href}>לגילוי בפוסט</Link></> : null}</p>
      </div>
    </div>
    <button type="button" className="dt29-nav" onClick={() => go(1)} aria-label="הגילוי הבא">‹</button>
    <p className="dt29-count" dir="ltr" aria-hidden="true">{(index % count) + 1} / {count}</p>
  </div>;
}
