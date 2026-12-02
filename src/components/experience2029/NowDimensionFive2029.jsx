// A "מימד חמש" episode played INSIDE its opened row in "עכשיו" (ZURIEL 30.11.2026: "מימד חמש בתוך המקום שנקרא עכשיו להציג את הסרטון").
// No second reader and no second rule: the series' one reader (src/lib/research/dimensionFiveSeries2029.js, readDimensionFiveSeries2029, the
// same the full player uses) resolves the Post to its media exactly as the full player does (the first .mp4 with its poster and Hebrew/English subtitles, else the audio with its image
// and words). Nothing loads until the reader asks (the ▶ button): only the reader is loaded, never the player or the frame, so "עכשיו" stays as light as before
// (Speed Law). While it loads, a live status with the real stage and the seconds that passed (Operation Visibility Law). A Post with nothing
// to play shows nothing extra: its "לפרסום המלא" stays the way in.
import React, { useEffect, useRef, useState } from "react";

const showHebrew = video => {
  const tracks = video?.textTracks || [];
  for (let i = 0; i < tracks.length; i++) tracks[i].mode = tracks[i].language === "he" ? "showing" : "disabled";
};

// Playback is measured by the row's own hook when the host gives an entry (useNowPlayback, video_2029 playback_summary), the same as every
// other player in the row; without an entry nothing is measured here.
const noPlayback = () => {};
export default function NowDimensionFive2029({ postId, title, playbackEntry = null, usePlayback = noPlayback }) {
  const [state, setState] = useState({ status: "idle", item: null });
  const [seconds, setSeconds] = useState(0);
  const videoRef = useRef(null), audioRef = useRef(null);

  useEffect(() => {
    if (state.status !== "loading") return undefined;
    let live = true;
    const startedAt = Date.now();
    const tick = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    import("../../lib/research/dimensionFiveSeries2029.js").then(module => module.readDimensionFiveSeries2029())
      .then(list => { if (live) { const item = (list || []).find(entry => entry.id === String(postId)) || null; setState({ status: item ? "ready" : "none", item }); } })
      .catch(() => { if (live) setState({ status: "failed", item: null }); });
    return () => { live = false; clearInterval(tick); };
  }, [state.status, postId]);

  useEffect(() => {
    const video = videoRef.current;
    if (state.status !== "ready" || !video) return undefined;
    const apply = () => showHebrew(video);
    const timer = setTimeout(apply, 120);
    video.addEventListener("loadedmetadata", apply);
    return () => { clearTimeout(timer); video.removeEventListener("loadedmetadata", apply); };
  }, [state.status, state.item?.id]);

  const ready = state.status === "ready" && state.item;
  usePlayback(state.item?.kind === "audio" ? audioRef : videoRef, ready ? playbackEntry : null);

  if (!postId) return null;
  if (state.status === "idle") return <button type="button" className="sod29-nowpub-play" data-now-d5="idle"
    onClick={() => { setSeconds(0); setState({ status: "loading", item: null }); }} aria-label={`צפייה כאן · ${title}`}>
    <span aria-hidden="true">▶</span>
  </button>;
  if (state.status === "loading") return <small role="status" className="sod29-nowpub-d5-status" data-now-d5="loading">טוען את הסרטון מסדרת מימד חמש · {seconds} שנ׳</small>;
  if (state.status === "failed") return <small role="status" className="sod29-nowpub-d5-status" data-now-d5="failed">הסרטון לא נטען כרגע. אפשר לנסות שוב או לפתוח את הפרסום המלא.</small>;
  if (state.status === "none" || !state.item) return <small className="sod29-nowpub-d5-status" data-now-d5="none">לפרק הזה אין סרטון או הקלטה; הוא נקרא בפרסום המלא.</small>;
  const item = state.item;
  if (item.kind === "audio") return <div className="sod29-nowpub-d5" data-now-d5="audio">
    {item.image ? <img className="sod29-nowpub-image" src={item.image} alt={`תמונה · ${item.title}`} loading="lazy" decoding="async" /> : null}
    <audio ref={audioRef} className="sod29-nowpub-audio" src={item.audio} controls autoPlay preload="auto" aria-label={`הקלטה · ${item.title}`} />
  </div>;
  return <video ref={videoRef} className="sod29-nowpub-video" data-now-d5="video" src={item.video} poster={item.poster || undefined}
    controls autoPlay preload="auto" playsInline crossOrigin="anonymous" aria-label={`סרטון · ${item.title}`}>
    {item.he ? <track kind="subtitles" src={item.he} srcLang="he" label="עברית" default /> : null}
    {item.en ? <track kind="subtitles" src={item.en} srcLang="en" label="English" /> : null}
  </video>;
}
