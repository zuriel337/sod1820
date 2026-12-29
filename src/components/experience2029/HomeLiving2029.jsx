import RoyalGaugeSlot2029 from "../gauges2029/RoyalGaugeSlot2029.jsx";
import { OWNER_HALL } from "../../lib/publicLaunch2029.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
// "הבית החי" (ZURIEL 4.12.2026, round 5): the living Home, built on the existing Home data and components. It is rendered by HomeComposition2029 in place of the
// opening/updates/flagship band and the sections it replaces, so every other Home capability keeps its own place below it. Nothing here writes, owns a store or
// invents a number: rows come from the shared Home reads (props) and from the bounded public readers in lib/research/homeLiving2029Readers.js, each admitted when its
// section approaches the screen (Speed Law: this file is its own lazy chunk; no static import joins the shell).
import React, { lazy, Suspense, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { use2029Shell } from "./Sod2029Shell.jsx";
import WatchButton from "../WatchButton.jsx";
import BellGlyph from "../BellGlyph.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useFeatureState } from "../../lib/featureState.js";
import { postFollowLocked } from "../../lib/research/postFollowOpenStore2029.js";
import SeriesBell2029 from "./SeriesBell2029.jsx";
import HomeSearch2029 from "./HomeSearch2029.jsx";
import { sharedFollowIO, usePostFollowing } from "./postFollowShared2029.js";
import { useApproach2029 } from "./useApproach2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { thumb } from "../../lib/img.js";
import { stripHtml } from "../../lib/format.js";
import { publicPostHref } from "../../lib/publicPostUrls.js";
import { HOME_FIRST_WORDS } from "../../lib/homePublicWords2029.js";
import { HOME_LIVING_COPY_HE as T } from "../../lib/homeLivingCopy2029.js";
import {
  treasureCards, treasureHeadline, gematriaIntakes, streamEntries, STREAM_KINDS, numberThread, orbRanks, layersOfValue, numberHref,
} from "../../lib/research/homeLiving2029Model.js";
import { giveBackEmptyPlaces337 } from "./homeRoomPlace337.js";
import "./homeLiving2029.css";
import "./homeWhole337.css";

const RoyalSheet2029 = lazy(() => import("./RoyalSheet2029.jsx"));
const HomeFeaturedPost2029 = lazy(() => import("./HomeFeaturedPost2029.jsx"));
const LatestCipherRowSlot2029 = lazy(() => import("./LatestCipherRowSlot2029.jsx"));
const HomeStreamVideo2029 = lazy(() => import("./HomeStreamVideo2029.jsx"));
const DiscoverySequence2029 = lazy(() => import("./DiscoverySequence2029.jsx"));
const DiscoverySection2029 = lazy(() => import("./DiscoverySection2029.jsx"));
const HomeNewGematria2029 = lazy(() => import("./HomeNewGematria2029.jsx"));
const HomeFallGate2029 = lazy(() => import("./HomeFallGate2029.jsx"));

const clean = value => stripHtml(value == null ? "" : String(value)).replace(/\s+/g, " ").trim();
const when = at => recordTimeLabel(at, "bilingual", "");
const NEW_MS = 7 * 24 * 60 * 60 * 1000;
const isNew = at => { const time = Date.parse(at); return Number.isFinite(time) && Date.now() - time >= 0 && Date.now() - time < NEW_MS; };
const monthLabel = value => {
  const time = Date.parse(value);
  // a month-and-year grouping heading for the thread, not the display of a record's time
  return Number.isFinite(time) ? new Date(time).toLocaleDateString("he-IL", { month: "long", year: "numeric", timeZone: "Asia/Jerusalem" }) : ""; // date-rule-exempt
};
const internal = href => typeof href === "string" && /^\/(?!\/)/.test(href);
function Anchor({ href, children, ...rest }) {
  if (!href) return <span {...rest}>{children}</span>;
  return internal(href) ? <Link to={href} {...rest}>{children}</Link> : <a href={href} {...rest}>{children}</a>;
}
// Bounded copies, the same slots (and widths) the default Home uses for non-LCP media: a thumbnail row (compact) and a card picture (series). The original stays in Storage.
const PIC_SLOTS = {
  compact: { widths: [96, 160], sizes: "64px", quality: 58 },
  series: { widths: [240, 480], sizes: "(max-width: 760px) calc(100vw - 48px), 360px", quality: 62 },
};
function Pic({ src, slot = "series", width = 0, className = "", ...rest }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  // The opening pictures (LCP candidates) ask for one exact width, as before; every other picture takes the bounded srcset of its slot.
  if (width) return <img className={className} src={thumb(src, width, 62)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} {...rest} />;
  const { widths, sizes, quality } = PIC_SLOTS[slot] || PIC_SLOTS.series;
  const first = thumb(src, widths[0], quality);
  const media = !first || first === src ? { src } : { src: first, srcSet: widths.map(width => `${thumb(src, width, quality)} ${width}w`).join(", "), sizes };
  return <img className={className} {...media} data-home-media={slot} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} {...rest} />;
}
/** One quiet bell (the same small 44px outline bell as the series bell; filled + "במעקב" when followed). It opens the Royal sheet with the existing WatchButton (one controller,
 *  the one shared follow I/O, source recorded). Only the reality stream and series are open to guests (WatchButton's own rule); a number or channel follow that the release keeps closed
 *  shows WatchButton's own closed state inside the sheet: the bell never fakes an action. Saved follows are read once, only when a bell is near the screen (Speed Law). */
function Bell({ topic, label, source, why, on }) {
  const { isAdmin } = useAuth();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const guestOpen = topic === "stream:reality" || /^series:/.test(topic);
  const closed = postFollowLocked(isAdmin) && !guestOpen;
  const [slotRef, near] = useApproach2029(!closed);
  const following = usePostFollowing(near && !closed ? [topic] : []);
  const isOn = following === true;
  const close = useCallback(() => setOpen(false), []);
  return <span className="hl29-bell" ref={slotRef}>
    <button type="button" className={`r29-btn is-quiet${isOn ? " is-following" : " is-icon"}`} aria-haspopup="dialog" aria-expanded={open} aria-pressed={isOn}
      aria-label={isOn ? `${on}` : label} title={isOn ? on : label} data-home-living-bell={topic} data-follow-state={closed ? "closed" : isOn ? "following" : "ready"} onClick={() => setOpen(true)}>
      <BellGlyph size={18} filled={isOn} />{isOn ? <span>{T.follow.following}</span> : null}</button>
    {open ? <Suspense fallback={null}><RoyalSheet2029 titleId={titleId} data-sheet="home-living-follow" onClose={close}>
      <h2 id={titleId}>{T.follow.title}</h2>
      <p>{why}</p>
      <div className="r29-check-group" role="group" aria-label={T.follow.group}>
        <WatchButton variant="check2029" topic={topic} source={source} publicFollow noPush followIO={sharedFollowIO} label={label} />
      </div>
      <div className="r29-btn-group"><button type="button" className="r29-btn is-primary" onClick={close}>{T.follow.close}</button></div>
    </RoyalSheet2029></Suspense> : null}
  </span>;
}
function Head({ eyebrow, title, children }) {
  return <header className="hl29-head">{eyebrow ? <div className="hl29-eyebrow">{eyebrow}</div> : null}<div className="hl29-hrow">{title ? <h2>{title}</h2> : null}{children}</div></header>;
}
// Use the shared 256px approach window. Focus, pointer and fragments still admit immediately.
const useAdmitted = useApproach2029;
function useReader(admitted, load, deps = []) {
  const [state, setState] = useState({ status: "idle", data: null });
  useEffect(() => {
    if (!admitted) return undefined;
    const controller = new AbortController();
    setState({ status: "loading", data: null });
    Promise.resolve().then(() => load(controller.signal))
      .then(data => { if (!controller.signal.aborted) setState({ status: "ready", data }); })
      .catch(() => { if (!controller.signal.aborted) setState({ status: "failed", data: null }); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admitted, ...deps]);
  return state;
}
/** The calculator engine's nine methods, loaded only when something needs them (typing, a treasure's verification, the 1237 line). */
function useFastPreview(needed) {
  const [build, setBuild] = useState(null);
  useEffect(() => {
    if (!needed || build) return undefined;
    let live = true;
    import("../../lib/research/calculator2029FastPreview.js").then(module => { if (live) setBuild(() => module.buildCalculator2029FastPreview); }).catch(() => {});
    return () => { live = false; };
  }, [needed, build]);
  return build;
}

/* ───────────────────────── opening ───────────────────────── */
// The two gates beside the search (ZURIEL, 9.12.2026): /start, and the public language introduction (post 5018), the destination /start offers as "שבילי שפה".
const LANGUAGE_GATE = publicPostHref({ slug: "chibur-bein-hasafot-mafteach-lagan" });
function Opening({ lead, midrashOpen, journeyLocked, worldOpen, corePublic, onNavigate }) {
  const crown = <svg className="hl29-crown" viewBox="0 0 40 26" aria-hidden="true"><path d="M3 22 L6 7 L14 15 L20 3 L26 15 L34 7 L37 22 Z M3 24h34" /></svg>;
  return <section className="hl29-open" aria-label={HOME_FIRST_WORDS.heading} data-home-living="opening">
    <div className="hl29-aurora" aria-hidden="true" />
    <div className="hl29-open-mid">
      {crown}
      <h1>{HOME_FIRST_WORDS.heading}</h1>
      <p className="hl29-lead">{T.openLead}</p>
      <p className="hl29-text">{HOME_FIRST_WORDS.lead}</p>
      <HomeSearch2029 onNavigate={onNavigate} />
      <nav className="hl29-gates" aria-label={T.gates} data-home-gates="start-language"><Link to="/start">{T.gateStart}</Link><Link to={LANGUAGE_GATE}>{T.gateLanguage}</Link></nav>
      <nav className="hl29-entries" aria-label={T.entrances}>
        {midrashOpen ? <Link to="/beit-midrash">{T.entryMidrash}</Link> : null}
        {journeyLocked ? null : <Link to="/2029/journey">{T.entryJourney}</Link>}
        {worldOpen ? <Link to="/world">{T.entryWorld}</Link> : null}
        <Link to="/codes">{T.entryCodes}</Link>
        {corePublic ? null : <Link to="/community">{T.entryCommunity}</Link>}
      </nav>
      <nav className="hl29-start" aria-label={HOME_FIRST_WORDS.startLabel}>
        <span>{HOME_FIRST_WORDS.startLabel}</span>{HOME_FIRST_WORDS.start.map(item => <Link key={item.href} to={item.href}>{item.label}</Link>)}
      </nav>
    </div>
    {lead ? <Link className="hl29-window" to={lead.href} aria-label={`${T.latestWindow}: ${lead.title}`} data-home-living-lead={lead.id}>
      <Pic src={lead.coverUrl || lead.imageUrl} width={560} loading="eager" fetchPriority="high" />
      <span className="hl29-cap"><i>{T.latestWindow}</i><b>{clean(lead.title)}</b></span>
    </Link> : null}
  </section>;
}

/* ───────────────────────── "העת הזאת": the discovery's ticker, front card and axis (own lazy chunk; admitted on approach, fixed reserved height) ───────────────────────── */
function ThisTime() {
  const [ref, admitted] = useAdmitted();
  return <section ref={ref} className="hl29-sc hl29-now" id="hl29-now" aria-label="העת הזאת" data-home-living="discovery">
    <Head eyebrow="גילוי חדש" title="העת הזאת" />
    {admitted ? <Suspense fallback={null}><DiscoverySection2029 /></Suspense> : null}
  </section>;
}

/* ───────────────────────── reality map ───────────────────────── */
function RealityMap({ items, spec, families }) {
  const six = items.slice(0, 6);
  if (!six.length || !spec) return null;
  const seriesHref = `/2029/posts?series=${encodeURIComponent(spec.key)}`;
  return <section className="hl29-sc hl29-map" id="hl29-map" aria-label={spec.label} data-home-living="reality-map">
    <Head eyebrow={T.mapEyebrow} title={T.mapTitle}><SeriesBell2029 seriesKey={spec.key} label={spec.label} source="home_living_map" /></Head>
    <div className="hl29-map-grid">
      {six.slice(0, 3).map((item, index) => <Link key={item.sourceRef || item.id} to={item.href} className={`hl29-rc${index === 0 ? " is-big" : ""}`} data-home-living-map-item={item.id}>
        {isNew(item.publishedAt) ? <i className="hl29-new">{T.mapNew}</i> : null}
        <Pic src={item.imageUrl} width={index === 0 ? 720 : 480} loading={index < 2 ? "eager" : "lazy"} />
        <span className="hl29-tx"><b>{clean(item.title)}</b>{item.excerpt ? <small>{clean(item.excerpt).slice(0, 110)}</small> : null}<time dateTime={item.publishedAt}>{when(item.publishedAt)}</time></span>
      </Link>)}
    </div>
    {six.length > 3 ? <ul className="hl29-map-rest" aria-label={T.mapNote}>
      {six.slice(3).map(item => <li key={item.sourceRef || item.id}><Link to={item.href} data-home-living-map-item={item.id}>
        <Pic src={item.imageUrl} slot="compact" /><span><b>{clean(item.title)}</b><time dateTime={item.publishedAt}>{when(item.publishedAt)}</time></span></Link></li>)}
    </ul> : null}
    {families?.rows?.length || families?.soon?.length ? <details className="hl29-fam"><summary>{T.mapFamilies}</summary>
      <ul>{families.rows.map(row => <li key={row.key} data-home-family={row.key}>
        <Link className="hl29-fam-all" to={row.href}>{row.label} ←</Link>
        {row.item ? <Link to={row.item.href} data-home-living-map-item={row.item.id}>{clean(row.item.title)}<time dateTime={row.item.publishedAt}>{when(row.item.publishedAt)}</time></Link> : row.note ? <small>{row.note}</small> : null}</li>)}
        {(families.soon || []).map(family => <li key={family.key} className="is-soon" data-home-family={family.key}><span>{family.label}{family.note ? ` · ${family.note}` : ""}</span></li>)}</ul>
    </details> : null}
    <div className="hl29-more"><span>{T.mapNote}</span><Link to={seriesHref}>{T.mapMore}</Link></div>
  </section>;
}

/* ───────────────────────── videos ───────────────────────── */
function Videos({ videos, href, onNear }) {
  const [ref, near] = useAdmitted();
  useEffect(() => { if (near) onNear?.(true); }, [near, onNear]);
  const three = videos.slice(0, 3);
  if (!three.length) return <section ref={ref} className="hl29-sc hl29-videos is-pending" id="hl29-videos" aria-hidden="true" data-home-living="videos" />;
  return <section ref={ref} className="hl29-sc hl29-videos" id="hl29-videos" aria-label={T.videosEyebrow} data-home-living="videos">
    <Head eyebrow={T.videosEyebrow} title={T.videosTitle} />
    <div className="hl29-vr">
      {three.map(video => <article className="hl29-vc" key={video.id}>
        <Anchor className="hl29-pz" href={video.href} aria-label={video.title}><Pic src={video.imageUrl} /><i className="hl29-play" aria-hidden="true" /></Anchor>
        <div className="hl29-tx"><b>{video.title}</b>{video.publishedAt ? <time dateTime={video.publishedAt}>{when(video.publishedAt)}</time> : null}
          <Anchor className="hl29-lnk" href={video.href}>{T.videosPlay} ←</Anchor></div>
      </article>)}
    </div>
    <div className="hl29-more"><span /><Link to={href}>{T.videosMore}</Link></div>
  </section>;
}

/* ───────────────────────── the Home's inline player ───────────────────────── */
// The ONE inline player of the Home (HomeStreamVideo2029: a thumbnail button first, the player only after a click; no autoplay, nothing preloaded) sits in the living flow right after the videos.
// A plain wrapper, not a labelled section: it never becomes a station of the Home map, and an empty reserve (`.h29-stream-slot` keeps its CLS space) shows no gap label.
// It is admitted when it approaches the screen (the same 256px rule the default layout uses); the direct link to the item's page stays inside the player card.
function InlinePlayer() {
  const [ref, admitted] = useApproach2029(true);
  return <div ref={ref} className="hl29-player h29-stream-slot" data-home-living="stream-video">
    {admitted ? <Suspense fallback={null}><HomeStreamVideo2029 /></Suspense> : null}
  </div>;
}

/* ───────────────────────── royal treasure ───────────────────────── */
function Treasure({ archiveHref }) {
  const [ref, admitted] = useAdmitted();
  const rows = useReader(admitted, async signal => (await import("../../lib/research/homeLiving2029Readers.js")).fetchMarkedTreasures2029({ signal }));
  const build = useFastPreview(rows.status === "ready" && rows.data?.length > 0);
  const cards = useMemo(() => rows.status !== "ready" || !build ? [] : treasureCards(rows.data, { compute: phrase => build(phrase).methods }), [rows, build]);
  const headline = useMemo(() => treasureHeadline(cards), [cards]);
  const empty = rows.status === "failed" || (rows.status === "ready" && !rows.data.length);
  return <section ref={ref} className="hl29-sc hl29-treasure" id="hl29-treasure" aria-label={T.treasureEyebrow} data-home-living="treasure" aria-busy={!empty && !cards.length}>
    <Head eyebrow={T.treasureEyebrow} />
    {empty ? null : headline ? <>
      <Link className="hl29-big is-gold" to={headline.href} aria-label={`${T.treasureToNumber} ${headline.number}`}>{headline.number}</Link>
      <p className="hl29-cap2">{headline.count > 1 ? `${headline.count} מתוך ${headline.total} אוצרות מצביעים על המספר הזה` : T.treasureHeadline}</p>
      <p className="hl29-note">{T.treasureLead}</p>
      <div className="hl29-tr-grid">
        {cards.map(card => <article className="hl29-tk" key={card.id}>
          <Anchor className="hl29-im" href={card.href} aria-label={card.title}><Pic src={card.imageUrl} /></Anchor>
          <div className="hl29-tx">
            <span className="hl29-ph">{card.title}{card.month ? ` · ${monthLabel(card.month)}` : ""}</span>
            <p className="hl29-quote"><span className="hl29-tag">{T.treasureNote}</span>{card.note}</p>
            {card.marks.map((mark, index) => <div className="hl29-mk" key={`${mark.number}:${mark.phrase || ""}`}>
              <Link className="hl29-nn" to={mark.href} aria-label={`${T.treasureToNumber} ${mark.number}`}>{mark.number}</Link>
              <div>
                {mark.verification.state === "product" ? <>
                  <p className="hl29-eq" dir="rtl"><span className="hl29-tag is-calc">{T.treasureProduct}</span><bdi>{mark.verification.equation}</bdi></p>
                  <details className="hl29-how"><summary>{T.treasureHow}</summary><p className="hl29-ex">{mark.verification.reason}. {T.treasureProductWhy}</p></details>
                </> : <p className="hl29-ex"><span className={`hl29-tag ${mark.verification.state === "verified" ? "is-calc" : "is-hint"}`}>{mark.verification.state === "verified" ? T.treasureVerified : T.treasureUnverified}</span>{mark.verification.reason}</p>}
                <div className="hl29-hrow"><Link className="hl29-go" to={mark.href}>{T.treasureToNumber} {mark.number} ←</Link>
                  {card.marks.findIndex(other => other.number === mark.number) === index ? <Bell topic={`number:${mark.number}`} source="home_living_treasure" label={T.follow.number(mark.number)} on={T.follow.numberOn(mark.number)} why={T.follow.numberWhy} /> : null}</div>
              </div>
            </div>)}
          </div>
        </article>)}
      </div>
      <p className="hl29-note">{T.treasureFootnote}</p>
      <div className="hl29-more"><span /><Link to={archiveHref}>{T.treasureAll}</Link></div>
    </> : <div className="hl29-reserve" aria-hidden="true" />}
  </section>;
}

/** One day's gematria intake: the collapsed card (6) and, on demand, the rest of the SAME day for every writer, each with the verified method the row records. */
function GemGroup({ group }) {
  const [open, setOpen] = useState(false);
  const extra = group.count - group.items.length;
  const items = open ? [...group.items, ...(group.rest || [])] : group.items;
  const hidden = extra - (open ? (group.rest || []).length : 0);
  return <span className="hl29-gems" data-home-living-gem-open={open ? "true" : "false"}>
    {items.map(item => <Link key={item.phrase} to={item.href}><b>{item.value}</b> {item.phrase}{item.method ? <small className="hl29-gm" title={`${item.method.label} ${item.method.value}`}>{item.method.label} {item.method.value}</small> : null}</Link>)}
    {extra > 0 && (group.rest || []).length ? <button type="button" className="hl29-gm-more" aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? T.gemLess : T.gemMore(extra)}</button> : (extra > 0 ? <em>+{extra}</em> : null)}
    {open && hidden > 0 ? <em>+{hidden}</em> : null}
  </span>;
}

/* ───────────────────────── live stream ───────────────────────── */
function Stream({ own, external, onOpenNow }) {
  const { openAttention, experience } = use2029Shell();
  const [ref, admitted] = useAdmitted();
  const gem = useReader(admitted, async () => gematriaIntakes(await (await import("../gauges2029/gaugeReaders2029.js")).latestWords()));
  const orGeula = useReader(admitted, async signal => (await (await import("../../lib/research/homeLiving2029Readers.js")).fetchProcessedOrGeula2029({ signal })).items);
  const [filter, setFilter] = useState("all");
  const [shown, setShown] = useState(8);
  const entries = useMemo(() => streamEntries({ own, external, gem: gem.data || [], orGeula: orGeula.data || [] }), [own, external, gem.data, orGeula.data]);
  const list = entries.filter(row => filter === "all" || row.kind === filter);
  return <section ref={ref} className="hl29-sc hl29-stream" id="hl29-stream" aria-label={T.streamTitle} data-home-living="stream">
    <Head eyebrow={<><span className="hl29-pulse-dot" aria-hidden="true" /> {T.streamEyebrow}</>} title={T.streamTitle}>
      <Bell topic="stream:reality" source="home_living_stream" label={T.follow.stream} on={T.follow.streamOn} why={T.follow.streamWhy} />
    </Head>
    <div className="hl29-flt" role="group" aria-label={T.streamFilters}>
      {STREAM_KINDS.map(([key, label]) => <button key={key} type="button" className="r29-chip" aria-pressed={filter === key} onClick={() => { setFilter(key); setShown(8); }}>{label}</button>)}
    </div>
    <ol className="hl29-spine" aria-live="polite">
      {list.slice(0, shown).map(row => <li key={row.id} className={`is-${row.kind}`} data-home-living-stream-kind={row.kind}>
        <time dateTime={row.at}>{when(row.at)}</time>
        <span className="hl29-lbl">{row.label}</span>
        {row.kind === "gem"
          ? <GemGroup group={row.group} />
          : <Anchor className="hl29-row-link" href={row.href}>{row.thumb ? <Pic src={row.thumb} slot="compact" className="hl29-th" /> : null}<b>{clean(row.title)}</b></Anchor>}
      </li>)}
      {!list.length ? <li className="hl29-empty">{admitted && (gem.status === "loading" || orGeula.status === "loading") ? T.loading : T.streamEmpty}</li> : null}
    </ol>
    {list.length > shown ? <button type="button" className="hl29-moreb r29-btn is-quiet" onClick={() => setShown(count => count + 8)}>{T.streamMore}</button> : null}
    {onOpenNow ? <button type="button" className="hl29-moreb r29-btn is-quiet" data-home-open-now="living" onClick={experience ? openAttention : onOpenNow}>{T.streamNow}</button> : null}
    <p className="hl29-note">{T.streamNote}</p>
  </section>;
}

/* ───────────────────────── number thread ───────────────────────── */
function Thread() {
  const [ref, admitted] = useAdmitted();
  const posts = useReader(admitted, async () => {
    const { getPostsFromSupabase } = await import("../../lib/supabaseApi2029.js");
    return (await getPostsFromSupabase({ limit: 14, tag: "מפת המציאות" })).posts || [];
  });
  const beads = useMemo(() => numberThread(posts.data || [], { hrefOf: publicPostHref }), [posts.data]);
  const [open, setOpen] = useState(null);
  if (posts.status === "ready" && !beads.length) return <section ref={ref} className="hl29-reserve-sec" aria-hidden="true" />;
  return <section ref={ref} className="hl29-sc hl29-thread" id="hl29-thread" aria-label={T.threadEyebrow} data-home-living="thread">
    <Head eyebrow={T.threadEyebrow} title={T.threadTitle} />
    <p className="hl29-note">{T.threadLead}</p>
    <ol className="hl29-beads">
      {beads.map(bead => <li key={bead.number} aria-expanded={open === bead.number}>
        <button type="button" className="r29-btn is-quiet" aria-expanded={open === bead.number} onClick={() => setOpen(open === bead.number ? null : bead.number)}>
          <span className="hl29-bead" style={{ "--n": Math.min(1, bead.count / 4) }} aria-hidden="true" /><b>{bead.number}</b><small>{bead.count > 1 ? `${bead.count} ${T.threadPosts}` : T.threadOne}</small>
        </button>
        {open === bead.number ? <div className="hl29-pn">
          {bead.posts.map(post => <Link key={post.slug} to={post.href}>{post.title}<small>{when(post.date)}</small></Link>)}
          <Link className="hl29-go" to={bead.href}>{T.treasureToNumber} {bead.number} ←</Link>
        </div> : null}
      </li>)}
    </ol>
    <p className="hl29-note">{T.threadNote}</p>
  </section>;
}

/* ───────────────────────── calculator ───────────────────────── */
const CHIPS = Object.freeze(["משיח", "דוד", "גאולה", "התגלות"]);
function Calculator() {
  const [ref, admitted] = useAdmitted();
  const [text, setText] = useState("");
  const build = useFastPreview(admitted || text.trim().length > 0);
  const methods = useMemo(() => text.trim() && build ? build(text).methods : [], [text, build]);
  return <section ref={ref} className="hl29-sc hl29-calc" id="hl29-calc" aria-label={T.calcEyebrow} data-home-living="calculator" data-experience-capability="home-gematria-fast-core">
    <Head eyebrow={T.calcEyebrow} />
    <input value={text} onChange={event => setText(event.target.value)} placeholder={T.calcPlaceholder} aria-label={T.calcLabel} dir="rtl" autoComplete="off" spellCheck="false" />
    <div className="hl29-cg" aria-label={T.calcGrid}>
      {methods.map(method => <div key={method.methodKey} className="hl29-cm"><span>{method.displayLabel}</span><b>{method.computedValue ?? "—"}</b></div>)}
      {!methods.length ? <p className="hl29-note">{T.calcIdle}</p> : null}
    </div>
    <div className="hl29-calc-meta"><span>{text.trim() ? T.calcPreview : ""}</span>
      <Link to={text.trim() ? `/gematria?q=${encodeURIComponent(text.trim())}` : "/gematria"}>{T.calcOpen}</Link></div>
    <div className="hl29-chips">{CHIPS.map(word => <button key={word} type="button" className="r29-btn is-quiet" onClick={() => setText(word)}>{word}</button>)}</div>
  </section>;
}

/* ───────────────────────── pulse ───────────────────────── */
function Pulse({ systemPulse }) {
  const [ref, admitted] = useAdmitted();
  const pulse = useReader(admitted, async () => (await import("../../lib/researchPulse2029.js")).readAdaptivePulse());
  const [mod, setMod] = useState(null);
  useEffect(() => { if (admitted) import("../../lib/researchPulse2029.js").then(setMod).catch(() => {}); }, [admitted]);
  const data = pulse.data?.data || null;
  const numbers = useMemo(() => mod && data ? orbRanks(mod.recentNumbers2029(Array.isArray(data.numbers) ? data.numbers : []).map(item => item?.n).filter(n => Number.isSafeInteger(n) && n > 0), { max: 6 }) : [], [mod, data]);
  const content = useMemo(() => mod && data && Array.isArray(data.content) ? { items: data.content.slice(0, 6), levels: mod.pulseLevels2029(data.content.slice(0, 6)) } : { items: [], levels: new Map() }, [mod, data]);
  const corpus = Number(systemPulse?.corpusTotal), added = Number(systemPulse?.corpusAdded7d);
  const bars = { high: 5, mid: 3, low: 1 };
  return <section ref={ref} className="hl29-sc hl29-pulse" id="hl29-pulse" aria-label={T.pulseEyebrow} data-home-living="pulse">
    <Head eyebrow={<><span className="hl29-pulse-dot" aria-hidden="true" /> {T.pulseEyebrow}{pulse.data?.label ? ` · ${pulse.data.label}` : ""}</>} />
    {Number.isFinite(corpus) && corpus > 0 ? <><div className="hl29-big">{corpus.toLocaleString("he-IL")}</div>
      <p className="hl29-cap2"><b>{T.pulseCorpus}</b>{added > 0 ? ` · +${added.toLocaleString("he-IL")} ${T.pulseAdded}` : ""}</p></> : null}
    {numbers.length ? <><div className="hl29-sublbl">{T.pulseNumbers}</div>
      <div className="hl29-orbs">{numbers.map(orb => <Link key={orb.number} to={orb.href} style={{ "--i": orb.intensity }} aria-label={String(orb.number)}>{orb.number}</Link>)}</div></> : null}
    {content.items.length ? <><div className="hl29-sublbl">{T.pulseRead}</div>
      <ul className="hl29-mt">{content.items.map(item => { const level = content.levels.get(item)?.[0] || "low"; return <li key={item.href}>
        <Link to={item.href}>{item.title}</Link><span className="hl29-lv" role="img" aria-label={`${T.levels[level]}`}>{[1, 2, 3, 4, 5].map(k => <i key={k} className={k <= bars[level] ? "on" : ""} />)}</span></li>; })}</ul></> : null}
    <p className="hl29-note">{T.pulseNote}</p>
    <div className="hl29-more"><span /><Link to="/stats">{T.pulseAll}</Link></div>
  </section>;
}

/* ───────────────────────── Or HaGeula ───────────────────────── */
function OrGeula() {
  const [ref, admitted] = useAdmitted();
  const stories = useReader(admitted, async signal => (await (await import("../../lib/research/homeLiving2029Readers.js")).fetchProcessedOrGeula2029({ signal })).items);
  const items = (stories.data || []).slice(0, 10);
  return <section ref={ref} className="hl29-sc hl29-or" id="hl29-or" aria-label={T.orEyebrow} data-home-living="or-geula">
    <div className="hl29-rays" aria-hidden="true" />
    <Head eyebrow={T.orEyebrow}><Bell topic="channel:or-geula" source="home_living_or_geula" label={T.follow.channel} on={T.follow.channelOn} why={T.follow.channelWhy} /></Head>
    <span className="hl29-src">{T.orSource}</span>
    <span className="hl29-proc">{T.orProcessed}</span>
    {items.length ? <ul className="hl29-reel" tabIndex={0} aria-label={T.orReel}>
      {items.map(item => <li key={item.id}><Link to={item.href} data-home-living-or-item={item.id}>
        <Pic src={item.posterHref} /><span className="hl29-in">{item.processing && <i>{item.processing === "ai" ? T.orAi : T.orSourceTitle}</i>}<b>{clean(item.title)}</b>
          {item.speaker || item.credit ? <small>{[item.speaker, item.credit].filter(Boolean).join(" · ")}</small> : null}<time dateTime={item.at}>{when(item.at)}</time></span></Link></li>)}
    </ul> : <div className="hl29-reserve" aria-hidden="true" />}
    <Link className="hl29-lnk" to="/or-geula">{T.orAll}</Link>
  </section>;
}

/* ───────────────────────── 1237 ───────────────────────── */
const REVEAL_VALUE = 1237;
function Revelation() {
  const [ref, admitted] = useAdmitted();
  const rows = useReader(admitted, async signal => (await import("../../lib/research/homeLiving2029Readers.js")).fetchPhrasesOfValue2029(REVEAL_VALUE, { signal }));
  const build = useFastPreview(admitted);
  const layers = useMemo(() => layersOfValue(rows.data || [], REVEAL_VALUE), [rows.data]);
  const word = useMemo(() => {
    if (!build) return null;
    const methods = build("התגלות").methods;
    const regular = methods.find(method => method.methodKey === "רגיל")?.computedValue;
    const hit = methods.find(method => method.methodKey !== "רגיל" && Number(method.computedValue) === REVEAL_VALUE);
    return hit && regular != null ? { regular, hit: hit.displayLabel } : null;
  }, [build]);
  return <section ref={ref} className="hl29-sc hl29-rev" id="hl29-rev" aria-label={String(REVEAL_VALUE)} data-home-living="1237">
    <Link className="hl29-big is-rev" to={numberHref(REVEAL_VALUE)} aria-label={`${T.revNumber} ${REVEAL_VALUE}`}>{REVEAL_VALUE}</Link>
    <p className="hl29-cap2">{T.revTitle}{word ? ` · ״התגלות״ = ${word.regular} ${T.revLabelRagil} · ${REVEAL_VALUE} ב${word.hit}` : ""}</p>
    {layers.length ? <ul className="hl29-layers" aria-label={T.revLayers}>
      {layers.map(layer => <li key={layer.key}><b>{layer.label}</b>
        <span>{layer.items.map(item => <Link key={item.phrase} to={item.href}>{item.phrase}</Link>)}</span></li>)}
    </ul> : <div className="hl29-reserve" aria-hidden="true" />}
    <Link className="hl29-go" to={numberHref(REVEAL_VALUE)}>{T.revNumber} {REVEAL_VALUE} ←</Link>
  </section>;
}

/* ───────────────────────── world ───────────────────────── */
function World({ notable, notableLoading, people, worldOpen, corePublic, onNear }) {
  const enabled = worldOpen && !corePublic;
  const [ref, near] = useAdmitted(enabled);
  useEffect(() => { if (near) onNear?.(true); }, [near, onNear]);
  const writers = people.slice(0, 6);
  if (!enabled || (near && !notable.length && !writers.length && !notableLoading)) return null;
  return <section ref={ref} className="hl29-sc hl29-world" id="hl29-world" aria-label={T.worldTitle} data-home-living="world">
    <Head eyebrow={T.worldEyebrow} title={T.worldTitle} />
    {notable.length ? <><div className="hl29-sublbl">{T.worldConv}</div>
      <ul className="hl29-cl">{notable.slice(0, 4).map(card => <li key={card.id}><Link to={card.href}><b>{clean(card.label)}</b>
        {card.numbers?.length ? <span className="hl29-nums">{card.numbers.slice(0, 4).map(n => <i key={n}>{n}</i>)}</span> : null}</Link></li>)}</ul>
      {worldOpen ? <Link className="hl29-lnk" to="/world#world-all-convergences">{T.worldConvAll}</Link> : null}</> : null}
    {writers.length && !corePublic ? <><div className="hl29-sublbl">{T.worldWriters}</div>
      <ul className="hl29-pp">{writers.map(person => <li key={person.id}><Link to={person.slug ? `/researcher/${encodeURIComponent(person.slug)}` : "/community/researchers"}>
        {person.displayName}<small>{person.role || ""}</small></Link></li>)}</ul>
      <Link className="hl29-lnk" to="/community/researchers">{T.worldWritersAll}</Link></> : null}
    {worldOpen ? <Link className="hl29-go" to="/world">{T.worldAll}</Link> : null}
  </section>;
}

/* ───────────────────────── ciphers, gate, contact ───────────────────────── */
function Ciphers({ elsEntry }) {
  const [ref, admitted] = useAdmitted();
  return <section ref={ref} className="hl29-sc hl29-cipher" id="hl29-cipher" aria-label={T.cipherEyebrow} data-home-living="ciphers">
    <Head eyebrow={T.cipherEyebrow}><Link className="hl29-lnk" to="/codes">{T.cipherLibrary}</Link></Head>
    {elsEntry && admitted ? <div className="hl29-els">{elsEntry}</div> : <div className="hl29-reserve" aria-hidden="true" />}
    <p className="hl29-amb">{T.cipherAmbition}</p>
    {admitted ? <Suspense fallback={null}><LatestCipherRowSlot2029 showLogo /></Suspense> : null}
    <p className="hl29-note">{T.cipherNote}</p>
    <a className="hl29-go" href="#home-newsletter">{T.cipherSignup}</a>
  </section>;
}
function Gate() {
  return <section className="hl29-sc hl29-gate" aria-label={T.gateEyebrow} data-home-living="research-gate">
    <Head eyebrow={T.gateEyebrow} title={T.gateTitle} />
    <Link className="hl29-go is-strong" to="/research">{T.gateGo}</Link>
    <p className="hl29-note">{T.gateNote}</p>
    <a className="hl29-lnk" href="/map">{T.gateMap}</a>
  </section>;
}
function Contact() {
  return <section className="hl29-sc hl29-contact" aria-label={T.contactLink} data-home-living="contact">
    <span>{T.contactLine}</span><Link to="/contact">{T.contactLink}</Link><Link to="/contact">{T.contactOwner}</Link>
  </section>;
}

/* Return to the reading place: the sections that fill from a reader remember the height they had when the visitor left (sessionStorage, this tab only), so coming back
 * lays the page out at its old size before the first paint and the existing history restore (RouteScrollReset2029) lands on the same content instead of a shorter page. */
const MEMORY_KEY = "sod2029:home-living-heights";
const MEMORY_SECTIONS = new Set(["reality-map", "discovery", "videos", "treasure", "pulse", "or-geula", "1237", "world", "continuity", "ciphers", "featured", "research-gate"]);
const readMemory = () => { try { const value = JSON.parse(window.sessionStorage.getItem(MEMORY_KEY) || "{}"); return value && typeof value === "object" ? value : {}; } catch { return {}; } };
function useHeightMemory(rootRef) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return undefined;
    const side = window.innerWidth >= 900 ? "w" : "n";
    const memory = readMemory();
    const live = {};
    const seen = new WeakSet();
    const latest = element => element.hasAttribute("data-home-top-updates");
    const keyOf = element => `${element.dataset.homeLiving}@${side}`;
    // ResizeObserver delivers the real border box before paint. Avoid forcing
    // a synchronous layout on mount or whenever an earlier write dirties it.
    const observer = new ResizeObserver(entries => {
      for (const { target, borderBoxSize, contentRect } of entries) {
        const box = borderBoxSize?.[0];
        let key = keyOf(target);
        if (latest(target)) {
          const width = Math.round(box?.inlineSize ?? contentRect.width);
          key = `latest-box@${width}`;
          if (target.getAttribute("aria-busy") !== "false") {
            const reserve = Number(memory[key]);
            if (reserve >= 120 && reserve <= 6000) {
              if (target.dataset.reserveWidth !== String(width)) {
                target.style.setProperty("--latest-reserve", `${reserve}px`);
                target.dataset.reserveWidth = String(width);
              }
            } else if (target.hasAttribute("data-reserve-width")) {
              target.style.removeProperty("--latest-reserve");
              delete target.dataset.reserveWidth;
            }
            continue;
          }
        }
        live[key] = Math.round(box?.blockSize ?? target.getBoundingClientRect().height);
      }
    });
    const adopt = element => {
      if (seen.has(element) || (!latest(element) && !MEMORY_SECTIONS.has(element.dataset.homeLiving))) return;
      seen.add(element);
      const remembered = !latest(element) && Number(memory[keyOf(element)]);
      if (remembered >= 120 && remembered <= 6000) element.style.minBlockSize = `${remembered}px`;
      observer.observe(element);
    };
    const scan = () => root.querySelectorAll(":scope > [data-home-top-updates], :scope > [data-home-living], :scope > .hl29-trio > [data-home-living]").forEach(adopt);
    const children = new MutationObserver(scan);
    scan();
    children.observe(root, { childList: true });
    const save = () => { try { window.sessionStorage.setItem(MEMORY_KEY, JSON.stringify({ ...readMemory(), ...live })); } catch { /* private mode: no memory, the CSS defaults apply */ } };
    window.addEventListener("pagehide", save);
    return () => { window.removeEventListener("pagehide", save); children.disconnect(); observer.disconnect(); save(); };
  }, [rootRef]);
}

/* ───────────────────────── composition ───────────────────────── */
export default function HomeLiving2029({
  gateHome, front337=[], category337=[], target337, primarySeries, primarySpec, videoModels = [], videosHref = "/2029/posts?category=וידאו", ownModels = [], externalModels = [], systemPulse = null,
  notable = [], notableLoading = false, people = [], midrashOpen = false, journeyLocked = false, worldOpen = false, corePublic = false, orGeulaOpen = true,
  archiveHref = "/archive?tab=cascade", onNavigate, onOpenNow = null, onWorldNear = null, showSections = true, onOpeningReady = null, onVideosNear = null, onFeaturedNear = null, featured = null, mediaFor = null, elsEntry = null, continuity = null, otherSeries = null, buildingNote = null, families = null, latestUpdates = null,
}) {
  const mapItems = useMemo(() => Array.isArray(primarySeries?.items) ? primarySeries.items : [], [primarySeries]);
  const rootRef = useRef(null);
  useHeightMemory(rootRef);
  // Paint the interactive opening and live updates before reconciling
  // offscreen tools. Fragments must find their targets on the first commit.
  useEffect(() => {
    if (!onOpeningReady) return;
    let idle;
    const mount = () => React.startTransition(() => onOpeningReady(true));
    // Keep the first interactive frame free for hit testing and scroll
    // restoration. Never wait indefinitely for an idle browser.
    const frame = requestAnimationFrame(() => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(mount, { timeout: 180 });
      else mount();
    });
    return () => {
      cancelAnimationFrame(frame);
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
  }, [onOpeningReady]);
  const books = useFeatureState("lock_books", { requireFlag: true });
  const [featuredRef, featuredNear] = useAdmitted(showSections && Boolean(featured));
  useEffect(() => { if (featuredNear) onFeaturedNear?.(true); }, [featuredNear, onFeaturedNear]);
  if (gateHome) return <div className="hl29 r29" ref={rootRef} lang={T.lang} dir={T.dir} data-experience-capability="home-living">
    {shortFront337(mapItems, front337, latestUpdates, onNavigate, showSections, worldOpen, category337, target337, orGeulaOpen, primarySpec, !books.loading && books.allowed)}
  </div>;
  return <div className="hl29 r29" ref={rootRef} lang={T.lang} dir={T.dir} data-experience-capability="home-living">
    <Opening lead={mapItems[0] || null} midrashOpen={midrashOpen} journeyLocked={journeyLocked} worldOpen={worldOpen} corePublic={corePublic} onNavigate={onNavigate} />
    {latestUpdates}
    {showSections && <>
    <ThisTime />
    {buildingNote}
    <RealityMap items={mapItems} spec={primarySpec} families={families} />
    <Videos onNear={onVideosNear} videos={videoModels} href={videosHref} />
    <InlinePlayer />
    <Treasure archiveHref={archiveHref} />
    <Stream own={ownModels} external={externalModels} onOpenNow={onOpenNow} />
    <div className="hl29-trio">
      <Thread />
      <Calculator />
      <Pulse systemPulse={systemPulse} />
    </div>
    {orGeulaOpen ? <OrGeula /> : null}
    <Revelation />
    <World notable={notable} notableLoading={notableLoading} people={people} worldOpen={worldOpen} corePublic={corePublic} onNear={onWorldNear} />
    {continuity || otherSeries ? <section className="hl29-sc hl29-cont" aria-label={T.contTitle} data-home-living="continuity">
      <Head eyebrow={T.contEyebrow} title={T.contTitle} />{continuity}{otherSeries}</section> : null}
    <Ciphers elsEntry={elsEntry} />
    <Gate />
    {featured ? <section ref={featuredRef} className="hl29-sc hl29-featured" aria-label={T.featured} data-home-living="featured"><Suspense fallback={null}><HomeFeaturedPost2029 state={featured} mediaFor={mediaFor} /></Suspense></section> : null}
    <Contact />
    </>}
  </div>;
}

import * as L from 'react/jsx-runtime';
const HomeNotice337 = lazy(() => import("./HomeNotice2029.jsx"));
const HomeStories337 = lazy(() => import("./HomeOrGeulaStories2029.jsx").then(m => ({default:m.ChatStories2029})));
function shortFront337(series, feed, updates, navigate, ready, worldOpen, category, target, orGeulaOpen, spec, booksOpen) {
  const h = L.jsx, many = L.jsxs;
  const icon = (path,box='0 0 24 24') => h('svg', {viewBox:box, 'aria-hidden':true, fill:'none', stroke:'currentColor',strokeWidth:1.5,strokeLinecap:'round',strokeLinejoin:'round',children:h('path',{d:path})});
  const gate = (href,label,path) => many(Link,{to:href, children:[icon(path),label]});
  const known=new Set((feed||[]).flatMap(m=>[m.href,m.title].filter(Boolean)));
  const mapped=series.filter(a=>a.href&&a.title);
  const pick=mapped.find(a=>!known.has(a.href)&&!known.has(a.title))||mapped[0];
  const opening=many('section',{className:'entry337', 'aria-label':HOME_FIRST_WORDS.heading, children:[
    h('h1',{children:h('span',{children:'סוד 1820'})}),
    many('nav',{className:'doors337','aria-label':T.gates,'data-home-gates':'start-language',children:[
      gate('/start',T.gateStart,'M4 20V9a8 8 0 0 1 16 0v11M2 20h20M8 20V10a4 4 0 0 1 8 0v10M12 2v2'),
      gate(LANGUAGE_GATE,T.gateLanguage,'M3 5h11M8 2v3M12 5q-1 8-9 12M5 9q2 5 6 6M12 21l5-12 5 12M14 17h6')
    ]})
  ]});
  // The reality-map region is always present: until its catalog answers (or if it cannot) it leads to the whole series.
  const chosen=h('section',{'aria-label':'מפת המציאות','data-home-flagship':'true',children:many(Link,{className:'pick337',to:pick?.href||(spec?'/2029/posts?series='+encodeURIComponent(spec.key):'/post'),children:[
    many('svg',{viewBox:'0 0 120 120',fill:'none',stroke:'currentColor','aria-hidden':true,children:[
      ...[55,50,43,13].map(r=>h('circle',{cx:60,cy:60,r,strokeWidth:.7,strokeDasharray:r===50?'1 3':undefined},r)),
      ...[...Array(12).keys()].map(n=>h('ellipse',{cx:60,cy:60,rx:16,ry:43,transform:'rotate('+n*15+' 60 60)',strokeWidth:.65,opacity:.62},'a'+n)),
      h('path',{d:'M60 43 Q61 59 77 60 Q61 61 60 77 Q59 61 43 60 Q59 59 60 43',fill:'currentColor'})
    ]}),
    many('span',{children:[h('small',{children:pick?'גילוי נבחר מתוך מפת המציאות':'סדרה מתעדכנת'}),h('strong',{children:pick?clean(pick.title):'מפת המציאות'}),h('em',{children:pick?'לקריאה ←':T.mapMore})]})
  ]})});
  // The year window and the river entry stand before the stream (ZURIEL 23.12.2026, journal 806521a7), after the open rooms (ZURIEL 24.12.2026). Their place is held before they load.
  const thisTime=h('div',{id:'hl29-now',className:'time337','data-home-living':'discovery',style:{minHeight:420},children:h(Suspense,{fallback:null,children:h(TimeWindow337,{})})});
  const riverEntry=h('div',{className:'seqentry337',style:{minHeight:92},id:'home-river-entry',children:h(Suspense,{fallback:null,children:h(DiscoverySequence2029,{})})});
   // Preview for acceptance: the open rooms, year window, river, reality stream, search, Remez community.
   // ZURIEL 24.12.2026: the newest gematria, one short row before the stream. Its place is held before it loads.
   const newest=h('div',{className:'newgem337',id:'home-new-gematria',children:h(Suspense,{fallback:null,children:h(HomeNewGematria2029,{})})});
   // ZURIEL 24.12.2026: the royal entrance to the waterfall of hints, under the river entry. Its place is held before it loads.
   const fallGate=h('div',{className:'fallgate337',id:'home-fall-gate',children:h(Suspense,{fallback:null,children:h(HomeFallGate2029,{})})});
   const afterUpdates=many(L.Fragment,{children:[updates,h('div',{className:'notice337',id:'home-newsletter',children:h(Suspense,{fallback:null,children:h(HomeNotice337,{})})})]});
   return many(L.Fragment,{children:[opening,
   // ZURIEL 28.12.2026: the latest updates are back at the top. They stand right under the open rooms, which the document draws from the first paint
   // (royal-home-opening.mjs): above them they would push the drawn rooms down, and under the gates of the Hall they would be pushed when those arrive.
   // ZURIEL 29.12.2026: a word from the system right after the updates, while rooms are still opening. Its place is held before it loads.
   document.documentElement.dataset.palace337 ? h(PalaceReview337,{under:afterUpdates}) : afterUpdates, thisTime, riverEntry, fallGate, newest,
   worldOpen&&h(Near337,{id:'arrivals',force:!!target,children:h(River337,{compact337:true,targetImageId:target})}),
   // ZURIEL 24.12.2026: the book stands on the Home, after the reality stream, only while the Books are open; its scene loads when the row comes near.
   booksOpen&&h(Near337,{id:'ahavat-torah',force:location.hash==='#ahavat-torah',children:h(BookPromo337,{})}),
   // ZURIEL 24.12.2026: the search does not lead the Home. It waits below the open rooms, the Hall's gates and the reality stream, whole as it was.
   h('div',{className:'seek337',children:h(HomeSearch2029,{onNavigate:navigate})}),
   // ZURIEL 25.12.2026: the gauge is not at the head of the Home. It stands under the search: what was searched, and the latest gematrias.
   h(RoyalGaugeSlot2029,{screen:'home'}),
   h(Near337,{id:'home-dimension-five',children:h(Five337,{surface:'home',category337:category})}),
   orGeulaOpen&&h(Near337,{id:'home-or-geula',children:h(HomeStories337,{entry:'home'})}),
   ready?chosen:null]});
}

// ZURIEL 337, 22.12.2026: the Home front shows only rooms a visitor can open now: the number page, the calculator and, once the Hall's public
// switch is open, the new letters lab beside them and the Hall's four gates (their
// place is kept while the switch is read).
const HallGates337=lazy(()=>import("../heichal/royal20/Hall.jsx").then(m=>({default:m.HomeGates})));
const HallDoors20=OWNER_HALL ? HallGates337 : null;
/** The open rooms, what stands right under them, and the gates of the Hall. */
function PalaceReview337({ under }) {
 const { hallPublic }=use2029Shell();
 const h=L.jsx, many=L.jsxs, doc=document.documentElement;
 const [variant, select]=React.useState(doc.dataset.palace337);
 const front=React.useRef(null);
 React.useEffect(()=>giveBackEmptyPlaces337(front.current.closest('.hl29')||front.current),[]);
 const choose=n=>{doc.dataset.palace337=n;select(n)};
 const link=(to,art,label,copy,fresh)=>many(to?Link:'div',{...(to?{to}:{style:{visibility:'hidden'},'aria-hidden':true}),className:'palace-door337',children:[
   fresh&&h('em',{children:fresh}),
   h('div',{className:'symbol337','aria-hidden':true,children:art}),
   h('strong',{children:label}),many('span',{children:[copy,h('b',{'aria-hidden':true,children:' ←'})]})
 ]});
 return many('div',{className:'review337',ref:front,children:[
   HallDoors20 ? <Suspense fallback={<Link className="gates-loading337" to="/?royal-room=heichal">{T.hallPassage}</Link>}>
    <HallDoors20/>
    <Link className="number-passage20" to="/number/358?focus=משיח&method=רגיל"><strong>358</strong> {T.numberPassage}</Link>
   </Suspense> : many('section',{className:'announce337','aria-labelledby':'news337',children:[
     h('h2',{id:'news337',children:T.openRooms}),
     many('div',{className:'passages337',children:[
       link('/number/358?focus=משיח&method=רגיל',h('b',{dir:'ltr',children:'358'}),'דף המספר','לחקירת משיח'),
       link('/gematria',h(NavigationIcon2029,{name:'calculator',size:44}),'מחשבון גימטריה','לשם או ביטוי'),
       hallPublic!==false && link(hallPublic?'/heichal?lab=gematria':null,h(NavigationIcon2029,{name:'letters',size:44}),'מעבדת האותיות','מילויים וחתכים',T.fresh)
     ]})
   ]}),
   under,
   !HallDoors20 && hallPublic!==false && h(Suspense,{fallback:h('div',{className:'gates-loading337'}),children:hallPublic ? h(HallGates337,{}) : h('div',{className:'gates-loading337'})}),
   doc.dataset.compare337==='yes'&&h('div',{className:'variants337',role:'group','aria-label':'השוואת פתיחים בפריוויו הפרטי',children:
     ['שער המלך','היכל האור','גן הספיר'].map((title,j)=>{
       const n=String(j+1);
       return h('button',{type:'button','aria-pressed':variant===n,onClick:()=>choose(n),children:title},n)
     })})
 ]});
}

const River337=lazy(()=>import('../research/RealityRiver2029.jsx'));
const TimeWindow337=lazy(()=>import('./TimeNow2029.jsx'));
const Five337=lazy(()=>import('./DimensionFiveRow2029.jsx'));
const BookPromo337=lazy(()=>import('../books2029/royal/promo/HomeBookPromo2029.jsx'));
function Near337({id,force,children}){
 const ref=React.useRef(null),[near,set]=React.useState(!!force);
 React.useEffect(()=>{
  if(near)return;
  if(force||!window.IntersectionObserver){set(true);return}
  const watch=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){set(true);watch.disconnect()}},{rootMargin:'320px'});
  watch.observe(ref.current);return ()=>watch.disconnect();
 },[near,force]);
 return L.jsx('div',{className:'near337',id,ref,children:near&&L.jsx(Suspense,{fallback:null,children})});
}
