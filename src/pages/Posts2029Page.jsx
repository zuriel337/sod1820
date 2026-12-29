import React, { useEffect, useMemo, useRef, useState } from "react";
import StepArrow2029 from "../components/experience2029/StepArrow2029.jsx";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import Sod2029Shell, { FrameState, RoomTitle } from "../components/experience2029/Sod2029Shell.jsx";
import { fetchPostsCatalog2029, completeMixedSeriesPostsPage2029, postClassification2029, postsCatalogScope2029, postContentEntry2029 } from "../lib/research/postsCatalog2029Projection.js";
import { track } from "../lib/tracking.js";
import { applySeo, SITE_NAME } from "../lib/seo.js";
import { stripHtml } from "../lib/format.js";
import { bilingualDateLabel } from "../lib/relativeTime2029.js";
import PostCategories2029 from "../components/experience2029/PostCategories2029.jsx";
import { humanContentTitle } from "../lib/presentation/contentTitle.js";
import { CONTENT_SERIES_2029, fetchContentSeriesCatalog2029, mergeContentSeriesItems, projectContentSeriesItems } from "../lib/research/contentSeries2029Projection.js";
import { POST_BACKGROUND_ASSETS_2029 } from "../lib/research/postBackground2029.js";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import PostFollowBox from "../components/PostFollowBox.jsx";
import { AUTHORS } from "../lib/authors.js";
import { publicPostHref } from "../lib/publicPostUrls.js";
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import { capturePostsCatalogDeparture2029, readPostsCatalogViewport2029, rememberPostsCatalogViewport2029, startPostsCatalogViewportRestore2029, trackPostsCatalogViewport2029 } from "../lib/research/postsCatalogViewport2029.js";
import { postsTaxonomyPage2029 } from "../lib/research/postsTaxonomy2029Route.js";
import { postsMediaScope2029, postsMediaHref, fetchPostsWithVideoPage2029, fetchVideoLibraryPage2029, fetchVideoPublicIds2029, VIDEO_PAGE_SIZE } from "../lib/research/postsVideoLibrary2029.js";
import "./posts2029.css";

import AdSlot from "../components/AdSlot.jsx";
import { publicCreditName } from "../lib/publicIdentity.js";
import WaitingLine from "../components/WaitingLine.jsx";
const DimensionFiveEntrance = React.lazy(() => import("../components/experience2029/DimensionFiveEntrance.jsx"));
const DimensionFiveDemo = React.lazy(() => import("../components/experience2029/DimensionFiveDemo.jsx")); // private preview only
// The actual messages participate in intrinsic sizing. Only the active message
// is exposed/focusable; no fixed height, clipped copy or withheld Post content.
function SeriesReadingNotice2029({ pending, failed, pendingText, failureText, readyText, retryLabel, onRetry }) {
  return <div className="sod29-series-reading-notice" role="status" aria-live="polite">
    <p className={pending && !failed ? "is-current" : undefined} aria-hidden={!pending || failed}>{pending && !failed ? <WaitingLine as="span" role={undefined}>{pendingText}</WaitingLine> : pendingText}</p>
    <div className={failed ? "is-current" : undefined} aria-hidden={!failed}>
      <p>{failureText}</p>
      <button type="button" disabled={!failed} onClick={onRetry}>{retryLabel}</button>
    </div>
    <p className={!pending && !failed ? "is-current" : undefined} aria-hidden={pending || failed}>{readyText}</p>
  </div>;
}

function SeriesEntrances2029({ activeKey, search = "", onRead, refreshKey = 0 }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ loading: true, series: [], error: false });
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    setState({ loading: true, series: [], error: false });
    onRead?.({ activeKey, loading: true, series: [], error: false });
    // Reuse one anonymous catalog read for entrances and the selected mixed list:
    // one Post preview per series plus exact approved public source metadata.
    // No bodies, Home-only exclusion, broad media scan or second source request.
    fetchContentSeriesCatalog2029({ limitPerSeries: 1, homeOnly: false, signal: controller.signal, sourceSeriesKey: activeKey })
      .then(({ series }) => { if (live) { const result = { activeKey, loading: false, series, error: false }; setState(result); onRead?.(result); } })
      .catch(() => { if (live) { const result = { activeKey, loading: false, series: [], error: true }; setState(result); onRead?.(result); } });
    return () => { live = false; controller.abort(); };
  }, [attempt, refreshKey, onRead, activeKey]);

  // These identities/labels/links are already canonical and need no request.
  // Metadata only fills absolutely positioned covers; it cannot insert an
  // entire navigation grid above Posts that have already become readable.
  const series = CONTENT_SERIES_2029.map(spec => ({ ...spec,
    items: state.activeKey === activeKey ? state.series.find(item => item.key === spec.key)?.items || [] : [],
  }));
  const matches = series.filter(series => !search || [series.label, series.publisherLabel, series.writerLabel].some(value => value?.toLocaleLowerCase().includes(search.toLocaleLowerCase())));
  return <section className="sod29-posts-series" aria-labelledby="posts-series-title" aria-busy={state.loading}>
    <h2 id="posts-series-title"><NavigationIcon2029 name="layers" size={24} /> לגלות דרך הסדרות</h2>
    <SeriesReadingNotice2029 pending={state.loading} failed={state.error}
      pendingText="טוען את תמונות המקורות בסדרות…"
      failureText="פרטי המקורות לא נטענו."
      readyText="קישורי הסדרות זמינים לעיון."
      retryLabel="ניסיון נוסף" onRetry={() => setAttempt(value => value + 1)} />
    {search && !matches.length ? <p>לא נמצאה סדרה בשם הזה.</p> : null}
    {matches.length ? <nav className="sod29-posts-series-grid" aria-label="סדרות הפוסטים">
      {matches.map(series => {
        const image = series.items[0]?.imageUrl;
        const publisherAvatar = AUTHORS[series.publisherLabel]?.avatar;
        return <Link key={series.key} className="sod29-posts-series-card"
          to={`/2029/posts?series=${encodeURIComponent(series.key)}`} aria-current={activeKey === series.key ? "page" : undefined}>
          <div className="sod29-posts-series-image" aria-hidden="true" data-series-cover={image ? "post" : "illustration"}>
            <NavigationIcon2029 name="layers" size={32} />
            {image || POST_BACKGROUND_ASSETS_2029[series.key] ? <img src={image || POST_BACKGROUND_ASSETS_2029[series.key].preview} alt="" width="360" height="225" loading="eager" decoding="async" onError={event => { event.currentTarget.hidden = true; }} /> : null}
          </div>
          <div className="sod29-posts-series-copy">
            <h3>{series.label}</h3>
            {series.publisherLabel ? <p className="sod29-series-credit">{publisherAvatar && publisherAvatar !== "/logo.png" ? <img src={publisherAvatar} alt="" width="28" height="28" loading="lazy" decoding="async" onError={event => { event.currentTarget.hidden = true; }} /> : <NavigationIcon2029 name="posts" size={20} />}<span>מפרסם: {series.publisherLabel}</span></p> : series.writerLabel ? <p className="sod29-series-credit"><NavigationIcon2029 name="personal" size={20} /><span>מאת {series.writerLabel}</span></p> : null}
            <span>לעיון בסדרה <span aria-hidden="true">←</span></span>
          </div>
        </Link>;
      })}
    </nav> : null}
  </section>;
}

// The lecture catalog facets operate only on public, validated category pages.
// Publisher placeholders are not lecturers; only an attributed byline or a
// single recognised source tag identifies the speaker.
const LECTURE_SPEAKER_TAGS_2029 = [
  "לוי סודרי", "יעקב קירש", "אלון לוי", "הרב דינוביץ", "הרב יצחק כהן",
  "הרב אריק נווה", "אריק נווה", "הרב אליהו גודלבסקי", "פרופסור ריפס",
  "הרב יורם מיכאל אברג'ל זצוק״ל", "הרב שמעון דהן",
];
const NON_SPEAKER_BYLINES_2029 = new Set(["", "מזכה הרבים", "מערכת", "צוות האתר"]);
const LECTURE_TOPIC_EXCLUDE_2029 = new Set(["הרצאות", "וידאו", "משיח בתשע״ו", 'משיח בתשע"ו']);
function lectureSpeaker2029(post) {
  const byline = publicCreditName(post?.author);
  if (!NON_SPEAKER_BYLINES_2029.has(byline)) return byline;
  const named = (post?.tags || []).filter(tag => LECTURE_SPEAKER_TAGS_2029.includes(tag));
  return named.length === 1 ? named[0] : null;
}
function LectureFacetedCatalogue2029({ scope, onFilterChange }) {
  const [opened, setOpened] = useState(false);
  const [result, setResult] = useState({ loading: false, posts: [], error: "" });
  const [topic, setTopic] = useState("");
  const [speaker, setSpeaker] = useState("");
  useEffect(() => {
    if (!opened) return undefined;
    const controller = new AbortController();
    let active = true;
    setResult({ loading: true, posts: [], error: "" });
    (async () => {
      const first = await fetchPostsCatalog2029({ scope, page: 1, signal: controller.signal });
      const pages = Math.ceil(first.total / 24);
      if (pages > 4) throw new Error("קטלוג ההרצאות גדל ונדרשת הרחבת העימוד לפני סינון מלא.");
      const all = [...first.posts];
      for (let page = 2; page <= pages; page++) {
        const next = await fetchPostsCatalog2029({ scope, page, signal: controller.signal });
        if (next.total !== first.total) throw new Error("הרשימה השתנתה במהלך הקריאה; יש לנסות מחדש.");
        all.push(...next.posts);
      }
      if (all.length !== first.total) throw new Error("לא התקבלו כל ההרצאות הציבוריות.");
      if (active) setResult({ loading: false, posts: all, error: "" });
    })().catch(error => {
      if (active && error?.name !== "AbortError") setResult({ loading: false, posts: [], error: "לא ניתן לטעון את הקטלוג המלא כרגע." });
    });
    return () => { active = false; controller.abort(); };
  }, [opened, scope.kind, scope.key]);
  const topics = useMemo(() => [...new Set(result.posts.flatMap(post =>
    (post.categories || []).filter(name => !LECTURE_TOPIC_EXCLUDE_2029.has(name))))].sort((a,b) => a.localeCompare(b,"he")), [result.posts]);
  const speakers = useMemo(() => [...new Set(result.posts.map(lectureSpeaker2029).filter(Boolean))]
    .sort((a,b) => a.localeCompare(b,"he")), [result.posts]);
  const selected = Boolean(topic || speaker);
  useEffect(() => { onFilterChange(selected); return () => onFilterChange(false); }, [selected, onFilterChange]);
  const filtered = result.posts.filter(post => (!topic || post.categories?.includes(topic)) && (!speaker || lectureSpeaker2029(post) === speaker));
  return <section className="sod29-lecture-facets" aria-label="קטלוג לפי נושא ומרצה">
    <div className="sod29-lecture-facets-heading">
      <div><h2>לגלות הרצאות לפי נושא או מרצה</h2><p>סינון לפי שיוכים קיימים בפוסטים — בלי שינוי במקורות.</p></div>
      {!opened ? <button type="button" onClick={() => setOpened(true)}>פתח את הקטלוג</button> : null}
    </div>
    {opened && result.loading ? <WaitingLine>קורא את רשימת ההרצאות הציבוריות…</WaitingLine> : null}
    {opened && result.error ? <p role="alert">{result.error}</p> : null}
    {opened && !result.loading && !result.error ? <>
      <div className="sod29-lecture-facet-controls">
        <label>נושא<select value={topic} onChange={e => setTopic(e.target.value)}><option value="">כל הנושאים</option>{topics.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
        <label>מרצה<select value={speaker} onChange={e => setSpeaker(e.target.value)}><option value="">כל המרצים</option>{speakers.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
        {selected ? <button type="button" onClick={() => {setTopic("");setSpeaker("");}}>נקה סינון</button> : null}
      </div>
      {selected ? <div role="status" className="sod29-lecture-facets-count">{filtered.length} הרצאות מתאימות</div> : <p>בחרו נושא או מרצה לצפייה בתוצאות. הרשימה המלאה מופיעה בהמשך.</p>}
      {selected && filtered.length > 0 ? <div className="sod29-posts-library-grid">{filtered.map((post,index) => <PostIndexCard key={post.id || post.slug} post={post} index={index} />)}</div> : null}
      {selected && !filtered.length ? <p>אין הרצאות המשלבות את שתי הבחירות. אפשר לנקות אחד מהמסננים.</p> : null}
    </> : null}
  </section>;
}

function PostIndexCard({ post, index, seriesItem = null, publicationOrder = false }) {
  const title = humanContentTitle(seriesItem?.title || post?.title, { max: 0 });
  const excerpt = stripHtml(seriesItem?.excerpt || post?.excerpt || post?.content || "").slice(0, 180);
  const image = seriesItem?.imageUrl || post?.thumb_url || post?.image_url || null;
  const { credit } = postClassification2029(post);
  const sourceItem = seriesItem?.kind === "channel_update";
  const additionalSources = (seriesItem?.sourceOccurrences || []).filter(source => source.sourceRef !== seriesItem?.sourceRef);

  return <article
    className="sod29-library-post-card"
    data-experience-capability="post-index-card"
    data-post-source={post?.id ? `posts:${post.id}` : undefined}
    data-series-source={seriesItem?.sourceRef}
    data-series-kind={seriesItem?.kind}
    style={{ "--post-order": index }}
  >
    <Link className="sod29-library-post-card-link" to={seriesItem?.href || publicPostHref(post)}>
      <div
        className={"sod29-library-post-visual" + (image ? " has-image" : "")}
        aria-hidden="true"
      >
        <span className="sod29-library-post-cover-fallback"><NavigationIcon2029 name="posts" size={40} /></span>
        {image ? <img className="sod29-library-post-cover" src={image} alt="" loading="lazy" decoding="async" width="640" height="400" onError={event => { event.currentTarget.hidden = true; }} /> : null}
      </div>

      <div className="sod29-library-post-copy">
        <h2>{title || "פוסט"}</h2>
        {excerpt ? <p>{excerpt}</p> : null}
        <div className="sod29-library-post-meta">
          {sourceItem ? <><span>מקור: {seriesItem.credit || "המקור הציבורי"}</span>{seriesItem.author ? <span>דובר: {seriesItem.author}</span> : null}</> : credit ? <span>{credit.prefix}: {credit.name}</span> : null}
          <span>{seriesItem || publicationOrder ? "פורסם " : post?.modified ? "עודכן " : "פורסם "}{bilingualDateLabel(seriesItem?.publishedAt || (publicationOrder ? post?.date : post?.modified || post?.date), "תאריך לא צוין")}</span>
          {!sourceItem ? <PostCategories2029 post={post} max={2} compact nested /> : null}
        </div>
        <span className="sod29-library-post-open">{sourceItem ? "לצפייה במקור" : "פתח את הפוסט"} <b aria-hidden="true">←</b></span>
      </div>
    </Link>
    {additionalSources.length ? <div className="sod29-library-post-meta" aria-label="הופעות נוספות של אותו מקור">
      {additionalSources.map(source => <Link key={source.sourceRef} to={source.href}>{source.credit || source.title || "המקור הציבורי"} · למקור</Link>)}
    </div> : null}
  </article>;
}

// The REAL media classification (PLAN37 §32.2): two scopes, named to the reader, on the existing media views — "posts that contain video" and "all videos" (from public posts).
// It never depends on the legacy "וידאו" category. noindex: it is a filtered view, not a canonical page.
function PostsMediaLibrary2029({ media }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPage = Number(searchParams.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10000 ? requestedPage : 1;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ key: "", loading: true, posts: [], items: [], total: null, error: null });
  const view = media.view;
  const key = `${view}:${page}:${attempt}`;
  useEffect(() => {
    applySeo({ title: `${view === "videos" ? "כל הסרטונים" : "פוסטים עם וידאו"}`, description: "פוסטים וסרטונים לפי סוג המדיה.", path: postsMediaHref(view), noindex: true });
    let live = true;
    const controller = new AbortController();
    setState({ key, loading: true, posts: [], items: [], total: null, error: null });
    const read = view === "videos" ? fetchVideoLibraryPage2029({ page, signal: controller.signal }) : fetchPostsWithVideoPage2029({ page, signal: controller.signal });
    read.then((result) => { if (live) setState({ key, loading: false, posts: result.posts || [], items: result.items || [], total: result.total, error: null }); })
      .catch((error) => { if (live && error?.name !== "AbortError") setState({ key, loading: false, posts: [], items: [], total: null, error: error?.message || "הרשימה אינה זמינה כרגע." }); });
    return () => { live = false; controller.abort(); };
  }, [view, page, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  // the identity pages of the videos on screen arrive after the list (best effort; the cards link to their first post until then)
  const [publicIds, setPublicIds] = useState(() => new Map());
  useEffect(() => {
    if (view !== "videos" || state.loading || !state.items.length) return undefined;
    const controller = new AbortController();
    fetchVideoPublicIds2029({ keys: state.items.map((item) => item.assetKey), signal: controller.signal }).then((ids) => setPublicIds(ids)).catch(() => {});
    return () => controller.abort();
  }, [view, state.loading, state.items]);
  const pages = Math.max(1, Math.ceil((state.total || 0) / VIDEO_PAGE_SIZE));
  const goToPage = (next) => {
    const params = new URLSearchParams(searchParams);
    if (next === 1) params.delete("page"); else params.set("page", String(next));
    setSearchParams(params);
    document.getElementById("posts-catalog")?.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const hasItems = view === "videos" ? state.items.length > 0 : state.posts.length > 0;
  return <Sod2029Shell surface="post" title={view === "videos" ? "כל הסרטונים" : "פוסטים עם וידאו"} introVariant="none" pageOwnsEmblem symbol={<NavigationIcon2029 name="posts" />} status="פוסטים">
    <main className="sod29-posts-library" data-experience-surface="posts-index" data-posts-media={view}>
      <header className="sod29-posts-library-hero">
        <Link className="sod29-posts-library-back" to="/2029/posts"><span aria-hidden="true">→</span> לכל הפוסטים</Link>
        <h1>{view === "videos" ? "כל הסרטונים" : "פוסטים עם וידאו"}</h1>
        <p className="sod29-posts-library-intro">{view === "videos"
          ? "סרטונים שמופיעים בפוסטים, כל סרטון פעם אחת, עם הפוסטים שבהם הוא מופיע."
          : "הפוסטים שמכילים סרטון, לפי הסרטון עצמו ולא לפי תגית."}</p>
        <nav className="sod29-posts-media-switch" aria-label="היקף הרשימה">
          <Link to={postsMediaHref("posts")} aria-current={view === "posts" ? "page" : undefined}>פוסטים עם וידאו</Link>
          <Link to={postsMediaHref("videos")} aria-current={view === "videos" ? "page" : undefined}>כל הסרטונים</Link>
          <Link to="/or-geula">סרטוני אור הגאולה במקור</Link>
        </nav>
        {view === "videos" ? <p className="sod29-posts-media-scope">הרשימה כוללת סרטונים מהפוסטים. סרטונים שמופיעים רק בערוצים נפתחים במקורם.</p> : null}
      </header>
      {state.loading ? <FrameState kind="loading" title="פותח את הרשימה">קורא את הסרטונים והפוסטים הציבוריים.</FrameState> : null}
      {state.error ? <FrameState kind="error" title="לא הצלחתי לפתוח את הרשימה"><p>{state.error}</p><button type="button" onClick={() => setAttempt((v) => v + 1)}>ניסיון טעינה נוסף</button></FrameState> : null}
      {!state.loading && !state.error && !hasItems ? <FrameState kind="empty" title="אין כרגע פריטים להצגה">{page > 1 ? <button type="button" onClick={() => goToPage(1)}>חזרה לתחילת הרשימה</button> : "הרשימה ריקה כרגע."}</FrameState> : null}
      {hasItems ? <section id="posts-catalog" className="sod29-posts-library-stage" aria-label={view === "videos" ? "סרטונים" : "פוסטים"} data-posts-page={page}>
        <div className="sod29-posts-library-stage-head">
          <h2>{view === "videos" ? "סרטונים" : "פוסטים"}</h2>
          <span><bdi className="sod29-posts-numeric">{state.total}</bdi> {view === "videos" ? "סרטונים" : "פוסטים"} · עמוד <bdi className="sod29-posts-numeric">{page}</bdi> מתוך <bdi className="sod29-posts-numeric">{pages}</bdi></span>
        </div>
        <div className="sod29-posts-library-grid">
          {view === "videos"
            ? state.items.map((item, index) => <VideoAssetCard key={item.assetKey} item={{ ...item, publicId: publicIds.get(item.assetKey) || item.publicId }} index={index} />)
            : state.posts.map((post, index) => <PostIndexCard key={post.id || post.slug} post={post} index={index} />)}
        </div>
      </section> : null}
      {!state.loading && !state.error && hasItems ? <nav className="sod29-posts-pagination" aria-label="עמודי הרשימה">
        <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}><StepArrow2029 to="previous" /> הקודמים</button>
        <span aria-live="polite">עמוד {page} מתוך {pages}</span>
        <button type="button" disabled={page >= pages} onClick={() => goToPage(page + 1)}>הבאים <StepArrow2029 to="next" /></button>
      </nav> : null}
    </main>
  </Sod2029Shell>;
}

// ONE card per video asset: its identity page (when it has one) and every public post it appears in.
function VideoAssetCard({ item, index }) {
  const first = item.appearances[0];
  const title = humanContentTitle(first?.title, { max: 0 });
  const kind = item.kind === "youtube" ? "YouTube" : item.kind === "vimeo" ? "Vimeo" : "סרטון באתר";
  const image = first?.thumb_url || first?.image_url || null;
  return <article className="sod29-library-post-card" data-experience-capability="video-asset-card" data-video-asset={item.publicId || undefined} style={{ "--post-order": index }}>
    <Link className="sod29-library-post-card-link" to={item.publicId ? `/video/${item.publicId}` : publicPostHref(first)}>
      <div className={"sod29-library-post-visual" + (image ? " has-image" : "")} aria-hidden="true">
        <span className="sod29-library-post-cover-fallback"><NavigationIcon2029 name="posts" size={40} /></span>
        {image ? <img className="sod29-library-post-cover" src={image} alt="" loading="lazy" decoding="async" width="640" height="400" onError={(event) => { event.currentTarget.hidden = true; }} /> : null}
      </div>
      <div className="sod29-library-post-copy">
        <h2>{title || "סרטון"}</h2>
        <div className="sod29-library-post-meta"><span>{kind}</span><span>מופיע ב־{item.appearances.length} {item.appearances.length === 1 ? "פוסט" : "פוסטים"}</span></div>
        <span className="sod29-library-post-open">{item.publicId ? "לדף הסרטון" : "לפוסט"} <b aria-hidden="true">←</b></span>
      </div>
    </Link>
    {item.appearances.length ? <div className="sod29-library-post-meta" aria-label="הפוסטים שבהם הסרטון מופיע">
      {item.appearances.slice(0, 4).map((post) => <Link key={post.id} to={publicPostHref(post)}>{humanContentTitle(post.title, { max: 0 }).slice(0, 60)}</Link>)}
    </div> : null}
  </article>;
}

// The media view asked for TOGETHER with another selection (a taxonomy route, the verified view, a category/tag/series selector or a text query). The catalog cannot
// filter by media yet and the media library cannot filter by those selectors, so neither result would honour the address: instead of answering with the wrong list,
// the page says so and keeps the visitor's intent with the two honest continuations (the media view alone, or the same selection without the media view).
function PostsMediaCombinationNotice2029({ media, searchParams, taxonomyScope = null, verifiedOnly = false }) {
  const location = useLocation();
  const view = media.view;
  const viewLabel = view === "videos" ? "כל הסרטונים" : "פוסטים עם וידאו";
  const selectionLabels = [];
  if (taxonomyScope) selectionLabels.push(taxonomyScope.kind === "tag" ? `התגית ״${taxonomyScope.key}״` : `הקטגוריה ״${taxonomyScope.key}״`);
  if (verifiedOnly) selectionLabels.push("פוסטים עם סימון אימות");
  for (const [name, label] of [["category", "קטגוריה"], ["tag", "תגית"], ["series", "סדרה"]]) if (searchParams.has(name) && !taxonomyScope) selectionLabels.push(`${label} ״${searchParams.get(name)}״`);
  if ((searchParams.get("q") || "").trim()) selectionLabels.push(`חיפוש ״${searchParams.get("q").trim()}״`);
  const withoutMedia = new URLSearchParams(searchParams);
  withoutMedia.delete("media"); withoutMedia.delete("view"); withoutMedia.delete("page");
  const selectionHref = `${location.pathname}${withoutMedia.toString() ? `?${withoutMedia}` : ""}`;
  useEffect(() => {
    applySeo({ title: `${viewLabel}`, description: "סוג המדיה עדיין אינו משתלב עם בחירה נוספת ברשימת הפוסטים.", path: location.pathname, noindex: true });
  }, [viewLabel, location.pathname]);
  return <Sod2029Shell surface="post" title={viewLabel} introVariant="none" pageOwnsEmblem symbol={<NavigationIcon2029 name="posts" />} status="פוסטים">
    <main className="sod29-posts-library" data-experience-surface="posts-index" data-posts-media={view} data-posts-media-state="unsupported-combination">
      <FrameState kind="empty" title="סוג המדיה עדיין אינו משתלב עם הבחירה הזו">
        <p className="sod29-posts-media-scope">הכתובת מבקשת גם ״{viewLabel}״ וגם {selectionLabels.join(" ו")}. השילוב עדיין אינו נתמך, ולכן לא מוצגת רשימה שאינה מכבדת את שתי הבחירות.</p>
        <nav className="sod29-posts-media-switch" aria-label="המשך הבחירה">
          <Link to={postsMediaHref(view)}>{viewLabel} בלבד</Link>
          <Link to={selectionHref}>{selectionLabels.length ? `${selectionLabels.join(" ו")} בלי סוג המדיה` : "הרשימה בלי סוג המדיה"}</Link>
        </nav>
      </FrameState>
    </main>
  </Sod2029Shell>;
}

// The posts list, or — when the media classification is chosen (?media=video) — the real-media views above; a media view combined with another selection is the explicit state above, never a list that ignores part of the address.
export default function Posts2029Page(props = {}) {
  const [searchParams] = useSearchParams();
  const media = postsMediaScope2029(searchParams);
  // an empty q= is a cleared search, not a selection
  const otherSelection = Boolean(props.taxonomyScope || props.verifiedOnly || ["category", "tag", "series"].some((name) => searchParams.has(name)) || (searchParams.get("q") || "").trim());
  if (media.active && otherSelection) return <PostsMediaCombinationNotice2029 media={media} searchParams={searchParams} taxonomyScope={props.taxonomyScope || null} verifiedOnly={Boolean(props.verifiedOnly)} />;
  return media.active ? <PostsMediaLibrary2029 media={media} /> : <PostsCatalogPage2029 {...props} />;
}

function PostsCatalogPage2029({ taxonomyScope = null, onSearchParams = null, verifiedOnly = false, researchCategory = null } = {}) {
  const location = useLocation();
  // Match the server taxonomy document and sitemap. Keep the visited route,
  // query and anchor for navigation; only the canonical metadata uses hyphens.
  const taxonomyCanonicalPath = taxonomyScope ? (researchCategory?.path || location.pathname).replace(/%20| /gi, "-") : null;
  const navigationType = useNavigationType();
  const currentHref = `${location.pathname}${location.search}${location.hash}`;
  const arrivedAtSavedViewport = useMemo(() =>
    (readPostsCatalogViewport2029({ entryKey: location.key, href: currentHref, navigationType })?.y || 0) > 0,
  [location.key, currentHref, navigationType]);
  const catalogRootRef = useRef(null);
  const viewportRestoreRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [attempt, setAttempt] = useState(0);
  const baseScope = postsCatalogScope2029(searchParams, taxonomyScope);
  const scope = verifiedOnly ? baseScope.kind === "all" ? {kind:"verified",key:"verified",label:"פוסטים עם סימון אימות"} : {kind:"invalid",key:"",label:"בחירה לא תקינה"} : baseScope;
  const isTaxonomy = Boolean(taxonomyScope) || searchParams.has("tag") || searchParams.has("category");
  const taxonomyLabel = scope.kind === "tag" || location.pathname.startsWith("/tag/") || searchParams.has("tag") ? "תגית" : "קטגוריה";
  const publicCatalog = import.meta.env.VITE_PUBLIC_FOUNDATION_PREVIEW === "true" || PUBLIC_READING_RELEASE;
  const allPostsHref = publicCatalog ? "/post" : "/2029/posts";
  const updateSearchParams = onSearchParams || setSearchParams;
  const mixedSeries = scope.kind === "series" && Boolean(scope.spec?.approvedSources?.length);
  const search = searchParams.get("q") || "";
  const [lectureFiltering, setLectureFiltering] = useState(false);
  const [draftSearch, setDraftSearch] = useState(search);
  useEffect(() => { setDraftSearch(search); }, [search]);
  const lectureCatalog = isTaxonomy && scope.kind === "category" && scope.key === "הרצאות";
  const title = scope.kind === "all" ? "פוסטים" : lectureCatalog ? "הרצאות" : isTaxonomy && scope.key ? scope.key : scope.label;
  const taxonomyPage = isTaxonomy ? postsTaxonomyPage2029(searchParams) : 1;
  const scopeKey = JSON.stringify([scope.kind, scope.key, search, ...(isTaxonomy ? [taxonomyPage !== null] : [])]);
  const requestedPage = Number(searchParams.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10000 ? requestedPage : 1;
  const [state, setState] = useState({ page, scopeKey, loading: true, posts: [], total: null, error: null });
  const [seriesReading, setSeriesReading] = useState({ activeKey: null, loading: true, series: [], error: false });
  const recordedContentEntry = useRef(null);

  useEffect(() => {
    const restore = startPostsCatalogViewportRestore2029({ entryKey: location.key, href: currentHref, navigationType });
    const stopTracking = trackPostsCatalogViewport2029({ entryKey: location.key, href: currentHref, isRestoring: () => restore.isRestoring });
    viewportRestoreRef.current = restore;
    return () => { stopTracking(); restore.stop(); if (viewportRestoreRef.current === restore) viewportRestoreRef.current = null; };
  }, [location.key, currentHref, navigationType]);

  useEffect(() => {
    // Wait for this exact public result. Stale responses, failures and an empty
    // result do not manufacture audience evidence. Search terms never travel.
    if (import.meta.env.VITE_INTEGRATED_PREVIEW === "true" || state.loading || state.error
      || state.scopeKey !== scopeKey || state.page !== page || !state.posts.length) return;
    const key = `${scope.kind}:${scope.key}:${page}`;
    if (recordedContentEntry.current === key) return;
    recordedContentEntry.current = key;
    const event = postContentEntry2029({ scope });
    if (event) track(event.section, event.slug, event.eventType, event.meta);
  }, [state, scopeKey, page]);

  useEffect(() => {
    applySeo({
      title: `${scope.label}`,
      description: `אינדקס הפוסטים של ${SITE_NAME}.`,
      path: taxonomyCanonicalPath || (verifiedOnly ? location.pathname : allPostsHref),
      noindex: !publicCatalog || !(scope.kind === "all" || PUBLIC_READING_RELEASE && scope.kind === "verified") || Boolean(search) || page > 1,
    });

    let live = true;
    const controller = new AbortController();
    setState({ page, scopeKey, loading: true, posts: [], total: null, error: null });
    if (isTaxonomy && scope.kind === "invalid") {
      setState({ page, scopeKey, loading: false, posts: [], total: 0, error: null, taxonomy: { state: "missing", status: 404 } });
      return () => { live = false; controller.abort(); };
    }
    if (isTaxonomy && taxonomyPage === null) {
      setState({ page, scopeKey, loading: false, posts: [], total: 0, error: null, taxonomy: { state: "page-missing", status: 404 } });
      return () => { live = false; controller.abort(); };
    }
    fetchPostsCatalog2029({ scope, page, search, signal: controller.signal, allowApprovedSourcePage: mixedSeries })
      .then(({ posts, total, taxonomy }) => {
        if (!live) return;
        setState({ page, scopeKey, loading: false, posts, total, postTotal: total, basePosts: posts,
          sourceItems: [], sourceTotal: null, mixedComplete: !mixedSeries, mixedError: null, error: null, taxonomy });
      })
      .catch((error) => {
        if (!live) return;
        const message = isTaxonomy ? "רשימת הפוסטים אינה זמינה כרגע." : error?.code === "PGRST103" ? "העמוד הזה נמצא מעבר לפוסטים הזמינים." : error?.message || "טעינת הפוסטים נכשלה";
        setState({ page, scopeKey, loading: false, posts: [], total: null, error: message });
      });

    return () => { live = false; controller.abort(); };
  }, [page, scopeKey, attempt]);

  useEffect(() => {
    if (!isTaxonomy) return;
    const verified = state.scopeKey === scopeKey && state.page === page && !state.loading && !state.error && state.taxonomy?.status === 200;
    applySeo({
      title: `${scope.kind === "invalid" ? title : `${taxonomyLabel}: ${title}`}`,
      description: `פוסטים ב${taxonomyLabel} ${title} באתר ${SITE_NAME}.`,
      path: taxonomyCanonicalPath || `${allPostsHref}?${scope.kind}=${encodeURIComponent(scope.key)}`,
      noindex: !publicCatalog || !verified || Boolean(search) || page > 1,
    });
  }, [isTaxonomy, taxonomyScope, location.pathname, scopeKey, page, state]);

  useEffect(() => {
    if (!mixedSeries || state.loading || state.error || state.mixedComplete && state.mixedCatalog === seriesReading || state.scopeKey !== scopeKey || state.page !== page
      || seriesReading.activeKey !== scope.key || seriesReading.loading) return;
    const controller = new AbortController();
    const selected = seriesReading.series.find(series => series.key === scope.key);
    const sourceReadFailed = seriesReading.error || !selected || selected.sourceStates.some(source => source.state !== "measured");
    completeMixedSeriesPostsPage2029({ scope, page, search,
      postResult: { posts: state.basePosts, total: state.postTotal }, sourceItems: selected?.sourceItems || [], signal: controller.signal,
    }).then(result => {
      if (!controller.signal.aborted) setState(current => ({ ...current, ...result, sourceTotal: sourceReadFailed ? null : result.sourceTotal,
        mixedComplete: true, mixedCatalog: seriesReading, mixedError: null }));
    }).catch(() => {
      if (!controller.signal.aborted) setState(current => ({ ...current, posts: current.basePosts, total: current.postTotal, sourceItems: [], sourceTotal: null,
        mixedComplete: true, mixedCatalog: seriesReading, mixedError: "לא ניתן לאמת כרגע את סדר המקורות בסדרה." }));
    });
    return () => controller.abort();
  }, [state, seriesReading, scopeKey, page]);

  const pages = Math.max(1, Math.ceil(state.total / 24));
  const sameScope = state.page === page && state.scopeKey === scopeKey;
  const posts = sameScope ? state.posts : [];
  const loading = state.loading || !sameScope;
  const error = sameScope ? state.error : null;
  const taxonomyMissing = isTaxonomy && !loading && !error && state.taxonomy?.state === "missing";
  const taxonomyPageMissing = isTaxonomy && !loading && !error && state.taxonomy?.state === "page-missing";
  const sameSeries = seriesReading.activeKey === scope.key;
  const selectedSeries = sameSeries ? seriesReading.series.find(series => series.key === scope.key) : null;
  const sourceItems = mixedSeries && sameScope && state.mixedComplete && state.mixedCatalog === seriesReading ? state.sourceItems || [] : [];
  const mixedItems = mixedSeries ? mergeContentSeriesItems(projectContentSeriesItems(posts, scope.spec).items, sourceItems) : [];
  const sourcePending = mixedSeries && (!sameSeries || seriesReading.loading || !loading && !error && (!state.mixedComplete || state.mixedCatalog !== seriesReading));
  const sourceFailed = mixedSeries && sameScope && sameSeries && !seriesReading.loading
    && (seriesReading.error || state.mixedError || selectedSeries?.sourceStates.some(source => source.state !== "measured"));
  // Beyond page1, a source on an earlier page requires the preceding Post to
  // become this page's first item. The provisional24 are not its assigned page
  // members yet. A scrolled POP/reload of page1 also needs its final insertion
  // order before restoring the visible card. Fresh/top page1 stays incremental;
  // source/rank failure keeps available Posts with the truthful partial notice.
  const awaitingPageAssignment = mixedSeries && (page > 1 || arrivedAtSavedViewport) && sourcePending && !sourceFailed && !error;
  const hasItems = !awaitingPageAssignment && (mixedSeries ? mixedItems.length > 0 : posts.length > 0);
  useEffect(() => {
    // Failed reads also settle: retain available Posts and the real document
    // height rather than waiting indefinitely or inventing a restored item.
    viewportRestoreRef.current?.setReady(sameScope && !loading && (Boolean(error) || !sourcePending), catalogRootRef.current);
  }, [location.key, currentHref, navigationType, sameScope, loading, error, sourcePending]);
  const rememberViewport = () => rememberPostsCatalogViewport2029({ entryKey: location.key, href: currentHref });
  const goToPage = (nextPage) => {
    rememberViewport();
    const next = new URLSearchParams(searchParams);
    if (nextPage === 1) next.delete("page");
    else next.set("page", String(nextPage));
    updateSearchParams(next);
    document.getElementById("posts-catalog")?.scrollIntoView({ block: "start", behavior: "instant" });
  };

  const submitSearch = event => {
    event.preventDefault();
    rememberViewport();
    const next = new URLSearchParams(searchParams);
    if (draftSearch.trim()) next.set("q", draftSearch.trim()); else next.delete("q");
    next.delete("page");
    updateSearchParams(next);
  };

  const clearSearch = () => {
    rememberViewport();
    const next = new URLSearchParams(searchParams);
    next.delete("q"); next.delete("page");
    updateSearchParams(next);
  };

  return <Sod2029Shell surface="post" title={title} introVariant="none" pageOwnsEmblem={Boolean(taxonomyScope || verifiedOnly)} symbol={<NavigationIcon2029 name="posts" />} status="פוסטים">
    <main ref={catalogRootRef} className={`sod29-posts-library${isTaxonomy ? " is-taxonomy" : ""}`} data-experience-surface="posts-index"
      data-posts-taxonomy={isTaxonomy ? scope.kind : undefined} data-taxonomy-state={isTaxonomy ? loading ? "loading" : error ? "unavailable" : state.taxonomy?.state : undefined}
      onClickCapture={event => capturePostsCatalogDeparture2029(event, { entryKey: location.key, href: currentHref })}>
      <header className="sod29-posts-library-hero" data-experience-capability="posts-index-hero">
        {scope.kind !== "all" ? <Link className="sod29-posts-library-back" to={allPostsHref}><span aria-hidden="true">→</span> לכל הפוסטים</Link> : null}
        <div className="sod29-posts-library-hero-grid">
          <div>
            {isTaxonomy && scope.kind !== "invalid" ? <p className="sod29-posts-taxonomy-label"><NavigationIcon2029 name="layers" size={20} />{taxonomyLabel}</p> : null}
            <RoomTitle help="posts"><h1>{title}</h1></RoomTitle>
            {scope.kind === "all" ? <p className="sod29-posts-library-intro">סיפורים, רמזים וחיבורים שמעוררים התבוננות</p> : null}
            {isTaxonomy && scope.kind !== "invalid" ? <p className="sod29-posts-library-intro">{lectureCatalog ? "קטלוג ההרצאות מתוך הפוסטים שבקטגוריה: תכנים, סרטונים ומקורות כפי שפורסמו, עם חיפוש ועיון לפי עדכון." : scope.kind === "tag" ? "לקרוא ולגלות דרך הפוסטים עם התגית הזו" : "הפוסטים שנאספו תחת הקטגוריה הזו"}</p> : null}
            {researchCategory && <p>{researchCategory.toolNotice}</p>}
            {scope.compatibilityNote ? <p>{scope.compatibilityNote} {scope.seriesLink ? <Link to={scope.seriesLink.href}>{scope.seriesLink.label} ←</Link> : null}</p> : null}
            {scope.sourceLink ? <p><Link className="sod29-posts-library-back" to={scope.sourceLink.href}>{scope.sourceLink.label} ←</Link></p> : null}
            {scope.mediaLinks ? <nav className="sod29-posts-media-switch" aria-label="סוג המדיה">{scope.mediaLinks.map(link => <Link key={link.href} to={link.href}>{link.label} ←</Link>)}</nav> : null}
            <details className="sod29-post-details sod29-library-post-about">
              <summary>על הפוסטים <span aria-hidden="true">⌄</span></summary>
              <p>אירועים · סיפורים · רמזים</p>
              <p>
              סיפור אחד יכול לפתוח כמה כיווני גילוי: אנשים, מקומות, מספרים ומקורות.
              בוחרים חיבור וממשיכים ממנו.
              </p>
              <p>התצוגה כאן היא מבט על הפוסטים; התוכן נשאר של כותביו.</p>
            </details>
          </div>
        </div>
      </header>

      {scope.kind === "series" && scope.key === "dimension-five" && page === 1 && !search ? <div className="sod29-dimension-five-place">
        <React.Suspense fallback={null}>{searchParams.get("demo") ? <DimensionFiveDemo /> : <><p style={{ textAlign: "center", margin: "0 0 12px" }}><Link to="/2029/posts?series=dimension-five&demo=1">הדגמת עדכון אוטומטי, צעד אחר צעד</Link></p><DimensionFiveEntrance /></>}</React.Suspense></div> : null}

      {lectureCatalog && page === 1 && !search ? <LectureFacetedCatalogue2029 scope={scope} onFilterChange={setLectureFiltering} /> : null}

      <form className="sod29-posts-search" role="search" aria-label={isTaxonomy ? `חיפוש פוסטים ב${taxonomyLabel}` : "חיפוש פוסטים וסדרות"} onSubmit={submitSearch}>
        <label htmlFor="posts-search"><NavigationIcon2029 name="search" size={20} /> {isTaxonomy ? `חיפוש לפי כותרת בתוך ה${taxonomyLabel}` : "חיפוש לפי כותרת פוסט או שם סדרה"}</label>
        <div><input id="posts-search" type="search" value={draftSearch} maxLength={120} onChange={event => setDraftSearch(event.target.value)} placeholder={isTaxonomy ? "איזה פוסט תרצו למצוא?" : "מה תרצו לקרוא?"} dir="auto" /><button type="submit">חיפוש</button></div>
        {isTaxonomy && scope.key ? <div className="sod29-posts-taxonomy-filter" aria-label="הבחירה הנוכחית"><span>{taxonomyLabel}: <strong>{scope.key}</strong></span>{search ? <span>חיפוש: <bdi>{search}</bdi></span> : null}</div> : null}
        {search ? <button type="button" onClick={clearSearch}>ניקוי החיפוש</button> : null}
      </form>

      {scope.kind === "all" && !search ? <nav className="sod29-posts-media-switch" aria-label="סוג המדיה"><span>סוג המדיה:</span>
        <Link to={postsMediaHref("posts")}>פוסטים עם וידאו</Link><Link to={postsMediaHref("videos")}>כל הסרטונים</Link></nav> : null}
      {scope.kind === "all" || scope.kind === "series" ? <SeriesEntrances2029 activeKey={scope.kind === "series" ? scope.key : null} search={search} onRead={setSeriesReading} refreshKey={attempt} /> : null}

      {loading || awaitingPageAssignment ? <FrameState kind="loading" title={awaitingPageAssignment && !loading ? `פותח את עמוד ${page} בסדרה` : "פותח את הפוסטים"}>
        {awaitingPageAssignment && !loading ? "משלים את סדר הפוסטים והמקורות בעמוד הזה." : "טוען את המקורות הציבוריים הקיימים."}
      </FrameState> : null}
      {error ? <FrameState kind="error" title="לא הצלחתי לפתוח את הפוסטים">
        <p>{error}</p>
        <button type="button" onClick={() => setAttempt(value => value + 1)}>ניסיון טעינה נוסף</button>
        {page > 1 ? <button type="button" onClick={() => goToPage(1)}>חזרה לפוסטים האחרונים</button> : null}
      </FrameState> : null}
      {mixedSeries ? <SeriesReadingNotice2029 pending={sourcePending} failed={Boolean(sourceFailed)}
        pendingText="טוען את המקור הנוסף בסדרה…"
        failureText="המקור הנוסף בסדרה לא זמין כרגע."
        readyText="הסדרה מסודרת לפי מועד הפרסום במקור."
        retryLabel="ניסיון טעינה נוסף" onRetry={() => setAttempt(value => value + 1)} /> : null}
      {!loading && !error && !hasItems && !sourcePending && !sourceFailed
        ? <FrameState kind="empty" title={taxonomyMissing ? "הבחירה הזו אינה זמינה" : isTaxonomy && search && !taxonomyPageMissing ? "לא נמצאו פוסטים לחיפוש הזה" : "אין פוסטים בעמוד הזה"}>
          {taxonomyMissing ? <p>לא נמצאו פוסטים ציבוריים בכתובת הזו. אפשר להמשיך לעיין <Link to={allPostsHref}>בכל הפוסטים</Link>.</p>
            : page > 1 || taxonomyPageMissing ? <button type="button" onClick={() => goToPage(1)}>חזרה לפוסטים האחרונים</button>
              : isTaxonomy && search ? <><p>אפשר לנסות כותרת אחרת או לחזור לכל הפוסטים ב{taxonomyLabel}.</p><button type="button" onClick={clearSearch}>לכל הפוסטים ב{taxonomyLabel}</button></>
                : "אין כרגע מקורות זמינים להצגה."}
        </FrameState>
        : null}

      {!lectureFiltering && hasItems ? <section id="posts-catalog" className="sod29-posts-library-stage" aria-label={mixedSeries ? "פוסטים ומקורות בסדרה" : "פוסטים"} data-posts-page={page}>
        <div className="sod29-posts-library-stage-head">
          <h2>{lectureCatalog ? search ? "הרצאות שנמצאו" : "קטלוג ההרצאות" : mixedSeries ? "הפוסטים והמקורות בסדרה" : isTaxonomy ? search ? "הפוסטים שנמצאו" : `הפוסטים ב${taxonomyLabel}` : scope.kind === "all" ? "כל הפוסטים" : "הפוסטים בבחירה"}</h2>
          <span><bdi className="sod29-posts-numeric">{state.total}</bdi> {mixedSeries && state.sourceTotal != null ? "פריטים" : "פוסטים"} · עמוד <bdi className="sod29-posts-numeric">{page}</bdi> מתוך <bdi className="sod29-posts-numeric">{pages}</bdi></span>
          <small>{scope.kind === "series" ? "לפי מועד הפרסום במקור" : "הפוסטים האחרונים · לפי עדכון הפוסט"}</small>
        </div>
        <div className="sod29-posts-library-grid">
          {mixedSeries ? mixedItems.map((item, index) => <PostIndexCard key={item.sourceRef} post={posts.find(post => `posts:${post.id}` === item.sourceRef)} seriesItem={item} index={index} />)
            : posts.map((post, index) => <PostIndexCard key={post.id || post.slug} post={post} index={index} publicationOrder={scope.kind === "series"} />)}
        </div>
        <AdSlot place="list" />
      </section> : null}
      {!lectureFiltering && !loading && !error && hasItems ? <nav className="sod29-posts-pagination" aria-label="עמודי הפוסטים">
        <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>פוסטים חדשים יותר</button>
        <span aria-live="polite">עמוד {page} מתוך {pages}</span>
        <button type="button" disabled={page >= pages} onClick={() => goToPage(page + 1)}>פוסטים קודמים</button>
      </nav> : null}
      {!taxonomyScope && !loading && !awaitingPageAssignment && !error && state.total > 0 && ["category", "series"].includes(scope.kind) ? <PostFollowBox variant="2029" scope={scope} source={search ? "posts_search_2029" : scope.kind === "series" ? "posts_series_footer_2029" : "posts_category_footer_2029"} /> : null}
    </main>
  </Sod2029Shell>;
}
