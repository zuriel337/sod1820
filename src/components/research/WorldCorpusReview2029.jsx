import { WorldBranchTrail, useWorldSectionArrival } from "./WorldBranchTrail2029.jsx";
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { wasReturnedEntry, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { fullscanResearchIdForOccurrence } from "../../lib/research/tzviFullscanSourceProjection.js";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";
import WorldFilterGroup2029 from "./WorldFilterGroup2029.jsx";
import { WorldExactReturn2029 } from "./WorldExactReturn2029.jsx";
import WorldZviApprovedFindings2029 from "./WorldZviApprovedFindings2029.jsx";
import WorldZviSourceFindings2029 from "./WorldZviSourceFindings2029.jsx";
import { groupPublicFindingWording } from "./ZviFindingCards2029.jsx";
import ZviFindingOccurrences2029 from "./ZviFindingOccurrences2029.jsx";
import WorldHeichalHandoff2029 from "./WorldHeichalHandoff2029.jsx";
import { readWorldCorpusReview, WORLD_CORPUS_OPENING_TOPIC } from "../../lib/research/worldCorpusReview2029.js";
import { worldExactSourceHref } from "../../lib/research/worldExactSource2029.js";

const ZviMedia2029 = React.lazy(() => import("./ZviMedia2029.jsx"));
const lanes = [["topics", "נושאים"], ["findings", "ממצאים"], ["numbers", "מספרים"], ["media", "מדיה"], ["sources", "רצף המקורות"], ["publications", "פרסומים"]];
const states = ["נקלט בלבד בתיעוד", "נבדק ונשמר כמקור", "עובד חלקית", "עובד והפיק תוצר", "אין די תיעוד לקבוע"];
const sourceState = (source) => source.intakeStage ?? 4;
const pageSize = 12;

export default function WorldCorpusReview2029({ index, filterTarget }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const slug = params.get("source") || "";
  const person = index?.bySlug?.[slug];
  useWorldSectionArrival("world-contributor-material", Boolean(person));
  const lane = params.get("browse") || "topics";
  const group = params.get("group") || "";
  const sourceId = params.get("message") || "";
  const search = params.get("text") || "";
  const stage = params.get("stage") || "";
  const status = params.get("status") || "";
  const engineOnly = params.get("engine") === "1" || status === "engine";
  const mediaKind = params.get("mediaKind") || "";
  const limit = Number(params.get("shown")) || pageSize;
  const fullCatalog = params.get("catalog") === "1";
  const [reads, setReads] = useState({});
  const sourceLane = lane === "sources" || lane === "media";
  const openingTopic = lane === "topics" && !fullCatalog && !search && !stage && !status && !engineOnly
    && (!group || group === WORLD_CORPUS_OPENING_TOPIC);
  const pagedFindings = lane === "findings" && !fullCatalog && !group && !stage && !status && !engineOnly;
  const section = pagedFindings ? null : sourceLane ? (sourceId ? "message" : "sources")
    : lane === "publications" ? "publications" : openingTopic ? "opening" : "findings";
  const withStages = Boolean(stage) || sourceLane;
  const requestKey = (section === "message" ? `message:${sourceId}` : section) + (withStages ? ":stages" : "");
  const knownSource = [reads["sources:stages"], reads["findings:stages"]]
    .flatMap((entry) => entry?.data?.sources || []).find((source) => source.id === sourceId);
  const result = reads[requestKey];
  const shortcut = section === "message" && knownSource;
  const localMessage = shortcut ? { sources: [knownSource], findings: [], publications: [] } : null;
  const data = result?.data || localMessage;
  const starting = section === "opening";

  useEffect(() => {
    if (!person || !section || result || shortcut) return;
    let active = true;
    async function load() {
      const first = await readWorldCorpusReview(person, section, sourceId, withStages);
      if (!active) return;
      setReads((old) => ({ ...old, [requestKey]: { data: first } }));
    }
    load().catch(() => { if (active) setReads((old) => ({ ...old, [requestKey]: { error: true } })); });
    return () => { active = false; };
  }, [person, result, shortcut, section, requestKey, sourceId, withStages]); // request identity and retry
  const findings = useMemo(() => (data?.findings || []).filter((finding) =>
    (!stage || String(sourceState(finding.source)) === stage)
    && (!status || status === "engine" || finding.status === status) && (!engineOnly || finding.engine)), [data, stage, status, engineOnly]);
  function change(values, replace = false) {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(values)) {
      if (value) next.set(name, value); else next.delete(name);
    }
    setParams(next, { replace, preventScrollReset: true });
  }
  const matches = (...values) => values.join(" ").toLocaleLowerCase("he").includes(search.trim().toLocaleLowerCase("he"));
  const returnTo = location.pathname + location.search + location.hash;
  const sourceLink = (id) => {
    const href = `${location.pathname}${location.search}#world-review-${id}`;
    const next = new URLSearchParams(params);
    next.set("message", id);
    next.set("returnTo", href);
    return { to: `?${next}`, state: worldReturnLinkState(href) };
  };
  const findingCard = (members) => {
    const row = members[0];
    const back = returnTo.split("#")[0] + "#world-review-" + row.id;
    return <article key={row.id} id={`world-review-${row.id}`}>
    <div><span>{row.kindLabel} · {row.statusLabel}</span>{row.engine ? <span>דגל אימות מנוע</span> : null}</div>
    <h3><Link state={worldReturnLinkState(back)} to={`/world?${new URLSearchParams({ finding: row.id, returnTo: back })}`}>{row.title}</Link></h3>
    <ContentCardDate2029 label="נוסף למחקר" value={row.createdAt} />
    <small>{row.verifiedAuthor ? person.displayName : "מקור " + person.displayName + " · ייחוס הממצא טרם הוכרע"}</small>
    {!row.topicSlugs.length ? <small>ללא שיוך לנושא</small> : null}
    <Link state={worldReturnLinkState(back)} to={`/world?${new URLSearchParams({ view: "sources", source: slug, browse: "sources", message: row.source.id,
      returnTo: back })}`}>הודעת המקור</Link>
    {row.zviCluster ? <ZviFindingOccurrences2029 findingId={row.id} members={members} returnTo={returnTo} /> : null}
  </article>;
  };
  const groups = new Map();
  if (data && !group && ["topics", "numbers"].includes(lane)) {
    for (const finding of findings) {
      for (const key of lane === "topics" ? finding.topicSlugs : finding.numbers.map(String)) {
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(finding);
      }
    }
  }
  const groupTitle = (key) => lane === "topics" ? data?.topics.get(key)?.title || key : key;
  const entries = [...groups].filter(([key]) => matches(groupTitle(key))).sort((a, b) => b[1].length - a[1].length);
  const rows = findings.filter((finding) => matches(finding.title, finding.id, ...finding.numbers)
    && (!group || (group === "unassigned" ? !finding.topicSlugs.length : (lane === "topics" ? finding.topicSlugs : finding.numbers.map(String)).includes(group))));
  const visibleClaims = groupPublicFindingWording(rows, false);
  const sources = (data?.sources || []).filter((source) => (!stage || String(sourceState(source)) === stage)
    && (!sourceId || source.id === sourceId) && (lane !== "media" || (source.media && (!mediaKind || source.media.kind === mediaKind))) && matches(source.body, source.id));
  const mediaItems = useMemo(() => (data?.sources || []).filter(source => source.media && (!stage || String(sourceState(source)) === stage)
    && (!mediaKind || source.media.kind === mediaKind) && matches(source.body, source.id)).map(source => ({
      type: "sources", sourceRef: source.ref, mediaUrl: source.media.url, title: source.body?.slice(0, 112) || "הודעת מדיה", date: source.at,
    })), [data, stage, mediaKind, search]);
  const groupedMedia = lane === "media" && !sourceId;
  const publications = (data?.publications || []).filter((row) => matches(row.title));
  const groupList = ["topics", "numbers"].includes(lane) && !group;
  const sourceList = sourceLane;
  const total = groupList ? entries.length : sourceList ? sources.length : lane === "publications" ? publications.length : visibleClaims.length;

  useEffect(() => {
    if (!data || wasReturnedEntry() || !/^#world-(?:review|heichal)-/.test(location.hash)) return;
    const target = document.getElementById(location.hash.slice(1));
    if (location.hash.startsWith("#world-heichal-")) target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "center" });
  }, [data, location.hash]);

  return <section className="sod29-section sod29-world-corpus-review" aria-label="עיון בידע הציבורי" id="world-contributor-material" tabIndex={-1}
    data-world-return-pending={Boolean(section && !result && !data) || undefined}>
    {person && <WorldBranchTrail branch="people" />}
    <header className="sod29-section-head"><h2>{person?.displayName || "נושאים ותוצרים"}</h2>
      {person ? <span className="sod29-muted">נושאים ותוצרים</span> : null}
    </header>
    {person?.slug === "tzvi-opoc" ? <>
      <WorldExactReturn2029 href={params.get("returnTo")} />
      <Link className="sod29-action" to={`${person.href}?${new URLSearchParams({ returnTo })}`}>דף הכתב</Link>
      <div className="sod29-actions" aria-label="דרכי עיון">
        {lanes.map(([id, label]) => <button type="button" key={id} className={`sod29-action${id === lane ? " primary" : ""}`} aria-pressed={id === lane}
          onClick={() => change({ browse: id, group: "", message: "", stage: "", status: "", engine: "", mediaKind: "", shown: "", returnTo: "" })}>{label}</button>)}
      </div>
      <WorldFilterGroup2029 target={filterTarget} label="חתך החוקר">
        <label className="sod29-world-source-subject-search"><span>בחירת חוקר</span>
          <select value={slug} onChange={(event) => change({ source: event.target.value, view: "sources", browse: "", group: "", message: "", shown: "", text: "", stage: "", status: "", engine: "", mediaKind: "", catalog: "", returnTo: "" })}>
            <option value="">כל העולם</option>
            {(index?.people || []).map((entry) => <option key={entry.slug} value={entry.slug}>{entry.displayName}</option>)}
          </select>
        </label>

        <label className="sod29-world-source-subject-search">חיפוש בחתך החוקר<input type="search" value={search} onChange={(event) => change({ text: event.target.value, shown: "" }, true)} /></label>
      </WorldFilterGroup2029>
      {lane !== "publications" ? <WorldFilterGroup2029 target={filterTarget} label="מצב עיבוד">
        <label>מצב המקור <select value={stage} onChange={(event) => change({ stage: event.target.value, shown: "" })}>
          <option value="">כל המצבים</option>
          {states.map((label, i) => <option key={label} value={i}>{i === 0 ? "ממתינים לעיבוד · " + label : label}</option>)}
        </select></label>
      </WorldFilterGroup2029> : null}
      {!sourceList && lane !== "publications" ? <>
        <WorldFilterGroup2029 target={filterTarget} label="אימות ופרסום">
          <label>אימות מנוע <input type="checkbox" checked={engineOnly} onChange={(event) => change({ engine: event.target.checked ? "1" : "", status: status === "engine" ? "" : status, shown: "" })} /></label>
          <label>מצב פרסום <select value={status === "engine" ? "" : status} onChange={(event) => change({ status: event.target.value, engine: engineOnly ? "1" : "", shown: "" })}>
            <option value="">כל המצבים</option><option value="candidate">טרם אומת</option><option value="approved">מאושר</option><option value="canonical">קנוני</option>
          </select></label>
        </WorldFilterGroup2029>
        {lane === "findings" ? <WorldFilterGroup2029 target={filterTarget} label="שיוך לנושא">
          <label><input type="checkbox" checked={group === "unassigned"} onChange={(event) => change({ group: event.target.checked ? "unassigned" : "", shown: "" })} /> ללא שיוך לנושא</label>
        </WorldFilterGroup2029> : null}
      </> : null}
      {lane === "media" ? <WorldFilterGroup2029 target={filterTarget} label="סוג מדיה">
        <label>פורמט <select value={mediaKind} onChange={(event) => change({ mediaKind: event.target.value, shown: "" })}>
          <option value="">כל הפורמטים</option><option value="image">תמונה</option><option value="video">וידאו</option><option value="audio">אודיו</option>
        </select></label>
      </WorldFilterGroup2029> : null}
      {group ? <div className="sod29-actions"><h3>{group === "unassigned" ? "ממצאים ללא נושא" : groupTitle(group)}</h3>
        {lane === "topics" && data?.topics.has(group) ? <Link className="sod29-action" to={`/topic/${encodeURIComponent(group)}`}>דף הנושא</Link> : null}
        <button className="sod29-action" type="button" onClick={() => change({ group: "", shown: "" })}>חזרה לרשימה</button></div> : null}
      {sourceId && !location.state?.returnTo ? <button className="sod29-action" type="button" onClick={() => change({ message: "" })}>חזרה לרצף</button> : null}
      {pagedFindings && person ? <WorldZviApprovedFindings2029 key={search} scope="all" query={search} contributorId={person.id} autoOpen /> : null}
      {section && !result && !data ? <p role="status">טוען את החומר הציבורי…</p> : result?.error ? <p role="status">החומר הציבורי אינו זמין כרגע. <button type="button" onClick={() => {
        setReads((old) => ({ ...old, [requestKey]: undefined }));
      }}>נסה שוב</button></p> : null}
      {data ? <>
        {sourceId && !sources.length && worldExactSourceHref(`channel_updates:${sourceId}`) ? <p>
          המקור לא התקבל בספריית החוקר. <Link to={worldExactSourceHref(`channel_updates:${sourceId}`)}>בדוק את הודעת המקור לפי המזהה שלה</Link>
        </p> : null}
        <p role="status" className="sod29-muted">{starting ? "נושא נבחר מתוך קורפוס צבי" : `${total.toLocaleString("he-IL")} ${groupedMedia ? "הופעות מקור" : "תוצאות"}${data.partial ? " · הקריאה חלקית" : ""}`}</p>
        {groupedMedia ? <React.Suspense fallback={<p role="status">פותח את המדיה…</p>}><ZviMedia2029 items={mediaItems} /></React.Suspense> : null}
        <div className="sod29-world-public-material-grid">
          {groupedMedia ? null : groupList ? entries.slice(0, limit).map(([key, items]) => <article key={key}>
            <div><span>{starting ? "ממצאים נבחרים" : `${items.length} ממצאים`}</span></div><h3>{groupTitle(key)}</h3>
            {lane === "topics" ? <ContentCardDate2029 label="אושר לפרסום" value={data.topics.get(key)?.approved_at} /> : null}
            {lane === "topics" && data.topics.get(key)?.occurred_at ? <ContentCardDate2029 label="מועד האירוע" value={data.topics.get(key).occurred_at} /> : null}
            {lane === "topics" ? <p>{items[0].title}</p> : null}
            <button className="sod29-action" type="button" onClick={() => change({ group: key, text: "", shown: "" })}>עיון בממצאים</button>
          </article>) : sourceList ? sources.slice(0, limit).map((source) => <article key={source.id}
            id={`world-review-${source.id}`} data-source-ref={source.ref} data-world-return-anchor>
            <div><span>{states[sourceState(source)]}</span></div>
            <ContentCardDate2029 label="נקלט" value={source.at} />
            <h3>{source.body?.slice(0, 112) || "הודעת מדיה"}</h3>
            {(sourceId || lane === "media") && source.media?.kind === "image" ? <img src={source.media.url} loading="lazy" alt="מדיה מהודעת המקור" /> : null}
            {sourceId ? <><details open><summary>הודעת המקור</summary><div className="sod29-world-review-body ws29-original">{source.body}</div><code dir="ltr">{source.ref}</code></details>
              {source.media ? <a href={source.media.url}>פתח מדיה</a> : null}
              {source.href ? <Link to={source.href}>פתח בספריית המקורות</Link> : <small>הנוסח הציבורי התקבל דרך קורא הקבוצה. ההודעה אינה זמינה בספריית המקורות.</small>}
              <WorldHeichalHandoff2029 id={source.id} type="source" label={source.body?.slice(0, 112) || "הודעת מדיה"} sourceRef={source.ref} />
              {source.library ? <WorldZviSourceFindings2029 sourceRef={source.ref} returnTo={returnTo} scope={fullscanResearchIdForOccurrence(source.ref) ? "zvi" : "all"} /> : null}
            </> : <Link className="sod29-action" {...sourceLink(source.id)} preventScrollReset
              data-world-return-control={source.ref}>פתח מקור ותוצרים</Link>}
          </article>) : lane === "publications" ? publications.slice(0, limit).map((row) => <article key={row.id}>
            <h3>{row.title}</h3><ContentCardDate2029 label={row.dateKind === "updated" ? "עודכן" : row.dateKind === "published" ? "פורסם" : "נרשם"} value={row.date} />
            <a href={row.href}>פתח פרסום</a>
          </article>) : visibleClaims.slice(0, limit).map(findingCard)}
        </div>
        {starting ? <button type="button" className="sod29-action" onClick={() => change({ catalog: "1" })}>עיון בכל הנושאים והתוצרים של צבי</button> : null}
        {!groupedMedia && total > limit ? <button type="button" className="sod29-action" onClick={() => change({ shown: limit + pageSize }, true)}>עוד</button> : null}
        {!starting && !sourceId && section !== "publications" ? <details className="sod29-world-review-filters"><summary>כיסוי וראיות עיבוד</summary>
          {section === "sources" ? <p>{data.sources.length} הודעות ציבוריות ייחודיות</p>
            : <p>{findings.length} ממצאים במסנן · {findings.filter((f) => !f.topicSlugs.length).length} ללא שיוך לנושא</p>}
          <p>מצב העיבוד לפי מפת הקליטה מ־29.11.2026. למקורות בלי תיעוד מספק מוצג מצב לא ידוע.</p>
        </details> : null}
      </> : null}
    </> : null}
  </section>;
}
