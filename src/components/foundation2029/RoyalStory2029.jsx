// OWNER PREVIEW ONLY · the story window of "אור הגאולה" in the palace's own language (ZURIEL 337, 23.12.2026: "הסטורי הזה זה כולו מבנה ישן").
// A proposal for experience2029/StoryViewerOnDemand2029.jsx. The behaviour below is that file's behaviour, line for line where it can be: one history entry, Esc and back,
// swipe and arrows, six seconds for a picture, pause, reduced motion, share, focus return, the shared detail that keeps the player's place, and the same reports.
// Only the drawing is new. After acceptance it moves INTO that file; it never becomes a second viewer.
import React, { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDisplayPreferences } from "../../lib/experiencePreset2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import "./royalStory2029.css";
import WaitingLine from "../WaitingLine.jsx";

const SharedNowDetail = React.lazy(() => import("../experience2029/NowPublications2029.jsx").then(module => ({ default: module.NowRowDetail2029 })));
export const PHOTO_MS = 6000;

// Drawn signs, never typed ones: a typed arrow is mirrored inside a Hebrew line, and that is how "הבא" came to point back.
const SIGN = { next: "M14.5 5.5 8 12l6.5 6.5", back: "M9.5 5.5 16 12l-6.5 6.5", close: "M6.5 6.5l11 11m0-11-11 11", done: "M5.5 12.5l4.2 4.2 8.8-9.4", pause: "M9 6.5v11M15 6.5v11" };
export const Sign = ({ name }) => <svg className="rst-sign" viewBox="0 0 24 24" aria-hidden="true">{name === "play" ? <path className="is-solid" d="M8.6 5.6v12.8L18.8 12z" /> : <path d={SIGN[name]} />}</svg>;

// The neighbour is a small round window onto the next (or previous) picture.
function Neighbour({ way, model, label, sign, onClick, disabled }) {
  return <button type="button" className="rst-neighbour" data-way={way} data-empty={!model?.thumb} disabled={disabled} onClick={onClick} aria-label={model ? `${label}: ${model.title}` : label}>
    <span className="rst-disc">{model?.thumb ? <img src={model.thumb} alt="" referrerPolicy="no-referrer" /> : null}<Sign name={sign} /></span><b aria-hidden="true">{label}</b>
  </button>;
}

export default function RoyalStory2029({ opening, report, entry = null, rail = true, feed, onOpen, share, trail = true }) {
  const { models } = opening;
  const [panel, setPanel] = useState(null), [index, setIndex] = useState(opening.index);
  const { motion } = useDisplayPreferences();
  const [paused, setPaused] = useState(() => motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [visible, setVisible] = useState(!document.hidden), [loaded, setLoaded] = useState(null);
  const dialog = useRef(null), touch = useRef(null), timeLeft = useRef(PHOTO_MS);
  const viewed = useRef(new Set()), shown = useRef(null), closed = useRef(false), actions = useRef(null);
  const model = models[index], last = index === models.length - 1, photo = rail && model.image && !model.external;
  const running = Boolean(photo && !panel && !paused && visible && loaded === index);
  const detail = React.useMemo(() => <SharedNowDetail key={model.item.sourceRef} model={model} story={rail} playbackEntry={entry} feed={feed}
    onOpen={href => { actions.current.close(); onOpen?.(href); }} />, [model, rail, entry, feed, onOpen]);
  function leave() {
    const current = shown.current;
    shown.current = null;
    if (!current || viewed.current.has(current.ref)) return;
    viewed.current.add(current.ref);
    report("item_view", current.at, performance.now() - current.since);
  }
  function close(complete = false, back = false) {
    if (closed.current) return;
    closed.current = true;
    leave();
    if (complete) report("complete", index);
    report("close", index);
    if (trail && !back && rail && history.state?.orGeulaStory) history.back();
  }
  function move(delta, automatic = false) {
    if (closed.current || index + delta < 0) return;
    if (delta > 0 && last) { close(true); return; }
    leave();
    if (!automatic) report(delta > 0 ? "next" : "prev", index);
    setPanel(null); setLoaded(null); setIndex(index + delta);
  }
  function togglePanel(name) {
    if (!panel) { leave(); dialog.current.querySelectorAll("video, audio").forEach(media => media.pause()); }
    setPanel(panel === name ? null : name);
  }
  actions.current = { leave, close, move };

  useLayoutEffect(() => {
    const node = dialog.current, previous = document.activeElement;
    node.showModal();
    const visibility = () => { if (document.hidden) actions.current.leave(); setVisible(!document.hidden); };
    const back = () => actions.current.close(false, true);
    // A single history entry for the whole sequence. No route, hash or page view per story.
    if (trail && rail && !history.state?.orGeulaStory) history.pushState({ ...history.state, orGeulaStory: true }, "");
    if (trail && rail) window.addEventListener("popstate", back);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("popstate", back);
      document.removeEventListener("visibilitychange", visibility);
      node.close();
      previous?.focus({ preventScroll: true });
    };
  }, [rail, trail]);
  useLayoutEffect(() => { dialog.current.querySelector("article").scrollTop = 0; }, [index]);
  useEffect(() => {
    if (!visible || panel) return undefined;
    const ref = model.item.sourceRef;
    // Do not count an item that was skipped before its first paint.
    const frame = requestAnimationFrame(() => { if (!closed.current && !document.hidden) shown.current = { ref, at: index, since: performance.now() }; });
    return () => cancelAnimationFrame(frame);
  }, [index, model, visible, panel]);
  useEffect(() => { timeLeft.current = PHOTO_MS; }, [index]);
  useEffect(() => {
    if (!running) return undefined;
    const start = performance.now(), timer = setTimeout(() => actions.current.move(1, true), timeLeft.current);
    return () => { clearTimeout(timer); timeLeft.current = Math.max(0, timeLeft.current - (performance.now() - start)); };
  }, [running, index]);

  return <dialog ref={dialog} className="rst r29" data-rail={rail} data-running={running} data-panel={panel || undefined} style={{ "--rst-ms": `${PHOTO_MS}ms` }} dir="rtl" aria-label="סטורי אור הגאולה"
    onCancel={event => { event.preventDefault(); panel ? setPanel(null) : close(); }}
    onKeyDown={event => {
      if (panel || !rail || event.target.matches("video,audio") || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(event.key === "ArrowLeft" ? 1 : -1); }
    }}
    onTouchStart={event => { touch.current = event.touches.length === 1 && !event.target.closest("video,audio,header button,footer button,a") ? event.touches[0] : null; }}
    onTouchCancel={() => { touch.current = null; }}
    onTouchEnd={event => {
      const from = touch.current;
      touch.current = null;
      if (panel || !rail || !from) return;
      const to = event.changedTouches[0], dx = to.clientX - from.clientX;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(to.clientY - from.clientY) * 1.5) move(dx > 0 ? 1 : -1);
    }}>
    {/* The picture lights the room around it. The same file, so nothing more is loaded. */}
    <div className="rst-air" aria-hidden="true">{model.thumb ? <img key={model.item.sourceRef} src={model.thumb} alt="" referrerPolicy="no-referrer" /> : null}</div>
    <header>
      {rail && models.length > 1 ? <div className="rst-path" aria-hidden="true">{models.map((item, i) => <span key={item.item.sourceRef} data-at={i < index ? "past" : i === index ? "now" : "next"}><i key={`${i}-${i === index}`} data-timed={photo || undefined} /></span>)}</div> : null}
      <div className="rst-top">
        <span className="rst-from">אור הגאולה</span>
        {rail ? <bdi className="rst-count" aria-label={`${index + 1} מתוך ${models.length}`}>{index + 1}/{models.length}</bdi> : null}
        <span className="rst-tools">
          {rail && share ? <button type="button" aria-expanded={panel === "share"} aria-label="שיתוף" onClick={() => togglePanel("share")}><NavigationIcon2029 name="share" size={22} /></button> : null}
          <button type="button" aria-label="סגירה" onClick={() => close()}><Sign name="close" /></button>
        </span>
      </div>
    </header>
    {panel ? <section className="rst-panel" aria-label="שיתוף הפריט">
      {model.thumb ? <img src={model.thumb} alt="" referrerPolicy="no-referrer" /> : null}
      <strong dir="auto">{model.title}</strong>
      <Suspense fallback={<WaitingLine>טוען…</WaitingLine>}>{share?.(model)}</Suspense>
      <button type="button" className="r29-btn" onClick={() => setPanel(null)}>חזרה לסטורי</button>
    </section> : null}
    <article hidden={!!panel} key="story" data-kind={photo ? "photo" : "player"}
      onLoadCapture={event => { if (photo && event.target.matches(".sod29-nowpub-image")) setLoaded(index); }}
      onEndedCapture={event => { if (!panel && rail && event.target.matches("video,audio")) move(1, true); }}>
      <h2 aria-live="polite" dir="auto">{model.title}</h2>
      {rail ? <p className="rst-credit">{[model.credit, recordTimeLabel(model.at, "relative")].filter(Boolean).join(" · ")}</p> : null}
      <Suspense fallback={<WaitingLine className="rst-wait">טוען את הסטורי…</WaitingLine>}>
        {/* A cross-origin player must not continue playing behind a panel. Return to its click-to-play cover without requesting a new iframe. */}
        {panel && model.external ? null : detail}
      </Suspense>
    </article>
    {rail && !panel ? <footer>
      <Neighbour way="back" label="הקודם" sign="back" model={models[index - 1]} disabled={!index} onClick={() => move(-1)} />
      {photo ? <button type="button" className="rst-clock" aria-label={paused ? "המשך" : "השהיה"} onClick={() => setPaused(value => !value)}>
        <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" /><circle key={index} className="is-time" cx="32" cy="32" r="29" pathLength="100" /></svg><Sign name={paused ? "play" : "pause"} />
      </button> : <span className="rst-clock is-empty" aria-hidden="true" />}
      <Neighbour way="next" label={last ? "סיום" : "הבא"} sign={last ? "done" : "next"} model={models[index + 1]} onClick={() => move(1)} />
    </footer> : null}
  </dialog>;
}
