import React, { lazy, useEffect, useMemo, useRef, useState } from "react";
import { nowModels } from "../../lib/nowPublications2029.js";
import { emit } from "../../lib/events.js";
import { captureMeasurement } from "../../lib/measurement2029.js";
import { registerStorySpec2029 } from "../../lib/publicReadingStorySpec2029.js";
import { publicNowMediaKind } from "../../lib/research/systemFeedPublicSources2029.js";
import { externalVideoLinksFromText } from "../../lib/community/messageLinks.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import "./royal2029.css";
import "./orGeulaStory2029.css";
import WaitingLine from "../WaitingLine.jsx";

const StoryViewerOnDemand2029 = lazy(() => import("./StoryViewerOnDemand2029.jsx"));
registerStorySpec2029();
function measure(event, entry, model, at, dwell) {
  const props = { content_world: "or_geula", entry_surface: entry, item_ref: model.item.sourceRef.split(":")[1], index: at + 1 };
  if (event === "item_view") props.dwell_ms = Math.round(dwell);
  emit("story_2029", event, { props });
}

// Same exposure rule as the Dimension Five rail. A covered rail or background tab earns no impression.
const impressions = new Set();
function useImpressions(root, entry, models, covered) {
  useEffect(() => {
    if (covered || !root.current || !models.length || !globalThis.IntersectionObserver) return;
    const cards = root.current.querySelectorAll("[data-story-index]");
    const timers = new Map();
    const session = captureMeasurement()?.sessionId || "tab";
    const key = "sod_story_impressions_or_geula_" + entry + "_" + session;
    let seen;
    try { seen = new Set(JSON.parse(sessionStorage.getItem(key) || "[]")); } catch { seen = new Set(); }
    const observer = new IntersectionObserver(changes => {
      for (const { target, intersectionRatio } of changes) {
        clearTimeout(timers.get(target));
        const index = Number(target.dataset.storyIndex), model = models[index];
        const ref = model.item.sourceRef;
        if (intersectionRatio < .5 || seen.has(ref) || document.hidden || impressions.has(key + ref)) continue;
        timers.set(target, setTimeout(() => {
          if (!target.isConnected || document.hidden || impressions.has(key + ref)) return;
          seen.add(ref);
          impressions.add(key + ref);
          try { sessionStorage.setItem(key, JSON.stringify([...seen].slice(-200))); } catch { /* memory only */ }
          measure("impression", entry, model, index);
        }, 1000));
      }
    }, { threshold: .5 });
    const stop = () => { observer.disconnect(); timers.forEach(clearTimeout); timers.clear(); };
    const observe = () => { stop(); if (!document.hidden) cards.forEach(card => observer.observe(card)); };
    observe();
    document.addEventListener("visibilitychange", observe);
    return () => { stop(); document.removeEventListener("visibilitychange", observe); };
  }, [root, entry, models, covered]);
}

// Preserve the canonical reader's order, title, credits, source identity and public admission.
// Like the historical Or Geula rail, only media stories appear. YouTube may arrive as a bare link.
function storyModels(items) {
  const models = [];
  const used = new Set();
  for (const source of items) {
    if (source.seoHeld || used.has(source.sourceRef)) continue;
    const external = externalVideoLinksFromText(source.text)[0];
    const video = source.mediaKind === "video", image = source.mediaKind === "image", audio = source.mediaKind === "audio";
    if (!video && !image && !audio && !external) continue;
    const poster = publicNowMediaKind(source.posterHref) === "image" ? source.posterHref : null;
    used.add(source.sourceRef);
    models.push({ item: source, title: source.title, fullText: source.text, mediaHref: source.mediaHref,
      thumb: poster || (image ? source.mediaHref : external?.thumbnail),
      video, audio, image, external, credit: [...new Set([source.speaker, source.credit].filter(Boolean))].join(" · "), at: source.at });
  }
  return models;
}

export function ChatStoryRail2029({ items, entry = "chat", settled = false }) {
  const models = useMemo(() => storyModels(items), [items]);
  if (!items.length && !settled) return <WaitingLine as="div" className="og29-slot" data-loading="yes">טוען את אור הגאולה…</WaitingLine>;
  if (models.length) return <Stories models={models} entry={entry} rail />;
  // In the chat the strip keeps the place it reserved: taking it back would move the conversation under the reader's finger.
  return entry === "chat" ? <div className="og29-slot og29-rest"><span>אין כרגע סטורי להצגה.</span> <a href="/or-geula">לדף אור הגאולה</a></div> : null;
}

export default function OrGeulaSourceShortcut2029({ feed, entry, onOpen }) {
  const latest = nowModels(feed?.expandedRows || []).find(model =>
    model.item?.channel === "or-geula" && model.item.sourceKind === "channel_update"
    && model.item.publicState === "published_channel_update"
    && /^channel_updates:[0-9a-f-]{36}$/i.test(model.item.sourceRef || ""));
  return latest ? <Stories models={[latest]} entry={entry} feed={feed} onOpen={onOpen} /> : null;
}

function Stories({ models, entry, rail = false, feed, onOpen }) {
  const root = useRef(null);
  const [opening, setOpening] = useState(null);
  const [seen, setSeen] = useState(new Set());
  useImpressions(root, entry, models, !!opening);
  const start = index => {
    measure("viewer_open", entry, models[index], index);
    setOpening({ index, models });
  };
  const report = (event, at, dwell) => {
    const model = opening.models[at];
    measure(event, entry, model, at, dwell);
    if (event === "item_view") setSeen(previous => new Set(previous).add(model.item.sourceRef));
    if (event === "close") setOpening(null);
  };
  return <div ref={root} className={rail ? "og29-slot r29" : "r29"}>
    {rail ? <section className="og29-rail" aria-label="סטורי אור הגאולה">
      <header><strong>אור הגאולה</strong><span>סטורי</span></header>
      <ul>{models.map((model, index) => <li key={model.item.sourceRef}>
        <button type="button" className="r29-btn is-quiet" data-story-index={index} data-seen={seen.has(model.item.sourceRef)}
          aria-label={model.title} onClick={() => start(index)}>
          <span className="og29-cover r29-medal">
            {model.thumb && <img src={model.thumb} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e => { e.target.hidden = true; }} />}
            {model.video || model.external || model.audio ? <i aria-hidden="true">▶</i> : null}
          </span>
          <span className="og29-name">{model.title}</span>
          <time dateTime={model.at}>{bilingualDateLabel(model.at)}</time>
        </button>
      </li>)}</ul>
    </section> : <button className="r29-btn" data-story-index="0" type="button" onClick={() => start(0)}>סטורי אור הגאולה</button>}
    {opening && <React.Suspense fallback={<WaitingLine>פותחים את הסטורי…</WaitingLine>}><StoryViewerOnDemand2029 opening={opening} report={report} entry={entry} rail={rail} feed={feed} onOpen={onOpen} /></React.Suspense>}
  </div>;
}
