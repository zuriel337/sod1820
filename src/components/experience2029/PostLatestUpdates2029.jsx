// "עדכונים אחרונים" at the end of a Post (ZURIEL 29.11.2026, 337: restoring the reading flow). The old site ended every Post with the
// same "עדכונים אחרונים" list as its Home (LatestUpdatesPanel over LatestUpdatesRail, 623b8d38a^): the 10 newest updates, newest first,
// with "פתח עוד" up to 20, measured as an impression (at least half of it on screen for one second) and as clicks. Here it is the 2029
// form of that list: the SAME rows the Home strip draws (NowRow2029.jsx), from the SAME models (nowPublications2029.js) over the frame's
// ONE system feed (SystemFeedContext2029), in the order "עכשיו" shows it. No reader, request, store or ranking of its own; the Post being
// read is left out of its own list.
// Loaded on approach below the article (Post2029Page toolOnApproach2029), so the article costs nothing more.
// Measured in the existing public action family entry_2029 (traffic_intelligence_law; no new family and no database change, as the Post's
// unit actions, postUnitActions2029.js): the kind of action, the kind of target and the row position only, never a title, address or id.
import { Link } from "react-router-dom";
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import { nowModels } from "../../lib/nowPublications2029.js";
import { feedRows } from "../../lib/systemFeed2029.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { emit } from "../../lib/events.js";
import { HomeUpdateItem } from "./NowRow2029.jsx";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { CORE_PUBLIC_LAUNCH_2029 } from "../../lib/publicLaunch2029.js";
import { publicReadingFeatureLock } from "../../lib/publicReadingRelease2029.js";
import "./royal2029.css";
import "./nowRoyalCenter2029.css";
import "./postLatestUpdates2029.css";

export const POST_LATEST_FIRST = 10, POST_LATEST_FIRST_NARROW = POST_LATEST_FIRST, POST_LATEST_ALL = 20;
// The Home shows the five newest (ZURIEL 2.12.2026: "עדכונים אחרונים" no longer fills the desktop screen); "פתח עוד" opens the rest, up to POST_LATEST_ALL.
export const HOME_LATEST_FIRST = 5;
// The living Home opens its content front with the seven newest Posts by their verified content-update time (ZURIEL 7.12.2026); "פתח עוד" opens the rest.
export const HOME_LATEST_LIVING = 7;
const TARGETS = Object.freeze({ post: "post", gallery_update: "gallery", public_cipher: "cipher" });
export const postLatestTarget2029 = model => TARGETS[model?.item?.sourceKind] || model?.item?.kind || "other";

function siteUpdateDate(row) {
  const item = row?.item;
  if (!item) return null;
  if (item.sourceKind === "post") return item.sourceUpdate?.eventKey && item.sourceUpdate?.targetHref
    ? item.sourceUpdate.at : item.sourcePublishedAt;
  if (item.sourceKind === "gallery_update" && item.publicState === "published_gallery_update" && item.mediaHref) return item.streamAddedAt;
  if (item.sourceKind === "public_cipher" && item.publicState === "published_cipher") return item.sourcePublishedAt;
  if (item.kind === "convergence" && item.publicState === "approved_public_projection") return item.approvedAt;
  if (item.kind === "finding" && item.humanGateVerified && item.publicState === "authorized_research_projection") return item.approvedAt;
  return null;
}

export function postLatestModels2029(feed, postId, { postsOnly = false, galleryInHome = false } = {}) {
  const items = feed?.siteUpdateItems ?? feed?.items;
  const rows = Array.isArray(items)
    ? feedRows(items, { caps: null, limit: items.length, seen: feed.seen })
    : feed?.expandedRows || feed?.rows || [];
  const self = postId == null ? null : `post:${postId}`;
  const eligible = [];
  for (const row of rows) {
    if (row.id === self || (postsOnly && row.item?.sourceKind !== "post")) continue;
    const at = siteUpdateDate(row);
    const millis = Date.parse(at);
    if (!Number.isFinite(millis) || millis > Date.now()) continue;
    const { item } = row;
    const proof = item.sourceUpdate?.eventKey && item.sourceUpdate.targetHref ? item.sourceUpdate : null;
    const isGallery = item.sourceKind === "gallery_update";
    const target = item.sourceKind === "post" ? proof?.entryHref || proof?.targetHref || item.postHref || row.href : row.href;
    if (!target) continue;
    const galleryKey = isGallery ? /^gallery:([a-f0-9-]{36})$/i.exec(row.id)?.[1] : null;
    eligible.push({ ...row, at, href: galleryInHome && galleryKey ? `#reality-image-${galleryKey}` : target,
      item: { ...item, sourceUpdate: proof, sourceUpdatedAt: null, pinned: false, pinKind: null } });
  }
  // Keep the attention owner's publication exclusions but use only the verified clocks selected above.
  const candidates = nowModels(eligible).filter(model => model.seriesKey !== "dimension-five").map(model => {
    const { item, row } = model;
    const at = formatFullContentCardDate(row.at)?.dateTime;
    if (!at) return null;
    const updated = Boolean(item.sourceUpdate);
    const cipherPost = Array.isArray(item.categories) && item.categories.includes("צפונות בתורה");
    const typeLabel = item.sourceKind === "gallery_update" ? "נוסף לזרם"
      : item.sourceKind === "public_cipher" || cipherPost ? (updated ? "צופן שעודכן" : "צופן שפורסם") : model.typeLabel;
    return { ...model, at, updated, typeLabel };
  }).filter(Boolean);
  candidates.sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id));
  const ids = new Set(), events = new Set();
  return candidates.filter(model => {
    const event = model.item.sourceUpdate?.eventKey || model.item.sourceRef || model.id;
    if (ids.has(model.id) || events.has(event)) return false;
    ids.add(model.id);
    events.add(event);
    return true;
  }).slice(0, POST_LATEST_ALL);
}

const measure = (eventType, props) => emit("entry_2029", eventType, { props: { entry_surface: "post", action_id: "latest_updates", ...props } });

// The newest update as a large lead card (ZURIEL 11.12.2026: "שים את העדכון האחרון שיהיה גדול ושלא יהיה כפילויות"): it stands first and is NOT repeated in the rows below it.
function LeadUpdate({ model, updates, leadMedia }) {
  const body = <>
    <span className="h29-lead-pic">{leadMedia ? leadMedia(model) : null}</span>
    <span className="h29-lead-body">
      <small className="h29-live-meta"><b>{model.typeLabel}</b>{model.byline?.length ? ` · ${model.byline.join(" · ")}` : ""}<time dateTime={model.at || undefined}>{recordTimeLabel(model.at, "relative", "מועד לא צוין")}</time></small>
      <strong>{model.row?.isNew ? <span className="r29-badge is-new rc29-new-badge">חדש</span> : model.updated ? <span className="r29-badge is-updated rc29-new-badge">עודכן</span> : null}{model.title}</strong>
    </span>
  </>;
  const internal = model.href?.startsWith("/") || model.href?.startsWith("#");
  return <div className="h29-live-lead" data-home-update-lead={model.id} data-home-update-item={model.id}>
    {internal ? <Link className="r29-card h29-lead-card" to={model.href} onClick={() => updates?.see?.(model.row)}>{body}</Link>
      : <a className="r29-card h29-lead-card" href={model.href} onClick={() => updates?.see?.(model.row)}>{body}</a>}
  </div>;
}

export default function PostLatestUpdates2029({ postId, home = false, postsOnly: homePostsOnly = false, firstCount = POST_LATEST_FIRST, media, leadMedia = null, lead = false, onOpenNow, onPostLinkIntent, children }) {
  const feed = useContext(SystemFeedContext2029);
  const [expanded, setExpanded] = useState(false);
  const rootRef = useRef(null);
  const postsOnly = home ? homePostsOnly : CORE_PUBLIC_LAUNCH_2029 && publicReadingFeatureLock("lock_world").enabled;
  const requestDetails = feed?.requestSiteUpdateDetails;
  useEffect(() => {
    if (!home && !postsOnly) requestDetails?.();
  }, [home, postsOnly, requestDetails]);
  const waitingForDetails = !postsOnly && requestDetails && (!feed.siteUpdateSources.requested || feed.siteUpdateSources.loading);
  const loading = !feed || Boolean(feed.loading || waitingForDetails);
  const models = useMemo(() => postLatestModels2029(feed, postId, { postsOnly, galleryInHome: home }), [feed, postId, postsOnly, home]);
  const first = firstCount;
  const shown = expanded ? models : models.slice(0, first);
  const leadModel = home && lead && !loading ? shown[0] || null : null;
  const rows = leadModel ? shown.slice(1) : shown;

  const ready = !home && !loading && models.length > 0;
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

  if (!home && !loading && !models.length) return null;
  const onClickCapture = home ? undefined : event => {
    const row = event.target?.closest?.("[data-home-update-item]");
    if (!row || !rootRef.current?.contains(row) || !event.target.closest("a,button")) return;
    const index = shown.findIndex(model => model.id === row.getAttribute("data-home-update-item"));
    if (index < 0) return;
    const model = shown[index];
    const target = postLatestTarget2029(model);
    const postMatch = /^post:([1-9]\d{0,11})$/.exec(model.id);
    if (target === "post" && postMatch && event.target.closest("a[href]")) onPostLinkIntent?.(Number(postMatch[1]));
    measure(target === "post" ? "post_latest_next_post" : "post_latest_click", { target_surface: target, step_index: index + 1 });
  };
  const skeleton = Array.from({ length: lead && home ? first - 1 : first }, (_, i) => i === 0
    ? <li className="h29-live-item h29-skel" key={i}><span className="h29-live-status" role="status">טוען את העדכונים האחרונים…</span></li>
    : <li className="h29-live-item h29-skel" key={i} aria-hidden="true" />);
  return <section ref={rootRef} onClickCapture={onClickCapture}
    className={`rc29 r29 r29-hall is-compact h29-live ${home ? "sod29-home-latest" : "sod29-post-latest"}`}
    aria-label="עדכונים אחרונים" aria-busy={loading}
    data-home-top-updates={home ? "live" : undefined} data-post-latest-updates={home ? undefined : loading ? "loading" : "ready"}>
    <header className="rc29-head h29-live-head"><span className="rc29-medal r29-medal" aria-hidden="true"><NavigationIcon2029 name="now" size={18} /></span>
      <h2>עדכונים אחרונים</h2></header>
    {home && lead && loading ? <div className="h29-live-lead is-skel" aria-hidden="true" /> : null}
    {leadModel ? <LeadUpdate model={leadModel} updates={feed} leadMedia={leadMedia} /> : null}
    <ul className="h29-live-list rc29-list" aria-label="עדכונים אחרונים">
      {loading ? skeleton : rows.map(model => <HomeUpdateItem key={model.id} model={model.thumb || !model.logo ? model : { ...model, logo: null }} updates={feed} timeMode="relative" media={media} />)}
    </ul>
    {!loading && !models.length ? <p className="sod29-muted" role="status">אין כרגע עדכונים זמינים.</p> : null}
    {/* the two short actions sit on ONE row (Dense Row Law: short items share a row), not one under the other */}
    <div className="rc29-actions">
      {!loading && !expanded && models.length > first
        ? <button type="button" className="rc29-btn r29-btn is-quiet rc29-more" data-post-latest-more="true"
          onClick={() => { setExpanded(true); if (!home) measure("post_latest_more", { step_index: models.length }); }}>פתח עוד</button> : null}
      {onOpenNow ? <button type="button" className="rc29-btn r29-btn is-quiet rc29-more" data-home-open-now="true" onClick={onOpenNow}>לכל הפעילות ב״עכשיו״ ←</button> : null}
    </div>
    {children}
  </section>;
}

/** The living Home's content front: the same display, Posts only (no gallery or cipher rows), seven first, "פתח עוד" for the rest. */
export function HomeLatestFront2029({ media, leadMedia = null }) {
  return <PostLatestUpdates2029 home postsOnly lead firstCount={HOME_LATEST_LIVING} media={media} leadMedia={leadMedia} />;
}
