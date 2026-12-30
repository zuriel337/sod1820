import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import RoyalSheet2029 from "./RoyalSheet2029.jsx";
import { DIMENSION_FIVE_FILM, DIMENSION_FIVE_LINE, DIMENSION_FIVE_ROOMS, dimensionFiveRoomHref } from "../../lib/research/dimensionFiveRooms.js";
import { keepSeconds, measureDimensionFive } from "./DimensionFiveEntrance.jsx";

// The flag film of "מימד חמש" over the page it was opened from. Nothing plays, and no sound is heard, before the reader presses play.
// The page behind keeps its line; a video that was playing there waits at its second and goes on from it on return. The phone's own Back closes the film.
export default function DimensionFiveFilm({ onClose, place }) {
  const ref = useRef(null), navigate = useNavigate(), leaving = useRef(null);
  useEffect(() => {
    const playing = [...document.querySelectorAll("video,audio")].filter(media => !media.paused && !media.ended && !ref.current?.contains(media));
    playing.forEach(media => media.pause());
    if (!history.state?.dimensionFiveFilm) history.pushState({ ...history.state, dimensionFiveFilm: true }, "");
    const back = () => { if (!history.state?.dimensionFiveFilm) onClose(); };
    window.addEventListener("popstate", back);
    return () => { window.removeEventListener("popstate", back); if (!leaving.current) playing.forEach(media => { if (media.isConnected) media.play()?.catch(() => {}); }); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => history.state?.dimensionFiveFilm ? history.back() : onClose();
  // A room opened from the film takes the film's own place in the history, so one step back is the page and the line the reader left.
  const enter = (event, room) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); leaving.current = true; measureDimensionFive("room", "film");
    const { dimensionFiveFilm, ...state } = history.state || {}; history.replaceState(state, "");
    if (place === "post") keepSeconds();
    onClose(); navigate(dimensionFiveRoomHref(room.key), { replace: true });
  };
  return <RoyalSheet2029 titleId="d5m-line" onClose={close} data-sheet="dimension-five-film"><div ref={ref} className="d5m" data-place={place}>
    <button type="button" className="r29-btn d5m-close" data-action-id="dimension.close" onClick={close}>חזרה</button>
    {DIMENSION_FIVE_FILM.src ? <video controls playsInline preload="none" poster={DIMENSION_FIVE_FILM.poster || undefined} src={DIMENSION_FIVE_FILM.src} />
      : <div className="d5m-place" role="img" aria-label="מקומו של סרט הפתיחה"><b aria-hidden="true">המשיח</b><p>כאן יעמוד סרט הפתיחה, עם המנגינה המקורית שלו.</p></div>}
    <p className="d5m-line" id="d5m-line">{DIMENSION_FIVE_LINE.join(" ")}</p>
    <nav className="d5m-letters" aria-label="חמשת החדרים של מימד חמש">{DIMENSION_FIVE_ROOMS.map(room => <a key={room.key} href={dimensionFiveRoomHref(room.key)} data-action-id="dimension.filmroom"
      onClick={event => enter(event, room)}><b aria-hidden="true">{room.letter}</b><span>{room.name}</span></a>)}</nav>
  </div></RoyalSheet2029>;
}
