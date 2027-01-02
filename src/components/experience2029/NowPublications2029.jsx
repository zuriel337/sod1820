import { emit } from "../../lib/events.js";
import { GemValue2029, useGemOpen2029 } from "./GemOperand2029.jsx";
import { registerNavSpec2029 } from "../../lib/publicReadingNavSpec2029.js";
import LatestUpdates from "./PostLatestUpdates2029.jsx";
import { useSiteActivityView2029 } from "../../lib/useSiteActivityView2029.js";
import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import ExternalVideoFacade2029 from "./ExternalVideoFacade2029.jsx";
import { GroupMessageText } from "../research/GroupSourceMeta2029.jsx";
import { externalVideoLinksFromText } from "../../lib/community/messageLinks.js";
import { relativeTimeLabel, timelineDateLabel } from "../../lib/relativeTime2029.js";
import { availableNowLenses, buildNowEntries, defaultNowLens, latestRunAt, NOW_LENS_TONE, filterNowBySource, filterNowModels, nowLensCounts, nowModels, nowOpenedText, nowPinnedMessage, nowTodayBand, nowSecondaryChoices, nowSeriesHref, nowSourceChoices, nowSourceThreads } from "../../lib/nowPublications2029.js";
import { use2029Shell } from "./Sod2029Shell.jsx";
import { NowPinnedMessage2029, NowSourceEmpty2029, NowSourcePicker2029 } from "./NowRoyalCenter2029.jsx";
import BuildingSignupNote2029 from "./BuildingSignupNote2029.jsx";
import RoyalGaugeSlot2029 from "../gauges2029/RoyalGaugeSlot2029.jsx";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import ShareActions from "../ShareActions.jsx";
import { SHARE_SITE } from "../../lib/share.js";
import { messageLinkPreviews, splitMessageLinks } from "../../lib/community/messageLinks.js";
import { nowDiscussionSubjectKey } from "../../lib/nowDiscussionLink2029.js";
import "./nowPublications2029.css";
import "./nowPalaceSheet2029.css";
import SeriesLatestMark2029 from "./SeriesLatestMark2029.jsx";
import NowThumb2029 from "./NowThumb2029.jsx";
import NowDimensionFive2029 from "./NowDimensionFive2029.jsx";
import WaitingLine from "../WaitingLine.jsx";


// An Or HaGeula video shown in Now is shared to its own canonical item address (the same one its full page uses), through the ONE
// ShareActions. Only a published Or HaGeula update has that address; other rows are unchanged.
function SiteNewsHistory() {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    async function read() {
      const { getPublicResearchClient } = await import("../../lib/research/researchViewMode.js");
      const { data, error } = await getPublicResearchClient().from("channel_updates")
        .select("id,text,created_at,ext_msg_id").eq("channel", "site-news")
        .eq("page_only", true).eq("status", "live")
        .or("expires_at.is.null,expires_at.gt." + new Date().toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (active) setRows(data || []);
    }
    read().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  const launchKey = "site-news:2029:launch";
  const launch = rows?.find(row => row.ext_msg_id === launchKey);
  const history = rows?.filter(row => row.ext_msg_id !== launchKey) || [];
  return <section aria-label="בתוך עדכוני האתר">
    {launch && <p>{launch.text}</p>}
    <details><summary>עדכונים היסטוריים · האתר הישן</summary>
      {failed ? <p role="status">טעינת הארכיון נכשלה.</p> : rows === null ? <WaitingLine>טוען עדכונים…</WaitingLine> :
        <ul>{history.map(row => <li key={row.id}><time dateTime={row.created_at}>{timelineDateLabel(row.created_at, "זמן לא צוין")}</time><p>{row.text}</p></li>)}</ul>}
    </details>
  </section>;
}

const OR_GEULA_ITEM = /^channel:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
function orGeulaVideoShareUrl(model) {
  const video = model?.video || messageLinkPreviews(splitMessageLinks(`${model?.title || ""} ${model?.fullText || ""}`)).some(link => link.kind === "youtube" || link.kind === "vimeo");
  const match = video && !model.unverified && model.item?.channel === "or-geula" && model.item?.sourceKind === "channel_update" && OR_GEULA_ITEM.exec(model.item.id || "");
  return match ? `${SHARE_SITE}/or-geula/video/${match[1].toLowerCase()}` : null;
}

// Compact "Now" publications window over the ONE shared system feed (feed.expandedRows).
// No reader, store, polling or ranking of its own: the same rows power the left rail and this sheet.
const PAGE = 12;
// ZURIEL 8.11.2026: "Now" always shows relative time in the same Home style (shared helper), wherever the window is opened.
// The Hebrew + Gregorian rule for other surfaces is unchanged (they never pass through here).

// Visible preview inside the row: never autoplays. A video without a poster shows its first frame (metadata only).
function RowPreview({ model }) {
  const poster = model.thumb;
  return <span className={`sod29-nowpub-preview is-${model.previewKind}`} aria-hidden="true">
    {model.previewKind === "video" && !poster && model.mediaHref
      ? <video src={`${model.mediaHref}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} />
      : poster ? <img src={poster} alt="" loading="lazy" decoding="async" /> : null}
    {model.previewKind === "video" ? <span className="sod29-nowpub-playmark">▶</span> : null}
    {model.logo ? <img className="sod29-nowpub-badge" src={model.logo.src} alt="" width="32" height="32" loading="lazy" decoding="async" /> : null}
  </span>;
}

// The dot sits INSIDE the title/lead text (first thing the eye reads), never at the end of the row.
const LiveDot = ({ label }) => label ? <i className="sod29-nowpub-dot" role="img" aria-label={label} title={label} /> : null;

function RowHead({ model, timeMode, headline = null }) {
  const when = relativeTimeLabel(model.at, "זמן לא צוין");
  const rich = Boolean(model.previewKind);
  return <>
    {rich ? <RowPreview model={model} /> : <NowThumb2029 model={model} />}
    <span className="sod29-nowpub-text">
      {headline != null ? headline ? <strong className="sod29-nowpub-title is-opened"><LiveDot label={model.dot} />{headline}</strong> : null
        : <>{model.excerptIsLead ? null : <strong className="sod29-nowpub-title"><LiveDot label={model.dot} />{model.title}</strong>}
      {model.excerpt ? <span className={`sod29-nowpub-excerpt${model.excerptIsLead ? " is-lead" : ""}`}>{model.excerptIsLead ? <LiveDot label={model.dot} /> : null}{model.excerpt}</span> : null}</>}
      <small className="sod29-nowpub-meta">
        {model.byline.length ? <span>{model.byline.join(" · ")}</span> : null}
        <span className={model.unverified ? "is-unverified" : undefined}>{model.typeLabel}</span>
        {model.pinned ? <span className="sod29-nowpub-pin" data-now-pinned="true">📌 נעוץ</span> : null}
        <SeriesLatestMark2029 model={model} />
        {/* Clear labels (ZURIEL 11.11.2026): "חדש" for an arrival the viewer has not seen, "עודכן" for a publication that received an update. */}
        {model.row?.isNew ? <span className="sod29-nowpub-label r29-badge is-new" data-now-label="new">חדש</span> : model.updated ? <span className="sod29-nowpub-label r29-badge is-updated" data-now-label="updated">עודכן</span> : null}
        <time dateTime={model.at || undefined}>{when}</time>
      </small>
    </span>
    {model.canExpand ? <span className="sod29-nowpub-chev" aria-hidden="true" /> : null}
  </>;
}

// A video starts when the reader asks for it: the ▶ on the row's picture (autoStart) or the player button. Never before.
function VideoOnDemand({ model, autoStart = false, playbackEntry }) {
  const [armed, setArmed] = useState(autoStart);
  useEffect(() => { if (autoStart) setArmed(true); }, [autoStart]);
  const playbackRef = useRef(null);
  useNowPlayback(playbackRef, armed ? playbackEntry : null);
  const start = element => { playbackRef.current = element; if (element && typeof element.play === "function") element.play().catch(() => {}); };
  if (armed) return <video ref={start} className="sod29-nowpub-video" src={model.mediaHref} poster={model.thumb || undefined} controls autoPlay preload="auto" playsInline aria-label={`סרטון · ${model.title}`} />;
  return <button type="button" className="sod29-nowpub-play" onClick={() => setArmed(true)} aria-label={`הצג את הנגן · ${model.title}`}>
    {model.thumb ? <img src={model.thumb} alt="" loading="lazy" decoding="async" /> : null}<span aria-hidden="true">▶</span>
  </button>;
}

// A site Post shared from "עכשיו" goes to its own canonical address through the ONE ShareActions (never an embed or a feed address).
// PREPARED (ZURIEL 18.11.2026): href comes from publicPostHref(row) (worldDiscoveryStream / postSourceUpdates), so it is already the canonical
// address — an old WordPress post at its root address, a native post at /post/<slug>, an updated post with ?unit=#. Any same-site path is shared.
const postShareUrl = model => !model.unverified && model.item?.sourceKind === "post" && /^\/(?!\/)[^\s]*$/.test(model.href || "") ? `${SHARE_SITE}${model.href}` : null;

// The approved replies of a PROVEN discussion thread, shown under its root (ZURIEL 25.11.2026): loaded only when the thread is opened, through the existing
// community reader (community_replies_page returns approved replies only). Nothing private and nothing awaiting approval is ever requested or shown.
const COMMUNITY_ROOT = /^community:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
function ThreadReplies({ model }) {
  const root = COMMUNITY_ROOT.exec(String(model.id || ""))?.[1] || null;
  const [state, setState] = useState({ status: "idle", rows: [] });
  useEffect(() => {
    if (!root) return undefined;
    let live = true;
    setState({ status: "loading", rows: [] });
    import("../../lib/community/communityArchive.js").then(module => module.fetchCommunityReplies(root, { limit: 6 }))
      .then(result => { if (live) setState({ status: "ready", rows: (result?.rows || []).filter(row => !row.isDeleted && row.body?.trim()) }); })
      .catch(() => { if (live) setState({ status: "failed", rows: [] }); });
    return () => { live = false; };
  }, [root]);
  if (!root) return null;
  return <div className="sod29-nowpub-replies" data-now-replies={state.status} aria-live="polite">
    {state.status === "loading" ? <WaitingLine as="small">טוען תגובות מאושרות…</WaitingLine> : null}
    {state.status === "failed" ? <small role="status">התגובות לא נטענו. אפשר לפתוח את הדיון המלא.</small> : null}
    {state.status === "ready" && !state.rows.length ? <small>אין עדיין תגובות מאושרות בשרשור.</small> : null}
    {state.rows.map(row => <p className="sod29-nowpub-reply" key={row.id}><b>{row.authorName}</b>{" · "}{row.body.length > 220 ? `${row.body.slice(0, 220)}…` : row.body}</p>)}
  </div>;
}

function useNowPlayback(ref, entry) {
  useEffect(() => {
    const media = ref.current;
    if (!entry || !media) return undefined;
    let active = true;
    let stop;
    Promise.all([import("../../lib/visibleMediaPlayback2029.js"), import("../../lib/events.js"), import("../../lib/publicReadingVideoSpec2029.js")])
      .then(([{ measureVisiblePlayback }, { emit }, { registerVideoSpec2029 }]) => {
        if (!active) return;
        registerVideoSpec2029();
        stop = measureVisiblePlayback(media, playedMs => emit("video_2029", "playback_summary", {
          props: { provider: "native", entry_surface: entry, played_ms: playedMs },
        }));
      }).catch(() => {});
    return () => { active = false; stop?.(); };
  }, [entry, ref]);
}

const NowDiscussionLink2029 = React.lazy(() => import("./NowDiscussionLink2029.jsx"));

function RowDetail({ model, onOpen, feed, autoPlay = false, onSource = null, playbackEntry = null, story = false, text = model.fullText }) {
  const shell = use2029Shell();
  // A number, or the expression of a written gematria, opens the Number window itself over the sheet
  // (asked for this sheet, ZURIEL 25.12.2026; elsewhere a gematria opens the calculator, 22.12); without the shell the address is opened as before.
  const onNumber = (href, found) => shell?.openCapability && found ? shell.openCapability("number", { type: "number", id: String(found.value), label: String(found.value), resultValue: found.value, ...(found.phrase ? { expression: found.phrase } : null) }, { window: true }) : onOpen?.(href);
  const audioRef = useRef(null);
  useNowPlayback(audioRef, playbackEntry);
  const seriesHref = nowSeriesHref(model);
  const fullHref = model.item.publication?.href || model.href;
  const open = href => () => { feed?.see?.(model.row); onOpen?.(href); };
  async function openSource() {
    let href = fullHref;
    if (model.item.sourceKind === "group_message" && model.item.arrivalAt) {
      try {
        const { worldChannelOccurrenceHref } = await import("../../lib/research/worldContributorSourceLocator.js");
        href = worldChannelOccurrenceHref(model.item.sourceRef, { at: model.item.arrivalAt, via: "now" }) || href;
      } catch { /* The existing public anchor remains available. */ }
    }
    open(href)();
  }
  return <div className="sod29-nowpub-detail">
    {model.video && model.mediaHref ? <VideoOnDemand model={model} autoStart={autoPlay} playbackEntry={playbackEntry} />
      : model.audio && model.mediaHref ? <audio ref={audioRef} className="sod29-nowpub-audio" src={model.mediaHref} controls preload="none" aria-label={`הקלטה · ${model.title}`} />
      : model.image && model.mediaHref
      ? <img className="sod29-nowpub-image" src={model.mediaHref} alt={`תמונה · ${model.title}`} loading="lazy" decoding="async" /> : null}
    {story && /^https?:\/\/\S+$/i.test(model.fullText) && externalVideoLinksFromText(model.fullText).length ? null : text && text !== model.title ? <p className="sod29-nowpub-body">{["group_message", "channel_update"].includes(model.item?.sourceKind) ? <GroupMessageText text={text} onNumber={onNumber} ownWindow={Boolean(shell?.openCapability)} /> : text}</p>
      : !model.fullText && model.summary ? <p className="sod29-nowpub-body is-summary" data-now-detail="summary">{model.summary}</p> : null}
    {!model.fullText && model.summary && model.href ? <small data-now-detail="excerpt-note">זהו התקציר שפורסם; המשך הפרסום בעמוד המלא.</small> : null}
    {/* YouTube / Vimeo links: the shared click-to-load card. A public group source shows it too (ZURIEL 11.11.2026): the group reader only lets a
        canonical YouTube address through (world_group_source_arrivals_v2) and the row keeps its "מקור · טרם נבדק" label below. */}
    {/* Or HaGeula: its YouTube/Vimeo video plays here too once the row is opened (ZURIEL 30.11.2026: without leaving the page). */}
    {externalVideoLinksFromText(model.fullText || model.title).map(link =>
      <ExternalVideoFacade2029 key={link.key} link={link} title={model.title} context={model.unverified ? `מקור · טרם נבדק · ${model.sourceName}` : model.sourceName ? `מתוך ${model.sourceName}` : ""} />)}
    {model.inlineSeriesPostId ? <NowDimensionFive2029 postId={model.inlineSeriesPostId} title={model.title} playbackEntry={playbackEntry} usePlayback={useNowPlayback} /> : null}
    {model.item.fullTextTruncated ? <small>זהו קטע תחום מהעדכון הציבורי.</small> : null}
    <ThreadReplies model={model} />
    {model.unverified ? <small className="is-unverified">מקור · טרם נבדק. זו הודעת מקור כפי שנשמרה ולא ממצא מאומת.</small> : null}
    {!story && <>
    <div className="sod29-nowpub-actions">
      {fullHref ? <button type="button" className="sod29-action primary" onClick={openSource}>{model.unverified ? "למקור" : "לפרסום המלא"}</button> : <small>אין קישור מדויק לפריט; הוא מוצג כאן במלואו.</small>}
      {model.seriesKey && model.href && model.href !== fullHref ? <a className="sod29-action" href={model.href} onClick={event => {
        if (!onOpen || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(model.href)();
      }}>לדף הסרטון</a> : null}
      {seriesHref ? <button type="button" className="sod29-action" onClick={open(seriesHref)}>לסדרה{model.seriesLabel ? ` · ${model.seriesLabel}` : ""}</button> : null}
      {model.creatorHref ? <button type="button" className="sod29-action" data-now-action="creator-profile" onClick={open(model.creatorHref)}>לפרופיל · {model.item.creator}</button> : null}
      {onSource && model.sourceKey ? <button type="button" className="sod29-action" data-now-action="source-all" onClick={() => onSource(model.sourceKey)}>כל העדכונים מ{model.sourceName || "המקור"}</button> : null}
      {nowDiscussionSubjectKey(model) ? <Suspense fallback={null}><NowDiscussionLink2029 model={model} onOpen={onOpen} /></Suspense> : null}
    </div>
    {postShareUrl(model) ? <div className="sod29-nowpub-share" data-share-target={postShareUrl(model)} aria-label="שיתוף הפרסום">
      <ShareActions force compact type="post" url={postShareUrl(model)} title={model.title} entityId={model.item.id} sourceSurface="now-post"
        channels={["native", "whatsapp", "telegram", "facebook", "copy"]} style={{ flexWrap: "wrap", overflowX: "visible" }} />
    </div> : null}
    {orGeulaVideoShareUrl(model) ? <div className="sod29-nowpub-share" data-share-target={orGeulaVideoShareUrl(model)} aria-label="שיתוף הסרטון">
      <ShareActions force compact type="video" url={orGeulaVideoShareUrl(model)} title={model.title} entityId={model.item.id} sourceSurface="now-or-geula"
        poster={model.thumb || null} channels={["native", "whatsapp", "telegram", "facebook", "copy"]} style={{ flexWrap: "wrap", overflowX: "visible" }} />
    </div> : null}
    </>}
  </div>;
}

// A collapsed run of consecutive source rows: one summary line, every row still its own publication inside.
function RunGroup({ entry, children }) {
  // The closed group shows when its LAST update arrived (relative, same helper as every row).
  const latest = latestRunAt(entry.models);
  return <li><details className="sod29-nowpub-run r29-card" data-tone="ember" data-now-run={entry.sourceName}>
    <summary><strong>{entry.sourceName}</strong><span>{entry.models.length} הודעות</span>{latest ? <span>עדכון אחרון · <time dateTime={latest}>{relativeTimeLabel(latest)}</time></span> : null}<span className="is-unverified">מקור · טרם נבדק</span><em>{entry.models[0].title}</em></summary>
    <ul className="sod29-nowpub-list">{children}</ul>
  </details></li>;
}

// The update of the day (whole): every number group (gold chip that opens the number window, each phrase as one tidy row; the date line opens only the
// number) and the owner's sentence. The ring around each number pulses three times and then rests (none for reduced motion).
// The band's numbers and phrases open the site's one gematria window, like every shown gematria.
function TodayGem({ value, phrase = null, children, ...rest }) {
  return <button type="button" {...rest} onClick={useGemOpen2029({ phrase, value, method: "רגיל" })}>{children}</button>;
}
function TodayBand({ band }) {
  return <section className="sod29-nowpub-today" data-now-today-band="true" aria-label={band.title}>
    <strong className="sod29-nowpub-today-title">{band.title}</strong>
    {band.groups.map(group => {
      const numberHref = numberExpressionFocusHref(group.value, { method: "רגיל" });
      return <div className="sod29-nowpub-today-group" key={group.value} data-now-today-group={group.value}>
        {numberHref ? <TodayGem className="sod29-nowpub-today-num" value={group.value} aria-label={`פתח את המספר ${group.value}`}>{group.value}</TodayGem>
          : <b className="sod29-nowpub-today-num">{group.value}</b>}
        <ul className="sod29-nowpub-today-rows">{group.phrases.map(phrase => {
          const href = group.numberOnly.includes(phrase) ? null : numberExpressionFocusHref(group.value, { expression: phrase, method: "רגיל" });
          return <li key={phrase}><span>{href ? <TodayGem className="sod29-nowpub-link" value={group.value} phrase={phrase}>{phrase}</TodayGem> : phrase}</span><b>= <GemValue2029 value={group.value} phrase={group.numberOnly.includes(phrase) ? null : phrase} method="רגיל" /></b></li>;
        })}</ul>
      </div>;
    })}
    {band.statement ? <p className="sod29-nowpub-today-statement" data-now-today-statement="true">{band.statement}</p> : null}
  </section>;
}

// The Or HaGeula box (second tier): every Or HaGeula update lives here except the owner's featured one; the box sits at its newest member.
function BoxGroup({ entry, children }) {
  const lead = entry.models[0], fresh = entry.models.some(model => model.row?.isNew);
  return <li><details className={`sod29-nowpub-box r29-card${fresh ? " is-new" : ""}`} data-tone="gold" data-now-box="or-geula-rabbi">
    <summary>
      {lead.logo ? <img className="sod29-nowpub-box-logo" src={lead.logo.src} alt="" width="40" height="40" loading="lazy" decoding="async" /> : null}
      <span className="sod29-nowpub-box-text">
        <strong>{entry.label}</strong>
        <span><span>{entry.models.length} {entry.models.length === 1 ? "עדכון" : "עדכונים"}</span>{fresh ? <b className="sod29-nowpub-box-new r29-badge is-new">חדש</b> : null}{entry.latest ? <span>עדכון אחרון · <time dateTime={entry.latest}>{relativeTimeLabel(entry.latest)}</time></span> : null}</span>
        <em>{lead.title}</em>
      </span>
    </summary>
    <ul className="sod29-nowpub-list">{children}</ul>
  </details></li>;
}

function Row({ model, onOpen, feed, timeMode, onSource }) {
  // Tapping the ▶ on the picture opens the row AND starts that video (one tap), instead of only expanding it.
  const [playIntent, setPlayIntent] = useState(false);
  const [opened, setOpened] = useState(false), [open, setOpen] = useState(false);
  const reading = useMemo(() => opened ? nowOpenedText(model) : null, [opened, model]);
  const className = `sod29-nowpub-row r29-card is-${model.media}${model.previewKind ? " has-preview" : ""}${model.unverified ? " is-source" : ""}${model.row.isNew ? " is-new" : ""}`;
  if (model.canExpand) return <li><details className={className} data-tone={model.tone} onToggle={event => { setOpen(event.currentTarget.open); if (event.currentTarget.open) { setOpened(true); feed?.see?.(model.row); } }}>
    <summary onClick={event => { if (model.video && event.target.closest?.(".sod29-nowpub-preview")) setPlayIntent(true); }}><RowHead model={model} timeMode={timeMode} headline={open && reading ? reading.headline : null} /></summary>
    {opened ? <RowDetail model={model} text={reading.body} onOpen={onOpen} feed={feed} autoPlay={playIntent} onSource={onSource} /> : null}
  </details></li>;
  return <li><button type="button" className={`${className} is-link`} data-tone={model.tone} disabled={!model.href}
    onClick={() => { feed?.see?.(model.row); if (model.href) onOpen?.(model.href); }}>
    <RowHead model={model} timeMode={timeMode} />
  </button></li>;
}

// Desktop (>= 761px): list + detail side by side (ZURIEL 5.11.2026). Phone keeps the single list with inline expansion.
// Inside the bottom bar ("compact" host) the list + detail view returns on desktop (ZURIEL 19.11.2026): the bar and the window widen together.
const WIDE_QUERY = "(min-width: 761px)", BAR_WIDE_QUERY = "(min-width: 981px)";
function useWide(media = WIDE_QUERY) {
  const read = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(media).matches;
  const [wide, setWide] = useState(read);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const query = window.matchMedia(media), update = () => setWide(query.matches);
    update(); query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, [media]);
  return wide;
}

function WideRow({ model, selected, onSelect, timeMode }) {
  const className = `sod29-nowpub-row r29-card is-${model.media}${model.previewKind ? " has-preview" : ""}${model.unverified ? " is-source" : ""}${model.row.isNew ? " is-new" : ""} is-link${selected ? " is-selected" : ""}`;
  return <li><button type="button" className={className} data-tone={model.tone} aria-pressed={selected} onClick={event => onSelect(model, Boolean(model.video && event.target.closest?.(".sod29-nowpub-preview")))}><RowHead model={model} timeMode={timeMode} /></button></li>;
}

function WideDetail({ model, onOpen, feed, timeMode, autoPlay, onSource }) {
  if (!model) return <p className="sod29-nowpub-empty" role="status">בחרו פרסום מהרשימה.</p>;
  const when = relativeTimeLabel(model.at, "זמן לא צוין"), reading = nowOpenedText(model);
  return <article className="sod29-nowpub-pane" data-tone={model.tone} aria-label={model.title}>
    {reading.headline ? <h3 className="sod29-nowpub-pane-title"><LiveDot label={model.dot} />{reading.headline}</h3> : null}
    <small className="sod29-nowpub-meta">
      {model.byline.length ? <span>{model.byline.join(" · ")}</span> : null}
      <span className={model.unverified ? "is-unverified" : undefined}>{model.typeLabel}</span>
      <time dateTime={model.at || undefined}>{when}</time>
    </small>
    <RowDetail key={model.id} model={model} text={reading.body} onOpen={onOpen} feed={feed} autoPlay={autoPlay} onSource={onSource} />
  </article>;
}

// One thread per source (ZURIEL 25.11.2026): the source's latest update on top, its older publications inside the thread, opened on demand. Only rows
// the window already holds; opening a thread fetches nothing (the approved replies of a discussion are the one exception, loaded when it is opened).
const THREAD_OLDER_SHOWN = 5;
function SourceThread({ thread, onOpen, feed, timeMode, onSource }) {
  const [expanded, setExpanded] = useState(false);
  const [head, ...older] = thread.models;
  const remaining = older.length - THREAD_OLDER_SHOWN;
  if (!head) return null;
  const row = model => <Row key={model.id} model={model} onOpen={onOpen} feed={feed} timeMode={timeMode} onSource={onSource} />;
  return <li className="sod29-nowpub-thread" data-now-thread={thread.id}>
    <ul className="sod29-nowpub-list">{row(head)}</ul>
    {older.length ? <details className="sod29-nowpub-older" onToggle={event => {
      if (event.target === event.currentTarget) setExpanded(event.currentTarget.open);
    }}>
      <summary>{expanded ? "קיפול העדכונים" : older.length === 1 ? "עדכון אחד מקופל" : `${older.length} עדכונים מקופלים`} · {thread.label}</summary>
      <ul className="sod29-nowpub-list">{older.slice(0, THREAD_OLDER_SHOWN).map(row)}</ul>
      {remaining > 0 && onSource ? <button type="button" className="sod29-action" data-now-action="source-all" onClick={() => onSource(thread.id, thread.count)}>{remaining === 1 ? "עוד עדכון אחד" : `עוד ${remaining} עדכונים`} · לכל {thread.count} העדכונים</button> : null}
    </details> : null}
  </li>;
}

// ZURIEL 337, 25.12.2026 "הדופק החי": what stands above the publications folds into one line each, so the new publications are on the first screen. Nothing was taken out:
// the pinned message opens whole, and the sources, the order, the lenses, the series and the media stand together behind one control.
function PinnedFold({ title, note, children }) {
  return <details className="now337-pin"><summary><span className="now337-pin-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 18h16M4.5 15L3 7l5.5 4L12 5l3.5 6L21 7l-1.5 8z" /></svg></span><strong>{title}</strong>{note ? <small>{note}</small> : null}</summary>{children}</details>;
}

export default function NowPublications2029({ feed, onOpen, timeMode, compact = false }) {
  // The compact pane mounts only when the reader opens the "עכשיו" panel: that open is the domain view (one per mount).
  useSiteActivityView2029('now');
  // ZURIEL 11.11.2026 (approved design): the source picker is the primary control ("הכול" by default); lens, series and media move to "מסננים נוספים".
  const [lens, setLens] = useState(null), [series, setSeries] = useState(""), [sourceKey, setSourceKey] = useState(""), [media, setMedia] = useState("");
  const [count, setCount] = useState(PAGE);
  // ZURIEL 25.11.2026: the window opens as THREADS by source (the most recently updated source first); "הכול" lists every publication in one time order.
  const [view, setView] = useState("sources");
  // Opened from the bottom bar (ZURIEL 19.11.2026) the window has the bar's width: the single list with inline expansion, as on a phone.
  const wide = useWide(compact ? BAR_WIDE_QUERY : WIDE_QUERY);
  const [selectedId, setSelectedId] = useState(null), [playId, setPlayId] = useState(null);
  const rows = Array.isArray(feed?.expandedRows) ? feed.expandedRows : Array.isArray(feed?.rows) ? feed.rows : [];
  const allModels = useMemo(() => nowModels(rows, Date.now(), feed?.seen), [rows, feed?.seen]);
  // The pinned central message is shown ONCE, as the card above the list; the same publication is not repeated as a row.
  const pinned = useMemo(() => nowPinnedMessage(allModels), [allModels]);
  const models = useMemo(() => pinned ? allModels.filter(model => model.id !== pinned.model.id) : allModels, [allModels, pinned]);
  const sourceChoices = useMemo(() => nowSourceChoices(models), [models]);
  const lenses = useMemo(() => availableNowLenses(models), [models]);
  // Entries per lens among the rows already loaded here: a count of loaded entries, never a site-wide total.
  const counts = useMemo(() => nowLensCounts(models), [models]);
  const choices = useMemo(() => nowSecondaryChoices(models), [models]);
  // Until the reader picks, the window opens on "all" (ZURIEL 6.11.2026), in time order.
  const activeLens = lens ?? defaultNowLens(models);
  const shown = useMemo(() => filterNowModels(filterNowBySource(models, sourceKey), { lens: activeLens, series, media }), [models, sourceKey, activeLens, series, media]);
  // Only the mixed "all" view collapses consecutive source rows; a lens/filter the reader chose on purpose lists every row.
  const collapse = activeLens === "all" && !series && !sourceKey && !media;
  const entries = useMemo(() => collapse ? buildNowEntries(shown) : shown.map(model => ({ kind: "row", model })), [shown, collapse]);
  const visibleEntries = entries.slice(0, count);
  const visibleCount = visibleEntries.reduce((sum, entry) => sum + (entry.models ? entry.models.length : 1), 0);
  // The day band only when there is no pinned card (never the same message twice).
  const todayBand = useMemo(() => pinned ? null : nowTodayBand(allModels), [allModels, pinned]);
  const selected = wide ? (shown.find(model => model.id === selectedId) || shown[0] || null) : null;
  const select = (model, play = false) => { setSelectedId(model.id); setPlayId(play ? model.id : null); feed?.see?.(model.row); };
  const secondaryActive = Boolean(series || media || (lens && lens !== "all"));
  // A lens/choice that stopped existing (refresh, retry) must not leave an invisible empty filter.
  useEffect(() => {
    if (lens && lens !== "all" && !lenses.some(item => item.id === lens)) setLens(null);
    if (series && !choices.series.some(item => item.id === series)) setSeries("");
    if (sourceKey && !sourceChoices.some(item => item.id === sourceKey)) setSourceKey("");
    if (media && !choices.media.some(item => item.id === media)) setMedia("");
  }, [lenses, choices, sourceChoices, lens, series, sourceKey, media]);
  const pick = setter => value => { setter(value); setCount(PAGE); };
  const additionalLoading = Boolean(feed?.nowSources && (!feed.nowSources.requested || feed.nowSources.loading));
  // An approved series occurrence that is no longer public reads as "access_filtered" by design (not a read failure).
  const additionalUnavailable = Boolean(feed?.nowSources?.error || feed?.nowSources?.sourceStates?.some(item => item.status === "failed"
    || item.status === "access_filtered" && !String(item.source || "").startsWith("series:")));
  const partial = Array.isArray(feed?.unavailableSources) && feed.unavailableSources.length > 0;
  const initialLoading = Boolean(feed?.loading && !models.length);
  // Nothing readable AND something failed: say so; never present a failed read as an empty world.
  const hardError = Boolean(!models.length && !initialLoading && !additionalLoading && (feed?.error || additionalUnavailable || partial));
  const clear = () => { setView("all"); setLens("all"); setSeries(""); setSourceKey(""); setMedia(""); setCount(PAGE); };
  const chosenSource = sourceKey ? sourceChoices.find(item => item.id === sourceKey) : null;
  // Threads only for the plain, unfiltered window; a chosen source, lens, series or media always shows its own flat list.
  const threadsView = view === "sources" && !sourceKey && !secondaryActive && !media;
  const threads = useMemo(() => threadsView ? nowSourceThreads(shown) : [], [threadsView, shown]);

  const stream = useMemo(() => {
    const item = allModels.filter(model => model.sourceKey === "site:reality").sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))[0];
    return { reality: item ? { source: "site:reality", title: item.title, at: item.at, thumb: item.thumb || (item.image ? item.mediaHref : null) } : null, posts: allModels.some(model => model.sourceKey === "site:posts") ? "site:posts" : null };
  }, [allModels]);
  const toSource = id => { setSourceKey(id); setCount(PAGE); };
  const order = chosenSource ? chosenSource.label : secondaryActive ? "מסונן" : view === "sources" ? "לפי מקורות" : "לפי זמן", fresh = chosenSource || secondaryActive ? 0 : feed?.newCount || 0;

  return <section className="sod29-nowpub is-royal is-pulse337 r29" aria-label="פרסומים" aria-busy={initialLoading || additionalLoading}>
    <RoyalGaugeSlot2029 screen="now" stream={stream} onSource={toSource} onGo={onOpen} />
    {pinned ? <PinnedFold title={pinned.central.postTitle || pinned.central.title || "הפוסט הנעוץ"} note="נעוץ"><NowPinnedMessage2029 pinned={pinned} onOpen={href => { feed?.see?.(pinned.model.row); onOpen?.(href); }} /></PinnedFold>
      : todayBand ? <PinnedFold title={todayBand.title} note={todayBand.groups.map(group => group.value).join(", ")}><TodayBand band={todayBand} /></PinnedFold> : null}
    <div className="now337-bar">
      <details className="now337-order">
        <summary aria-label={`סדר וסינון: ${order}`}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" /></svg><span>{order}</span></summary>
        <div className="now337-fold">
          <NowSourcePicker2029 choices={sourceChoices} value={sourceKey} onChange={pick(setSourceKey)} total={models.length} onOpen={onOpen} />
          {!sourceKey ? <div className="sod29-nowpub-view r29" role="group" aria-label="תצוגת העדכונים" data-now-view={view}>
            <button type="button" className="r29-chip" aria-pressed={view === "sources"} onClick={() => setView("sources")}>לפי מקורות</button>
            <button type="button" className="r29-chip" aria-pressed={view === "all"} onClick={() => setView("all")}>הכול · כרונולוגי</button>
          </div> : null}
          {lenses.length > 1 || choices.series.length > 0 || choices.media.length > 1 ? <details className="sod29-nowpub-more" open={secondaryActive || undefined}>
      <summary>מסננים נוספים{secondaryActive ? " · פעיל" : ""}</summary>
      <div className="sod29-nowpub-filters" role="group" aria-label="סינון פרסומים">
        {lenses.map(item => <button key={item.id} type="button" className="sod29-nowpub-chip" data-tone={NOW_LENS_TONE[item.id]} aria-pressed={activeLens === item.id}
          aria-label={`${item.label}, ${counts[item.id]} פרסומים שנטענו בחלונית`} title={`${counts[item.id]} פרסומים שנטענו בחלונית`}
          onClick={() => pick(setLens)(item.id)}>{item.label}<span className="sod29-nowpub-chip-count" aria-hidden="true">{counts[item.id]}</span></button>)}
      </div>
      <div className="sod29-nowpub-selects">
        {choices.series.length > 0 ? <label>סדרה<select value={series} onChange={event => pick(setSeries)(event.target.value)}><option value="">כל הסדרות</option>{choices.series.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label> : null}
        {choices.media.length > 1 ? <label>מדיה<select value={media} onChange={event => pick(setMedia)(event.target.value)}><option value="">כל סוגי המדיה</option>{choices.media.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label> : null}
      </div>
          </details> : null}
        </div>
      </details>
      {chosenSource || secondaryActive ? <button type="button" className="now337-clear" onClick={clear}>הצג הכול</button> : null}
      {/* Always here, whether the pulse answered or not. */}
      <a className="now337-stats" href="/stats" onClick={e => { if (onOpen && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) { e.preventDefault(); onOpen("/stats"); } }}>סטטיסטיקה</a>
      <span className="now337-state" role="status" data-busy={initialLoading || additionalLoading ? "" : undefined}>{initialLoading ? "טוען פרסומים…" : additionalLoading ? "קורא עוד פרסומים…" : fresh ? `${fresh} חדשים` : ""}</span>
    </div>
    {sourceKey === "channel:site-news" && <SiteNewsHistory />}

    <div className="sod29-nowpub-status" aria-live="polite">
      {hardError ? <p role="alert">הפרסומים אינם זמינים כרגע. <button type="button" className="sod29-nowpub-link" onClick={feed?.refreshNowDetails}>ניסיון נוסף</button></p> : null}
      {!hardError && models.length > 0 && (additionalUnavailable || partial) ? <p role="status">חלק מהמקורות לא נקראו. <button type="button" className="sod29-nowpub-link" onClick={feed?.refreshNowDetails}>ניסיון נוסף</button></p> : null}
      {feed?.groupArrivals && feed.groupArrivals.state !== "connected" ? <p role="status">{feed.groupArrivals.message}</p> : null}
    </div>

    {!initialLoading && !hardError && chosenSource && !chosenSource.count ? <NowSourceEmpty2029 label={chosenSource.label} /> : null}
    {!initialLoading && !hardError && !additionalLoading && !shown.length && !(chosenSource && !chosenSource.count)
      ? <p className="sod29-nowpub-empty" role="status">{models.length ? "אין פרסומים בסינון הזה." : "אין כרגע פרסומים להצגה."}
        {models.length && (activeLens !== "all" || secondaryActive || sourceKey) ? <> <button type="button" className="sod29-nowpub-link" onClick={clear}>הצג הכול</button></> : null}</p> : null}

    {threadsView && threads.length
      ? <ul className="sod29-nowpub-threads" data-now-threads="true">{threads.map(thread => <SourceThread key={thread.id} thread={thread} onOpen={onOpen} feed={feed} timeMode={timeMode} onSource={(id, total = PAGE) => { setSourceKey(id); setCount(Math.max(PAGE, total)); }} />)}</ul>
      : wide
      ? <div className="sod29-nowpub-split">
        <ul className="sod29-nowpub-list">{visibleEntries.map(entry => {
          const wideRow = model => <WideRow key={model.id} model={model} selected={selected?.id === model.id} onSelect={select} timeMode={timeMode} />;
          return entry.kind === "run" ? <RunGroup key={entry.id} entry={entry}>{entry.models.map(wideRow)}</RunGroup>
            : entry.kind === "box" ? <BoxGroup key={entry.id} entry={entry}>{entry.models.map(wideRow)}</BoxGroup> : wideRow(entry.model);
        })}</ul>
        {shown.length ? <WideDetail model={selected} onOpen={onOpen} feed={feed} timeMode={timeMode} autoPlay={playId === selected?.id} onSource={sourceKey ? null : pick(setSourceKey)} /> : null}
      </div>
      : <ul className="sod29-nowpub-list">
        {visibleEntries.map(entry => {
          const row = model => <Row key={model.id} model={model} onOpen={onOpen} feed={feed} timeMode={timeMode} onSource={sourceKey ? null : pick(setSourceKey)} />;
          return entry.kind === "run" ? <RunGroup key={entry.id} entry={entry}>{entry.models.map(row)}</RunGroup>
            : entry.kind === "box" ? <BoxGroup key={entry.id} entry={entry}>{entry.models.map(row)}</BoxGroup> : row(entry.model);
        })}
      </ul>}
    {!(threadsView && threads.length) && count < entries.length ? <button type="button" className="sod29-action sod29-nowpub-more-btn" onClick={() => setCount(n => n + PAGE)}>עוד · {visibleCount} מתוך {shown.length}</button> : null}
    {/* The foot of the list comes with the list, so an arriving publication does not push it. */}
    {initialLoading || additionalLoading ? null : <><button type="button" className="sod29-action sod29-nowpub-world" onClick={() => onOpen?.("/community")}>לקהילה ←</button>
    <BuildingSignupNote2029 scope="now" /></>}
  </section>;
}

// "עדכונים אחרונים" at the end of a Post is a compact view of this window (the same models, the order of "הכול"), so it travels with it: the Post
// loads it from here, and the row it shares with the Home stays in the chunk the Home and "עכשיו" already share (no new chunk, entry unchanged).
// Typed "Now": what is happening in the world, for me, and what Raziel can continue.
// Each tab opens an existing frame surface; no data is invented here.
export function NowTabs2029({ task, onWorld, onMe, onRaziel, razielLocked = false }) {
  const tabs = [
    { id: "world", label: "בעולם", hint: "מה חדש בעולם", on: onWorld, pressed: true },
    { id: "me", label: task ? task.status === "RUNNING" ? "סורק" : "תוצאות" : "בשבילי", hint: task ? `${task.phase} · ${task.origin.term}` : "העדכונים והמסלול שלי", on: onMe, pressed: false },
    { id: "rz", label: razielLocked ? "רזיאל · נעול" : "רזיאל מציע", hint: razielLocked ? "רזיאל נעול זמנית" : "המשך עם רזיאל", on: onRaziel, pressed: false, disabled: razielLocked },
  ];
  return <div className="sod29-now" role="group" aria-label="עכשיו">
    {tabs.map((tab) => <button key={tab.id} type="button" className={`sod29-now-tab is-${tab.id}`} aria-pressed={tab.pressed} aria-label={`עכשיו · ${tab.label}`} title={tab.hint} onClick={tab.on} disabled={tab.disabled}>
      <span className="sod29-now-dot" aria-hidden="true" /><span className="sod29-now-label">{tab.label}</span>
    </button>)}
  </div>;
}

function reportPostLinkIntent(postId) {
  registerNavSpec2029();
  emit("nav_2029", "post_link_intent", { props: { from_surface: "post_latest", target_post_id: postId } });
}

export function PostLatestUpdates2029(props) {
  return <LatestUpdates {...props} onPostLinkIntent={reportPostLinkIntent} />;
}

export { RowDetail as NowRowDetail2029 };

// The opt-in live stream, under the site publications; nothing is drawn while it is closed on the server.
const LiveStream2029 = lazy(() => import("../community2029/LiveStream2029.jsx"));

export function AttentionProjection({ context, onWorkspace, onOpen, feed, timeMode }) {
  // The mobile Now sheet and left Companion show the SAME authorized public rows.
  // SystemFrame owns one useSystemFeed2029 watcher; the publications window creates no polling,
  // independent ordering, research read or seen-state cache (see NowPublications2029).
  return (
    <>
      <NowPublications2029 feed={feed} onOpen={onOpen} timeMode={timeMode} compact />
      {context?.subject ? <button className="sod29-action primary" type="button" onClick={onWorkspace}>◎ פתח את האזור שלי</button> : null}
      <Suspense fallback={null}><LiveStream2029 /></Suspense>
    </>
  );
}
