import React, { useEffect, useState } from "react";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { Link, useLocation } from "react-router-dom";
import { addedDateLabel } from "../../lib/research/postSourceUpdates2029.js";
import { mapLeadId, mapTimelinePostIds, mapUnitReading, mapWorldHref } from "../../lib/research/mapUnitReading2029.js";
import { readMapTimeline } from "../../lib/research/mapUnitCatalog2029.js";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";
import { RoyalResearchCalculation, RoyalResearchMark } from "./RoyalResearchText2029.jsx";
import "../experience2029/royal2029.css";
import "./mapUnitTimeline2029.css";
import ManagerNote2029 from "./ManagerNote2029.jsx";
import WaitingLine from "../WaitingLine.jsx";

const timelineHref = mapWorldHref();

function UnitDate({ row }) {
  return addedDateLabel(row) ? <ContentCardDate2029 label="נוספה לפוסט" value={row.updatedAt} />
    : row.publishedAt && !row.updatedAt ? <ContentCardDate2029 label="הפוסט פורסם" value={row.publishedAt} /> : null;
}

function UnitLink({ row, selected, primary = false }) {
  const location = useLocation();
  const props = { className: primary ? "r29-btn is-primary" : undefined, id: "map-choice-" + row.key,
    "aria-current": selected === row.key ? "true" : undefined };
  const label = primary ? "פתיחת היחידה" : row.label;
  if (row.companionReading) return <a {...props} href={row.href} target="_blank" rel="noreferrer"
    aria-label={`${label} · נפתח בלשונית חדשה`}>{label}</a>;
  return <Link {...props} to={row.href}
    state={{ mapWorldUnit: row.key, mapWorldSearch: location.search }}>
    {label}
  </Link>;
}

function UnitEvidence({ row, selected }) {
  const evidence = row.evidence;
  if (!evidence) return null;
  return <div className="map29-unit-calculations" data-world-reader-source={`posts:${row.postId}#${row.evidenceLocator || row.sourceLocator || row.key}`}
    data-world-reader-href={row.evidenceHref || row.href} data-world-research-front={evidence.calculations.length ? "calculation" : "source"}>
    {evidence.calculations.map(calculation => <div key={`${calculation.id}:${calculation.method}`}>
      <RoyalResearchCalculation {...calculation} /> · {calculation.method}{evidence.credit ? ` · ${evidence.credit}` : ""}
    </div>)}
    {evidence.phrase ? <div><RoyalResearchMark>{evidence.phrase}</RoyalResearchMark> · מתוך היחידה</div> : null}
    {evidence.pending ? <div><RoyalResearchCalculation {...evidence.pending} pending /></div> : null}
    {evidence.sources?.length ? <details open={selected === row.key || undefined}><summary>מקורות היחידה · {evidence.sources.length}</summary>
      <ul>{evidence.sources.map(([href, label]) => <li key={href}>
        <a href={href} target="_blank" rel="noreferrer" aria-label={`${label} · נפתח בלשונית חדשה`}>{label}</a>
      </li>)}</ul>
    </details> : null}
  </div>;
}

function PostCard({ lead, rows, entries, selected }) {
  const location = useLocation();
  const remaining = rows.filter((row) => row !== lead);
  const related = entries.find((row) => row.postId === lead.relatedPostId && row.key === lead.relatedKey);
  return <li className="r29-card map29-post-card" data-map-post={lead.postId} data-map-choice={lead.key}
    data-selected={rows.some((row) => row.key === selected) || undefined} data-world-research-front>
    <header>
      {lead.cover ? <img src={lead.cover} width={44} height={44} loading="lazy" decoding="async" alt="" /> : null}
      <div>
        {lead.proposed ? <ManagerNote2029><span className="r29-badge" data-tone="sky">שיוך לסדרה ממתין לאישור</span></ManagerNote2029> : null}
        <h3>{lead.postTitle}</h3>
      </div>
    </header>
    <div className="map29-main-unit">
      <h4>{lead.label}</h4>
      <UnitEvidence row={lead} selected={selected} />
      {lead.essence ? <p>{lead.essence}</p> : null}
      <UnitDate row={lead} />
      {lead.eventDate ? <p><ContentCardDate2029 label={lead.eventLabel || "האירוע"} value={lead.eventDate} /></p> : null}
      <div className="map29-card-action"><UnitLink row={lead} selected={selected} primary /></div>
    </div>
    {remaining.length ? <details open={remaining.some((row) => row.key === selected) || undefined}>
      <summary>עוד יחידות בפוסט ({remaining.length})</summary>
      <ul className="map29-other-units">{remaining.map((row) => <li key={row.key} data-map-choice={row.key}>
        <UnitLink row={row} selected={selected} />
        <UnitDate row={row} />
        <UnitEvidence row={row} selected={selected} />
      </li>)}</ul>
    </details> : null}
    {related && lead.postId !== mapLeadId ? <details>
      <summary>הקשר לפוסט הבחירות</summary>
      <p>{lead.reason}</p>
      <ContentCardDate2029 label="הקשר תועד" value={lead.connectionDocumentedOn} />
      <p><Link to={related.href} state={{ mapWorldUnit: lead.key, mapWorldSearch: location.search }}>{related.label}</Link></p>
    </details> : null}
  </li>;
}

export default function MapUnitTimeline2029({ children }) {
  const location = useLocation();
  const selected = new URLSearchParams(location.search).get("selected");
  const all = !children;
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setEntries(null);
    setError(false);
    readMapTimeline(controller.signal, { all }).then(rows => {
      if (!controller.signal.aborted) setEntries(rows);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [all, attempt]);
  useEffect(() => {
    if (!entries?.some(row => row.key === selected)) return;
    const frame = requestAnimationFrame(() => {
      const link = document.getElementById("map-choice-" + selected);
      link?.focus({ preventScroll: true });
      link?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [entries, selected]);
  const lead = entries?.find(row => row.postId === mapLeadId && row.relatedKey);
  const leadConnection = lead && entries.find(row => row.postId === lead.relatedPostId && row.key === lead.relatedKey);
  if (children) return children({ lead, count: leadConnection ? 1 : 0, timelineHref, loading: !entries && !error });
  const posts = [...new Set([...mapTimelinePostIds, ...(entries?.map(row => row.postId) || [])])];
  return <section dir="rtl" className="r29 r29-hall map29-timeline" aria-labelledby="map29-heading">
    <header className="map29-series-head"><h2 id="map29-heading">מפת המציאות</h2>
      <Link className="r29-btn is-quiet" to="/world"><NavigationIcon2029 name="back" size={18} /> חזרה לעולם</Link></header>
    <p className="sod29-muted">תצוגה בתוך העולם: אותם פוסטים וממצאים, מסודרים לפי יחידות.</p>
    {error ? <p role="status">טעינת היחידות נכשלה. <button className="r29-btn is-quiet" type="button" onClick={() => setAttempt(n => n + 1)}>ניסיון נוסף</button></p>
      : !entries ? <WaitingLine>טוען את היחידות…</WaitingLine>
      : entries.length === 0 ? <p>אין כרגע יחידות זמינות להצגה.</p>
      : <ol className="map29-series-posts" aria-label="פוסטים בסדרת מפת המציאות">{posts.map(id => {
        const rows = entries.filter(row => row.postId === id);
        const featured = rows.find(row => row.key === mapUnitReading(id)?.key) || rows[0];
        return featured ? <PostCard key={id} lead={featured} rows={rows} entries={entries} selected={selected} /> : null;
      })}</ol>}
  </section>;
}
