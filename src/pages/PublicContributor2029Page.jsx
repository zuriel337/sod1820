import CommunityHistorySeal2029 from "../components/community2029/CommunityHistorySeal2029.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { loadPublicContributor2029 } from "../components/contributor2029/loadPublicContributor2029.js";
import { loadCommunityPerson2029 } from "../components/contributor2029/loadCommunityPerson2029.js";
import { appendContributorFindingsPage, OPTIONAL_SECTIONS, readContributorLocation, SECTIONS, selectContributorItems } from "../components/contributor2029/publicContributor2029Model.js";
import { use2029Palette } from "../lib/palette2029.js";
import { contributorRoyalVars2029 } from "../components/contributor2029/contributorRoyalVars2029.js";
import { bilingualDateLabel } from "../lib/relativeTime2029.js";
import { writerProfileSchema2029 } from "../lib/research/contributorProfileAddress2029.js";
import { applySeo, setJsonLd, removeJsonLd, SITE_URL } from "../lib/seo.js";
import "./publicContributor2029.css";
import "./publicContributorRoyal2029.css";
import ContributorConnections2029 from "../components/contributor2029/ContributorConnections2029.jsx";
import ContributorRoyalStats2029 from "../components/contributor2029/ContributorRoyalStats2029.jsx";
import { royalStats } from "../components/contributor2029/contributorRoyalStats2029.js";
import ContributorCommunityActivity2029 from "../components/contributor2029/ContributorCommunityActivity2029.jsx";
import CommunityMessageContent from "../components/community2029/CommunityMessageContent.jsx";
import CanonicalProgress from "../components/CanonicalProgress.jsx";
import { fetchContributorFindingsPage } from "../lib/research/contributorFindingsProjection.js";
import ContributorPersonMedallion2029 from "../components/contributor2029/ContributorPersonMedallion2029.jsx";
import { contributorPersonView2029 } from "../components/contributor2029/contributorPersonView2029.js";
import ContributorActionsController2029 from "../components/contributor2029/ContributorActionsController2029.jsx";
import { useContributorReading2029 } from "../components/contributor2029/ContributorReadingController2029.jsx";
import QuickProfileAvatar2029 from "../components/contributor2029/QuickProfileAvatar2029.jsx";
import WriterDiscoveryFocus2029 from "../components/contributor2029/WriterDiscoveryFocus2029.jsx";
import { NUMBER_PAGE_BASE } from "../lib/research/numberPageAddress.js";
import { hallOf } from "../components/contributor2029/hall/hallSwitch2029.js";
import DesignCompare2029 from "../components/contributor2029/hall/DesignCompare2029.jsx";
import ContributorTree2029 from "../components/contributor2029/tree/ContributorTree2029.jsx";
import { researchPublicStatusPresentation } from "../lib/research/researchObjectPresentation.js";
import WaitingLine from "../components/WaitingLine.jsx";

const Discussion = import.meta.env?.ROYAL_GROUP_REVIEW === true
  ? React.lazy(() => import("../components/community2029/CommunityDiscussion2029.jsx")) : null;
const ResearcherHall = React.lazy(() => import("../components/contributor2029/hall/ResearcherHall2029.jsx"));
const VIDEO = /\.(mp4|webm|mov|m4v)([?#]|$)/i;
const TYPE_LABELS = { sources: "מקור", findings: "ממצא", writings: "כתב", topics: "נושא" };
const ContributorFindingsLens = React.lazy(() => import("../components/research/ContributorFindingsLens.jsx"));
const VERIFICATION = { match: "טענה אומתה מול המנוע", mismatch: "טענה נסתרה במנוע", not_tested: "לא נבדקה טענה מול המנוע", method_unknown: "השיטה לא זוהתה" };
const recordTimePrefix = (item) => item?.dateKind === "updated" ? "עודכן · " : item?.dateKind === "published" ? "פורסם · " : "";

export function PublicContributor2029View(props) {
  const avatarAction = props.view ? <QuickProfileAvatar2029 view={props.view} onSaved={props.onRetry} /> : null;
  // One page for every writer and researcher (Writer/Contributor Material Home): what appears on it follows the public material, never the person's name.
  return <GeneralContributor2029View {...props} avatarAction={avatarAction} />;
}

function GeneralContributor2029View({ view, loading = false, error = false, onRetry, onCommunityReply, avatarAction, onLoadAll, loadingAll = false, onLoadFindings, findingsState = null }) {
  const P = use2029Palette();
  const reading = useContributorReading2029(view, onRetry);
  const person = useMemo(() => view ? contributorPersonView2029(view.personProjection, { overview: reading.overview, name: view.profile.name }) : null,
    [view, reading.overview]);
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const requested = params.get("section");
  const sections = useMemo(() => (view?.sections || SECTIONS).filter(([key]) => !OPTIONAL_SECTIONS.includes(key) || key === requested
    || selectContributorItems(view || { items: [] }, key, "newest").rows.length > 0), [view, requested]);
  const context = readContributorLocation(location.search, typeof window !== "undefined" ? window.location.origin : "https://sod1820.co.il",
    { defaultSection: view?.entrySection || "all", sections, returnHref: view?.entryReturnHref });
  const activityFilter = view?.activitySections?.[context.section] || (context.section === "community" ? view?.communityFilter || "all" : null);
  const rawQuery = (params.get("q") || "").slice(0, 80), query = rawQuery.trim();
  const selection = useMemo(() => {
    const picked = selectContributorItems(view || { items: [] }, context.section, context.sort);
    if (!query) return picked;
    // Search inside the writer's own loaded material: titles, summaries, reasons and messages. Nothing outside the page's rows is read.
    const needle = query.toLocaleLowerCase("he");
    // A whole number asks for that number itself, never for a longer one that holds it.
    if (/^\d{1,6}$/.test(needle)) { const whole = new RegExp(`(^|\\D)${needle}(\\D|$)`); return { ...picked, rows: picked.rows.filter((item) => item.value === Number(needle) || [item.title, item.summary, item.communityBody].some((part) => typeof part === "string" && whole.test(part))) }; }
    return { ...picked, rows: picked.rows.filter((item) => [item.title, item.summary, item.reason, item.communityBody, item.label].some((part) => typeof part === "string" && part.toLocaleLowerCase("he").includes(needle))) };
  }, [view, context.section, context.sort, query]);
  const stats = useMemo(() => royalStats(view), [view]);
  const [limit, setLimit] = useState(12);
  const selectedRef = useRef(null);
  useEffect(() => { setLimit(12); }, [context.section, selection.sort, query]);
  // The first screen holds the newest contributions only; sorting by oldest needs all of them, so they are read now (on demand).
  useEffect(() => { if (view?.deferred && selection.sort === "oldest") onLoadAll?.(); }, [view?.deferred, selection.sort, onLoadAll]);
  // The findings beyond those already placed in the tree are read when the reader opens the findings, a page at a time.
  const findingsPending = view?.findingsScope === "tree" && !view.opening && view.findings?.complete !== true;
  useEffect(() => { if (findingsPending && !view.findings && !findingsState && context.section === "findings") onLoadFindings?.(); },
    [findingsPending, view?.findings, findingsState, context.section, onLoadFindings]);
  useEffect(() => {
    if (context.item && view) {
      const node = selectedRef.current;
      node?.scrollIntoView({ block: node.offsetHeight > window.innerHeight * .55 ? "start" : "nearest" });
      selectedRef.current?.focus({ preventScroll: true });
    }
  }, [context.item, view]);
  const change = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key === "q") { setParams(next, { replace: true }); return; }
    if (key === "section") { next.delete("item"); next.delete("sort"); }
    setParams(next);
  };
  const selectedIndex = context.item ? selection.rows.findIndex((item) => item.id === context.item || item.sourceRef === context.item) : -1;
  // A linked item deep in a long history opens in its own place, without drawing everything above it.
  const start = selectedIndex >= 36 ? selectedIndex - 3 : 0;
  const shown = selection.rows.slice(start, Math.max(start + limit, selectedIndex + 1));
  const moreFindings = context.section === "findings" && findingsPending && view.findings;
  const style = { "--pc-ink": P.ink, "--pc-muted": P.inkSoft, "--pc-accent": P.accentText,
    "--pc-focus": P.focusRing || P.accent, "--pc-bg": P.pageBg,
    "--pc-secondary": P.accentSecondary, "--pc-discovery": P.accentDiscovery, ...contributorRoyalVars2029(P) };
  const metrics = (item) => <div className="pc-metrics">
    {researchPublicStatusPresentation(item.publicStatus) ? <span className={`sod29-research-status${researchPublicStatusPresentation(item.publicStatus).verified ? "" : " is-unverified"}`}
      data-public-research-status={item.publicStatus} title={researchPublicStatusPresentation(item.publicStatus).detail}>{researchPublicStatusPresentation(item.publicStatus).label}</span> : null}
    <span>חוזק: {item.strength ?? "לא דורג"}</span><span>איכות: {item.quality ?? "לא דורג"}</span>
    <span>{VERIFICATION[item.verification] || "לא הוצהר אימות"}</span>
    {item.value !== null ? <Link to={`${NUMBER_PAGE_BASE}/${item.value}`}>מספר <bdi className="pc-number">{item.value}</bdi></Link> : null}
  </div>;
  const detail = (item) => {
    const video = item.mediaType === "video" || VIDEO.test(item.mediaUrl || "");
    return <div className="pc-detail" id={`pc-detail-${encodeURIComponent(item.id)}`}>
          {item.kind === "message" ? <p className="pc-reason">{item.reason}{item.sourceOnly ? " מקור ללא ממצאים משויכים." : ""}</p> : null}
          {item.group ? <React.Suspense fallback={<WaitingLine>פותח את ראיות המקור…</WaitingLine>}><ContributorFindingsLens timeMode="bilingual" projection={{ mode: "public_view", contributor: { displayName: view.profile.name },
            sourceGroups: [item.group], topics: [], worldCounts: {}, counts: { sourceGroups: 1, engineVerified: 0,
              topics: view.availability.topics === "ok" ? 0 : "לא זמין" }, availability: view.availability }} /></React.Suspense>
            : item.summary ? <p className="pc-body">{item.summary}</p> : null}
          {item.mediaUrl && !video ? <a className="pc-open" href={item.mediaUrl}>התמונה בגודל מלא ↗</a> : null}
          {item.passageLinks ? <>
            <p className="pc-reason">{item.passageSourceLabel}</p>
            <ul>{item.passageLinks.map((passage, index) => <li key={passage.href}>
              <a className="pc-open" href={passage.href}>{item.passageLinks.length === 1 ? "פתיחת הקטע במקור" : `פתיחת הודעה ${index + 1} במקור`} ↗</a>
            </li>)}</ul>
          </> : item.href ? <a className="pc-open" href={item.href}>{item.linkLabel || "פתיחת הפרסום המקורי"} ↗</a> : <p className="pc-reason">קישור מדויק לפרסום המקורי אינו זמין במידע שנטען.</p>}
          {item.sourceHref ? <a className="pc-open" href={item.sourceHref}>פתיחת המקור ↗</a> : null}
        </div>;
  };
  const hall = view ? hallOf(params) : null, tree = Boolean(view) && !hall && params.get("hall") !== "0";
  const message = loading ? "פותח את דף הכותב" : error ? "לא ניתן לקרוא את דף הכותב כרגע." : !view ? "הכותב לא נמצא." : null;
  const activity = activityFilter ? <ContributorCommunityActivity2029 authorKey={view?.communityAuthorKey} portrait={view?.profile.avatar ?? null}
    filter={activityFilter} sort={selection.sort} initial={view?.community || null} onReply={onCommunityReply} enabled /> : null;
  const findingsStates = <>
    {context.section === "findings" && findingsState === "loading" ? <CanonicalProgress compact title={view?.findings ? "קורא ממצאים נוספים" : "קורא את כל הממצאים הציבוריים"} detail="מהחדש לישן" /> : null}
    {context.section === "findings" && findingsState === "error" ? <div className="pc-notice" role="status"><p>לא ניתן לקרוא כרגע את שאר הממצאים. מוצגים הממצאים שכבר נקראו.</p>
      <button data-action-id="author.retry" type="button" onClick={onLoadFindings}>ניסיון נוסף</button></div> : null}
  </>;
  const coverage = view ? <>
    {view.partial && !view.opening ? <p className="pc-notice" role="status">חלק מהמידע אינו זמין כרגע. מוצגים רק החומרים שנקראו ושויכו בוודאות.</p> : null}
    {view.unattributed ? <p className="pc-notice" role="status">יש תוכן שלא שויך במדויק לכותב, ולכן אינו מופיע כאן.</p> : null}
  </> : null;
  const reads = view?.opening ? <div className="pc-opening"><CanonicalProgress compact title="קורא את כל חומרי הכותב" detail="מספרים, גילויים וחיבורים למקורות" /></div> : null;
  const empty = !view || selection.rows.length || view.opening || activityFilter || context.section === "findings" && findingsState === "loading" ? null : <p className="pc-notice" role="status">{!view.items.length
    ? view.partial ? "המידע שנטען אינו כולל תוכן ציבורי זמין. אי אפשר לקבוע שאין תוכן נוסף." : "אין עדיין תוכן ציבורי משויך לכותב."
    : query ? `לא נמצא חומר שמכיל ״${query}״ בתוך מה שנטען${view.partial || view.deferred ? ". עוד חומר נטען לפי הצורך" : ""}.` : "אין תוכן זמין במדור הזה מתוך המידע שנטען."}</p>;
  const MoreLabel = loadingAll ? WaitingLine : "span";
  const moreButton = (className) => view && !activityFilter && (start + shown.length < selection.rows.length || view.deferred || moreFindings) ? <button data-action-id="author.more" className={className} type="button" disabled={loadingAll || findingsState === "loading" && moreFindings} aria-busy={loadingAll}
    onClick={() => { setLimit((value) => value + 12); const near = start + shown.length + 12 >= selection.rows.length;
      if (view.deferred && near) onLoadAll?.(); if (moreFindings && near) onLoadFindings?.(); }}>
    <MoreLabel as={loadingAll ? "span" : undefined}>{loadingAll ? "טוען חומרים נוספים…" : "הצגת חומרים נוספים"}</MoreLabel></button> : null;
  const missing = !activityFilter && context.item && selectedIndex < 0 && view && !view.opening ? <p role="status" className="pc-notice">הפריט שבקישור אינו זמין במדור הזה.</p> : null;
  return <section className="public-contributor-2029" dir="rtl" lang="he" style={style} data-tree={tree || undefined} data-hall={hall || undefined} data-opening={view?.opening ? view.items.some((item) => item.kind === "message") ? "messages" : "yes" : undefined} aria-busy={loading || Boolean(view?.opening)} aria-labelledby="public-contributor-title">
    {context.returnHref ? <Link className="pc-return" to={context.returnHref}>חזרה למקום שממנו הגעת <span aria-hidden="true">↗</span></Link>
      : view?.canonicalHref?.startsWith("/community/researcher/") ? <Link className="pc-return" to="/community/researchers">כל הכתבים והחוקרים</Link> : null}
    {loading ? <div className="pc-opening"><CanonicalProgress compact title={message} /></div> : message ? <div className="pc-notice" role={error ? "alert" : "status"}>
      <h1 id="public-contributor-title">{message}</h1>
      {error && onRetry ? <button data-action-id="author.reload" onClick={onRetry} type="button">ניסיון נוסף</button> : null}
      {!loading && !error ? <p>אין דף ציבורי זמין בכתובת הזאת.</p> : null}
    </div> : <>
      {tree ? <ContributorTree2029 view={view} person={person} reading={reading} sections={sections} context={context} selection={selection} shown={shown} start={start} query={query} rawQuery={rawQuery} change={change}
        detail={(item) => <div className="tl-detail">{recordTimePrefix(item) && item.date ? <p className="pc-reason">{recordTimePrefix(item)}<time dateTime={item.date}>{bilingualDateLabel(item.date)}</time></p> : null}{item.type === "findings" ? metrics(item) : null}{item.kind === "message" ? null : <p className="pc-reason">{item.reason}</p>}
          {item.sourceTopics?.length ? <p className="pc-reason">נושאים שנרשמו במקור: {item.sourceTopics.join(", ")}</p> : null}{item.findingsUnavailable ? <p className="pc-source-state">המקור זמין לקריאה; המידע על ממצאים אינו זמין כרגע.</p> : null}
          {detail(item)}{Discussion && item.kind === "message" && item.href && item.publicationState ? <React.Suspense fallback={null}><Discussion catalog={item} /></React.Suspense> : null}<div className="pc-item-actions">{reading.actions(item)}</div></div>}
        selectedRef={selectedRef} activity={activity} states={<>{reads}{coverage}{findingsStates}{empty}{missing}</>} more={moreButton("ct-on")} avatarAction={avatarAction} title={<h1 id="public-contributor-title">{view.profile.name}</h1>} /> : <>
      {hall ? <React.Suspense fallback={<div style={{ order: 1, minHeight: "100svh" }}><h1 id="public-contributor-title">{view.profile.name}</h1></div>}><ResearcherHall view={view} hall={hall} /></React.Suspense> : <header className="pc-profile">
        <div className="pc-profile-copy"><p className="pc-eyebrow">{person?.eyebrow || "חבר קהילה"} · {view.contextLabel || "כתבים ומחקר"}</p>
          <h1 id="public-contributor-title">{view.profile.name}</h1>
          <CommunityHistorySeal2029 authorKey={view.communityAuthorKey} />
          {view.profile.role ? <p className="pc-role">{view.profile.role}</p> : null}
          {view.profile.bio ? <p className="pc-bio">{view.profile.bio}</p> : null}
          {view.firstPublicationAt ? <p className="pc-role pc-since">פרסום מתועד באתר מאז <time dateTime={view.firstPublicationAt}>{bilingualDateLabel(view.firstPublicationAt)}</time></p>
            : view.opening ? <p className="pc-role pc-since" aria-hidden="true">{"\u00a0"}</p> : null}
          <p className="pc-boundary">{person?.boundary || "מה שהאדם כתב והעלה בקהילה ובמקורות. שיוך לאדם אינו אימות של תוכן."}</p>
        </div>
        <ContributorPersonMedallion2029 person={person} name={view.profile.name} avatar={view.profile.avatar} bio={view.profile.bio}
          links={view.publicLinks || [{ href: `${view.canonicalHref}?section=findings`, label: "ממצאים וכתבים" },
            ...(view.worldHref ? [{ href: view.worldHref, label: "הממצאים בעולם" }, { href: `${view.canonicalHref}?section=all`, label: "כל הכתבים" }] : [])]} avatarAction={avatarAction} />
      </header>}
      {view.publicActions !== false ? <ContributorActionsController2029 view={view} onPublicData={reading.receivePublicData} excludedStudioIds={reading.featuredIds} /> : null}
      {reading.header}
      {hall ? null : <><ContributorRoyalStats2029 stats={stats} />
      <WriterDiscoveryFocus2029 discoveries={view.discoveries} name={view.profile.name} />
      <ContributorConnections2029 view={view} slug={decodeURIComponent(String(view.canonicalHref || "").split("/").pop() || "")} /></>}
      {hall ? null : reads}
      {coverage}
      <nav className="pc-filters" aria-label="סוג התוכן של הכותב">
        {sections.map(([key, label]) => {
          // A count is shown only when it is fully known: complete data and a section whose rows are all in the loaded view.
          const others = key === "findings" ? view.items.filter((item) => item.type === "findings" && item.kind !== "finding").length : 0;
          if (key === "findings" && view.findingsScope === "tree" && !view.findings?.complete) {
            const total = view.findings?.total != null && !view.partial ? view.findings.total + others : null;
            return <button data-action-id="author.section" type="button" key={key} aria-pressed={key === context.section} onClick={() => change("section", key)}>{label}{total ? <bdi className="pc-count">{total.toLocaleString("he-IL")}</bdi> : null}</button>;
          }
          const known = !view.partial && !view.deferred && key !== "community" && !view.activitySections?.[key] ? selectContributorItems(view, key, "newest").rows.length : null;
          return <button data-action-id="author.filter" type="button" key={key} aria-pressed={key === context.section} onClick={() => change("section", key)}>{label}{known ? <bdi className="pc-count">{known.toLocaleString("he-IL")}</bdi> : null}</button>;
        })}
        {view.worldHref ? <Link className="pc-open pc-world" to={view.worldHref}>הממצאים של {view.profile.name} בעולם ↗</Link> : null}
        {view.mediaLibraryHref && context.section === "media" ? <Link className="pc-open pc-world" to={view.mediaLibraryHref}>תמונה אחת וכל הופעותיה בעולם</Link> : null}
      </nav>
      <div className="pc-list-heading"><h2>{sections.find(([key]) => key === context.section)?.[1]}</h2>
        {context.section !== "all" && context.section !== view.entrySection ? <button data-action-id="author.all" className="r29-btn is-quiet pc-open" type="button" onClick={() => change("section", "all")}>לכל הכתבים</button> : null}
        {context.section !== "community" && (query || (stats?.total || 0) + (view.items?.length || 0) > 0) ? <label className="pc-search">חיפוש בחומרי {view.profile.name}<input type="search" value={rawQuery} maxLength={80} placeholder="מילה, מספר או כותרת"
          onChange={(event) => change("q", event.target.value.trim() ? event.target.value : null)} /></label> : null}
        {context.section !== "community" || activityFilter ? <label>מיון <select value={selection.sort} onChange={(event) => change("sort", event.target.value)}>
          <option value="newest">החדש ביותר</option><option value="oldest">הישן ביותר</option>
          {selection.canDiscuss ? <option value="discussed">המדובר ביותר</option> : null}
          {selection.canStrength ? <option value="strength">החזקים תחילה</option> : null}
        </select></label> : null}
      </div>
      {activity}
      {findingsStates}
      {start ? <button data-action-id="author.latest" className="r29-btn is-quiet pc-more" type="button" onClick={() => change("item", null)}>לחומרים החדשים יותר</button> : null}
      {empty}
      {activityFilter || !selection.rows.length ? null : <div className="pc-items">
        {shown.map((item) => {
          const expanded = item.id === context.item || Boolean(item.sourceRef) && item.sourceRef === context.item;
          const video = item.mediaType === "video" || VIDEO.test(item.mediaUrl || "");
          const date = bilingualDateLabel(item.date);
          return <article className="pc-item" key={item.id} ref={expanded ? selectedRef : null} tabIndex={-1}>
            <div className="pc-item-meta"><span>{item.label || TYPE_LABELS[item.type]}</span>{date ? <time dateTime={item.date}>{recordTimePrefix(item)}{date}</time> : <span>תאריך לא זמין</span>}</div>
            {item.communityBody
              // A community message, exactly as the community shows it (same renderer, type and media previews), with a way into its thread.
              ? <div className="pc-community-message">
                  <CommunityMessageContent text={item.communityBody} />
                  {item.href ? <Link className="pc-community-open" to={item.href} onClick={() => reading.recordOpen(item)}>לפתיחת ההודעה בקהילה ←</Link> : null}
                </div>
              : <h3>{item.realityTitle ? <span className="pc-reality-title">{item.realityTitle}</span> : null}{item.href ? <a href={item.href} onClick={() => reading.recordOpen(item)}>{item.title}</a> : item.title}</h3>}
            {item.mediaUrl ? video ? <video className="pc-catalog-media" src={item.mediaUrl} poster={item.mediaThumb || undefined} controls preload="none" aria-label={item.title} />
              : <a href={item.href || item.mediaUrl} onClick={() => reading.recordOpen(item)}><img className="pc-catalog-media" src={item.mediaThumb || item.mediaUrl} alt={item.title} loading="lazy" decoding="async" width="480" height="300" /></a> : null}
            {item.kind === "message" && item.summary && item.summary !== item.title ? <p className="pc-excerpt">{item.summary}</p> : null}
            {item.sourceTopics?.length ? <p className="pc-reason">נושאים שנרשמו במקור: {item.sourceTopics.join(" · ")}</p> : null}
            {Discussion && item.kind === "message" && item.href && item.publicationState ? <React.Suspense fallback={null}><Discussion catalog={item} /></React.Suspense> : null}
            {item.kind === "message" ? null : <p className="pc-reason">{item.reason}</p>}
            {item.findingsUnavailable ? <p className="pc-source-state">המקור זמין לקריאה; המידע על ממצאים אינו זמין כרגע.</p> : null}
            {item.type === "findings" ? metrics(item) : null}
            <button data-action-id="author.details" className="r29-btn is-quiet pc-disclose" type="button" aria-expanded={expanded} aria-controls={`pc-detail-${encodeURIComponent(item.id)}`} onClick={() => change("item", expanded ? null : item.id)}>{expanded ? "סגירת הפרטים" : "לקריאה והקשר"} <span aria-hidden="true">{expanded ? "−" : "+"}</span></button>
            <div className="pc-item-actions">{reading.actions(item)}</div>
            {expanded ? detail(item) : null}
          </article>;
        })}
      </div>}
      {moreButton("pc-more")}
      {missing}
      </>}
      <DesignCompare2029 />
    </>}
  </section>;
}

// Mounted by the existing frame at integration. This page adds no shell or global navigation.
export default function PublicContributor2029Page({ communityAuthorKey = null, entryReturnHref = null, communityOwnProfileHref = null, onCommunityReply } = {}) {
  const { slug: routeSlug } = useParams();
  const slug = communityAuthorKey || routeSlug;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ key: null, loading: true, view: null, error: false });
  useEffect(() => {
    let current = true;
    setState({ key: slug, loading: true, view: null, error: false });
    // First screen: the newest contributions only (the rest on demand, below), shown in stages while it reads (onOpening).
    const load = communityAuthorKey ? loadCommunityPerson2029 : loadPublicContributor2029;
    let finished = false;
    const onOpening = (view) => {
      if (current && !finished) setState({ key: slug, loading: false, view, error: false });
    };
    load(slug, communityAuthorKey ? undefined : { complete: false, onOpening }).then((view) => {
      finished = true;
      if (current) setState({ key: slug, loading: false, view, error: false });
    }).catch(() => {
      finished = true;
      if (current) setState((previous) => previous.key === slug && previous.view
        ? { ...previous, view: { ...previous.view, opening: false, partial: true } }
        : { key: slug, loading: false, view: null, error: true });
    });
    return () => { current = false; };
  }, [slug, communityAuthorKey, attempt]);
  // On demand: the complete lists, read once, replacing the first-screen view in place (the reader's position is kept).
  const [loadingAll, setLoadingAll] = useState(false);
  const loadAll = React.useCallback(() => {
    if (loadingAll || communityAuthorKey || !state.view?.deferred || state.key !== slug) return;
    setLoadingAll(true);
    loadPublicContributor2029(slug, { complete: true })
      .then((view) => { if (view) setState((prev) => prev.key === slug ? { ...prev, view } : prev); })
      .catch(() => {})
      .finally(() => setLoadingAll(false));
  }, [loadingAll, communityAuthorKey, state.view?.deferred, state.key, slug]);
  // The writer's full public findings, read a page at a time when they are opened. A read that ends after the page moved to another writer is dropped.
  const [findingsRead, setFindingsRead] = useState({ key: null, state: null });
  const findingsBusy = useRef(null);
  const loadFindings = React.useCallback(() => {
    const view = state.view;
    if (!view?.identity || state.key !== slug || findingsBusy.current === slug || view.findings?.complete) return;
    findingsBusy.current = slug;
    setFindingsRead({ key: slug, state: "loading" });
    fetchContributorFindingsPage(view.identity, { offset: view.findings?.next || 0 })
      .then((page) => { setState((prev) => prev.key === slug && prev.view ? { ...prev, view: appendContributorFindingsPage(prev.view, page, view.identity) } : prev);
        setFindingsRead((prev) => prev.key === slug ? { key: slug, state: null } : prev); })
      .catch(() => setFindingsRead((prev) => prev.key === slug ? { key: slug, state: "error" } : prev))
      .finally(() => { if (findingsBusy.current === slug) findingsBusy.current = null; });
  }, [state.view, state.key, slug]);
  const active = state.key === slug ? state : { loading: true, view: null, error: false };
  useEffect(() => {
    if (active.loading) return;
    applySeo({ title: active.view ? `${active.view.profile.name} — דף כותב` : "דף כותב", path: active.view?.canonicalHref || `/community/researcher/${encodeURIComponent(slug || "")}`,
      description: active.view?.profile.bio || `הכתבים, המקורות והממצאים הציבוריים של ${active.view?.profile.name || "הכותב"}.`, noindex: !active.view || active.view.noindex === true });
    if (!communityAuthorKey && active.view && !active.view.noindex) {
      setJsonLd("sod-writer-profile-ld", writerProfileSchema2029(active.view.profile.name, SITE_URL + encodeURI(active.view.canonicalHref)));
    }
    if (communityAuthorKey && active.view) {
      const heading = document.getElementById("public-contributor-title");
      heading?.setAttribute("tabindex", "-1");
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start" });
    }
    return () => removeJsonLd("sod-writer-profile-ld");
  }, [slug, communityAuthorKey, active.loading, active.view]);
  return <PublicContributor2029View {...active} view={active.view ? { ...active.view, entryReturnHref,
    ...(active.view.publicActions === false && communityOwnProfileHref
      ? { publicLinks: [{ href: communityOwnProfileHref, label: "עריכת הפרופיל שלי" }] } : {}) } : null}
    onCommunityReply={onCommunityReply} onRetry={() => setAttempt((value) => value + 1)} onLoadAll={loadAll} loadingAll={loadingAll} onLoadFindings={loadFindings} findingsState={findingsRead.key === slug ? findingsRead.state : null} />;
}
