import { registerNavSpec2029 } from "../../lib/publicReadingNavSpec2029.js";
// "עדכונים אחרונים" at the end of a Post (ZURIEL 29.11.2026, 337: restoring the reading flow). The old site ended every Post with the
// same "עדכונים אחרונים" list as its Home (LatestUpdatesPanel over LatestUpdatesRail, 623b8d38a^): the 10 newest updates, newest first,
// with "פתח עוד" up to 20, measured as an impression (at least half of it on screen for one second) and as clicks. Here it is the 2029
// form of that list: the SAME rows the Home strip draws (NowRow2029.jsx), from the SAME models (nowPublications2029.js) over the frame's
// ONE system feed (SystemFeedContext2029), in the order "עכשיו" shows it. No reader, request, store or ranking of its own; the Post being
// read is left out of its own list.
// Loaded on approach below the article (Post2029Page toolOnApproach2029), so the article costs nothing more.
// Measured in the existing public action family entry_2029 (traffic_intelligence_law; no new family and no database change, as the Post's
// unit actions, postUnitActions2029.js): the kind of action, the kind of target and the row position only, never a title, address or id.
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import { nowModels, collapseSourceRuns } from "../../lib/nowPublications2029.js";
import { emit } from "../../lib/events.js";
import { HomeUpdateItem } from "./NowRow2029.jsx";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { CORE_PUBLIC_LAUNCH_2029 } from "../../lib/publicLaunch2029.js";
import { publicReadingFeatureLock } from "../../lib/publicReadingRelease2029.js";
import "./royal2029.css";
import "./nowRoyalCenter2029.css";
import "./postLatestUpdates2029.css";

// Compact (ZURIEL 29.11.2026: "שזה לא יתפוס הרבה מקום"): 4 rows on a phone, 6 in two columns (3 rows) on a wide screen; "פתח עוד" to the whole
// list, which the old LatestUpdatesRail capped at 20.
export const POST_LATEST_FIRST = 6, POST_LATEST_FIRST_NARROW = 4, POST_LATEST_ALL = 20;
const WIDE_QUERY = "(min-width: 761px)";
function useWide() {
  const read = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(WIDE_QUERY).matches;
  const [wide, setWide] = useState(read);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const query = window.matchMedia(WIDE_QUERY), update = () => setWide(query.matches);
    update(); query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return wide;
}
// "מימד חמש" has its own row in the footer below (ZURIEL 29.11.2026), so its Posts are not repeated here.
const FOOTER_SERIES = "dimension-five";
const TARGETS = Object.freeze({ post: "post", group_message: "group", gallery_update: "gallery", channel_update: "channel", community_thread: "discussion" });
export const postLatestTarget2029 = model => TARGETS[model?.item?.sourceKind] || (/^[a-z][a-z0-9_]{0,30}$/.test(model?.item?.kind || "") ? model.item.kind : "other");

export function postLatestModels2029(feed, postId, { postsOnly = false } = {}) {
  const rows = Array.isArray(feed?.expandedRows) && feed.expandedRows.length ? feed.expandedRows : Array.isArray(feed?.rows) ? feed.rows : [];
  const self = postId == null ? null : `post:${postId}`;
  // "עכשיו"'s own order ("הכול": newest first, no pin, no priority by type). Not the Home's two columns: those keep only the latest item of each
  // source, while the old panel listed every update, so a writer's several new Posts each have their row.
  // A run of unverified rows from one busy source is ONE entry, as "עכשיו" folds it (collapseSourceRuns), so it does not bury the Posts; the
  // entry is shown as its newest row.
  // The Home's own rule for this list (Doc37 8.11.2026; HomeComposition2029 useHomeUpdates): while the world is closed to the public, Posts only.
  const models = nowModels(rows, Date.now(), feed?.seen).filter(model => model.id !== self && model.seriesKey !== FOOTER_SERIES
    && (!postsOnly || model.item?.sourceKind === "post"));
  return collapseSourceRuns(models).map(entry => entry.kind === "run" ? entry.models[0] : entry.model).filter(Boolean).slice(0, POST_LATEST_ALL);
}

const measure = (eventType, props) => emit("entry_2029", eventType, { props: { entry_surface: "post", action_id: "latest_updates", ...props } });

export default function PostLatestUpdates2029({ postId }) {
  const feed = useContext(SystemFeedContext2029);
  const [expanded, setExpanded] = useState(false);
  const rootRef = useRef(null);
  const loading = !feed || Boolean(feed.loading);
  // The Home's rule (corePublic && !worldOpen) for the reader of this list, a visitor: the public policy ceiling of the world flag, the same one the
  // canonical resolver applies to every non-administrator (MaintenanceLock.jsx useFeatureState). Synchronous, from the module every page has.
  const postsOnly = CORE_PUBLIC_LAUNCH_2029 && publicReadingFeatureLock("lock_world").enabled;
  const models = useMemo(() => postLatestModels2029(feed, postId, { postsOnly }), [feed, postId, postsOnly]);
  const first = useWide() ? POST_LATEST_FIRST : POST_LATEST_FIRST_NARROW;
  const shown = expanded ? models : models.slice(0, first);

  // Impression as the old panel counted it: at least half of the list on screen for one second, once per Post read. A list taller than
  // the screen counts when it fills half the screen, so a phone can reach it too.
  const ready = !loading && models.length > 0;
  useEffect(() => {
    const el = rootRef.current;
    if (!ready || !el || typeof IntersectionObserver === "undefined") return undefined;
    let timer = null, done = false;
    const observer = new IntersectionObserver(([entry]) => {
      const need = Math.min(entry.boundingClientRect.height, window.innerHeight || entry.boundingClientRect.height) * 0.5;
      if (entry.isIntersecting && entry.intersectionRect.height >= need) {
        timer ||= setTimeout(() => { if (done) return; done = true; observer.disconnect(); measure("post_latest_impression", { step_index: Math.min(models.length, first) }); }, 1000);
      } else if (timer) { clearTimeout(timer); timer = null; }
    }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    observer.observe(el);
    return () => { done = true; if (timer) clearTimeout(timer); observer.disconnect(); };
  }, [ready, postId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!loading && !models.length) return null;
  const byId = new Map(shown.map((model, index) => [model.id, { model, index }]));
  // One delegated listener, as the old panel did: the shared row stays unchanged. A row to a Post is the move to the next Post.
  const onClickCapture = event => {
    const row = event.target?.closest?.("[data-home-update-item]");
    const hit = row && rootRef.current?.contains(row) ? byId.get(row.getAttribute("data-home-update-item")) : null;
    if (!hit || !event.target.closest("a,button")) return;
    const target = postLatestTarget2029(hit.model);
    const postMatch = /^post:([1-9]\d{0,11})$/.exec(hit.model.id);
    if (target === "post" && postMatch && event.target.closest("a[href]")) {
      registerNavSpec2029();
      emit("nav_2029", "post_link_intent", { props: { from_surface: "post_latest", target_post_id: Number(postMatch[1]) } });
    }
    measure(target === "post" ? "post_latest_next_post" : "post_latest_click", { target_surface: target, step_index: hit.index + 1 });
  };
  const skeleton = Array.from({ length: first }, (_, i) => i === 0
    ? <li className="h29-live-item h29-skel" key={i}><span className="h29-live-status" role="status">טוען את העדכונים האחרונים…</span></li>
    : <li className="h29-live-item h29-skel" key={i} aria-hidden="true" />);
  return <section ref={rootRef} onClickCapture={onClickCapture} className="rc29 r29 r29-hall is-compact h29-live sod29-post-latest"
    aria-label="עדכונים אחרונים" aria-busy={loading} data-post-latest-updates={loading ? "loading" : "ready"}>
    <header className="rc29-head h29-live-head"><span className="rc29-medal r29-medal" aria-hidden="true"><NavigationIcon2029 name="now" size={18} /></span>
      <span><h2>עדכונים אחרונים</h2><small>הפרסומים האחרונים באתר · מתעדכן אוטומטית</small></span></header>
    <ul className="h29-live-list rc29-list" aria-label="עדכונים אחרונים">
      {loading ? skeleton : shown.map((model, index) => <HomeUpdateItem key={model.id} model={model} updates={feed} lead={index === 0} timeMode="bilingual" />)}
    </ul>
    {!loading && !expanded && models.length > first
      ? <button type="button" className="rc29-btn r29-btn is-quiet rc29-more" data-post-latest-more="true"
        onClick={() => { setExpanded(true); measure("post_latest_more", { step_index: models.length }); }}>פתח עוד</button> : null}
  </section>;
}
