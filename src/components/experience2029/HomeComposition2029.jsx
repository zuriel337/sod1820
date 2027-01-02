// Approved Home composition (reference fa0e26f) inside the single System Frame.
// Presentation over existing public readers: latest posts, cipher posts, home videos and the
// Home projection. Existing capability components arrive as slots so none is duplicated here.
import React, { lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import RoyalGaugeSlot2029 from "../gauges2029/RoyalGaugeSlot2029.jsx";
import { Link, useNavigate } from "react-router-dom";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { getLatestPostCards } from "../../lib/supabase.js";
import { readHomeVideos2029, homeVideoModels2029, HOME_VIDEO_WINDOW, HOME_VIDEOS_HREF } from "../../lib/homeVideos2029.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { NewsletterSignup2029 } from "../StayUpdatedCTA.jsx";
import { getHomeLaunchPostCards, getHomeStandalonePostCards, HOME_STANDALONE_LIMIT } from "../../lib/research/homeLaunchPosts2029.js";
import { CONTENT_SERIES_2029, fetchContentSeriesCatalog2029, fetchContentSeriesFamilyMembers2029, fetchContentSeriesRegisteredMembers2029, seriesFamilyRows2029, seriesHomeFamilies2029, seriesHomeTeaser2029 } from "../../lib/research/contentSeries2029Projection.js";
import { stripHtml } from "../../lib/format.js";
import { levelNumbers } from "../../lib/ratings2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import WaitingLine from "../WaitingLine.jsx";
// The notable convergences sit far below the opening screen: their rating marks load with them (ZURIEL 17.11.2026, Speed Law).
const LatestCipherRowSlot2029 = lazy(() => import("./LatestCipherRowSlot2029.jsx"));
const HomeStreamVideo2029 = lazy(() => import("./HomeStreamVideo2029.jsx"));
// "עולם הגילויים והתרומות" (ZURIEL 26.11.2026): a permanent section after the latest updates and the reality map; its code and its two readers load after the primary posts painted (Speed Law).
const DiscoveryCenter2029 = lazy(() => import("./DiscoveryCenter2029.jsx"));
const HomeOrGeulaStories2029 = lazy(() => import("./HomeOrGeulaStories2029.jsx"));
const HomeExternalIntake2029 = lazy(() => import("./HomeExternalIntake2029.jsx"));
const DimensionFiveRow2029 = lazy(() => import("./DimensionFiveRow2029.jsx"));
const HomeTreasureGematria2029 = lazy(() => import("./HomeTreasureGematria2029.jsx"));
const HomeRollingWindow2029 = lazy(() => import("./HomeRollingWindow2029.jsx"));
const SiboniGate50HomeCard2029 = lazy(() => import("../books2029/SiboniGate50HomeCard2029.jsx"));
const ConvergenceRatings2029 = lazy(() => import("./ConvergenceRatings2029.jsx"));
const HomeHeroMotion2029 = lazy(() => import("./HomeHeroMotion2029.jsx"));
// "הבית החי" (ZURIEL 4.12.2026, round 5): the living layout is its own lazy chunk and renders only when the Home asks for it (`living`); the default Home is unchanged.
const HomeLiving2029 = lazy(() => import("./HomeLiving2029.jsx"));
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import SeriesBell2029 from "./SeriesBell2029.jsx";
import { GemExpression2029, GemValue2029 } from "./GemOperand2029.jsx";
import { GemControls2029 } from "./gemControls2029.js";
import HomeSearch2029 from "./HomeSearch2029.jsx";
import HomeGematriaLine2029 from "./HomeGematriaLine2029.jsx";
import HomeFeaturedPost2029, { useHomeFeaturedPost } from "./HomeFeaturedPost2029.jsx";
import { HOME_SECTIONS_2029 } from "../../lib/research/homeSections2029.js";
import { externalIntakeModels2029 } from "../../lib/homeExternalIntake2029.js";
import { mapItemsByActivity } from "../../lib/nowPublications2029.js";
import BuildingSignupNote2029 from "./BuildingSignupNote2029.jsx";
import { MAP_CATEGORY } from "../../lib/homeSince.js";
import { weeklyTrend, trendText } from "../../lib/weeklyTrend2029.js";
import { thumb } from "../../lib/img.js";
import { useReveal } from "./useReveal2029.js";
import { useApproach2029 } from "./useApproach2029.js";
import { realUpdate } from "../../lib/heroUpdate2029.js";
import { publicPostHref, postAddressSlug } from "../../lib/publicPostUrls.js";
import { BRAND_LOCKUP_NAV_2029 } from "../../lib/brandAssets2029.js";
import { PUBLIC_READING_RELEASE, publicReadingPath } from "../../lib/publicReadingRelease2029.js";
import { useFeatureState } from "../MaintenanceLock.jsx";
import { recentConvergence, readSeen, markSeen } from "../../lib/homeMotion2029.js";
import PostCategories2029 from "./PostCategories2029.jsx";
// BEFORE the Home stylesheet on purpose (dev and build load it first alike): the shared row and media rules precede every Home rule, as before.
import PostLatestUpdates2029, { homeFrontRows, postLatestModels2029, HOME_LATEST_FIRST, HomeLatestFront2029 } from "./PostLatestUpdates2029.jsx";
import { HOME_FIRST_WORDS } from "../../lib/homePublicWords2029.js";
import "./homeMotion2029.css";
import "./homeComposition2029.css";
import SeriesLatestMark2029 from "./SeriesLatestMark2029.jsx";
import { NUMBER_PAGE_BASE } from "../../lib/research/numberPageAddress.js";

const clean = (value) => stripHtml(value == null ? "" : String(value)).trim();


function postHref(postOrPath) {
  if (typeof postOrPath === "string" && /^\/(?!\/)/.test(postOrPath)) return postOrPath;
  return publicPostHref(postOrPath) || "/2029/posts";
}

function titleNumber(title, tags) {
  const digits = clean(title).replace(/,/g, "");
  for (const tag of Array.isArray(tags) ? tags : []) {
    if (/^\d{2,5}$/.test(String(tag)) && new RegExp(`(^|\\D)${tag}(\\D|$)`).test(digits)) return Number(tag);
  }
  return null;
}

function useHomeCompositionData({ includeWorld = true, primaryReader = null, heroAdmitted, notableAdmitted } = {}) {
  const [state, setState] = useState({ loading: true, posts: [], postsError: false, notable: [], notableLoading: includeWorld, notableError: null });
  useEffect(() => {
    if (!heroAdmitted) return undefined;
    let live = true;
    const controller = new AbortController();
    const update = (patch) => { if (live) setState((current) => ({ ...current, ...patch })); };
    Promise.resolve().then(() => primaryReader ? primaryReader() : getHomeLaunchPostCards({ limit: 4, signal: controller.signal })).then((posts) => {
      if (!live) return;
      const cards = Array.isArray(posts) ? posts : [];
      // One admitted public read supplies the cards and their exact source
      // metadata. The hero need not re-read the same leading post afterwards.
      update({ loading: false, postsError: false, posts: cards.map((post) => ({
        ...post,
        number: titleNumber(post.title, post.sourcePost?.tags),
        update: realUpdate(post.sourcePost),
        categories: post.sourcePost?.categories || post.categories || [],
      })) });
    }).catch(() => update({ loading: false, posts: [], postsError: true }));
    return () => { live = false; controller.abort(); };
  }, [primaryReader, heroAdmitted]);
  useEffect(() => {
    if (!includeWorld || !notableAdmitted) return undefined;
    let live = true;
    setState(current => ({ ...current, notableLoading: true, notableError: null }));
    // Start the existing secondary read after mount; downloading its other
    // Explorer readers is not a prerequisite for painting ready primary Posts.
    import("../../lib/research/explorerFacets.js")
      .then(({ fetchExplorerFacetPage }) => live ? fetchExplorerFacetPage("topic", { limit: 4 }) : null)
      .then(result => { if (live) setState(current => ({ ...current, notable: result?.cards || [], notableLoading: false })); })
      .catch(() => { if (live) setState(current => ({ ...current, notableLoading: false, notableError: "לא ניתן לטעון כרגע את ההתכנסויות. אפשר להמשיך לעולם." })); });
    return () => { live = false; };
  }, [includeWorld, notableAdmitted]);
  return state;
}

function useHomeDeferredData({ includeWorld, videosAdmitted }) {
  const [state, setState] = useState({ videos: [], videosLoading: true, dimensionPost: null });
  useEffect(() => {
    if (!includeWorld || !videosAdmitted) return undefined;
    let live = true;
    readHomeVideos2029().then(videos => {
      if (live) setState(current => ({ ...current, videos: videos || [], videosLoading: false }));
    }).catch(() => { if (live) setState(current => ({ ...current, videosLoading: false })); });
    return () => { live = false; };
  }, [includeWorld, videosAdmitted]);
  return state;
}

// Bounded copies for non-LCP Home media. Originals remain canonical in Storage and Posts.
const HOME_MEDIA_SLOTS_2029 = {
  compact: { widths: [96, 160], sizes: "64px", quality: 58 },
  lead: { widths: [320, 480], sizes: "(max-width: 760px) calc(100vw - 32px), 360px", quality: 66 },
  series: { widths: [240, 480], sizes: "(max-width: 760px) calc(100vw - 48px), 360px", quality: 62 },
  tile: { widths: [160, 320], sizes: "150px", quality: 62 },
  poster: { widths: [240, 480], sizes: "(max-width: 760px) 150px, 180px", quality: 64 },
};
const homeMediaProps2029 = (url, slot = "compact") => {
  const { widths, sizes, quality } = HOME_MEDIA_SLOTS_2029[slot] || HOME_MEDIA_SLOTS_2029.compact;
  const src = thumb(url, widths[0], quality);
  return !src || src === url ? { src: url || null, srcSet: null, sizes: null }
    : { src, srcSet: widths.map(width => `${thumb(url, width, quality)} ${width}w`).join(", "), sizes };
};
function Media({ src, fallback, className = "", slot = "compact" }) {
  const [failed, setFailed] = useState(false);
  const media = homeMediaProps2029(src, slot);
  useEffect(() => { setFailed(false); }, [src]);
  return src && !failed
    ? <img className={`h29-media ${className}`} {...media} data-home-media={slot} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    : <div className={`h29-media is-empty ${className}`}><span>{fallback}</span></div>;
}

function homeUpdateMedia(model) {
  const image = homeMediaProps2029(model.thumb, "compact");
  // Image law (ZURIEL 2.12.2026): a 44px thumbnail that fails to load is removed; it never falls back to the original image.
  return <img className="h29-live-thumb" {...image} width="44" height="44" alt="" loading="lazy" decoding="async"
    onError={event => { event.currentTarget.hidden = true; }} />;
}

// The large lead of "עדכונים אחרונים" (the newest update); the first thing under the opening, so it loads eagerly at high priority in a reserved box.
const GEM_CONTROLS = { Expression: GemExpression2029, Value: GemValue2029 };
function homeLeadMedia(model, first = true) {
  const image = homeMediaProps2029(model.thumb, "lead");
  return image.src ? <img className="h29-lead-img" {...image} alt="" width="480" height="270" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} decoding="async"
    onError={event => { event.currentTarget.hidden = true; }} /> : null;
}

function Reveal({ id, children, admissionRef }) {
  const [ref, reveal] = useReveal(`home:${id}`);
  return <div ref={element => { ref.current = element; if (admissionRef) admissionRef.current = element; }} data-reveal={reveal} className="k29-reveal k29-rv-self">{children}</div>;
}

function Section({ title, link, label, children, className = "", admissionRef }) {
  const [ref, reveal] = useReveal(`home:${label || title}`);
  return <section ref={element => { ref.current = element; if (admissionRef) admissionRef.current = element; }} data-reveal={reveal} className={`h29-sec k29-reveal ${className}`} aria-label={label || title}>
    {title ? <div className="h29-sec-h"><h2>{title}</h2>{link}</div> : null}
    {children}
  </section>;
}

function PublicationTime({ at }) {
  const label = recordTimeLabel(at, "relative");
  return label ? <time dateTime={at}>{label}</time> : null;
}

// An "updated" line appears only when the saved edit is at least a day after
// publication, so the first-hours finishing edits do not read as updates.
const UPDATE_MIN_GAP_MS = 24 * 60 * 60 * 1000;
function UpdatedTime({ published, updated }) {
  const p = published && new Date(published);
  const u = updated && new Date(updated);
  if (!p || !u || !Number.isFinite(p.getTime()) || !Number.isFinite(u.getTime())) return null;
  if (u.getTime() - p.getTime() < UPDATE_MIN_GAP_MS) return null;
  return <time className="h29-updated" dateTime={u.toISOString()}>עודכן · {recordTimeLabel(updated, "relative")}</time>;
}

function AdminLatestUpdates() {
  const [state, setState] = useState({ rows: [], loading: true, failed: false });
  useEffect(() => {
    const controller = new AbortController();
    getLatestPostCards({ limit: 4, includeMetadata: true, throwOnError: true, signal: controller.signal })
      .then(rows => { if (!controller.signal.aborted) setState({ rows, loading: false, failed: false }); })
      .catch(() => { if (!controller.signal.aborted) setState({ rows: [], loading: false, failed: true }); });
    return () => controller.abort();
  }, []);
  return <div className="h29-admin-updates" aria-busy={state.loading}>
    {state.rows.map(post => <Link key={post.id} to={postHref(post)}>{clean(post.title)} <PublicationTime at={post.sourcePost?.date} /></Link>)}
    {state.failed ? <p role="alert">העדכונים אינם זמינים כרגע.</p> : null}
  </div>;
}

// Latest published item of a series (shared by every series card).
function SeriesLatestItem({ item, series }) {
  return <Link className="h29-series-item h29-card-open" to={item.href}>
    <Media src={item.imageUrl} fallback="✦" slot="series" /><span><strong>{item.title}</strong><small>{item.author || series.writerLabel || series.publisherLabel || "פוסט"}</small><PublicationTime at={item.publishedAt} /><UpdatedTime published={item.publishedAt} updated={item.updatedAt} /></span>
  </Link>;
}


// The primary series region (מפת המציאות): a branded, compact royal region for our own content. Hierarchy: logo and identity,
// the title, the leading sample (kept first, never part of the list), then the flagship products. It is never empty: without a
// member and without an approved sample it renders nothing; the series page link and the products list appear only once the
// series has a member, so they never lead to an empty page. The list is the series' exact-tag membership, newest first by the
// Post's publication date; nothing is admitted by title, author or category.
// The living layout shows the first three videos right after the reality map; the strip below keeps the rest (a video never appears twice, none is dropped).
const HOME_LIVING_VIDEOS = 3;
const HOME_MAP_LATEST = 3, HOME_MAP_FRESH_MS = 72 * 60 * 60 * 1000;
const isFreshMapItem = item => { const at = Date.parse(item?.publishedAt); return Number.isFinite(at) && Date.now() - at >= 0 && Date.now() - at < HOME_MAP_FRESH_MS; };
function PrimarySeriesCard({ series, spec, teaser, families = [], extra = [], windowSlot = null }) {
  const items = Array.isArray(series?.items) ? series.items : [];
  if (!teaser && !items.length && !windowSlot) return null;
  const seriesHref = `/2029/posts?series=${encodeURIComponent(spec.key)}`;
  const open = items.length > 0;
  const total = Number.isFinite(Number(series?.total)) ? Number(series.total) : items.length;
  // "הכי חדש במפה" (ZURIEL 2.12.2026): the three newest members, newest first. The family rows below are built from the REST (the family reads add each family's
  // own newest even when it is older than the window), so a Post never appears twice in the card.
  const latest = items.slice(0, HOME_MAP_LATEST);
  const latestIds = new Set(latest.map(item => item.sourceRef || item.id));
  const pool = [];
  for (const item of [...items, ...(Array.isArray(extra) ? extra : [])]) {
    const key = item.sourceRef || item.id;
    if (!latestIds.has(key) && !pool.some(other => (other.sourceRef || other.id) === key)) pool.push(item);
  }
  const famAll = seriesFamilyRows2029(pool, families);
  // The sample IS an example of its source Post. When that Post is a member shown by a family row (today: שבילי שפה, post 5018), the sample
  // sits attached under that Post, that row comes first, and nothing is left empty beside it. Otherwise the sample stays on its own as before.
  const leadIndex = teaser ? famAll.rows.findIndex(row => row.item && row.item.sourceRef === teaser.sourceRef) : -1;
  const attached = leadIndex >= 0;
  const famView = attached ? { ...famAll, rows: [famAll.rows[leadIndex], ...famAll.rows.filter((_, index) => index !== leadIndex)] } : famAll;
  // The sample is a card that opens its source Post (the Link stretches over the card) and, since ZURIEL 7.12.2026, its expression and its total are the one shared
  // controls above that link (a control is never nested inside a link). The sample is the Post's own English quote: no method is passed (it is not in the registry).
  const sampleExpression = String(teaser?.highlight || "").split("=")[0].trim();
  const sample = teaser ? <div className="h29-series-teaser h29-card-open" data-home-series-teaser={teaser.sourceRef}>
      <Link className="h29-teaser-kicker h29-teaser-cover" to={teaser.href} aria-label={`${teaser.text}. מתוך הפוסט: ${teaser.sourceTitle}`}>{attached ? `דוגמה מ${famView.rows[0].label}` : "דוגמית מהסדרה"}{teaser.step ? ` · ${teaser.step}` : ""}</Link>
      <span className="h29-teaser-tiles" dir="ltr">
        {teaser.tiles.map((tile, index) => <i key={index} style={{ "--i": index }} aria-hidden="true">{tile.letter}<small>{tile.value}</small></i>)}
        <b className="h29-teaser-total">= <GemValue2029 value={teaser.total} phrase={sampleExpression} /></b>
      </span>
      <strong className="h29-teaser-line"><bdi dir="ltr"><GemExpression2029 phrase={sampleExpression} value={teaser.total} /> = <GemValue2029 value={teaser.total} phrase={sampleExpression} /></bdi></strong>
      <small className="h29-teaser-source" aria-hidden="true">מתוך הפוסט: {teaser.sourceTitle}{teaser.methodNote ? ` · ${teaser.methodNote}` : ""}</small>
    </div> : null;
  return <article className={`h29-series-card is-primary h29-rm${open ? " has-list" : ""}${attached ? " is-attached" : ""}`} data-home-series={spec.key} data-home-series-primary="true">
    <header className="h29-rm-id" data-home-rm-identity="true">
      <img className="h29-rm-logo" src={BRAND_LOCKUP_NAV_2029.src} width={BRAND_LOCKUP_NAV_2029.width} height={BRAND_LOCKUP_NAV_2029.height} alt="" decoding="async" draggable="false" />
      <span className="h29-rm-brand"><b>כי לה׳ המלוכה</b><small>סוד 1820 · התוכן המקורי שלנו</small></span>
    </header>
    <div className="h29-series-head">
      {open ? <Link className="h29-series-name h29-rm-title" to={seriesHref}>{spec.label}</Link> : <h3 className="h29-series-name h29-rm-title">{spec.label}</h3>}
      <SeriesBell2029 seriesKey={spec.key} label={spec.label} />
    </div>
    {!attached ? (sample || windowSlot) : null}
    {open || families.length ? <section className="h29-rm-products h29-rm-fams" aria-label="הפוסטים במפה" data-home-rm-products="true">
      {latest.length ? <><h4>הכי חדש במפה</h4>
        <ul className="h29-rm-latest r29" aria-label="הכי חדש במפה" data-home-rm-latest="true">
          {latest.map(item => <li key={item.sourceRef || item.id}><Link to={item.href} data-home-rm-item={item.id}>
            <Media src={item.imageUrl} fallback="✦" className="h29-rm-thumb" slot="compact" />
            <span><strong>{item.title}</strong><small>{item.contextTitle ? `בפוסט: ${item.contextTitle}` : item.author || "פוסט"} · <PublicationTime at={item.publishedAt} /></small></span>
            {isFreshMapItem(item) ? <b className="r29-badge is-new">חדש</b> : null}
          </Link></li>)}
        </ul></> : null}
      <h4>מהמפה{open ? <small>{total}</small> : null}</h4>
      <div className="h29-fam-rows">
        {famView.rows.map((row, rowIndex) => <div className={`h29-fam-row${row.item ? "" : " is-bare"}${attached && rowIndex === 0 ? " is-lead" : ""}`} key={row.key} data-home-family={row.key}>
          {row.item
            ? <Link className="h29-fam-post" to={row.item.href} data-home-rm-item={row.item.id}>
              <Media src={row.item.imageUrl} fallback="✦" className="h29-rm-thumb" slot="compact" />
              <span><b className="h29-fam-k">{row.label}</b><strong>{row.item.title}</strong><small>פוסט {row.item.id} · <PublicationTime at={row.item.publishedAt} /></small></span>
            </Link>
            : <span className="h29-fam-post is-empty"><b className="h29-fam-k">{row.label}</b>{row.note ? <small>{row.note}</small> : null}</span>}
          {attached && rowIndex === 0 ? sample : null}
          <Link className="h29-fam-all" to={row.href} aria-label={`כל הפוסטים ב${row.label}`}>{row.label} ←</Link>
        </div>)}
      </div>
      {famView.rest.length ? <ul className="h29-rm-rest" aria-label="עוד פוסטים במפה">
        {famView.rest.slice(0, 3).map(item => <li key={item.sourceRef || item.id}><Link to={item.href} data-home-rm-item={item.id}><strong>{item.title}</strong><PublicationTime at={item.publishedAt} /></Link></li>)}
      </ul> : null}
      {famView.soon.map(family => <span key={family.key} className="soon h29-fam-soon" data-home-family={family.key}>{family.label}{family.note ? ` · ${family.note}` : ""}</span>)}
      {open ? <Link className="h29-series-more" to={seriesHref}>לכל הפוסטים בסדרה ←</Link> : null}
    </section> : null}
  </article>;
}

// One read of the series catalog serves both Home areas (the flagship region and the other series) AND the shared feed's details
// (the reader shares one read; each series shows its own explicit count inside the 90-day window: `homeDisplay` in the series identity).
const HOME_SERIES_REFRESH_MS = 5 * 60 * 1000;
// `short`: the short Home shows one thing of the series, the reality map under the updates, so it makes only that one read.
function useHomeSeries(ready = true, short = false) {
  const [state, setState] = useState({ series: [], familyItems: [], loading: true, failed: false });
  const lastRead = useRef(0);
  const read = useCallback(signal => {
    const primary = CONTENT_SERIES_2029.find(spec => spec.priorityLane === "primary");
    if (short) return fetchContentSeriesFamilyMembers2029(primary.key, { category: MAP_CATEGORY, perFamily: 8, signal }).then(mapDocuments => {
      if (signal.aborted) return;
      lastRead.current = Date.now();
      // A later read that brought nothing leaves what stands.
      setState(was => ({ ...was, mapDocuments: mapDocuments.length ? mapDocuments : was.mapDocuments || [], loading: false }));
    });
    return Promise.all([
      fetchContentSeriesCatalog2029({ homeOnly: true, homeDisplay: true, signal }),
      primary ? fetchContentSeriesFamilyMembers2029(primary.key, { signal }).catch(() => []) : Promise.resolve([]),
      // Posts with a registered, proven update (a discovery added to an older Post) may be newer in their own activity than the six publications read above.
      primary ? fetchContentSeriesRegisteredMembers2029(primary.key, { signal }).catch(() => []) : Promise.resolve([]),
    ]).then(([result, familyItems, registeredItems]) => {
      if (signal.aborted) return;
      lastRead.current = Date.now();
      const extra = [...familyItems, ...registeredItems];
      const series = result.series.map(item => item.priorityLane === "primary" ? { ...item, items: mapItemsByActivity(item.items, extra) } : item);
      setState({ series, familyItems: extra, loading: false, failed: false });
    });
  }, [short]);
  useEffect(() => {
    if (!ready) return undefined;
    const controller = new AbortController();
    read(controller.signal).catch(() => { if (!controller.signal.aborted) setState(previous => ({ series: previous.series, familyItems: previous.familyItems, loading: false, failed: previous.series.length === 0 })); });
    // ZURIEL 2.12.2026: the map follows new Posts without a manual refresh: coming back to a tab that has been away for five minutes reads it again
    // (the catalog's own one-minute cache decides whether that is a request); the old content stays until the new one arrives.
    const onVisible = () => {
      if (typeof document === "undefined" || document.visibilityState !== "visible" || Date.now() - lastRead.current < HOME_SERIES_REFRESH_MS) return;
      read(controller.signal).catch(() => {});
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
    return () => { controller.abort(); if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible); };
  }, [read, ready]);
  return state;
}

// The primary series comes first (the owner's list order) in its own area right after the live updates.
// ZURIEL 2.12.2026: the map card no longer carries the "BERESHIT = 86" sample; the videos uploaded to the system roll in its place (HomeRollingWindow2029). The sample's code and its approval
// stay in the series identity; flipping this constant brings it back.
const HOME_MAP_SAMPLE = false;
// The window of the reality map card: the videos uploaded to the system (ZURIEL 2.12.2026). A video whose Post "עדכונים אחרונים" already shows is not rolled again.
function HomeVideoWindow({ admitted, exclude = [] }) {
  const [state, setState] = useState({ rows: [], loading: true });
  useEffect(() => {
    if (!admitted) return undefined;
    let live = true;
    readHomeVideos2029().then(rows => { if (live) setState({ rows, loading: false }); });
    return () => { live = false; };
  }, [admitted]);
  const shown = useMemo(() => new Set((Array.isArray(exclude) ? exclude : []).map(model => postAddressSlug(model?.href)).filter(Boolean).map(String)), [exclude]);
  const items = useMemo(() => homeVideoModels2029(state.rows, postHref).filter(video => !(video.slug && shown.has(String(postAddressSlug(video.href))))).slice(0, HOME_VIDEO_WINDOW), [state.rows, shown]);
  if (!state.loading && !items.length) return null;
  return <Suspense fallback={null}><HomeRollingWindow2029 items={items} loading={state.loading} label="הסרטים שלנו" family={{ href: HOME_VIDEOS_HREF }} linkLabel="לכל הסרטים" itemLabel="סרט" /></Suspense>;
}
function HomeFlagshipRegion({ state, worldOpen, exclude = [], admitted = true }) {
  const primarySpec = CONTENT_SERIES_2029.find(spec => spec.priorityLane === "primary") || null;
  const primarySeries = state.series.find(series => series.priorityLane === "primary") || null;
  if (!primarySpec) return null;
  return <section className="h29-sec h29-flagship-section" aria-label="מפת המציאות" data-home-flagship="true">
    <div className="h29-series-grid" aria-busy={state.loading} data-home-public-series="true">
      <PrimarySeriesCard series={primarySeries} spec={primarySpec} teaser={HOME_MAP_SAMPLE ? seriesHomeTeaser2029(primarySpec) : null} families={seriesHomeFamilies2029(primarySpec)} extra={state.familyItems}
        windowSlot={HOME_MAP_SAMPLE ? null : <HomeVideoWindow admitted={admitted} exclude={exclude} />} />
      {worldOpen && import.meta.env.VITE_MAP_READING_RELEASE === "true" ? <Link className="h29-series-more" to="/world?view=reality-map">לציר מפת המציאות ←</Link> : null}
    </div>
  </section>;
}

// The other series keep their existing order and cards, after the flagship region, the ELS entry and the latest ciphers.
function HomeOtherSeries({ state }) {
  const others = state.series.filter(series => series.priorityLane !== "primary");
  const hasPrimary = CONTENT_SERIES_2029.some(spec => spec.priorityLane === "primary");
  return <Section title="מהסדרות והכותבים" className="h29-series-section" link={<Link to="/2029/posts">לכל הסדרות ←</Link>}>
    <div className="h29-series-grid" aria-busy={state.loading} data-home-other-series="true">
      {state.loading ? Array.from({ length: CONTENT_SERIES_2029.length - (hasPrimary ? 1 : 0) }, (_, i) => <div className="h29-series-card h29-skel" key={i} aria-hidden="true" />) : null}
      {others.map(series => {
        const item = series.items[0];
        const more = series.items.slice(1);
        return <article className="h29-series-card" data-home-series={series.key} key={series.key}>
          <div className="h29-series-head"><Link className="h29-series-name" to={`/2029/posts?series=${encodeURIComponent(series.key)}`}>{series.label}</Link><SeriesBell2029 seriesKey={series.key} label={series.label} /></div>
          {item ? <SeriesLatestItem item={item} series={series} /> : <p className="h29-empty" role={series.readState === "failed" ? "alert" : "status"}>{series.readState === "failed" ? "לא ניתן לקרוא כרגע את הסדרה." : series.hasApprovedSources && !series.sourcesRequested ? "אפשר לבדוק מקורות נוספים בעמוד הסדרה." : "אין כרגע פרסום זמין בסדרה."}</p>}
          {more.length ? <ul className="h29-series-more-list" data-home-series-more={series.key}>{more.map(next => <li key={next.sourceRef || next.id}><Link to={next.href}><strong>{next.title}</strong><PublicationTime at={next.publishedAt} /></Link></li>)}</ul> : null}
        </article>;
      })}
      {state.failed ? <p role="alert">הסדרות אינן זמינות כרגע. <Link to="/2029/posts">אפשר לפתוח את רשימת הפוסטים.</Link></p> : null}
    </div>
  </Section>;
}

// ZURIEL 25.11.2026 (D1–D11, approved on a branch): the Home's "עדכונים אחרונים" is built from the SAME rows and models as "עכשיו" (one reader, one sort,
// no pin and no priority by type): the site's own updates in time order, and the latest item of every public source. The same rows feed the desktop's two
// columns and the phone's one chronological list. The reality-map series is no longer taken out of it; it keeps its dedicated flagship area.
// The week before, read AFTER the Home has painted and the browser is idle (ZURIEL 25.11.2026: a weekly trend with percentages on the Home line).
// A separate lazy read (two head counts), so the Home's own read budget is unchanged; if it fails or never arrives, the line shows the week without a trend.
function useHomeWeekBefore(pulse) {
  const [before, setBefore] = useState(null);
  const ready = Boolean(pulse?.corpusTotal);
  useEffect(() => {
    if (!ready) return undefined;
    let live = true; const controller = new AbortController();
    const run = () => import("../../lib/research/homeWeekBefore2029.js").then(module => module.fetchHomeWeekBefore2029({ signal: controller.signal })).then(value => { if (live) setBefore(value); }, () => {});
    const idle = typeof requestIdleCallback === "function";
    const id = idle ? requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 2500);
    return () => { live = false; controller.abort(); if (idle) cancelIdleCallback(id); else clearTimeout(id); };
  }, [ready]);
  return before;
}

function TrendMark({ trend }) {
  if (!trend) return null;
  return <b className={`h29-trend is-${trend.dir}`} title="השבוע מול השבוע שלפניו">{trendText(trend)}</b>;
}

// «כמה יש ומה נוסף השבוע»: the corpus, what became public this week with its trend, and the approved contributions with their trend. No count of people
// (ZURIEL 25.11.2026: "רק את מספר התרומות").
function HomeWeekLine({ pulse, before }) {
  const added = weeklyTrend(pulse.corpusAdded7d, before?.corpusAddedPrev7d);
  const brought = weeklyTrend(pulse.contributions7d, before?.contributionsPrev7d);
  const n = value => Number(value).toLocaleString("he-IL");
  return <span className="h29-quiet-line" data-home-week="true">
    <span>{n(pulse.corpusTotal)} ביטויים במאגר</span>
    {pulse.corpusAdded7d > 0 ? <span>{n(pulse.corpusAdded7d)} חדשים השבוע <TrendMark trend={added} /></span> : null}
    {pulse.contributions7d > 0 ? <span>{n(pulse.contributions7d)} תרומות השבוע <TrendMark trend={brought} /></span> : null}
  </span>;
}

// ZURIEL 2.12.2026: the opening carries the name, one gematria line (lib/research/homeGematriaLine2029.js) and the search (no tagline line); the search offers where to look (posts, a number or phrase, the calculator).
function HomeOpening({ onNavigate }) {
  return <section className="h29-royal-opening r29 r29-hall" data-home-royal-opening>
    <span className="r29-medal" aria-hidden="true"><NavigationIcon2029 name="kingdom" size={23} /></span>
    <div><h1>{HOME_FIRST_WORDS.heading}</h1>
      <div className="h29-royal-cta" data-home-gates="start-language"><Link className="r29-btn is-primary" to="/start">כאן מתחילים</Link><Link className="r29-btn is-primary" to="/chibur-bein-hasafot-mafteach-lagan">שבילי שפה</Link><Link className="r29-btn is-quiet" to={HOME_FIRST_WORDS.series.href}>{HOME_FIRST_WORDS.series.label}</Link></div></div>
    <HomeGematriaLine2029 />
    <HomeSearch2029 onNavigate={onNavigate} />
  </section>;
}

// Entrances (ZURIEL, 6.11.2026): the Beit Midrash (the methods, explained) and a promo for the life journey. The "site under construction"
// note with its way to sign up for updates moved to the top of the Home (HomeBuildingNote, 17.11.2026). A gate that is closed shows its true state (HOME-05), never a dead link.
function scrollToNewsletter() {
  const target = document.getElementById("home-newsletter");
  if (!target) return;
  const calm = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  target.querySelector("button, input, a")?.focus?.({ preventScroll: true });
}
function HomeEntryBand({ journeyLocked, midrashOpen }) {
  return <section className="h29-entry-band" aria-label="כניסות והרשמה לעדכונים" data-home-entry-band="true">
    {midrashOpen
      ? <Link className="h29-entry k29-rv" to="/beit-midrash" data-home-entry="beit-midrash"><span className="h29-entry-k">בית המדרש</span><strong>איך מחשבים ואיך מגלים</strong><small>השיטות מוסברות, שיטה אחר שיטה</small></Link>
      : <div className="h29-entry k29-rv is-locked" aria-disabled="true" data-home-entry="beit-midrash"><span className="h29-entry-k">בית המדרש · בבנייה</span><strong>איך מחשבים ואיך מגלים</strong><small>ייפתח בהמשך</small></div>}
    {/* ZURIEL 18.11.2026: Life Journey appears once on Home; while it is locked only the "כלים וכניסות" tile names it. */}
    {journeyLocked
      ? null
      : <Link className="h29-entry k29-rv" to="/2029/journey" data-home-entry="life-journey"><span className="h29-entry-k">מסע החיים · פרומו</span><strong>מסע קצר עם השם והתאריך שלכם</strong><small>פותחים את המסע</small></Link>}
  </section>;
}

// "פוסטים אחרונים": the newest public Posts that are in no series and not in the "עכשיו" pool (exact complement, shared
// predicates), after the series and the lead. A secondary, compact area: it forces no series membership, is read only once
// it approaches, never repeats an item already shown by another Home source, and renders nothing (no empty area, no error)
// when there is nothing to show.
function HomeStandalonePosts({ exclude, admitted, admissionRef }) {
  const [state, setState] = useState({ posts: [], loading: true });
  useEffect(() => {
    if (!admitted) return undefined;
    const controller = new AbortController();
    getHomeStandalonePostCards({ limit: HOME_STANDALONE_LIMIT + 8, signal: controller.signal })
      .then(posts => { if (!controller.signal.aborted) setState({ posts, loading: false }); })
      .catch(() => { if (!controller.signal.aborted) setState({ posts: [], loading: false }); });
    return () => controller.abort();
  }, [admitted]);
  const shown = useMemo(() => state.posts.filter(post => !exclude.has(String(post.slug)) && !exclude.has(String(post.id))).slice(0, HOME_STANDALONE_LIMIT), [state.posts, exclude]);
  const pending = !admitted || state.loading;
  if (!pending && !shown.length) return null;
  return <Section title="פוסטים אחרונים" className="h29-recent-section" admissionRef={admissionRef} link={<Link to="/2029/posts">לכל הפוסטים ←</Link>}>
    <ul className="h29-recent-list" aria-busy={pending} data-home-standalone="true">
      {pending ? Array.from({ length: HOME_STANDALONE_LIMIT }, (_, i) => <li className="h29-recent-item h29-skel" key={i} aria-hidden="true" />)
        : shown.map(post => <li className="h29-recent-item" data-home-standalone-post={post.slug} key={post.id}>
          <Link to={postHref(post.sourcePost)}>
            <Media src={post.poster} fallback="✦" className="h29-recent-thumb" slot="compact" />
            <span><strong>{clean(post.title)}</strong><PublicationTime at={post.publishedAt} /></span>
          </Link>
        </li>)}
    </ul>
  </Section>;
}

function AvailabilityItem({ label, href, flag }) {
  const feature = useFeatureState(flag, { requireFlag: true });
  const open = !feature.loading && feature.publicState === "open";
  // ZURIEL 18.11.2026: a closed area is named, not linked (a link led to the closed page).
  return <li>{open ? <Link to={href}>{label}</Link> : <span className="h29-availability-name">{label}</span>}<span>{feature.loading ? "בודק זמינות" : open ? "פתוח לציבור" : "סגור לציבור · בבנייה"}</span></li>;
}

function HomeAvailabilityMap() {
  return <section className="h29-launch-card h29-availability" aria-label="מפת פתיחת חלקי האתר" data-home-availability-map="true">
    {PUBLIC_READING_RELEASE ? <h2>מדורי האתר</h2> : <>
      <h2>האתר ממשיך להיבנות</h2><p>החלקים נפתחים בהדרגה. אפשר לראות כאן מה זמין עכשיו.</p>
    </>}
    <ul><li><Link to="/2029/posts">פוסטים</Link><span>פתוח לציבור</span></li>
      <li><Link to="/gematria">מחשבון גימטריה מקצועי</Link><span>פתוח לציבור</span></li>
      <li><Link to="/community/calculator">מחשבון הקהילה לשמות</Link><span>פתוח לציבור</span></li>
      <li><Link to="/codes">ספריית הצפנים</Link><span>פתוח לציבור</span></li>
      <AvailabilityItem label="העולם והגלריות" href="/world" flag="lock_world" />
      <AvailabilityItem label="מספרים וביטויים" href={`${NUMBER_PAGE_BASE}/1820`} flag="lock_number" />
      <AvailabilityItem label="הצופן התנ״כי" href="/code" flag="lock_els" />
      <AvailabilityItem label="מסע החיים" href="/2029/journey" flag="lock_life_journey" />
      <AvailabilityItem label="רזיאל" href="/2029/raziel" flag="lock_raziel_site" />
      {PUBLIC_READING_RELEASE ? <>
        <li><Link to="/findings">ממצאים שפורסמו</Link><span>פתוח לציבור</span></li>
        <li><span className="h29-availability-name">היכל המחקר</span><span>סביבת העבודה טרם נבנתה</span></li>
      </> : <AvailabilityItem label="ההיכל" href="/heichal" flag="lock_heichal" />}
    </ul><Link className="h29-btn" to="/map">מפת האתר המלאה ←</Link>
  </section>;
}

export default function HomeComposition2029({
  projection, loading, nowHero, story, elsEntry, arrivals, calculator, entry, continuity, primaryReader = null,
  selectedSlug, onSelectPost, onOpenWorkspace, journeyLocked = false, corePublic = false, worldOpen = false,
  onWorldApproach, onSummaryApproach, onOpenNow = null,
  onNavigate, activity = null, targetImageId = null, living = false,
}) {
  const feed = useContext(SystemFeedContext2029);
  // Start observers only once their actual sections are mounted. A ref
  // inside the lazy body may still be empty while its fallback is visible.
  const [openingReady, setOpeningReady] = useState(false);
  const gateHome = living && import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW === 'true' && document.documentElement.dataset.home337 === 'short';
  const showSections = !living || openingReady || Boolean(typeof window !== "undefined" && window.location.hash);
  const topReady = Boolean(showSections && feed && !feed.loading && !feed.detailsPending);
  const [heroRef, heroAdmitted] = useApproach2029(topReady);
  const [notableRef, notableAdmitted] = useApproach2029(topReady && !corePublic && worldOpen);
  const [elsRef, elsAdmitted] = useApproach2029(topReady);
  const [cipherShelfRef, cipherShelfAdmitted] = useApproach2029(topReady);
  // The living layout's world section lives inside its own lazy chunk, so it reports its approach here (the default Home attaches `notableRef` to its own section).
  const [livingWorldNear, setLivingWorldNear] = useState(false);
  const primary = useHomeCompositionData({ includeWorld: !corePublic && worldOpen, primaryReader, heroAdmitted, notableAdmitted: notableAdmitted || livingWorldNear });
  const [discoveryRef, discoveryAdmitted] = useApproach2029(topReady);
  const [streamVideoRef, streamVideoAdmitted] = useApproach2029(topReady);
  const [orGeulaRef, orGeulaAdmitted] = useApproach2029(topReady);
  const [externalRef, externalAdmitted] = useApproach2029(topReady);
  const [siboniRef, siboniAdmitted] = useApproach2029(topReady);
  const [treasuryRef, treasuryAdmitted] = useApproach2029(topReady);
  const [videosRef, videosAdmitted] = useApproach2029(topReady && !corePublic);
  const [summaryRef, summaryAdmitted] = useApproach2029(topReady);
  const [standaloneRef, standaloneAdmitted] = useApproach2029(topReady);
  const [d5Ref, d5Admitted] = useApproach2029(topReady && !corePublic);
  const [worldRef, worldAdmitted] = useApproach2029(topReady && worldOpen);
  const [storyRef, storyAdmitted] = useApproach2029(topReady && !corePublic && worldOpen, { rootMargin: "0px" });
  // The living layout owns an always-present video slot, even before
  // the catalog arrives. Do not turn feed readiness into scroll intent.
  const [livingVideosNear, setLivingVideosNear] = useState(false);
  const [livingFeaturedNear, setLivingFeaturedNear] = useState(false);
  const deferred = useHomeDeferredData({ includeWorld: !corePublic, videosAdmitted: living ? topReady && livingVideosNear : videosAdmitted || topReady });
  const { user, isAdmin } = useAuth();
  const adminViewer = isAdmin === true && Boolean(user?.id);
  useEffect(() => { if (summaryAdmitted) onSummaryApproach?.(true); }, [summaryAdmitted, onSummaryApproach]);
  const data = { ...primary, ...deferred };
  // Items already shown elsewhere in the Home post lists are excluded from the standalone list.
  // Do not compete with the lazy opening for bandwidth. The series supplies
  // the lead, so begin as soon as its host mounts, without waiting for idle.
  const seriesState = useHomeSeries(!living || openingReady, gateHome);
  const featured = useHomeFeaturedPost(living ? topReady && livingFeaturedNear : treasuryAdmitted);
  const midrashState = publicReadingPath("/beit-midrash", { isAdmin: adminViewer });
  // Or HaGeula has its own public address: its stories do not wait for the world gate (ZURIEL 2.12.2026).
  const orGeulaState = publicReadingPath("/or-geula", { isAdmin: adminViewer });
  const orGeulaOpen = !(orGeulaState === "closed" || orGeulaState === "missing");
  const midrashOpen = !(midrashState === "closed" || midrashState === "missing");
  const postsOnly = corePublic && !worldOpen;
  const latest = useMemo(() => postLatestModels2029(feed, null, { postsOnly }), [feed, postsOnly]);
  // The living stream keeps the classic list's gallery behaviour: a gallery update points at its in-page arrival (#reality-image-…), where the picture takes focus.
  const frontFeed = useMemo(() => living && feed
    ? { ...feed, ...separate337(postLatestModels2029(feed, null, { postsOnly, galleryInHome: true, living: true }), gateHome), mapDocuments337: seriesState.mapDocuments } : feed, [living, feed, postsOnly, gateHome, seriesState.mapDocuments]);
  const livingOwn = useMemo(() => {
    if (!living) return latest;
    const shown = new Set(homeFrontRows(frontFeed?.homeFront || []).map(model => model.id));
    // A reality-stream picture also stays in its own stream below (ZURIEL 21.12.2026: "גם"), where its link focuses the picture.
    return postLatestModels2029(feed, null, { postsOnly, galleryInHome: true }).filter(model => !shown.has(model.id) || model.item.sourceKind === "gallery_update");
  }, [living, feed, postsOnly, latest, frontFeed]);
  // What the Home's "עדכונים אחרונים" shows right now (its first rows): nothing below repeats it (the cipher window and shelf leave these out).
  const updatesShown = useMemo(() => living ? homeFrontRows(frontFeed?.homeFront || []) : latest.slice(0, HOME_LATEST_FIRST), [living, frontFeed, latest]);
  // The videos beyond the window's six (the window shows the first six in the owner's order, minus the ones "עדכונים אחרונים" already carries): none appears twice, none is dropped.
  const updateSlugs = useMemo(() => new Set(updatesShown.map(model => postAddressSlug(model.item.postHref || model.href)).filter(Boolean).map(String)), [updatesShown]);
  const stripVideos = useMemo(() => [...(living ? (data.videos || []).slice(HOME_LIVING_VIDEOS, HOME_VIDEO_WINDOW) : []), ...(data.videos || []).slice(HOME_VIDEO_WINDOW)].filter(video => !(video.slug && updateSlugs.has(String(postAddressSlug(postHref(video)))))), [data.videos, updateSlugs, living]);
  const primarySpec = useMemo(() => CONTENT_SERIES_2029.find(spec => spec.priorityLane === "primary") || null, []);
  const primarySeries = useMemo(() => seriesState.series.find(series => series.priorityLane === "primary") || null, [seriesState.series]);
  // The living layout reads the SAME shared models as the default Home (no second read): the site's updates, the outside sources, the videos and the map's family rows.
  const livingData = useMemo(() => {
    if (!living) return null;
    const items = Array.isArray(primarySeries?.items) ? primarySeries.items : [];
    const familySpec = primarySpec ? seriesHomeFamilies2029(primarySpec) : [];
    const shownKeys = new Set(items.slice(0, 6).map(item => item.sourceRef || item.id));
    const pool = [...items, ...(Array.isArray(seriesState.familyItems) ? seriesState.familyItems : [])].filter((item, index, all) => !shownKeys.has(item.sourceRef || item.id) && all.findIndex(other => (other.sourceRef || other.id) === (item.sourceRef || item.id)) === index);
    return {
      externalModels: externalIntakeModels2029(feed, { exclude: latest }),
      videoModels: homeVideoModels2029(data.videos, postHref).slice(0, HOME_LIVING_VIDEOS).filter(video => !updateSlugs.has(video.slug)),
      families: seriesFamilyRows2029(pool, familySpec),
    };
  }, [living, feed, latest, data.videos, primarySeries, primarySpec, seriesState.familyItems, updateSlugs]);
  const navigate = useNavigate();
  const openHref = href => { if (!href) return; if (/^\/(?!\/)/.test(href)) { onNavigate?.(href); navigate(href); } else window.location.assign(href); };
  const standaloneExclude = useMemo(() => new Set([
    ...data.posts.map(post => post.slug), ...(data.videos || []).map(video => video.slug),
    ...latest.map(model => postAddressSlug(model.href)),
    featured.post?.slug,
  ].filter(Boolean).map(String)), [data.posts, data.videos, latest, featured.post]);
  useEffect(() => { if (worldOpen && (worldAdmitted || targetImageId)) onWorldApproach?.(true); }, [worldOpen, worldAdmitted, targetImageId, onWorldApproach]);
  const now = projection?.temporalNow || null;
  const people = projection?.worldPreview?.people || [];
  const pulse = projection?.systemPulse || null;
  const weekBefore = useHomeWeekBefore(pulse);
  const lead = data.posts[0] || null;
  const [seen, setSeen] = useState(readSeen);
  const see = (key) => setSeen((current) => (current[key] ? current : markSeen(key, current)));
  // The document's first words wait here too, and with them its drawn opening: neither leaves before the real opening takes its place (package 5, 26.12.2026).
  const reserve = <div className="h29-living-reserve" style={{ minBlockSize: "100svh" }} data-first-words-slot="" />;
  return <div className="h29 h29-launch" data-experience-capability="home-composition" onClickCapture={event => {
    const link = event.target.closest?.("a[href]");
    const href = link?.getAttribute("href");
    if (link && !link.hasAttribute("download") && (!link.target || link.target === "_self") && href?.startsWith("/") && !href.startsWith("//") && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) onNavigate?.(href);
  }}>
    {/* The opening, the live updates and the map card are direct siblings of ONE grid (the release gates read "opening + updates" and "updates + flagship"): the opening spans the row,
        then the updates and the map card stand side by side on a desktop and stack on a phone. */}
    {/* The living stylesheet is lazy too. Reserve the first viewport before either chunk arrives. */}
    {living ? <Suspense fallback={reserve}>
      <SystemFeedContext2029.Provider value={frontFeed}><GemControls2029.Provider value={GEM_CONTROLS}>
      <HomeLiving2029 gateHome={gateHome} category337={frontFeed?.category337} target337={targetImageId} showSections={showSections} onOpeningReady={setOpeningReady} onVideosNear={setLivingVideosNear} onFeaturedNear={setLivingFeaturedNear} primarySeries={primarySeries} primarySpec={primarySpec} families={livingData?.families} videoModels={livingData?.videoModels} videosHref={HOME_VIDEOS_HREF}
        ownModels={livingOwn} externalModels={livingData?.externalModels} systemPulse={pulse} notable={data.notable} notableLoading={data.notableLoading} people={people} onWorldNear={setLivingWorldNear}
        midrashOpen={midrashOpen} journeyLocked={journeyLocked} worldOpen={worldOpen} corePublic={corePublic} orGeulaOpen={orGeulaOpen} onNavigate={onNavigate} onOpenNow={onOpenNow}
        archiveHref={PUBLIC_READING_RELEASE ? "/archive?tab=cascade" : "/2029/posts"} featured={featured} mediaFor={homeMediaProps2029} elsEntry={elsEntry} continuity={continuity} otherSeries={<HomeOtherSeries state={seriesState} />}
        latestUpdates={<HomeLatestFront2029 media={homeUpdateMedia} leadMedia={homeLeadMedia} postsOnly={postsOnly} />}
        buildingNote={<BuildingSignupNote2029 scope="home" onSignup={scrollToNewsletter} />} />
      </GemControls2029.Provider></SystemFeedContext2029.Provider>
    </Suspense> : null}
    {living ? null : <>
    <div className="h29-band" data-home-band="true">
      <HomeOpening onNavigate={onNavigate} />
      <PostLatestUpdates2029 home firstCount={HOME_LATEST_FIRST} postsOnly={postsOnly} media={homeUpdateMedia} onOpenNow={onOpenNow}>
        <BuildingSignupNote2029 scope="home" onSignup={scrollToNewsletter} />
      </PostLatestUpdates2029>
      <HomeFlagshipRegion state={seriesState} worldOpen={worldOpen} exclude={updatesShown} admitted={topReady} />
    </div>
    </>}
    {showSections && !gateHome && <>
    <Section label="כלים וכניסות">
      <div className="h29-portions">
        {living ? null : calculator}
        {[1820, 631, 718].map(n => <Link className="h29-portion r29-card" key={n} to={`${NUMBER_PAGE_BASE}/${n}`}>
          <span className="h29-portion-h"><NavigationIcon2029 name="number" />{n}</span><small>מספרי עוגן</small></Link>)}
        <Link className="h29-portion r29-card" to={PUBLIC_READING_RELEASE ? "/archive" : "/2029/posts"}><span className="h29-portion-h"><NavigationIcon2029 name="books" />ארכיון האתר</span></Link>
        {!corePublic ? <Link className="h29-portion r29-card" to="/community"><span className="h29-portion-h"><NavigationIcon2029 name="community" />קהילה</span></Link> : null}
        {corePublic && worldOpen ? <Link className="h29-portion k29-rv" to="/world" data-home-world="open"><span className="h29-portion-h"><NavigationIcon2029 name="cosmos" />העולם</span><small>מקורות, סיפורים וחיבורים במקום אחד</small></Link> : null}
        {!corePublic && now ? <Link className="h29-portion k29-rv" to={`${NUMBER_PAGE_BASE}/${now.value}`}><span className="h29-portion-h"><NavigationIcon2029 name="number" />מספר העת</span>
          <span className="h29-daynum">{now.value}</span><small>{now.yearLabel}</small></Link> : null}
        {corePublic ? <a className="h29-portion k29-rv" href="/community/chat"><span className="h29-portion-h"><NavigationIcon2029 name="community" />צ׳אט</span><small>לשיחות הקהילה</small></a>
          : <Link className="h29-portion k29-rv" to="/2029/posts" data-home-archive="posts"><span className="h29-portion-h"><NavigationIcon2029 name="books" />ארכיון</span><small>שנים של פוסטים, לפי שנה ונושא</small></Link>}
        {journeyLocked
          ? <div className="h29-portion k29-rv is-locked" aria-disabled="true" data-home-life-journey="locked"><span className="h29-portion-h"><NavigationIcon2029 name="door" />מסע החיים · נעול</span><small>ייפתח לאחר השלמת ההגדרה</small></div>
          : <Link className="h29-portion k29-rv" to="/2029/journey" data-home-life-journey="open"><span className="h29-portion-h"><NavigationIcon2029 name="door" />מסע החיים</span><small>מסע קצר עם השם והתאריך שלכם</small></Link>}
        <button className="h29-portion k29-rv" type="button" onClick={onOpenWorkspace} data-home-user-area="open"><span className="h29-portion-h"><NavigationIcon2029 name="community" />האזור האישי שלי</span><small>חשבון, פרופיל והדברים ששמרתם</small></button>
      </div>
    </Section>
    {/* The same player lives inside the living layout (StreamPlayer in HomeLiving2029), right after its videos; the default layout keeps it here. */}
    {living ? null : <div ref={streamVideoRef} className="h29-stream-slot">
      {streamVideoAdmitted ? <Suspense fallback={null}><HomeStreamVideo2029 /></Suspense> : null}
    </div>}
    {/* Living layout: the royal treasure is the marked-numbers section above; the featured post is rendered by the living layout itself. */}
    {living ? null : <Section title="אוצר המלוכה" admissionRef={treasuryRef} className="r29 r29-hall" link={<Link to={PUBLIC_READING_RELEASE ? "/archive?tab=cascade" : "/2029/posts"}>לאוצרות הארכיון ←</Link>}>
      <HomeFeaturedPost2029 state={featured} mediaFor={homeMediaProps2029} />
      {!corePublic ? <Suspense fallback={null}><HomeTreasureGematria2029 enabled={treasuryAdmitted} /></Suspense> : null}
    </Section>}
    <div ref={siboniRef} className="h29-siboni-slot">
      {siboniAdmitted ? <Suspense fallback={null}><SiboniGate50HomeCard2029 /></Suspense> : null}
    </div>
    {activity}

    {living ? null : elsEntry ? <Section title="הצופן התנ״כי" className="r29 r29-hall h29-els-slot" admissionRef={elsRef}
      link={<Link className="r29-btn is-quiet" to="/codes">ספריית הצפנים ←</Link>}>{elsAdmitted ? elsEntry : null}</Section> : null}

    {HOME_SECTIONS_2029.ciphers && !living ? <div ref={cipherShelfRef} className="h29-cipher-slot">
      {cipherShelfAdmitted ? <Suspense fallback={null}><LatestCipherRowSlot2029 showLogo /></Suspense> : null}
    </div> : null}

    <HomeEntryBand journeyLocked={journeyLocked} midrashOpen={midrashOpen} />

    {living ? null : <HomeOtherSeries state={seriesState} />}

    <div ref={heroRef} className="h29-hero-slot">{lead ? <Suspense fallback={null}><HomeHeroMotion2029 key={lead.slug} lead={lead} href={postHref(lead)} includeWorld={!corePublic && worldOpen} /></Suspense> : <section className={`h29-hero${data.loading ? " is-loading" : ""}`} data-home-primary={data.loading ? "loading" : data.postsError ? "failed" : "empty"} aria-busy={data.loading}><div className="h29-hero-copy"><div className="h29-kicker">עכשיו</div><h2>תיעוד אירועים ורמזי המערכת</h2>{!data.loading ? <p>{data.postsError ? "העדכונים אינם זמינים כרגע. אפשר לנסות שוב או להמשיך לעולם ולמחשבון." : "אין כרגע עדכונים להצגה. אפשר להמשיך לעולם ולמחשבון."}</p> : null}</div></section>}</div>

    <HomeStandalonePosts exclude={standaloneExclude} admitted={standaloneAdmitted} admissionRef={standaloneRef} />

    {/* "מימד חמש" in the middle of the page (ZURIEL 2.12.2026): the series' own scrolling strip of cards (the footer's row, a second surface "home"); it loads on approach, its place is kept,
        and a Post that "עדכונים אחרונים" already shows is not repeated in it. The footer row is not drawn on the Home, so the series appears once. */}
    {!corePublic ? <div ref={d5Ref} className="h29-d5-slot" data-home-dimension-five="true">
      {d5Admitted ? <Suspense fallback={null}><DimensionFiveRow2029 surface="home" exclude={updateSlugs} /></Suspense> : null}
    </div> : null}

    {!corePublic && worldOpen && !living ? <Section admissionRef={notableRef} className="h29-notable-section" title="התכנסויות בולטות" link={<Link to="/world#world-all-convergences">כל ההתכנסויות ←</Link>}>
      <p className="h29-note">מסודרות לפי מד ההתכנסות הקיים. המדדים נפרדים: איכות, חוזק וסימוני זהב ויהלום.</p>
      <div className="h29-notable" aria-busy={data.notableLoading}>
        {data.notableLoading ? <WaitingLine className="h29-note">טוען את ההתכנסויות הבולטות…</WaitingLine>
          : !data.notable.length ? <p className="h29-note" role="status">{data.notableError || "אין כרגע התכנסויות בולטות להצגה."}</p> : null}
        {data.notable.map((card, index) => {
          const fresh = recentConvergence(card.approvedAt);
          const freshKey = `topic:${card.id}:approved:${card.approvedAt}`;
          const unseen = fresh && !seen[freshKey];
          return <article className={`h29-notable-card k29-rv${unseen ? " is-pulse" : ""}`} style={{ "--i": index }} key={card.id}>
          <Link className="h29-notable-main" to={card.href} onClick={() => { if (unseen) see(freshKey); }}>
            <span className="h29-card-t">{clean(card.label)}</span>
            {card.numbers?.length ? <span className="h29-notable-nums">{levelNumbers(card.numbers, card.highlightNumbers, 4).map(({ n, level }) => <span key={n} className={`k29-num is-l${level}`}>{n}</span>)}</span> : null}
          </Link>
          {fresh ? <span className="h29-upd"><i className={`h29-dot${unseen ? " is-new" : ""}`} aria-hidden="true" />אושרה לאחרונה</span> : null}
          <Suspense fallback={null}><ConvergenceRatings2029 quality={card.quality} meterScore={card.meterScore} highlightNumbers={card.highlightNumbers} numbers={card.numbers} autoTiers={index < 4} /></Suspense>
        </article>;
        })}
      </div>
    </Section> : null}

    {story && worldOpen ? <Reveal id="story" admissionRef={storyRef}>{storyAdmitted ? story
      : <section id="home-plane" className="sod29-flight-story is-home is-loading" aria-label="סיפור המטוס נטען"><p role="status">סיפור המטוס וכיווני הגילוי</p></section>}</Reveal> : null}

    {!corePublic && stripVideos.length ? <Section label="סרטים">
      <div className="h29-strips">
        <div ref={videosRef} className="h29-strip k29-rv">
          <div className="h29-sec-h"><h2>הסרטים האחרונים</h2><Link to="/2029/posts?category=וידאו">כל הסרטים ←</Link></div>
          <div className="h29-strip-row">
            {stripVideos.map((video) => <a key={video.yt || video.slug} className="h29-tile is-video" href={video.slug ? postHref(video) : "/2029/posts?category=וידאו"}>
              <Media src={video.poster_url || (video.yt ? `https://i.ytimg.com/vi/${video.yt}/hqdefault.jpg` : null)} fallback="▶" slot="tile" />
              <span>{clean(video.title)}</span>
            </a>)}
          </div>
        </div>
      </div>
    </Section> : null}

    {arrivals && worldOpen ? <Reveal id="arrivals" admissionRef={worldRef}>{worldAdmitted || targetImageId ? arrivals : <p className="h29-note h29-stream-reserve" role="status">זרם המציאות ייטען כשתגיעו אליו</p>}</Reveal> : null}

    {orGeulaOpen && !living ? <Section title="אור הגאולה" className="r29 r29-hall h29-stories" admissionRef={orGeulaRef} link={<Link to="/or-geula">לכל הפרקים ←</Link>}>
      {orGeulaAdmitted ? <Suspense fallback={null}><HomeOrGeulaStories2029 /></Suspense> : null}
    </Section> : null}
    <div ref={externalRef} className="h29-external-slot">
      {externalAdmitted ? <Suspense fallback={null}><HomeExternalIntake2029 postsOnly={postsOnly} media={homeUpdateMedia} onOpenNow={onOpenNow} /></Suspense> : null}
    </div>


    {!corePublic ? <Section title="חוקרים וכותבים">
      <div className="h29-anchors">
        <Link className="h29-anchor k29-rv" to="/community/researchers"><span className="h29-glyph is-people"><NavigationIcon2029 name="community" /></span>
          <span><b>הכותבים</b><small>{people.length ? people.map((person) => person.displayName).join(" · ") : "הכותבים שמקורותיהם בעולם"}</small></span></Link>
        <Link className="h29-anchor k29-rv" to="/2029/posts?series=messages-from-righteous"><span className="h29-glyph is-geula"><NavigationIcon2029 name="spark" /></span>
          <span><b>מסרים</b><small>הסדרה המשותפת · המקור נשמר בכל פריט</small></span></Link>
      </div>
    </Section> : null}


    {living ? null : continuity}
    {nowHero ? <Section label="חיבורים לעת הזאת">{nowHero}</Section> : null}

    </>}
    {/* Mount these consumers with Home so they join its in-flight flag
        request. Reserve the deferred sections above the map on Back. */}
    {!showSections && <div aria-hidden="true" style={{ minBlockSize: "200svh" }} />}
    {/* The availability map is the Home's visible entrance to the open areas (the world, the library, the codes): it stays in view, as before (the release gates read its links). */}
    {!gateHome && <HomeAvailabilityMap worldOpen={worldOpen} journeyLocked={journeyLocked} />}
    {showSections && !gateHome && <>
    <section ref={summaryRef} className="h29-home-pulse r29 r29-hall" aria-labelledby="h29-pulse-title" data-home-pulse-statistics>
      <div className="h29-sec-h"><h2 id="h29-pulse-title">סטטיסטיקה ודופק האתר</h2><Link to="/stats">לכל הסטטיסטיקה ←</Link></div>
      {summaryAdmitted ? <RoyalGaugeSlot2029 screen="home" /> : null}
      <div className="h29-quiet">
        {pulse?.corpusTotal ? <HomeWeekLine pulse={pulse} before={weekBefore} /> : <span>{summaryAdmitted && loading ? "בודק מה נוסף השבוע…" : "האתר מתחדש. כל אזור נפתח לציבור כשהוא בשל."}</span>}
        {!corePublic ? <a href="/map">מה כבר חי ומה בדרך ←</a> : null}
      </div>
      <div ref={discoveryRef} className="h29-discovery-slot">
        {discoveryAdmitted ? <Suspense fallback={null}><DiscoveryCenter2029 /></Suspense> : null}
      </div>
    </section>
    <details className="h29-more r29" data-home-more="true">
      <summary className="r29-btn is-quiet">עוד באתר</summary>
      <div className="h29-more-body">
        <Section title="שביעי באוקטובר" className="r29 r29-hall h29-topic-entry"
      link={<Link className="r29-btn is-quiet" to="/topic/gapfill-718">התיעוד והמקורות בעקבות 718 ←</Link>} />
        {entry}
      </div>
    </details>
    </>}
    {/* The short Home has one invitation, in the word from the system right after the updates; it keeps this address (ZURIEL 29.12.2026). */}
    {showSections && !gateHome && <>
    <section id="home-newsletter" className="h29-launch-card h29-newsletter-end" aria-label="הרשמה לעדכונים במייל" data-home-newsletter="end"><NewsletterSignup2029 /></section>
    </>}
  </div>;
}


import {contentSeriesByKey as series337,contentSeriesKeysForPost as identities337} from '../../lib/research/contentSeries2029Identity.js';
import { publicCreditName } from "../../lib/publicIdentity.js";
function separate337(rows, gateHome) {
 if(!gateHome)return {homeFront:rows};
 const category=series337('dimension-five').membership.find(rule=>rule.field==='categories').value;
 const homeFront=[],category337=[];
 for(const row of rows){
  const post=row.item;
  const id=String(row.id).replace(/^post:/,'');
  const official=row.seriesKey==='dimension-five'||identities337({...post,id}).includes('dimension-five');
  if(post.sourceKind!=='post'||(!official&&!post.categories?.includes(category)))homeFront.push(row);
  else if(!official)category337.push({id,href:post.postHref||row.href,title:post.label||row.title,author:publicCreditName(post.author),
   publishedAt:post.sourcePublishedAt,imageUrl:post.thumbUrl,kind337:row.isVideo||post.categories.includes('וידאו')?'video':post.categories.includes('שמע')?'audio':'article',guest337:true});
 }
 return {homeFront,category337};
}
