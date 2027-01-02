import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { DIMENSION_FIVE_CHAPTERS, DIMENSION_FIVE_CHAPTERS_HREF, DIMENSION_FIVE_FILM, DIMENSION_FIVE_HREF, DIMENSION_FIVE_LINE, DIMENSION_FIVE_ROOMS, dimensionFiveChapters,
  dimensionFiveChaptersFromHash, dimensionFiveCounts, dimensionFiveRoomFromHash, dimensionFiveRoomHref, dimensionFiveRoomId, dimensionFiveShelf, fetchDimensionFiveVideos } from "../../lib/research/dimensionFiveRooms.js";
import { emit } from "../../lib/events.js";
import { recallNumberForEntry, rememberNumberForEntry, returnDecision } from "../../lib/historyEntryMemory2029.js";
import { usePartReturnPlace, useReturnPlace } from "../../lib/returnPlace2029.js";
import WaitingLine from "../WaitingLine.jsx";
import "./royal2029.css";
import "./dimensionFiveEntrance.css";

// The site's own action family (entry_2029), with its existing fields only: where it was pressed and what was opened.
export const measureDimensionFive = (target, place) => emit("entry_2029", "open", { props: { entry_surface: `dim5_${place}`, action_id: "dimension_five", target_surface: target } });

const Film = React.lazy(() => import("./DimensionFiveFilm.jsx"));
// The film's place is drawn only when there is a film; a private preview may show the empty place.
const FILM_READY = Boolean(DIMENSION_FIVE_FILM.src) || import.meta.env.VITE_DIMENSION_FIVE_FILM_PLACE === "true";
const Play = () => <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>;

// A reader who goes from a Post into a room returns to the same line (usePartReturnPlace) and to the second its video stood at, kept with the history entry
// that was left. A video that is not loaded yet is only told where to begin: nothing plays by itself.
const GATE = "dimension-five-gate";
const pageVideos = () => [...document.querySelectorAll("#root main video")];
export const keepSeconds = () => pageVideos().forEach((video, index) => rememberNumberForEntry(`video-second-${index}`, Math.floor(video.currentTime)));
const returnToSeconds = () => pageVideos().forEach((video, index) => {
  const second = recallNumberForEntry(`video-second-${index}`);
  if (second && video.paused && !video.currentTime) video.currentTime = second;
});

/** The gate: the flag line, its film, and the five letters. ה stands over the gate and מ ש י ח are the four doors in it, as the text of the site tells it.
    place: where it stands (page | post | home), for the measure and for its size. counts: how many videos stand in each room now (the page only). */
export function DimensionFiveGate({ place = "page", current = null, counts = null }) {
  const [film, setFilm] = useState(false);
  const part = useRef(null);
  usePartReturnPlace(part, { active: place === "post", back: returnToSeconds, over: ".d5m" });
  const leave = target => { if (place === "post") keepSeconds(); measureDimensionFive(target, place); };
  const door = room => <Link key={room.key} className="d5g-door" to={dimensionFiveRoomHref(room.key)} data-action-id="dimension.room" data-room={room.key}
    aria-current={current === room.key ? "true" : undefined} onClick={() => leave("room")}>
    <b aria-hidden="true">{room.letter}</b><span>{room.name}</span>{place === "page" ? <small aria-label={counts ? `${counts[room.key]} סרטונים` : undefined}>{counts ? counts[room.key] : "\u00a0"}</small> : null}</Link>;
  const line = DIMENSION_FIVE_LINE.map(part => <span key={part}>{part} </span>);
  return <div ref={part} className="d5g r29" id={place === "post" ? GATE : undefined} data-place={place}>
    {place === "page" ? <h2 className="d5g-line">{line}</h2>
      : <Link className="d5g-line" to={DIMENSION_FIVE_HREF} data-action-id="dimension.entrance" onClick={() => leave("entrance")}>{line}</Link>}
    {FILM_READY ? <button type="button" className="r29-btn is-primary d5g-film" data-action-id="dimension.film" onClick={() => { measureDimensionFive("film", place); setFilm(true); }}>
      <Play /> לצפייה בסרט הפתיחה</button> : null}
    <nav className="d5g-gate" aria-label="חמשת החדרים של מימד חמש">{door(DIMENSION_FIVE_ROOMS[0])}<div className="d5g-doors">{DIMENSION_FIVE_ROOMS.slice(1).map(door)}</div></nav>
    {film ? <React.Suspense fallback={<WaitingLine className="d5g-wait">הסרט נפתח…</WaitingLine>}><Film onClose={() => setFilm(false)} place={place} /></React.Suspense> : null}
  </div>;
}

// A Hebrew title that opens with an English name still reads from the right.
const side = title => /[א-ת]/.test(title) ? "rtl" : "auto";
function Picture({ src, eager = false }) {
  return <span className="d5e-picture">{src ? <img src={src} alt="" decoding="async" {...(eager ? { fetchPriority: "high" } : { loading: "lazy" })} onError={event => { event.currentTarget.hidden = true; }} /> : null}</span>;
}
function Cards({ items, label, numbered = false }) {
  const List = numbered ? "ol" : "ul";
  return <List className="d5e-cards" aria-label={label}>{items.map((item, index) => <li key={item.id}><Link to={item.href} data-action-id="dimension.item" data-dimension-five-card={item.id}>
    <Picture src={item.small} /><strong dir={side(item.title)}>{numbered ? `${index + 1} · ` : ""}{item.title}</strong>{item.author ? <small dir="auto">{item.author}</small> : null}</Link></li>)}</List>;
}

// What was read in this visit: a return stands on its first frame with the same videos and nothing below moves; the read that follows replaces them.
const held = new WeakMap(), WAITING = { ready: false, items: [], failed: false };
function useVideos(load) {
  const [state, setState] = useState(() => held.get(load) || WAITING);
  const [turn, again] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState(held.get(load) || WAITING);
    load({ signal: controller.signal }).then(items => { if (controller.signal.aborted) return; const next = { ready: true, items, failed: false }; held.set(load, next); setState(next); },
      () => { if (!controller.signal.aborted) setState(held.get(load) || { ready: true, items: [], failed: true }); });
    return () => controller.abort();
  }, [load, turn]);
  return { ...state, again: () => again(value => value + 1) };
}

const LATEST = 6;
/** The entrance of "מימד חמש" on its one page: the newest video, the gate, and then the latest videos or the room that was chosen. In a room its own newest video leads.
    One read of the category's public videos serves it all, and everything shown is worked out from that read (dimensionFiveRooms.js): the order, the rooms and the numbers. */
export default function DimensionFiveEntrance({ load = fetchDimensionFiveVideos }) {
  const { hash, key } = useLocation();
  const room = dimensionFiveRoomFromHash(hash), chapters = dimensionFiveChaptersFromHash(hash);
  const videos = useVideos(load);
  useReturnPlace({ ready: videos.ready, entryKey: key });
  const root = useRef(null), opened = useRef(room?.key);
  // A room that is chosen opens from its newest video. An address that names a room arrives at the head of the page, where that video already stands.
  useEffect(() => {
    if (opened.current === room?.key) return;
    opened.current = room?.key;
    if (room && !returnDecision().returning && root.current?.getBoundingClientRect().top < 0) root.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [room?.key]);
  const { lead, rest } = dimensionFiveShelf(videos.items, room ? { room: room.key } : { limit: LATEST });
  const counts = videos.ready && !videos.failed ? dimensionFiveCounts(videos.items) : null;
  const stars = room?.key === "universe" ? dimensionFiveChapters(videos.items) : [];
  const list = chapters ? stars : rest;
  return <section ref={root} className="d5e r29" aria-label="הכניסה למימד חמש" data-dimension-five-entrance={videos.ready ? "ready" : "loading"}>
    <div className="d5e-lead">{lead ? <Link to={lead.href} data-action-id="dimension.newest" data-dimension-five-card={lead.id}>
      <Picture key={lead.id} src={lead.image} eager /><span className="d5e-words"><small>{room ? `החדש בחדר ${room.name}` : "הסרטון האחרון"}</small><strong dir={side(lead.title)}>{lead.title}</strong>{lead.author ? <em dir="auto">{lead.author}</em> : null}
        <span className="r29-btn d5e-watch" aria-hidden="true"><Play /> לצפייה</span></span></Link>
      : !videos.ready ? <WaitingLine>הסרטון האחרון נטען…</WaitingLine>
      : videos.failed ? <p className="r29-status" role="alert">הסרטונים לא נטענו. <button type="button" className="r29-btn is-quiet" data-action-id="dimension.retry" onClick={videos.again}>לנסות שוב</button></p>
      : <p className="r29-status">עדיין אין כאן סרטונים.</p>}</div>
    <DimensionFiveGate current={room?.key} counts={counts} />
    <div className={`d5e-below${room ? " is-room" : ""}`} id={room ? dimensionFiveRoomId(room.key) : "dim5-latest"}>
      {room ? <header><h2>{room.name}</h2><p>{room.about}</p>
        <nav aria-label={`בחדר ${room.name}`}>{stars.length ? <Link className="d5e-all" to={chapters ? dimensionFiveRoomHref("universe") : DIMENSION_FIVE_CHAPTERS_HREF} data-action-id="dimension.chapters">
          {chapters ? "כל סרטוני החדר" : `${DIMENSION_FIVE_CHAPTERS.label}: הפרקים לפי הסדר`}</Link> : null}
        <Link className="d5e-all" to={DIMENSION_FIVE_HREF} data-action-id="dimension.all">הסרטונים האחרונים</Link></nav></header>
        : <header><h2>הסרטונים האחרונים</h2></header>}
      {list.length ? <Cards items={list} numbered={chapters} label={chapters ? DIMENSION_FIVE_CHAPTERS.label : room ? room.name : "הסרטונים האחרונים"} /> : null}
    </div>
  </section>;
}
