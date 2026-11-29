// The "מימד חמש" vertical player (ZURIEL 29.11.2026, 337), rebuilt from the old site's DimensionFiveFeed (623b8d38a^:
// src/components/DimensionFiveFeed.jsx): a full-screen dialog with a 480px column, a top bar (the series mark, follow, "n/total", the title,
// close), the video playing at once with its Hebrew subtitles on, the next video when one ends, swipe up/down (over 55px), side arrows and
// the keyboard (arrows, Esc), and at the foot "הסרטון הבא", "לפוסט המלא" and share. Same behaviour; the 2029 form: Royal tokens, the series
// bell (SeriesBell2029, the 2029 follow of a series) in place of the old category WatchButton, the live loading state the Operation
// Visibility Law asks for, focus kept inside the dialog and returned on close.
// Data, read only when the player opens: the existing category video reader (getCategoryVideos, RPC get_category_videos) for the playable
// file and its image, narrowed to the series' writer (the "dimension-five" series owner) and to the row's own Posts. Subtitles follow the old
// player's rule: the video's .he.vtt / .en.vtt beside the file. A Post the player cannot play opens as a page, as before.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { contentSeriesByKey } from "../../lib/research/contentSeries2029Identity.js";
import { publicPostHref } from "../../lib/publicPostUrls.js";
import { shareVideoToStory } from "../../lib/share.js";
import { FrameState } from "./Sod2029Shell.jsx";
import SeriesBell2029 from "./SeriesBell2029.jsx";
import { measureDimensionFive2029 } from "./DimensionFiveRow2029.jsx";
import "./dimensionFive2029.css";

let videosRead2029 = null;   // one read per page, as the old player cached its list
const readVideos = () => (videosRead2029 ||= import("../../lib/supabaseApi2029.js")
  .then(api => api.getCategoryVideos("מימד חמש", { limit: 60 }))
  .catch(error => { videosRead2029 = null; throw error; }));

const subtitle = (url, lang) => /\.mp4(?:[?#].*)?$/i.test(url || "") ? url.replace(/\.mp4(?=[?#]|$)/i, `.${lang}.vtt`) : null;

/** Pure: the playable list. Series writer or one of the row's Posts; one entry per Post; a file only (the old player played files). */
export function dimensionFivePlayable2029(videos, rowItems = []) {
  const writer = contentSeriesByKey("dimension-five")?.exactAuthor || null;
  const rowHref = new Map(rowItems.map(item => [item.slug, item.href]));
  const seen = new Set(), out = [];
  for (const video of Array.isArray(videos) ? videos : []) {
    if (!video?.slug || !video.video_url || seen.has(video.slug)) continue;
    if (!rowHref.has(video.slug) && (!writer || video.author !== writer)) continue;
    seen.add(video.slug);
    out.push({ slug: video.slug, title: video.title || "", video: video.video_url, poster: video.poster_url || null,
      he: subtitle(video.video_url, "he"), en: subtitle(video.video_url, "en"), href: rowHref.get(video.slug) || publicPostHref({ slug: video.slug }) });
  }
  return out;
}

export default function DimensionFiveFeed2029({ items: rowItems = [], startIndex = 0, onClose }) {
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, failed: false, list: [] });
  const [idx, setIdx] = useState(0);
  const dialogRef = useRef(null), closeRef = useRef(null), videoRef = useRef(null), touch = useRef(null);
  const start = rowItems[startIndex] || null;

  useEffect(() => {
    let live = true;
    readVideos().then(videos => {
      if (!live) return;
      const list = dimensionFivePlayable2029(videos, rowItems);
      const at = start ? list.findIndex(item => item.slug === start.slug) : -1;
      // a Post the player has no file for opens as a page (the old player did the same)
      if (start && at < 0) { onClose?.(); navigate(start.href); return; }
      setIdx(Math.max(0, at)); setState({ loading: false, failed: false, list });
    }, () => { if (live) setState({ loading: false, failed: true, list: [] }); });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const list = state.list, total = list.length;
  const cur = total ? list[((idx % total) + total) % total] : null;
  const close = useCallback(() => { measureDimensionFive2029("d5_close", { step_index: idx + 1 }); onClose?.(); }, [idx, onClose]);
  const go = useCallback((d, how = "button") => {
    if (!total) return;
    if (how !== "ended") measureDimensionFive2029(d > 0 ? "d5_next" : "d5_prev", { step_index: idx + 1 });
    setIdx(i => (i + d + total) % total);
  }, [idx, total]);

  // every shown video once per opening; the Hebrew subtitles on, as before
  useEffect(() => {
    if (!cur) return undefined;
    measureDimensionFive2029("d5_item_view", { target_surface: "video", step_index: idx + 1 });
    const v = videoRef.current;
    if (!v) return undefined;
    const showHe = () => { const tracks = v.textTracks || []; for (let i = 0; i < tracks.length; i++) tracks[i].mode = tracks[i].language === "he" ? "showing" : "disabled"; };
    const t = setTimeout(showHe, 120);
    v.addEventListener("loadedmetadata", showHe);
    return () => { clearTimeout(t); v.removeEventListener("loadedmetadata", showHe); };
  }, [cur?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // keyboard, page scroll held, focus inside the dialog and back where it was
  useEffect(() => {
    const before = typeof document !== "undefined" ? document.activeElement : null;
    const onKey = event => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
      else if (event.key === "ArrowRight" || event.key === "ArrowDown") go(1);
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") go(-1);
      else if (event.key === "Tab" && dialogRef.current) {
        const nodes = [...dialogRef.current.querySelectorAll("button, a[href], video, [tabindex]:not([tabindex='-1'])")].filter(node => node.getClientRects().length);
        if (!nodes.length) return;
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; before?.focus?.(); };
  }, [go, close]);

  const onTouchStart = event => { touch.current = event.touches[0]?.clientY ?? null; };
  const onTouchEnd = event => {
    if (touch.current == null) return;
    const from = touch.current; touch.current = null;
    const dy = (event.changedTouches[0]?.clientY ?? from) - from;
    if (Math.abs(dy) > 55) go(dy < 0 ? 1 : -1);   // swipe up = next
  };
  const toPost = () => { if (!cur) return; measureDimensionFive2029("d5_full_post", { target_surface: "post", step_index: idx + 1 }); onClose?.(); navigate(cur.href); };
  const share = async () => {
    if (!cur) return;
    await shareVideoToStory({ url: new URL(cur.href, window.location.origin).href, text: cur.title, title: "מימד חמש · סוד 1820" });
    measureDimensionFive2029("d5_share", { step_index: idx + 1 });
  };

  // Rendered into the document body: inside the footer it would sit under the frame's bottom bar (a parent stacking context).
  return createPortal(<div ref={dialogRef} className="d5f29" role="dialog" aria-modal="true" aria-label="מימד חמש — נגן סרטונים" dir="rtl"
    onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} data-dimension-five-feed={state.loading ? "loading" : state.failed ? "failed" : "ready"}>
    <div className="d5f29-top">
      <span className="d5f29-mark">🌀 מימד חמש</span>
      <SeriesBell2029 seriesKey="dimension-five" label="מימד חמש" source="dim5_feed_2029" />
      {cur ? <span className="d5f29-count">{(((idx % total) + total) % total) + 1}/{total}</span> : null}
      <div className="d5f29-title">{cur?.title || ""}</div>
      <button ref={closeRef} type="button" className="d5f29-close" onClick={close} aria-label="סגירה">×</button>
    </div>
    <div className="d5f29-stage">
      {state.loading ? <FrameState kind="loading" title="פותח את מימד חמש">טוען את רשימת הסרטונים</FrameState>
        : state.failed || !cur ? <FrameState kind="error" title="לא ניתן לפתוח כרגע את הסרטונים">אפשר לסגור ולנסות שוב, או לפתוח את הפוסט.</FrameState>
        : <video key={cur.slug} ref={videoRef} src={cur.video} poster={cur.poster || undefined} controls autoPlay playsInline crossOrigin="anonymous" onEnded={() => go(1, "ended")}>
          {cur.he ? <track kind="subtitles" src={cur.he} srcLang="he" label="עברית" default /> : null}
          {cur.en ? <track kind="subtitles" src={cur.en} srcLang="en" label="English" /> : null}
        </video>}
      {cur ? <>
        <button type="button" className="d5f29-arrow is-prev" onClick={() => go(-1)} aria-label="הקודם" title="הקודם">▲</button>
        <button type="button" className="d5f29-arrow is-next" onClick={() => go(1)} aria-label="הבא" title="הבא">▼</button>
      </> : null}
    </div>
    <div className="d5f29-foot">
      {cur ? <>
        <button type="button" className="d5f29-next" onClick={() => go(1)}>הסרטון הבא ↓</button>
        <button type="button" className="d5f29-post" onClick={toPost}>📖 לפוסט המלא</button>
        <button type="button" className="d5f29-share" onClick={share} aria-label="שיתוף">🔗</button>
      </> : null}
    </div>
  </div>, document.body);
}
