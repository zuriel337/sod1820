import React, { useEffect, useLayoutEffect, useRef, useState, Suspense } from "react";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";

const SharedNowDetail = React.lazy(() => import("./NowPublications2029.jsx").then(module => ({ default: module.NowRowDetail2029 })));
const PHOTO_MS = 6000;

export default function StoryViewerOnDemand2029({ opening, report, entry, rail, feed, onOpen }) {
  const { models } = opening;
  const [index, setIndex] = useState(opening.index);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [visible, setVisible] = useState(!document.hidden);
  const [loaded, setLoaded] = useState(null);
  const dialog = useRef(null), touch = useRef(null), timeLeft = useRef(PHOTO_MS);
  const viewed = useRef(new Set()), shown = useRef(null), closed = useRef(false);
  const model = models[index], last = index === models.length - 1;
  const photo = rail && model.image && !model.external;
  const actions = useRef(null);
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
    setLoaded(null);
    setIndex(index + delta);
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
    if (!visible) return;
    const ref = model.item.sourceRef;
    // Do not count an item that was skipped before its first paint.
    const frame = requestAnimationFrame(() => {
      if (!closed.current && !document.hidden) shown.current = { ref, at: index, since: performance.now() };
    });
    return () => cancelAnimationFrame(frame);
  }, [index, model, visible]);

  useEffect(() => { timeLeft.current = PHOTO_MS; }, [index]);
  useEffect(() => {
    if (!photo || paused || !visible || loaded !== index) return;
    const start = performance.now();
    const timer = setTimeout(() => actions.current.move(1, true), timeLeft.current);
    return () => { clearTimeout(timer); timeLeft.current = Math.max(0, timeLeft.current - (performance.now() - start)); };
  }, [photo, index, paused, visible, loaded]);

  return <dialog ref={dialog} className="og29-viewer r29-sheet" dir="rtl" aria-label="סטורי אור הגאולה"
    onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => {
      if (!rail || event.target.matches("video,audio") || event.altKey || event.ctrlKey || event.metaKey) return;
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
      if (!rail || !from) return;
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
    <article onLoadCapture={event => { if (photo && event.target.matches(".sod29-nowpub-image")) setLoaded(index); }}
      onEndedCapture={event => { if (rail && event.target.matches("video,audio")) move(1, true); }}>
      <Suspense fallback={<p role="status">טוען את הסטורי…</p>}>
        <SharedNowDetail key={model.item.sourceRef} model={model} story={rail} playbackEntry={entry} feed={feed}
          onOpen={href => { close(); onOpen?.(href); }} />
      </Suspense>
    </article>
    {rail && <footer>
      <button type="button" className="r29-btn is-quiet" disabled={!index} onClick={() => move(-1)}>› הקודם</button>
      {photo && <button type="button" className="r29-btn" onClick={() => setPaused(p => !p)}>{paused ? "המשך" : "השהיה"}</button>}
      <button type="button" className="r29-btn is-primary" onClick={() => move(1)}>{last ? "סיום" : "הבא ‹"}</button>
    </footer>}
  </dialog>;
}
