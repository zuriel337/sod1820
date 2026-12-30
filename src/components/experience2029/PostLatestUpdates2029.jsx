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
import { nowModels, NOW_SOURCE_LOGOS } from "../../lib/nowPublications2029.js";
import { thumb } from "../../lib/img.js";
import { postAddressSlug } from "../../lib/publicPostUrls.js";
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
import HomeSince from "./HomeSince.jsx";
import { keepRead, subjectsOf } from "../../lib/homeSince.js";
import { isAnon } from "../../lib/privacy.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { contentSeriesByKey, contentSeriesKeysForPost } from "../../lib/research/contentSeries2029Identity.js";
import WaitingLine from "../WaitingLine.jsx";

export const POST_LATEST_FIRST = 10, POST_LATEST_FIRST_NARROW = POST_LATEST_FIRST, POST_LATEST_ALL = 20;
// The Home shows the five newest (ZURIEL 2.12.2026: "עדכונים אחרונים" no longer fills the desktop screen); "פתח עוד" opens the rest, up to POST_LATEST_ALL.
export const HOME_LATEST_FIRST = 5;
// The living Home opens its content front with seven Posts in publication/edit order (ZURIEL 13.12.2026); "פתח עוד" opens the rest.
export const HOME_LATEST_LIVING = 7;
// The living Home lists reality-stream pictures among its Posts, in time order, as every Post's own list does (ZURIEL 21.12.2026).
const TARGETS = Object.freeze({ post: "post", gallery_update: "gallery", public_cipher: "cipher" });
// The living front holds only these three kinds; everything but the two library arrivals (ciphers) is listed in time order.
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

export function postLatestModels2029(feed, postId, { postsOnly = false, galleryInHome = false, living = false, ciphers = 2, series = false, whole = false } = {}) {
  const base = feed?.siteUpdateItems ?? feed?.items;
  const items = living && feed?.postArrivals?.length
    ? [...feed.postArrivals, ...(base || [])] : base;
  const now = Date.now();
  const rows = Array.isArray(items)
    ? feedRows(items, { caps: null, limit: items.length, seen: feed.seen })
    : feed?.expandedRows || feed?.rows || [];
  const self = postId == null ? null : `post:${postId}`;
  const eligible = [];
  for (const row of rows) {
    if (row.id === self || (postsOnly && row.item?.sourceKind !== "post")) continue;
    if (living && !TARGETS[row.item?.sourceKind]) continue;
    const at = siteUpdateDate(row);
    const millis = Date.parse(at);
    if (!Number.isFinite(millis) || millis > now) continue;
    const { item } = row;
    const proof = item.sourceUpdate?.eventKey && item.sourceUpdate.targetHref ? item.sourceUpdate : null;
    // Home ranks public edits as LatestUpdatesRail did. modified is NOT a
    // publication date, proof of a new section, or a reason to reset seen state.
    const published = Date.parse(item.sourcePublishedAt);
    if (living && item.sourceKind === "post" && (!Number.isFinite(published) || published > now)) continue;
    const modified = living && item.sourceKind === "post" ? Date.parse(item.sourceUpdatedAt) : NaN;
    const edited = modified > Math.max(millis, published) && modified <= now;
    const isGallery = item.sourceKind === "gallery_update";
    const target = item.sourceKind === "post" ? proof?.entryHref || proof?.targetHref || item.postHref || row.href : row.href;
    if (!target) continue;
    const galleryKey = isGallery ? /^gallery:([a-f0-9-]{36})$/i.exec(row.id)?.[1] : null;
    if (edited) {
      eligible.push({ ...row, at: item.sourceUpdatedAt, href: item.postHref || row.href, edited, proven: proof,
        title: item.label, sourceUpdate: null, sourceTitle: null, isNew: false,
        item: { ...item, sourceUpdate: null, sourceUpdatedAt: null, pinned: false, pinKind: null } });
      continue;
    }
    eligible.push({ ...row, at, href: galleryInHome && galleryKey ? `#reality-image-${galleryKey}` : target,
      item: { ...item, sourceUpdate: proof, sourceUpdatedAt: null, pinned: false, pinKind: null } });
  }
  // Only an edited public Post can also appear outside the Dimension Five shelf.
  const every = nowModels(eligible);
  const candidates = (series ? every : every.filter(model => model.seriesKey !== "dimension-five" || model.row.edited)).map(model => {
    const { item, row } = model;
    const at = formatFullContentCardDate(row.at)?.dateTime;
    if (!at) return null;
    const updated = Boolean(item.sourceUpdate);
    const cipherPost = Array.isArray(item.categories) && item.categories.includes("צפונות בתורה");
    const typeLabel = row.edited ? "פוסט · נערך" : item.sourceKind === "gallery_update" ? "נוסף לזרם"
      : item.sourceKind === "public_cipher" || cipherPost ? (updated ? "צופן שעודכן" : "צופן שפורסם") : model.typeLabel;
    return { ...model, at, updated, typeLabel };
  }).filter(Boolean);
  candidates.sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id));
  const ids = new Set(), events = new Set(), links = new Set();
  const unique = candidates.filter(model => {
    const event = model.item.sourceUpdate?.eventKey || model.item.sourceRef || model.id;
    if (ids.has(model.id) || events.has(event)) return false;
    if (living) {
      const link = model.item.postHref || model.href;
      if (links.has(link)) return false;
      links.add(link);
    }
    ids.add(model.id);
    events.add(event);
    return true;
  });
  if (!living) return unique.slice(0, POST_LATEST_ALL);
  // The front of the palace chooses by itself (homeSince.js). A cut here would drop the newest unit and Posts that were not read behind newer documentations.
  if (whole) return unique;
  // Pick the two library arrivals before truncating. A busy Post week cannot push them out.
  const arrivals = unique.filter(model => model.item.sourceKind === "public_cipher").slice(0, ciphers);
  let posts = 0;
  return unique.filter(model => model.item.sourceKind !== "public_cipher" ? ++posts <= POST_LATEST_ALL - arrivals.length : arrivals.includes(model));
}

export function homeFrontRows(models, expanded = false) {
  let posts = 0;
  const rows = expanded ? models : models.filter(model => model.item.sourceKind === "public_cipher" || ++posts <= HOME_LATEST_LIVING);
  const lead = rows.find(model => model.item.sourceKind !== "public_cipher");
  return lead ? [lead, ...rows.filter(model => model !== lead)] : rows;
}

// Match only a real publication from the existing public feed. Never synthesize a Post for the draft.
function isCipherVideo(model) {
  const item = model?.item;
  return item?.sourceKind === "post" && item.publicState === "published_source_representation"
    && item.categories?.includes("וידאו") && item.tags?.includes("סרט")
    && postAddressSlug(item.postHref) === "government-38-sworn-in-hints-20261210";
}

const measure = (eventType, props) => emit("entry_2029", eventType, { props: { entry_surface: "post", action_id: "latest_updates", ...props } });

// The newest update as a large lead card (ZURIEL 11.12.2026: "שים את העדכון האחרון שיהיה גדול ושלא יהיה כפילויות"): it stands first and is NOT repeated in the rows below it.
const VIDEO_TITLE = "אייזנקוט בצופן התורה מדהים!";
export function LeadUpdate({ model, updates, leadMedia, compact = false, hidden = false, Close }) {
  const [dismissed, setDismissed] = useState(false);
  const titleId = React.useId();
  if (compact) {
    if (dismissed || hidden) return null;
    // A redirect in 5107 is not a player. Only link to the actual public video post.
    const tagged = updates?.siteUpdateItems?.filter(item => isCipherVideo({ item }));
    model = postLatestModels2029({ siteUpdateItems: tagged, seen: updates?.seen }, null, { postsOnly: true }).find(isCipherVideo);
    if (!model) return null;
  }
  const video = compact || isCipherVideo(model);
  const href = video ? model.item.postHref + "#eizenkot-cipher-20261212" : model.href;
  const body = <>
    <span className="h29-lead-pic">{leadMedia ? leadMedia(model) : model.thumb
      ? <img className="h29-lead-img" src={thumb(model.thumb, compact ? 160 : 480)} width="160" height="90" alt="" decoding="async" />
      : null}{video ? <i aria-hidden="true" /> : null}</span>
    <span className="h29-lead-body">
      {!compact ? <small className="h29-live-meta"><b>{video ? "לצפייה בסרטון" : model.typeLabel}</b>{model.byline?.length ? ` · ${model.byline.join(" · ")}` : ""}<time dateTime={model.at || undefined}>{recordTimeLabel(model.at, "relative", "מועד לא צוין")}</time></small> : null}
      <strong id={titleId}>{!compact && model.row?.isNew ? <span className="r29-badge is-new rc29-new-badge">חדש</span> : !compact && model.updated ? <span className="r29-badge is-updated rc29-new-badge">עודכן</span> : null}{video ? VIDEO_TITLE : model.title}</strong>
    </span>
  </>;
  const internal = href?.startsWith("/") || href?.startsWith("#");
  return <div className={compact ? "h29-frame-video r29" : "h29-live-lead"} dir="rtl" data-home-update-lead={compact ? undefined : model.id} data-home-update-item={compact ? undefined : model.id}>
    {compact && Close ? <Close onClose={() => setDismissed(true)} descriptionId={titleId} /> : null}
    {internal ? <Link className="r29-card h29-lead-card" to={href} onClick={() => updates?.see?.(model.row)}>{body}</Link>
      : <a className="r29-card h29-lead-card" href={model.href} onClick={() => updates?.see?.(model.row)}>{body}</a>}
  </div>;
}

export default function PostLatestUpdates2029({ postId, home = false, postsOnly: homePostsOnly = false, firstCount = POST_LATEST_FIRST, media, leadMedia = null, lead = false, onOpenNow, onPostLinkIntent, children }) {
  const feed = useContext(SystemFeedContext2029);
  const [expanded, setExpanded] = useState(false);
  const rootRef = useRef(null);
  // This list loads when a reader comes near the end of a Post, so whoever came from a search engine or a link has read it too. Private research is not kept.
  const { user, loading: who } = useAuth();
  useEffect(() => { if (!home && postId && !who && !isAnon()) keepRead(`post:${postId}`, user?.id || null); }, [home, postId, who, user?.id]);
  const postsOnly = home ? homePostsOnly : CORE_PUBLIC_LAUNCH_2029 && publicReadingFeatureLock("lock_world").enabled;
  const requestDetails = feed?.requestSiteUpdateDetails;
  useEffect(() => {
    if (!home && !postsOnly) requestDetails?.();
  }, [home, postsOnly, requestDetails]);
  // The frame already requests the Home details. Keep the reserved rows until both reads settle
  // so the late arrival of two ciphers cannot move Posts a visitor has started reading.
  const waitingForDetails = !postsOnly && requestDetails && (!feed.siteUpdateSources.requested || feed.siteUpdateSources.loading);
  const loading = !feed || Boolean(feed.loading || waitingForDetails);
  const models = useMemo(() => lead && feed?.homeFront ? feed.homeFront : postLatestModels2029(feed, postId, { postsOnly, galleryInHome: home, living: lead }), [feed, postId, postsOnly, home, lead]);
  const first = firstCount;
  const shown = lead ? homeFrontRows(models, expanded) : expanded ? models : models.slice(0, first);
  const leadModel = home && lead && !loading && shown[0]?.item.sourceKind !== "public_cipher" ? shown[0] : null;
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
    ? <li className="h29-live-item h29-skel" key={i}><WaitingLine as="span" className="h29-live-status">טוען את העדכונים האחרונים…</WaitingLine></li>
    : <li className="h29-live-item h29-skel" key={i} aria-hidden="true" />);
  return <section ref={rootRef} onClickCapture={onClickCapture}
    className={`rc29 r29 r29-hall is-compact h29-live ${home ? "sod29-home-latest" : "sod29-post-latest"}`}
    aria-label="עדכונים אחרונים" aria-busy={loading}
    data-home-top-updates={home ? "live" : undefined} data-living-front={lead || undefined} data-post-latest-updates={home ? undefined : loading ? "loading" : "ready"}>
    <header className="rc29-head h29-live-head"><span className="rc29-medal r29-medal" aria-hidden="true"><NavigationIcon2029 name="now" size={18} /></span>
      <h2>עדכונים אחרונים</h2></header>
    {home && lead && loading ? <div className="h29-live-lead is-skel" aria-hidden="true" /> : null}
    {leadModel ? <LeadUpdate model={leadModel} updates={feed} leadMedia={leadMedia} /> : null}
    <ul className="h29-live-list rc29-list" aria-label="עדכונים אחרונים">
      {loading ? skeleton : rows.map(model => <HomeUpdateItem key={model.id} model={lead && !model.thumb && model.item.sourceKind === "public_cipher"
        ? { ...model, logo: NOW_SOURCE_LOGOS.els } : model.thumb || !model.logo ? model : { ...model, logo: null }} updates={feed} timeMode="relative" media={media} />)}
    </ul>
    {!loading && !models.length ? <p className="sod29-muted" role="status">{feed.error || feed.siteUpdateSources?.error ? "העדכונים לא נטענו כרגע." : "אין כרגע עדכונים זמינים."}</p> : null}
    {/* the two short actions sit on ONE row (Dense Row Law: short items share a row), not one under the other */}
    <div className="rc29-actions">
      {!loading && !expanded && models.length > shown.length
        ? <button type="button" className="rc29-btn r29-btn is-quiet rc29-more" data-post-latest-more="true"
          onClick={() => { setExpanded(true); if (!home) measure("post_latest_more", { step_index: models.length }); }}>פתח עוד</button> : null}
      {onOpenNow ? <button type="button" className="rc29-btn r29-btn is-quiet rc29-more" data-home-open-now="true" onClick={onOpenNow}>לכל הפעילות ב״עכשיו״ ←</button> : null}
    </div>
    {children}
  </section>;
}

/** The front of the palace: what is new since the last visit (HomeSince.jsx), over the same rows. A series with a shelf of its own on the Home
    (Dimension Five) stands among the Posts for its follower, and in one line for everyone else. */
function HomeNews337({ postsOnly, leadMedia }) {
  const feed = useContext(SystemFeedContext2029);
  const waiting = !postsOnly && feed?.requestSiteUpdateDetails && (!feed.siteUpdateSources.requested || feed.siteUpdateSources.loading);
  const { models, pictures } = useMemo(() => {
    // The shelf holds the series and the guests of its category, by the same rule as separate337 of the Home. By identity, and never because the short list was full.
    const d5 = feed?.category337 && contentSeriesByKey("dimension-five"), category = d5 && d5.membership.find(rule => rule.field === "categories")?.value;
    return { pictures: feed?.siteUpdateSources?.discoveryItems || [], models: postLatestModels2029(feed, null, { postsOnly, galleryInHome: true, living: true, series: true, whole: true }).map(model => {
      const keys = model.item.sourceKind === "post" ? contentSeriesKeysForPost({ ...model.item, id: String(model.id).replace(/^post:/, "") }) : [];
      const shelf = Boolean(d5) && model.item.sourceKind === "post" && (model.seriesKey === "dimension-five" || keys.includes("dimension-five") || Boolean(model.item.categories?.includes(category)));
      const series = [...new Set([...keys, model.seriesKey, shelf && "dimension-five"].filter(Boolean))].map(contentSeriesByKey).filter(Boolean);
      return { ...model, shelf, subjects: subjectsOf(model.item, series) };
    }) };
  }, [feed, postsOnly]);
  return <HomeSince models={models} pictures={pictures} loading={!feed || Boolean(feed.loading || waiting)} leadMedia={leadMedia} />;
}

/** Seven distinct Posts including the lead, plus the latest approved library arrivals. */
export function HomeLatestFront2029({ media, leadMedia = null, postsOnly = false }) {
  const props = { postsOnly, media, leadMedia };
  if (import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW === 'true' && document.documentElement.dataset.home337 === 'short') {
    return <HomeNews337 {...props} />;
  }
  return <PostLatestUpdates2029 home lead firstCount={HOME_LATEST_LIVING} {...props} />;
}
