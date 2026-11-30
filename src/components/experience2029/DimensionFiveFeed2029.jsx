// The "מימד חמש" series player (ZURIEL 29.11.2026, 337), rebuilt from the old site's DimensionFiveFeed (623b8d38a^:
// src/components/DimensionFiveFeed.jsx) over the 2029 SERIES (Doc37 DEC-SERIES-003/006: a consciousness series of בדרך לנצח in video, audio and
// text). Same behaviour as before: a full-screen dialog with a 480px column, a top bar (the series mark, follow, "n/total", the title, close);
// a video plays at once with its Hebrew subtitles on and the next one follows when it ends; an audio item shows its image dimmed with its music
// and its words to read (the old "photo" kind); swipe up/down (over 55px, videos only), side arrows and the keyboard (arrows, Esc); at the foot
// "הבא", "לפוסט המלא" and share. A text-only member is not played: it opens as its Post, as before.
// Data, read only when the player opens: the existing posts reader (getPostsFromSupabase) for the series' category and exact publisher, kept to
// the series' own admission (contentSeriesExclusionReason, the series owner), in the series' order; each item's media is read from its Post
// exactly as the old player did (the first .mp4 with its poster and <track> subtitles, else the first audio file with the first image).
// 2029 form: Royal tokens; the old category WatchButton is not carried over (the series follow is closed in the public release, and the series
// bell would add a chunk to the entry's map, Speed Law); the live loading state of the Operation
// Visibility Law, focus kept inside the dialog and returned on close, rendered in a portal above the frame's bottom bar.
// Measured as a story (story_2029, ZURIEL 29.11.2026): item_view once per item and opening, with the time it was shown (dwell_ms); next / prev
// for the reader's own move only (an automatic advance is an item_view of the next item, never next); close; complete when the last item ends.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { contentSeriesByKey, contentSeriesExclusionReason } from "../../lib/research/contentSeries2029Identity.js";
import { publicPostHref } from "../../lib/publicPostUrls.js";
import { hasSuppressedPublicPostTag } from "../../lib/research/publicPostBoundary.js";
import { stripHtml } from "../../lib/format.js";
import { shareVideoToStory } from "../../lib/share.js";
import { FrameState } from "./Sod2029Shell.jsx";
import { measureDimensionFive2029, measureDimensionFiveStory2029, D5_SERIES_KEY } from "./DimensionFiveRow2029.jsx";
import { emit } from "../../lib/events.js";
import { registerVideoSpec2029 } from "../../lib/publicReadingVideoSpec2029.js";
import { measureVisiblePlayback } from "../../lib/visibleMediaPlayback2029.js";
import "./dimensionFive2029.css";

/** Pure: one series Post -> a player item, by the old player's rule, or null when the Post has no video or audio (it opens as a page). */
export function dimensionFiveItem2029(post) {
  const c = typeof post?.content === "string" ? post.content : "";
  const base = { id: String(post?.id), slug: post?.slug, title: stripHtml(post?.title || ""), href: publicPostHref(post) || (post?.slug ? `/${post.slug}` : null) };
  const mp4 = c.match(/https?:\/\/[^"'\s]+\.mp4/i);
  if (mp4) {
    const video = mp4[0];
    const he = c.match(/src="([^"]+)"[^>]*srclang="he"/i) || c.match(/srclang="he"[^>]*src="([^"]+)"/i);
    const en = c.match(/src="([^"]+)"[^>]*srclang="en"/i) || c.match(/srclang="en"[^>]*src="([^"]+)"/i);
    return { ...base, kind: "video", video, poster: (c.match(/poster="([^"]+)"/i) || [])[1] || post.image_url || null,
      he: (he && he[1]) || video.replace(/\.mp4$/i, ".he.vtt"), en: (en && en[1]) || video.replace(/\.mp4$/i, ".en.vtt") };
  }
  const audio = c.match(/https?:\/\/[^"'\s]+\.(?:m4a|mp3|aac|ogg)/i);
  if (audio) return { ...base, kind: "audio", audio: audio[0], image: (c.match(/<img[^>]+src="([^"]+)"/i) || [])[1] || post.image_url || null, text: readableText(c) };
  return null;
}

// The old player's reading text for an audio item: the Post's words as paragraphs, without media, credit and navigation lines. Plain text only.
function readableText(html) {
  const text = String(html || "")
    .replace(/<\/(p|div|h[1-6]|li|blockquote|section|ul)>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n").replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n").trim();
  return text.split("\n").filter(line => { const t = line.trim(); return !/^🎵/.test(t) && !/מקור חזותי/.test(t) && !/^ראו גם/.test(t) && !/עוד מקוד המציאות/.test(t); })
    .join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Pure: the series' playable list, in the series' order (newest first): the series owner's admission and the public boundary, as the series projection. */
export function dimensionFivePlayable2029(posts) {
  const spec = contentSeriesByKey(D5_SERIES_KEY);
  if (!spec) return [];
  const seen = new Set();
  return (Array.isArray(posts) ? posts : [])
    .filter(post => post?.id != null && !seen.has(String(post.id)) && seen.add(String(post.id)) && contentSeriesExclusionReason(post, spec) == null && !hasSuppressedPublicPostTag(post))
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0) || String(a.id).localeCompare(String(b.id)))
    .map(dimensionFiveItem2029).filter(Boolean);
}

let seriesRead2029 = null;   // one read per page, as the old player cached its list
const readSeries = () => (seriesRead2029 ||= import("../../lib/supabaseApi2029.js").then(api => {
  const spec = contentSeriesByKey(D5_SERIES_KEY);
  const category = spec?.membership?.find(rule => rule.field === "categories")?.value;
  return api.getPostsFromSupabase({ category, author: spec?.exactAuthor || null, limit: 60, orderBy: "date", stableOrder: true });
}).then(result => dimensionFivePlayable2029(result?.posts)).catch(error => { seriesRead2029 = null; throw error; }));

export default function DimensionFiveFeed2029({ items: rowItems = [], startIndex = 0, onClose }) {
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, failed: false, list: [] });
  const [idx, setIdx] = useState(0);
  const dialogRef = useRef(null), closeRef = useRef(null), videoRef = useRef(null), audioRef = useRef(null), touch = useRef(null);
  const start = rowItems[startIndex] || null;

  useEffect(() => {
    let live = true;
    readSeries().then(list => {
      if (!live) return;
      const found = start ? list.findIndex(item => item.id === String(start.id)) : -1;
      // a series Post with nothing to play (text only) opens as its page, as the old player did
      if (start && found < 0) { onClose?.(); navigate(start.href); return; }
      setIdx(Math.max(0, found)); setState({ loading: false, failed: false, list });
    }, () => { if (live) setState({ loading: false, failed: true, list: [] }); });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const list = state.list, total = list.length;
  const at = total ? ((idx % total) + total) % total : 0;
  const cur = total ? list[at] : null;
  // item_view: once per item in this opening, sent when the item leaves the screen, with the time it was shown
  const viewed = useRef(new Set()), shown = useRef(null), completed = useRef(false);
  const leaveItem = useCallback(() => {
    const current = shown.current; shown.current = null;
    if (!current || viewed.current.has(current.item.id)) return;
    viewed.current.add(current.item.id);
    measureDimensionFiveStory2029("item_view", { item: current.item, index: current.index, dwellMs: Math.max(0, Math.round(performance.now() - current.since)) });
  }, []);
  const close = useCallback(() => { leaveItem(); measureDimensionFiveStory2029("close", { item: cur, index: at + 1 }); onClose?.(); }, [at, cur, leaveItem, onClose]);
  const go = useCallback((d, how = "button") => {
    if (!total) return;
    if (how !== "ended") measureDimensionFiveStory2029(d > 0 ? "next" : "prev", { item: cur, index: at + 1 });
    else if (at === total - 1 && !completed.current) { completed.current = true; measureDimensionFiveStory2029("complete", { item: cur, index: at + 1 }); }
    setIdx(i => (i + d + total) % total);
  }, [at, cur, total]);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") leaveItem(); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [leaveItem]);

  useEffect(() => {
    const media = cur?.kind === "audio" ? audioRef.current : videoRef.current;
    if (!media || !cur) return undefined;
    return measureVisiblePlayback(media, playedMs => {
      registerVideoSpec2029();
      emit("video_2029", "playback_summary", { props: { provider: "native", entry_surface: "footer", played_ms: playedMs } });
    });
  }, [cur]);

  // the shown item and its time; the Hebrew subtitles on, as before
  useEffect(() => {
    if (!cur) return undefined;
    leaveItem();
    shown.current = { item: cur, index: at + 1, since: performance.now() };
    const v = videoRef.current;
    if (!v) return undefined;
    const showHe = () => { const tracks = v.textTracks || []; for (let i = 0; i < tracks.length; i++) tracks[i].mode = tracks[i].language === "he" ? "showing" : "disabled"; };
    const t = setTimeout(showHe, 120);
    v.addEventListener("loadedmetadata", showHe);
    return () => { clearTimeout(t); v.removeEventListener("loadedmetadata", showHe); };
  }, [cur?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // keyboard, page scroll held, focus inside the dialog and back where it was
  useEffect(() => {
    const before = typeof document !== "undefined" ? document.activeElement : null;
    const onKey = event => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
      else if (event.key === "ArrowRight" || event.key === "ArrowDown") go(1);
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") go(-1);
      else if (event.key === "Tab" && dialogRef.current) {
        const nodes = [...dialogRef.current.querySelectorAll("button, a[href], video, audio, [tabindex]:not([tabindex='-1'])")].filter(node => node.getClientRects().length);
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
    if (cur?.kind === "audio") return;   // an audio item's words scroll by themselves; moving on is the reader's choice (as before)
    const dy = (event.changedTouches[0]?.clientY ?? from) - from;
    if (Math.abs(dy) > 55) go(dy < 0 ? 1 : -1);   // swipe up = next
  };
  const toPost = () => { if (!cur) return; leaveItem(); measureDimensionFive2029("d5_full_post", { target_surface: "post", step_index: at + 1 }); onClose?.(); navigate(cur.href); };
  const share = async () => {
    if (!cur) return;
    await shareVideoToStory({ url: new URL(cur.href, window.location.origin).href, text: cur.title, title: "מימד חמש · סוד 1820" });
    measureDimensionFive2029("d5_share", { step_index: at + 1 });
  };
  const label = contentSeriesByKey(D5_SERIES_KEY)?.label || "מימד חמש";

  // Rendered into the document body: inside the footer it would sit under the frame's bottom bar (a parent stacking context).
  return createPortal(<div ref={dialogRef} className="d5f29" role="dialog" aria-modal="true" aria-label={`${label} — נגן הסדרה`} dir="rtl"
    onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} data-dimension-five-feed={state.loading ? "loading" : state.failed ? "failed" : "ready"}>
    <div className="d5f29-top">
      <span className="d5f29-mark">🌀 {label}</span>
      {cur ? <span className="d5f29-count">{at + 1}/{total}</span> : null}
      <div className="d5f29-title">{cur?.title || ""}</div>
      <button ref={closeRef} type="button" className="d5f29-close" onClick={close} aria-label="סגירה">×</button>
    </div>
    <div className="d5f29-stage">
      {state.loading ? <FrameState kind="loading" title={`פותח את ${label}`}>טוען את פרקי הסדרה</FrameState>
        : state.failed || !cur ? <FrameState kind="error" title="לא ניתן לפתוח כרגע את הסדרה">אפשר לסגור ולנסות שוב, או לפתוח את הפוסט.</FrameState>
        : cur.kind === "audio" ? <div key={cur.id} className="d5f29-audio">
          {cur.image ? <img src={cur.image} alt={cur.title} /> : null}
          <div className="d5f29-words">{cur.text}</div>
          <audio ref={audioRef} key={`a${cur.id}`} src={cur.audio} autoPlay loop playsInline controls />
        </div>
        : <video key={cur.id} ref={videoRef} src={cur.video} poster={cur.poster || undefined} controls autoPlay playsInline crossOrigin="anonymous" onEnded={() => go(1, "ended")}>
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
        <button type="button" className="d5f29-next" onClick={() => go(1)}>{cur.kind === "audio" ? "הבא ↓" : "הסרטון הבא ↓"}</button>
        <button type="button" className="d5f29-post" onClick={toPost}>📖 לפוסט המלא</button>
        <button type="button" className="d5f29-share" onClick={share} aria-label="שיתוף">🔗</button>
      </> : null}
    </div>
  </div>, document.body);
}

// The same reader for the opened "מימד חמש" row in "עכשיו" (NowDimensionFive2029.jsx, ZURIEL 30.11.2026): one read per page, one media rule.
export { readSeries as readDimensionFiveSeries2029 };
