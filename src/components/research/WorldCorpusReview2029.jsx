import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { readWorldCorpusReview } from "../../lib/research/worldCorpusReview2029.js";
import "./worldCorpusReview2029.css";
import intakeStates from "../../lib/research/worldIntakeReviewStates.json";

const lanes = [["topics", "נושאים"], ["findings", "ממצאים"], ["numbers", "מספרים"], ["media", "מדיה"], ["sources", "רצף המקורות"], ["publications", "פרסומים"]];
const states = ["נקלט בלבד בתיעוד", "נבדק ונשמר כמקור", "עובד חלקית", "עובד והפיק תוצר", "אין די תיעוד לקבוע"];
const sourceState = (source) => intakeStates[source.id] ?? 4;
const pageSize = 12;

export default function WorldCorpusReview2029({ index }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const slug = params.get("source") || "";
  const person = index?.bySlug?.[slug];
  const lane = params.get("browse") || "topics";
  const group = params.get("group") || "";
  const sourceId = params.get("message") || "";
  const search = params.get("text") || "";
  const stage = params.get("stage") || "";
  const status = params.get("status") || "";
  const limit = Number(params.get("shown")) || pageSize;
  const [result, setResult] = useState(null);
  const [opening, setOpening] = useState(null);

  useEffect(() => {
    if (!person || person.slug !== "tzvi-opoc") return;
    let active = true;
    async function load() {
      const first = await readWorldCorpusReview(person, { opening: true }).catch(() => null);
      if (!active) return;
      if (first?.findings.length) setOpening({ slug: person.slug, data: first });
      const complete = await readWorldCorpusReview(person);
      if (active) setResult({ slug: person.slug, data: complete });
    }
    load().catch(() => { if (active) setResult({ slug: person.slug, error: true }); });
    return () => { active = false; };
  }, [person]);

  const complete = result?.slug === slug ? result.data : null;
  const firstTopic = lane === "topics" && !search && !stage && !status && (!group || group === "har-hazeitim-machzoriut");
  const openingData = opening?.slug === slug ? opening.data : null;
  const firstSource = lane === "sources" && sourceId && openingData?.sources.some((source) => source.id === sourceId);
  const starting = !complete && openingData && (firstTopic || firstSource);
  const data = complete || (starting ? openingData : null);
  const findings = useMemo(() => (data?.findings || []).filter((finding) =>
    (!stage || String(sourceState(finding.source)) === stage)
    && (!status || (status === "engine" ? finding.engine : finding.status === status))), [data, stage, status]);
  function change(values, replace = false) {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(values)) {
      if (value) next.set(name, value); else next.delete(name);
    }
    setParams(next, { replace, preventScrollReset: true });
  }
  const matches = (...values) => values.join(" ").toLocaleLowerCase("he").includes(search.trim().toLocaleLowerCase("he"));
  const returnTo = location.pathname + location.search + location.hash;
  const findingCard = (row) => <article key={row.id} id={`world-review-${row.id}`}>
    <div><span>{row.kindLabel} · {row.statusLabel}</span>{row.engine ? <span>דגל אימות מנוע</span> : null}</div>
    <h3><Link to={`/world?${new URLSearchParams({ finding: row.id, returnTo: returnTo.split("#")[0] + "#world-review-" + row.id })}`}>{row.title}</Link></h3>
    <small>{row.verifiedAuthor ? person.displayName : "מקור " + person.displayName + " · ייחוס הממצא טרם הוכרע"}</small>
    {!row.topicSlugs.length ? <small>ללא שיוך לנושא</small> : null}
    <Link to={`/world?${new URLSearchParams({ view: "sources", source: slug, browse: "sources", message: row.source.id })}`}>הודעת המקור</Link>
  </article>;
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
  const sources = (data?.sources || []).filter((source) => (!stage || String(sourceState(source)) === stage)
    && (!sourceId || source.id === sourceId) && (lane !== "media" || source.media) && matches(source.body, source.id));
  const publications = (data?.publications || []).filter((row) => matches(row.title));
  const groupList = ["topics", "numbers"].includes(lane) && !group;
  const sourceList = ["sources", "media"].includes(lane);
  const total = groupList ? entries.length : sourceList ? sources.length : lane === "publications" ? publications.length : rows.length;

  useEffect(() => {
    if (!data || !location.hash.startsWith("#world-review-")) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "center" });
  }, [data, location.hash]);

  return <section className="sod29-section sod29-world-corpus-review" aria-label="עיון בידע הציבורי">
    <header className="sod29-section-head"><h2>נושאים ותוצרים</h2>
      {person ? <Link className="sod29-action" to={`${person.href}?${new URLSearchParams({ returnTo })}`}>דף הכתב</Link> : null}
    </header>
    {person?.slug === "tzvi-opoc" ? <>
      <div className="sod29-actions" aria-label="דרכי עיון">
        {lanes.map(([id, label]) => <button type="button" key={id} className={`sod29-action${id === lane ? " primary" : ""}`} aria-pressed={id === lane}
          onClick={() => change({ browse: id, group: "", message: "", stage: "", status: "", shown: "" })}>{label}</button>)}
      </div>
      <details className="sod29-world-review-filters">
        <summary>מסננים{person ? ` · ${person.displayName}` : ""}</summary>
        <div className="sod29-world-catalog-controls">
      <label className="sod29-world-source-subject-search"><span>בחירת חוקר</span>
        <select value={slug} onChange={(event) => change({ source: event.target.value, view: "sources", browse: "", group: "", message: "", shown: "", text: "", stage: "", status: "" })}>
          <option value="">כל העולם</option>
          {(index?.people || []).map((entry) => <option key={entry.slug} value={entry.slug}>{entry.displayName}</option>)}
        </select>
      </label>

          <label className="sod29-world-source-subject-search">חיפוש<input type="search" value={search} onChange={(event) => change({ text: event.target.value, shown: "" }, true)} /></label>
          {lane !== "publications" ? <label className="sod29-world-source-subject-search">מצב עיבוד<select value={stage} onChange={(event) => change({ stage: event.target.value, shown: "" })}>
            <option value="">כל המצבים</option>{states.map((label, i) => <option key={label} value={i}>{label}</option>)}
          </select></label> : null}
          {!sourceList && lane !== "publications" ? <label className="sod29-world-source-subject-search">אימות ופרסום<select value={status} onChange={(event) => change({ status: event.target.value, shown: "" })}>
            <option value="">כל המצבים</option><option value="candidate">טרם אומת</option><option value="approved">מאושר</option><option value="canonical">קנוני</option><option value="engine">דגל אימות מנוע</option>
          </select></label> : null}
        </div>
      </details>
      {lane === "findings" ? <button type="button" className="sod29-action" aria-pressed={group === "unassigned"} onClick={() => change({ group: group ? "" : "unassigned", shown: "" })}>ללא שיוך לנושא</button> : null}
      {lane === "sources" ? <button type="button" className="sod29-action" aria-pressed={stage === "0"} onClick={() => change({ stage: stage === "0" ? "" : "0", shown: "" })}>ממתינים לעיבוד</button> : null}
      {group ? <div className="sod29-actions"><h3>{group === "unassigned" ? "ממצאים ללא נושא" : groupTitle(group)}</h3>
        {lane === "topics" && data?.topics.has(group) ? <Link className="sod29-action" to={`/topic/${encodeURIComponent(group)}`}>דף הנושא</Link> : null}
        <button className="sod29-action" type="button" onClick={() => change({ group: "", shown: "" })}>חזרה לרשימה</button></div> : null}
      {sourceId ? <button className="sod29-action" type="button" onClick={() => change({ message: "" })}>חזרה לרצף</button> : null}
      {(!result || result.slug !== slug) && !data ? <p role="status">טוען את החומר הציבורי…</p> : result?.error ? <p role="status">החומר הציבורי אינו זמין כרגע.</p> : null}
      {data ? <>
        <p role="status" className="sod29-muted">{starting ? "שאר הקורפוס נטען" : `${total.toLocaleString("he-IL")} תוצאות${data.partial ? " · הקריאה חלקית" : ""}`}</p>
        <div className="sod29-world-public-material-grid">
          {groupList ? entries.slice(0, limit).map(([key, items]) => <article key={key}>
            <div><span>{starting ? "ממצאים נבחרים" : `${items.length} ממצאים`}</span></div><h3>{groupTitle(key)}</h3>
            {lane === "topics" ? <p>{items[0].title}</p> : null}
            <button className="sod29-action" type="button" onClick={() => change({ group: key, text: "", shown: "" })}>עיון בממצאים</button>
          </article>) : sourceList ? sources.slice(0, limit).map((source) => <article key={source.id}>
            <div><span>{states[sourceState(source)]}</span><time>{bilingualDateLabel(source.at)}</time></div>
            <h3>{source.body?.slice(0, 112) || "הודעת מדיה"}</h3>
            {lane === "media" && source.media?.kind === "image" ? <img src={source.media.url} loading="lazy" alt="מדיה מהודעת המקור" /> : null}
            {sourceId ? <><details open><summary>הודעת המקור</summary><div className="sod29-world-review-body">{source.body}</div><code dir="ltr">{source.ref}</code></details>
              {source.media ? <a href={source.media.url}>פתח מדיה</a> : null}
              {source.href ? <Link to={source.href}>פתח בספריית המקורות</Link> : <small>הנוסח הציבורי התקבל דרך קורא הקבוצה. ההודעה אינה זמינה בספריית המקורות.</small>}
              {data.findings.filter((row) => row.source.id === source.id).slice(0, limit).map((row) => <Link key={row.id} to={row.findingHref}>{row.title}</Link>)}
              {data.findings.filter((row) => row.source.id === source.id).length > limit ? <button className="sod29-action" onClick={() => change({ shown: limit + pageSize })}>עוד תוצרים מהמקור</button> : null}
            </> : <button type="button" className="sod29-action" onClick={() => change({ message: source.id })}>פתח מקור ותוצרים</button>}
          </article>) : lane === "publications" ? publications.slice(0, limit).map((row) => <article key={row.id}><h3>{row.title}</h3><a href={row.href}>פתח פרסום</a></article>) : rows.slice(0, limit).map(findingCard)}
        </div>
        {total > limit ? <button type="button" className="sod29-action" onClick={() => change({ shown: limit + pageSize }, true)}>עוד</button> : null}
        {!starting ? <details className="sod29-world-review-filters"><summary>כיסוי וראיות עיבוד</summary>
          <p>{data.sources.length} מקורות ציבוריים · {data.findings.length} ממצאים · {data.findings.filter((f) => !f.topicSlugs.length).length} ללא שיוך לנושא</p>
          <p>מצב העיבוד לפי מפת הקליטה מ־29.11.2026. למקורות בלי תיעוד מספק מוצג מצב לא ידוע.</p>
        </details> : null}
      </> : null}
    </> : null}
  </section>;
}
