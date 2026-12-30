import { useDisplayPreferences } from "../../lib/experiencePreset2029.js";
import StepArrow2029 from "./StepArrow2029.jsx";
import React, { useEffect, useLayoutEffect, useRef, useState, Suspense } from "react";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { SHARE_SITE } from "../../lib/share.js";
import { orGeulaOccurrencePath } from "../../lib/research/systemFeedPublicSources2029.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { createFixtureFollowIO } from "../followCenter2029/fixtureFollowIO.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import BellGlyph from "../BellGlyph.jsx";
import WaitingLine from "../WaitingLine.jsx";

const SharedNowDetail = React.lazy(() => import("./NowPublications2029.jsx").then(module => ({ default: module.NowRowDetail2029 })));
const PHOTO_MS = 6000;
const ShareActions = React.lazy(() => import("../ShareActions.jsx"));
const WatchButton = React.lazy(() => import("../WatchButton.jsx"));
const review = typeof __OR_GEULA_CHAT_STORY_REVIEW__ !== "undefined" && __OR_GEULA_CHAT_STORY_REVIEW__;
const previewIO = review ? Object.freeze({ ...createFixtureFollowIO("registered"), fixture: true }) : null;

function ChannelFollow() {
  const auth = useAuth();
  if (!review && auth.loading) return <WaitingLine>בודק את החשבון…</WaitingLine>;
  if (!review && (!auth.verified || !auth.user?.id || auth.user.is_anonymous)) {
    return <p>כדי לקבל התראות באתר, יש להתחבר דרך כפתור החשבון בצ׳אט.</p>;
  }
  return <>
    <p>עדכון בפעמון באתר כשמתפרסם פריט חדש באור הגאולה.</p>
    {review && <small>הדגמה בלבד · המעקב לא יישמר בחשבון ולא יישלחו התראות.</small>}
    <WatchButton variant="check2029" noPush source="story_or_geula_2029" topic="channel:or-geula"
      label="מעקב אחרי אור הגאולה" followIO={previewIO} />
  </>;
}

function StoryShare({ model }) {
  const { item, title, thumb } = model;
  const path = orGeulaOccurrencePath(item.id);
  if (!path || item.href !== path || item.sourceRef !== "channel_updates:" + item.id || item.seoHeld) {
    return <p role="status">אין קישור ציבורי לפריט הזה.</p>;
  }
  return <>
    {thumb && <img className="og29-share-thumb" src={thumb} referrerPolicy="no-referrer" alt="" />}
    <ShareActions variant="royal" type={model.video || model.external ? "video" : "or-geula"}
      url={SHARE_SITE + path} entityId={item.id} title={title} image={thumb || null} poster={thumb || null}
      sourceSurface="story-or-geula" subtype="share_story" />
  </>;
}

export default function StoryViewerOnDemand2029({ opening, report, entry, rail, feed, onOpen }) {
  const { models } = opening;
  const [panel, setPanel] = useState(null);
  const [index, setIndex] = useState(opening.index);
  const { motion } = useDisplayPreferences();
  const [paused, setPaused] = useState(() => motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [visible, setVisible] = useState(!document.hidden);
  const [loaded, setLoaded] = useState(null);
  const dialog = useRef(null), touch = useRef(null), timeLeft = useRef(PHOTO_MS);
  const viewed = useRef(new Set()), shown = useRef(null), closed = useRef(false);
  const model = models[index], last = index === models.length - 1;
  const photo = rail && model.image && !model.external;
  const actions = useRef(null);
  // Keep the native player and its current position across panel changes. A new
  // ref on the shared player starts playback, so keep the detail element stable.
  const detail = React.useMemo(() => (
    <SharedNowDetail key={model.item.sourceRef} model={model} story={rail} playbackEntry={entry} feed={feed}
      onOpen={href => { actions.current.close(); onOpen?.(href); }} />
  ), [model, rail, entry, feed, onOpen]);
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
    if (!back && rail && history.state?.orGeulaStory) history.back();
  }
  function move(delta, automatic = false) {
    if (closed.current || index + delta < 0) return;
    if (delta > 0 && last) { close(true); return; }
    leave();
    if (!automatic) report(delta > 0 ? "next" : "prev", index);
    setPanel(null);
    setLoaded(null);
    setIndex(index + delta);
  }
  function togglePanel(name) {
    if (!panel) {
      leave();
      dialog.current.querySelectorAll("video, audio").forEach(media => media.pause());
    }
    setPanel(panel === name ? null : name);
  }
  actions.current = { leave, close, move };

  useLayoutEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    node.showModal();
    const visibility = () => {
      if (document.hidden) actions.current.leave();
      setVisible(!document.hidden);
    };
    const back = () => actions.current.close(false, true);
    // A single history entry for the whole sequence. No route, hash or page view per story.
    if (rail && !history.state?.orGeulaStory) history.pushState({ ...history.state, orGeulaStory: true }, "");
    if (rail) window.addEventListener("popstate", back);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("popstate", back);
      document.removeEventListener("visibilitychange", visibility);
      node.close();
      previous?.focus({ preventScroll: true });
    };
  }, [rail]);

  useLayoutEffect(() => {
    dialog.current.querySelector("article").scrollTop = 0;
  }, [index]);
  useEffect(() => {
    if (!visible || panel) return;
    const ref = model.item.sourceRef;
    // Do not count an item that was skipped before its first paint.
    const frame = requestAnimationFrame(() => {
      if (!closed.current && !document.hidden) shown.current = { ref, at: index, since: performance.now() };
    });
    return () => cancelAnimationFrame(frame);
  }, [index, model, visible, panel]);

  useEffect(() => { timeLeft.current = PHOTO_MS; }, [index]);
  useEffect(() => {
    if (panel || !photo || paused || !visible || loaded !== index) return;
    const start = performance.now();
    const timer = setTimeout(() => actions.current.move(1, true), timeLeft.current);
    return () => { clearTimeout(timer); timeLeft.current = Math.max(0, timeLeft.current - (performance.now() - start)); };
  }, [panel, photo, index, paused, visible, loaded]);

  return <dialog ref={dialog} className="og29-viewer r29-sheet" data-rail={rail} dir="rtl" aria-label="סטורי אור הגאולה"
    onCancel={event => { event.preventDefault(); panel ? setPanel(null) : close(); }}
    onKeyDown={event => {
      if (panel || !rail || event.target.matches("video,audio") || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? 1 : -1);
      }
    }}
    onTouchStart={event => {
      touch.current = event.touches.length === 1 && !event.target.closest("video,audio,header button,footer button,a") ? event.touches[0] : null;
    }}
    onTouchCancel={() => { touch.current = null; }}
    onTouchEnd={event => {
      const from = touch.current;
      touch.current = null;
      if (panel || !rail || !from) return;
      const to = event.changedTouches[0], dx = to.clientX - from.clientX;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(to.clientY - from.clientY) * 1.5) move(dx > 0 ? 1 : -1);
    }}>
    <header>
      <div className="og29-caption">
        <span>אור הגאולה {rail && <bdi>{index + 1} / {models.length}</bdi>}</span>
        <button type="button" className="r29-btn is-quiet" onClick={() => close()}>סגירה</button>
      </div>
      {rail && <div className="og29-steps" aria-hidden="true">{models.map((m,i) =>
        <span key={m.item.sourceRef} data-current={i === index} data-past={i < index} />)}</div>}
      <strong aria-live="polite" dir="auto">{model.title}</strong>
      {rail && <small>{[model.credit, recordTimeLabel(model.at, "relative")].filter(Boolean).join(" · ")}</small>}
    </header>
    {rail && <div className="og29-tools">
      <button className="r29-btn is-quiet" type="button" aria-expanded={panel === "share"} onClick={() => togglePanel("share")}>
        <NavigationIcon2029 name="share" size={17} />שיתוף
      </button>
      {/* Channel delivery is pending separate acceptance. Fixture only. */}
      {review && <button className="r29-btn is-quiet" type="button" aria-expanded={panel === "follow"} onClick={() => togglePanel("follow")}>
        <BellGlyph size={17} />מעקב
      </button>}
    </div>}
    {panel && <section className="og29-panel" aria-label={panel === "share" ? "שיתוף הפריט" : "מעקב אחרי אור הגאולה"}>
      <Suspense fallback={<WaitingLine>טוען…</WaitingLine>}>
        {panel === "share" ? <StoryShare key={model.item.sourceRef} model={model} /> : review ? <ChannelFollow /> : null}
      </Suspense>
    </section>}
    <article hidden={!!panel} onLoadCapture={event => { if (photo && event.target.matches(".sod29-nowpub-image")) setLoaded(index); }}
      onEndedCapture={event => { if (!panel && rail && event.target.matches("video,audio")) move(1, true); }}>
      <Suspense fallback={<WaitingLine>טוען את הסטורי…</WaitingLine>}>
        {/* A cross-origin player must not continue playing behind a panel.
            Return to its click-to-play cover without requesting a new iframe. */}
        {panel && model.external ? null : detail}
      </Suspense>
    </article>
    {rail && <footer>
      {panel ? <button type="button" className="r29-btn is-quiet" onClick={() => setPanel(null)}><NavigationIcon2029 name="back" size={18} /> חזרה לסטורי</button> : <>
      <button type="button" className="r29-btn is-quiet" disabled={!index} onClick={() => move(-1)}><StepArrow2029 to="previous" /> הקודם</button>
      {photo && <button type="button" className="r29-btn" onClick={() => setPaused(p => !p)}>{paused ? "המשך" : "השהיה"}</button>}
      <button type="button" className="r29-btn is-primary" onClick={() => move(1)}>{last ? "סיום" : <>הבא <StepArrow2029 to="next" /></>}</button>
      </>}
    </footer>}
  </dialog>;
}
