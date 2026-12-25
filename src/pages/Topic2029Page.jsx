import CanonicalMediaFigure2029 from "../components/experience2029/CanonicalMediaFigure2029.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import Sod2029Shell, { FrameState, use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import ShareActions from "../components/ShareActions.jsx";
import SurfaceSectionNav2029 from "../components/experience2029/SurfaceSectionNav2029.jsx";
import { useResearch } from "../lib/research/ResearchProvider.jsx";
import { fetchCanonicalTopicConvergenceFinding } from "../lib/research/topicConvergence.js";
import { buildTopic2029Projection } from "../lib/research/topic2029Projection.js";
import { publicSurfaceFindingsFromConnections } from "../lib/research/post2029ExperienceProjection.js";
import { fetchEntityHubProjection, fetchGallerySourceContext, fetchTopicSourceContext as readTopicSourceContext } from "../lib/research/entityHubProjection.js";
import { fetchNumberMethodProfile } from "../lib/research/numberCoreProjection.js";
import { getImagesByGallery } from "../lib/supabaseApi2029.js";
import { createCanonicalRelationOpener } from "../lib/research/worldGraphRelationOpener2029.js";
import { fetchWorldProminenceInputs } from "../lib/research/worldProminenceInputs.js";
import { buildWorldContextualProminence } from "../lib/research/worldContextualProminence.js";
import { buildTopicGoldenProjection } from "../lib/research/topicGoldenProjection.js";
import { gallerySourceHref2029, topicSourceAnchor, topicSourceContextPatch } from "../lib/research/topicSourceContext.js";
import WorldSourceStory from '../components/research/WorldSourceStory.jsx';
import { DISCOVERY_TOPIC_SLUGS } from '../lib/research/worldSourceConnections.js';
import { resolveTopicExpressionFocus2029 } from "../lib/research/topicExpressionFocus2029.js";
import { gatePublicMethodRows, gateSourceSelectionIsCurrent } from "../lib/research/revelation1237Gate2029.js";
import { applySeo, clearConvergenceJsonLd, setConvergenceJsonLd } from "../lib/seo.js";
import { worldNodeLocation } from "../lib/research/worldLandingNavigation.js";
import { worldReturnLinkState } from "../lib/historyEntryMemory2029.js";
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import "./topic2029.css";
import ConvergenceRatings2029 from "../components/experience2029/ConvergenceRatings2029.jsx";
import TopicNumberResearch2029 from "../components/research/TopicNumberResearch2029.jsx";
import StoryTreeSequence2029 from "../components/research/StoryTreeSequence2029.jsx";
import { NUMBER_PAGE_BASE } from "../lib/research/numberPageAddress.js";
import { NumbersInPlace2029, ResearchText2029 } from "../components/research/ResearchNumbers2029.jsx";

const clean = (value) => value == null ? "" : String(value).trim();
const textOf = (row) => clean(row?.text || row?.title || row?.phrase || row?.note);
const sourceDiscoveryEnabled = import.meta.env.DEV || import.meta.env.VITE_INTEGRATED_PREVIEW === "true";
const expressionElementId = (row, fallback) => "topic-expression-" + encodeURIComponent(clean(row?.sourcePath) || fallback);
const claimNumber = (value) => {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !/^\d+$/.test(value.trim())) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
};
const EXPRESSION_ERRORS = Object.freeze({
  needs_method: "השיטה לא צוינה במקור. נדרשת שיטה מפורשת כדי לפתוח את החישוב הזה.",
  needs_exact_expression: "צריך לבחור ביטוי אחד וערך תקין כדי לפתוח חישוב מדויק.",
  method_unavailable_or_value_mismatch: "השיטה אינה זמינה או שהתוצאה אינה תואמת לערך במקור. פרטי המקור נשארו כאן.",
  profile_unavailable: "לא ניתן לטעון כרגע את החישוב. אפשר לנסות שוב; פרטי המקור נשארו כאן.",
  method_definition_changed: "הגדרת השיטה השתנתה מאז טעינת הכרטיס. רעננו את הדף כדי לפתוח פירוט מתאים.",
  source_selection_changed: "המקור אינו זמין או שהטקסט השמור השתנה. רעננו את המקור ובחרו את הביטוי מחדש.",
});
// Preview-only gate for topic:1237. It consumes existing readers only (see revelation1237Gate2029.js).
const Revelation1237Gate2029 = React.lazy(() => import("../components/research/Revelation1237Gate2029.jsx"));
const REVELATION_GATE_READERS = Object.freeze({
  fetchMethodProfile: fetchNumberMethodProfile,
  listGalleryImages: getImagesByGallery,
  fetchGallerySourceContext,
  fetchTopicSourceContext: readTopicSourceContext,
  openRelations: createCanonicalRelationOpener(),
});

function TopicMapNav({ items = [] }) {
  if (!items.length) return null;
  return <nav className="sod29-topic-mapnav" aria-label="מפת ההתכנסות">
    {items.map(([label, id]) => <a data-action-id="topic.section" key={id} href={`#${id}`}>{label}</a>)}
  </nav>;
}

function TopicPhrases({ rows = [], onOpenExpression, openingKey = null }) {
  if (!rows.length) return null;
  return <section className="sod29-section sod29-topic-section" id="topic-phrases">
    <div className="sod29-section-head"><div><div className="sod29-kicker">ביטויים בציר</div><h2>אותו מספר, מילים שונות</h2></div><span className="sod29-chip">{rows.length}</span></div>
    <div className="sod29-topic-phrase-grid">
      {rows.map((row, index) => {
        const text = textOf(row);
        if (!text) return null;
        const id = expressionElementId(row, "phrase-" + index);
        const opening = openingKey === id;
        return <button data-action-id="topic.phrase" id={id} className="sod29-topic-phrase" type="button" disabled={opening} aria-busy={opening || undefined} onClick={() => onOpenExpression?.({ ...row, text: row.text || text }, { key: id, locator: "#" + encodeURIComponent(id), sectionId: "topic-phrases" })} key={row.sourcePath || (text + "-" + index)}>
          <strong>{text}</strong><small>{opening ? "פותח…" : "פתח את החיבור ←"}</small>
        </button>;
      })}
    </div>
  </section>;
}

function TopicFindings({ projection, onOpenExpression, openingKey = null }) {
  const S = projection.sections || {};
  const headline = (S.headline || []).map(textOf).filter(Boolean);
  const hints = (S.hint || []).map(textOf).filter(Boolean);
  const bullets = (S.bullets || []).map(textOf).filter(Boolean);
  const concepts = (S.concepts || []).filter(Boolean);
  const rows = (S.rows || []).filter(Boolean);
  const numericClaims = (S.numericClaims || []).filter(Boolean);
  if (!headline.length && !hints.length && !bullets.length && !concepts.length && !rows.length && !numericClaims.length) return null;

  return <section className="sod29-section sod29-topic-section" id="topic-findings">
    <div className="sod29-section-head"><div><div className="sod29-kicker">הרמזים המרכזיים</div><h2>החיבורים שמחזיקים את הציר</h2></div></div>
    {headline.map((text, i) => <h3 className="sod29-topic-headline" key={"h-" + i}><ResearchText2029 text={text} numbers={projection.numbers} /></h3>)}
    {hints.map((text, i) => <div className="sod29-topic-hint" key={"hint-" + i}><ResearchText2029 text={text} numbers={projection.numbers} /></div>)}
    {concepts.map((row, i) => <div className="sod29-topic-finding-card" key={row.sourcePath || i}>
      {row.title ? <strong>{row.title}</strong> : null}
      {row.text ? <p><ResearchText2029 text={row.text} numbers={projection.numbers} /></p> : null}
      {row.hint ? <small><ResearchText2029 text={row.hint} numbers={projection.numbers} /></small> : null}
    </div>)}
    {bullets.length ? <ul className="sod29-topic-bullets">{bullets.map((text, i) => <li key={"b-" + i}><ResearchText2029 text={text} numbers={projection.numbers} /></li>)}</ul> : null}
    {rows.length || numericClaims.length ? (() => {
      const allRows = [...numericClaims, ...rows];
      const primaryRows = allRows.filter((row) => claimNumber(row.value) != null && claimNumber(row.value) === projection.heroNumber).slice(0, 3);
      const primaryKeys = new Set(primaryRows.map((row) => row.sourcePath || clean(row.phrase || row.text)));
      const supportingRows = allRows.filter((row) => claimNumber(row.value) == null || claimNumber(row.value) !== projection.heroNumber);
      const depthRows = allRows.filter((row) => claimNumber(row.value) != null && claimNumber(row.value) === projection.heroNumber && !primaryKeys.has(row.sourcePath || clean(row.phrase || row.text)));
      const renderEquation = (row, i, kind) => {
        const phrase = clean(row.phrase || row.text);
        const value = claimNumber(row.value);
        const id = expressionElementId(row, `equation-${kind}-${i}`);
        const opening = openingKey === id;
        const open = () => onOpenExpression?.(row, { key: id, locator: "#" + encodeURIComponent(id), sectionId: "topic-findings" });
        return <article id={id} className={`sod29-topic-equation is-${kind}`} key={row.sourcePath || phrase || i} aria-busy={opening || undefined}>
          <div className="sod29-topic-equation-line">
            {phrase && onOpenExpression
              ? <button data-action-id="topic.equation" type="button" className="sod29-topic-equation-phrase" disabled={opening} onClick={open}>{phrase}</button>
              : <span className="sod29-topic-equation-phrase">{phrase || "חיבור מספרי"}</span>}
            {value != null ? <span className="sod29-topic-equation-equals">=</span> : null}
            {value != null ? <Link data-action-id="topic.value" className="sod29-topic-equation-value" to={NUMBER_PAGE_BASE + "/" + value} aria-haspopup={phrase && onOpenExpression ? "dialog" : undefined} onClick={(event) => {
              if (!phrase || !onOpenExpression || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              if (!opening) open();
            }}>{value}</Link> : null}
          </div>
          {(row.methodLabel || row.method || row.note) ? <small className="sod29-topic-equation-note">{row.methodLabel || row.method || row.note}</small> : null}
        </article>;
      };
      return <div className="sod29-topic-claims">
        {primaryRows.map((row, i) => renderEquation(row, i, "primary"))}
        {supportingRows.length ? <div className="sod29-topic-supporting-equations">
          <div className="sod29-kicker">חיבורים תומכים</div>
          {supportingRows.map((row, i) => renderEquation(row, i, "supporting"))}
        </div> : null}
        {depthRows.length ? <details className="sod29-topic-depth-equations">
          <summary>עוד גימטריות של {projection.heroNumber} <span>{depthRows.length}</span></summary>
          <div>{depthRows.map((row, i) => renderEquation(row, i, "depth"))}</div>
        </details> : null}
      </div>;
    })() : null}
  </section>;
}

function TopicAuthoredConnections({ projection }) {
  const connections = Array.isArray(projection.sections?.connections) ? projection.sections.connections : [];
  if (!connections.length) return null;
  return <section className="sod29-section sod29-topic-section" id="topic-authored-connections">
    <div className="sod29-section-head"><div><div className="sod29-kicker">עוד עומק</div><h2>הצירים שממשיכים מכאן</h2></div></div>
    <div className="sod29-topic-axis-grid">
      {connections.map((row, index) => {
        const number = Number(row.number);
        const labels = Array.isArray(row.links) ? row.links.filter(Boolean) : [];
        return <article className="sod29-topic-axis-card" key={row.sourcePath || index}>
          {Number.isFinite(number) ? <Link data-action-id="topic.axis" className="sod29-topic-axis-number" to={NUMBER_PAGE_BASE + "/" + number}>{number}</Link> : null}
          <strong>{labels.join(" · ") || textOf(row) || "קשר"}</strong>
          {row.note ? <p><ResearchText2029 text={row.note} numbers={projection.numbers} /></p> : null}
        </article>;
      })}
    </div>
  </section>;
}

const KIND_LABELS = Object.freeze({
  research: "מחקר",
  topic: "התכנסות",
  convergence: "התכנסות",
  "graph-relation": "קשר",
  source: "מקור",
  number: "מספר",
  entity: "ישות",
  post: "פוסט",
  event: "אירוע",
});

const RELATION_LABELS = Object.freeze({
  related: "קשור",
  contains: "מכיל",
  mentions: "מזכיר",
  converges_on: "מתכנס אל",
  evidence_for: "ראיה עבור",
});

const CURATION_LABELS = Object.freeze({
  gold: "זהב",
  silver: "כסף",
  bronze: "ארד",
});

const SIGNAL_LABELS = Object.freeze({
  engine_match: "אימות חישובי",
  provenance_present: "מקור מתועד",
  decision_changing_negative_or_control: "דורש תשומת לב מחקרית",
  dependency_grouped_before_rank: "נורמל תלות",
  canonical_person_owner_present: "בעל־זהות קנוני",
});

function TopicProminence({ golden, loading = false }) {
  const items = golden?.prominenceItems || [];
  if (!loading && !items.length) return null;
  return <section className="sod29-section sod29-topic-section sod29-topic-prominence" id="topic-prominence" data-rank-owner="research_gold_hints_law-v3">
    <div className="sod29-section-head">
      <div><div className="sod29-kicker">בולט עכשיו</div><h2>מה בולט סביב הציר?</h2></div>
      <span className="sod29-chip">{loading ? "…" : items.length}</span>
    </div>
    <p className="sod29-topic-section-note">הבולטות כאן עוזרת להתמצא בציר; היא אינה משנה את המקורות או את האימות.</p>
    {loading ? <div className="sod29-topic-loading">מחבר את שכבות העומק סביב הציר…</div> : <div className="sod29-topic-prominence-grid">
      {items.map((item, index) => {
        const why = item.explainWhy || {};
        const signals = Array.isArray(why.researchStrengthSignals) ? why.researchStrengthSignals : [];
        const tier = clean(why?.humanCuration?.tier);
        return <article key={item.id || index}>
          <span>{KIND_LABELS[item.kind] || KIND_LABELS[item.type] || "מחקר"}</span>
          <strong>{item.label}</strong>
          {item.summary ? <p>{item.summary}</p> : null}
          <div className="sod29-topic-rank-signals">
            {signals.slice(0, 4).map((signal) => <small key={signal}>{SIGNAL_LABELS[signal] || signal}</small>)}
            {tier ? <small className="is-curated">אוצרות · {CURATION_LABELS[tier.toLowerCase()] || tier}</small> : null}
            {why.uncertainty ? <small className="is-uncertain">אי־ודאות גלויה</small> : null}
          </div>
        </article>;
      })}
    </div>}
  </section>;
}

function TopicGraphConnections({ golden }) {
  const rows = golden?.graphConnections || [];
  if (!rows.length) return null;
  return <section className="sod29-section sod29-topic-section" id="topic-graph">
    <div className="sod29-section-head"><div><div className="sod29-kicker">קשרים חיים</div><h2>מה עוד מתחבר לציר?</h2></div><span className="sod29-chip">{rows.length}</span></div>
    <div className="sod29-topic-graph-grid">
      {rows.slice(0, 18).map((row) => row.href ? <Link data-action-id="topic.connection" key={row.id} to={row.href}>
        <span>{KIND_LABELS[row.targetType] || "קשר"}</span><strong>{row.label}</strong><small>{RELATION_LABELS[row.relationType] || "קשור"}</small>
      </Link> : <article key={row.id}><span>{KIND_LABELS[row.targetType] || "קשר"}</span><strong>{row.label}</strong><small>{RELATION_LABELS[row.relationType] || "קשור"}</small></article>)}
    </div>
  </section>;
}

function TopicSourcesMedia({ golden, projection }) {
  const research = useResearch();
  const navigate = useNavigate();
  const location = useLocation();
  const media = golden?.media || [], numbers = projection.numbers;
  const sourceContext = golden?.sourceContext;
  const selected = media.find((item) => item.reopen?.selection.locator === location.hash);

  const selectSource = (item) => {
    if (!item.reopen) return;
    const patch = topicSourceContextPatch(item, projection);
    research.updateResearchContext?.({ ...patch, dimensions: { ...research.context?.dimensions, ...patch.dimensions } });
    if (location.hash !== item.reopen.selection.locator) navigate(item.reopen.topicHref, { replace: true });
  };
  const rememberReturn = (item) => {
    selectSource(item);
    const patch = topicSourceContextPatch(item, projection);
    research.updateResearchContext?.({ returnTo: {
      href: item.reopen.topicHref, label: projection.title,
      subject: { id: projection.slug, type: "topic", label: projection.title, href: projection.canonicalPath },
      selection: patch.selection, lens: "topic",
      dimensions: { ...research.context?.dimensions, ...patch.dimensions }, journey: research.context?.journey || null,
    } });
  };
  useEffect(() => {
    if (!selected) return;
    const element = document.getElementById(topicSourceAnchor(selected));
    element?.scrollIntoView({ block: "center" });
    element?.focus({ preventScroll: true });
    selectSource(selected);
  }, [selected?.mediaId, location.hash]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!golden) return null;
  const sources = golden.sources || [];
  const people = golden.people || [];
  if (!sources.length && !media.length && !people.length && sourceContext?.access?.available !== false) return null;
  return <section className="sod29-section sod29-topic-section" id="topic-sources">
    <div className="sod29-section-head"><div><div className="sod29-kicker">מקורות</div><h2>מאיפה מגיעים החיבורים?</h2></div></div>
    {sourceContext?.access?.available === false ? <p role="status">לא ניתן לטעון כרגע את המקורות. אפשר לנסות שוב בפתיחה הבאה.</p> : null}
    {sourceContext?.coverage ? <p className="sod29-topic-section-note" data-source-coverage>
      {sourceContext.coverage.sourceCount} מקורות · {sourceContext.coverage.occurrenceCount} הופעות מתועדות.
      {" "}הרצף שומר את סדר השיוכים בטופיק; הוא אינו ציר זמן של האירועים.
      {sourceContext.coverage.membershipsTruncated || sourceContext.coverage.occurrencesTruncated ? " חלק מהמקורות או המיקומים אינם נכללים בחלון הנוכחי." : ""}
      {["source_unavailable_or_changed", "source_read_failed"].includes(sourceContext.coverage.captain) ? " לא ניתן להציג כרגע את המקור המצולם מהפוסט." : ""}
    </p> : null}
    {media.length ? <div className="sod29-topic-source-list">
      {media.map((item) => {
        const reason = item.contextRelation?.explanation || "מוצג כאן בגלל קשר בגרף לנושא";
        const occurrences = item.occurrences || [];
        return <figure key={item.mediaId || item.id} id={item.reopen ? topicSourceAnchor(item) : undefined}
          tabIndex={-1} className="sod29-topic-source-card" data-source-media-id={item.mediaId}
          data-source-identity={item.sourceIdentity?.ref} data-source-selected={selected?.mediaId === item.mediaId ? "true" : "false"}
          data-relation-kind={item.contextRelation?.relationKind}>
          <div><CanonicalMediaFigure2029 item={item} thumbnail alt={`פתח תמונה מלאה: ${item.presentation?.label || item.label}`} contextNote={reason} onOpen={selectSource} /></div>
          <figcaption>
            <h3><ResearchText2029 text={item.presentation?.label || item.label} numbers={numbers} /></h3>
            <p className="sod29-topic-source-reason"><strong>הקשר כאן: </strong>{reason}</p>
            {occurrences.length > 1 ? <p className="sod29-topic-source-history-note">אותו מקור מופיע ב־{occurrences.length} מיקומים. ההופעות אינן ראיות עצמאיות.</p> : null}
            {occurrences.map((occurrence) => {
              const p = occurrence.legacyPlacement;
              if (!p) return null;
              const target = item.reopen.galleries.find((g) => g.selection.galleryImageId === p.galleryImageId);
              const derived = p.dateProvenance?.occurredAt?.derivedFrom;
              return <details className="sod29-topic-source-history" key={occurrence.mediaId}>
                <summary>{p.galleryName || "הגלריה המקורית"} · הכיתוב והמיקום המקוריים</summary>
                {p.originalName ? <p className="sod29-topic-source-verbatim"><ResearchText2029 text={p.originalName} numbers={numbers} /></p> : null}
                <p className="sod29-topic-source-verbatim" data-original-caption={p.galleryImageId}><ResearchText2029 text={p.originalCaption || "לא נשמר כיתוב במקור."} numbers={numbers} /></p>
                {p.originalCredit.author || p.originalCredit.publication ? <p>קרדיט שמור: {[p.originalCredit.author, p.originalCredit.publication].filter(Boolean).join(" · ")}</p> : null}
                <p className="sod29-topic-source-meta">מיקום שמור בגלריה: {p.ordering ?? "לא תועד"}</p>
                {p.occurredAt ? <p className="sod29-topic-source-meta">תאריך שמור: {p.occurredAt}. {derived === "path" ? "נגזר מתיקייה" : derived === "name" ? "נגזר משם הפריט" : "מקור התיארוך לא אומת"}; אינו תאריך אירוע מאומת.</p> : null}
                {gallerySourceHref2029(p.wpGalleryId, p.galleryImageId)
                  ? <Link to={gallerySourceHref2029(p.wpGalleryId, p.galleryImageId)} onClick={() => rememberReturn(item)}>לתמונה המדויקת בגלריה ב־2029</Link>
                  : target?.href ? <a href={target.href} onClick={() => rememberReturn(item)}>פתח את הגלריה המקורית בשלמותה</a> : null}
              </details>;
            })}
            {item.postPlacement ? <div className="sod29-topic-source-history">
              <strong>הכיתוב המקורי בפוסט</strong>
              <p className="sod29-topic-source-verbatim" data-original-post-caption><ResearchText2029 text={item.postPlacement.originalCaption} numbers={numbers} /></p>
              {item.postPlacement.originalCredit.author ? <p>קרדיט שמור: {item.postPlacement.originalCredit.author}</p> : null}
              <Link to={item.reopen.postHref} onClick={() => rememberReturn(item)}>פתח את הפוסט המקורי</Link>
            </div> : null}
            {!item.reopen && item.presentation?.summary ? <p>{item.presentation.summary}</p> : null}
            {item.sequence ? <nav className="sod29-topic-source-sequence" aria-label="רצף המקורות בטופיק">
              {item.sequence.previousHref ? <Link data-action-id="topic.previous" to={item.sequence.previousHref}>המקור הקודם בציר</Link> : null}
              {item.sequence.nextHref ? <Link data-action-id="topic.next" to={item.sequence.nextHref}>המקור הבא בציר</Link> : null}
            </nav> : null}
          </figcaption>
        </figure>;
      })}
    </div> : null}
    {people.length ? <div className="sod29-topic-people">{people.map((name) => <span key={name}>{name}</span>)}</div> : null}
    {sources.length ? <div className="sod29-list">{sources.slice(0, 12).map((row) => <div className="sod29-row" key={row.id}><div><strong>{row.label}</strong><small>מקור</small></div></div>)}</div> : null}
  </section>;
}

function useTopicSourceNavigation(projection) {
  const research = useResearch();
  const navigate = useNavigate();
  return (row, event) => {
    if (event && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented)) return;
    if (!row.returnHref || !row.sourceSelection) return;
    research.updateResearchContext?.({ returnTo: {
      href: row.returnHref, label: projection.title,
      subject: { id: projection.slug, type: "topic", label: projection.title, href: projection.canonicalPath },
      selection: row.sourceSelection, lens: "topic",
      dimensions: research.context?.dimensions || {}, journey: research.context?.journey || null,
    } });
    // The existing Link then navigates to the destination. Browser Back also reopens
    // the exact origin source, not just the beginning of the source Topic.
    navigate(row.returnHref, { replace: true });
  };
}

function TopicPosts({ projection }) {
  const rememberSource = useTopicSourceNavigation(projection);
  const posts = projection.relatedPosts || [];
  if (!posts.length) return null;
  return <section className="sod29-section sod29-topic-section" id="topic-posts">
    <div className="sod29-section-head"><div><div className="sod29-kicker">פוסטים בתוך הציר</div><h2>הסיפורים שבהם הרמז חוזר</h2></div><span className="sod29-chip">{posts.length}</span></div>
    <div className="sod29-topic-related-grid">
      {posts.map((row, index) => {
        const slug = clean(row.slug);
        const label = clean(row.title || row.text) || "פוסט קשור";
        return slug ? <Link data-action-id="topic.post" className="sod29-card sod29-card-button sod29-topic-post-card" to={row.href || "/post/" + encodeURIComponent(slug)} onClick={(event) => rememberSource(row, event)} key={row.sourcePath || (slug + "-" + index)}>
          <div className="sod29-kicker">פוסט</div><h3>{label}</h3><p>{row.note || "פתח את הסיפור המלא בתוך הציר."}</p>
        </Link> : null;
      })}
    </div>
  </section>;
}

function TopicRelatedAxes({ projection }) {
  const rememberSource = useTopicSourceNavigation(projection);
  const related = projection.relatedConvergences || [];
  if (!related.length) return null;
  return <section className="sod29-section sod29-topic-section" id="topic-related">
    <div className="sod29-section-head"><div><div className="sod29-kicker">צירים קשורים</div><h2>לאן הציר ממשיך?</h2></div><span className="sod29-chip">{related.length}</span></div>
    <div className="sod29-topic-related-grid">
      {related.map((row, index) => {
        const slug = clean(row.slug);
        const label = clean(row.title || row.note) || "ציר קשור";
        return slug ? <Link data-action-id="topic.related" className="sod29-card sod29-card-button" to={row.href || "/topic/" + encodeURIComponent(slug)} onClick={(event) => rememberSource(row, event)} key={row.sourcePath || (slug + "-" + index)}>
          <div className="sod29-kicker">ציר</div><h3>{label}</h3><p>{row.note || "פתח את הציר המחובר."}</p>
        </Link> : null;
      })}
    </div>
  </section>;
}

function TopicCaveats({ projection }) {
  const caveats = (projection.caveats || []).map(textOf).filter(Boolean);
  if (!caveats.length) return null;
  return <section className="sod29-section sod29-topic-caveats" id="topic-boundary" aria-label="הסתייגויות וגבולות">
    <div className="sod29-kicker">הערה חשובה</div>
    <h2>בין שוויון מספרי לבין הרמז</h2>
    {caveats.map((text, i) => <p key={i}><ResearchText2029 text={text} numbers={projection.numbers} /></p>)}
  </section>;
}

function TopicBody() {
  const location = useLocation();
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const shell = use2029Shell();
  const research = useResearch();
  const [state, setState] = useState({ loading: true, finding: null, error: null });
  const [goldenState, setGoldenState] = useState({ loading: false, hub: null, prominence: null, error: null });
  const [expressionOpenState, setExpressionOpenState] = useState({ key: null, error: null });
  const [unavailableSourceIds, setUnavailableSourceIds] = useState([]);
  const expressionRequestRef = useRef(0);
  const [activeSectionId, setActiveSectionId] = useState("topic-essential");

  useEffect(() => {
    expressionRequestRef.current += 1;
    setExpressionOpenState({ key: null, error: null });
    setUnavailableSourceIds([]);
    return () => { expressionRequestRef.current += 1; };
  }, [slug]);

  useEffect(() => {
    let alive = true;
    setState({ loading: true, finding: null, error: null });
    fetchCanonicalTopicConvergenceFinding(slug)
      .then((finding) => {
        if (!alive) return;
        setState({ loading: false, requestedSlug: slug, finding: finding || null, error: finding ? null : new Error("not_found") });
      })
      .catch((error) => { if (alive) setState({ loading: false, requestedSlug: slug, finding: null, error }); });
    return () => { alive = false; };
  }, [slug]);

  const goldenMatchesTopic = goldenState.requestedSlug === slug
    && goldenState.entityRef === state.finding?.identity?.entityRef;
  const currentHub = goldenMatchesTopic ? goldenState.hub : null;
  const currentProminence = goldenMatchesTopic ? goldenState.prominence : null;

  // A new route must never render/redirect using the previous Topic's result.
  const projection = useMemo(() => state.requestedSlug === slug
    ? buildTopic2029Projection(state.finding, { sourceContext: currentHub?.sourceContext }) : null,
  [slug, state.requestedSlug, state.finding, currentHub?.sourceContext]);

  useEffect(() => {
    if (!projection?.canonicalPath || slug === projection.slug) return;
    navigate(projection.canonicalPath, { replace: true });
  }, [slug, projection?.slug, projection?.canonicalPath, navigate]);

  useEffect(() => {
    if (!projection?.entityRef) {
      setGoldenState({ loading: false, hub: null, prominence: null, error: null });
      return undefined;
    }
    const nodeId = clean(projection.entityRef).replace(/^node:/, "");
    if (!nodeId) return undefined;
    let alive = true;
    const scope = { requestedSlug: slug, entityRef: projection.entityRef };
    setGoldenState({ ...scope, loading: true, hub: null, prominence: null, error: null });

    fetchEntityHubProjection({ nodeId, relationLimit: 90, researchLimit: 48, topicLimit: 16, topicSourceSlug: projection.slug })
      .then(async (hub) => {
        if (!alive) return;
        setGoldenState({ ...scope, loading: false, hub: hub || null, prominence: null, error: null });
        if (!hub) return;
        try {
          const inputs = await fetchWorldProminenceInputs(hub);
          const prominence = buildWorldContextualProminence(hub, inputs, { limit: 7, timeAware: true, attentionFirst: false });
          if (alive) setGoldenState({ ...scope, loading: false, hub, prominence, error: null });
        } catch (error) {
          if (alive) setGoldenState({ ...scope, loading: false, hub, prominence: null, error });
        }
      })
      .catch((error) => { if (alive) setGoldenState({ ...scope, loading: false, hub: null, prominence: null, error }); });
    return () => { alive = false; };
  }, [projection?.slug, projection?.entityRef]);

  const golden = useMemo(
    () => buildTopicGoldenProjection(projection, { hub: currentHub, prominence: currentProminence }),
    [projection, currentHub, currentProminence],
  );
  const hasFindings = Object.values(projection?.sections || {}).some((rows) => Array.isArray(rows) && rows.length);
  const revelationGate = sourceDiscoveryEnabled && projection?.slug === "1237" && !projection.withheld;
  const navItems = !projection ? [] : projection.withheld ? [
    { id: "topic-essential", label: "עיקר" },
  ] : revelationGate ? [
    { id: "rv-center", label: "המרכז המספרי" },
    { id: "rv-galleries", label: "גלריות" },
    { id: "rv-news", label: "אירועים" },
    { id: "rv-elections", label: "בחירות" },
    { id: "rv-posts", label: "פוסטים" },
    { id: "rv-connections", label: "חיבורים מתועדים ומועמדים" },
    ...(projection.phrases.length ? [{ id: "topic-phrases", label: "ביטויים בציר" }] : []),
    ...(hasFindings ? [{ id: "topic-findings", label: "המשך הציר השמור" }] : []),
    ...(projection.numbers.some((value) => Number.isSafeInteger(value) && value >= 0)
      ? [{ id: "topic-number-research", label: "ממצאים דרך המספר" }] : []),
  ] : [
    { id: "topic-essential", label: "עיקר" },
    ...(sourceDiscoveryEnabled && DISCOVERY_TOPIC_SLUGS.includes(projection.slug) && !projection.withheld ? [{ id: 'topic-discovery', label: 'קריאה במקורות' }] : []),
    ...((projection.phrases.length || projection.numericClaims.length || projection.authoredRows.length) ? [{ id: "topic-phrases", label: "גימטריות", targetId: projection.phrases.length ? "topic-phrases" : "topic-findings" }] : []),
    ...(hasFindings ? [{ id: "topic-findings", label: "חיבורים" }] : []),
    ...(!projection.withheld && projection.numbers.some((value) => Number.isSafeInteger(value) && value >= 0)
      ? [{ id: "topic-number-research", label: "ממצאים דרך המספר" }] : []),
    ...(projection.relatedPosts.length ? [{ id: "topic-posts", label: "פוסטים" }] : []),
    ...((golden?.sources?.length || golden?.media?.length || golden?.people?.length) ? [{ id: "topic-sources", label: "מקורות" }] : []),
    ...(projection.relatedConvergences.length ? [{ id: "topic-related", label: "המשך" }] : []),
  ];
  const storyNodeId = projection?.entityRef?.replace(/^node:/, '');
  if (!projection?.withheld && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(storyNodeId || '')) {
    navItems.push({ id: `story-tree-${storyNodeId}`, label: 'סיפורים מחוברים' });
  }
  const sectionMapSignature = JSON.stringify(navItems);
  const currentSection = navItems.find((item) => item.id === activeSectionId) || navItems[0];
  const currentSectionId = currentSection?.id || "topic-essential";
  const currentSectionLabel = currentSection?.label || "עיקר";
  const declaredConnections = JSON.stringify(projection?.withheld ? [] : [
    ...(projection?.relatedPosts || []).map(row => ({id:`post:${row.slug}`,label:row.title || row.text,href:row.href || (row.slug ? `/post/${encodeURIComponent(row.slug)}` : null),reason:row.note,provenanceLabel:row.sourcePath,kind:"stored_reference"})),
    ...(projection?.relatedConvergences || []).map(row => ({id:`topic:${row.slug}`,label:row.title || row.note,href:row.href || (row.slug ? `/topic/${encodeURIComponent(row.slug)}` : null),reason:row.note,provenanceLabel:row.sourcePath,kind:"stored_reference"})),
  ].filter(row => row.href && !(projection?.publicConnections || []).some(item => item.href === row.href)).slice(0,8));
  const connectionKey = slug + declaredConnections;
  const [declaredState,setDeclaredState] = useState({key:null,items:[],status:"loading"});
  useEffect(() => {
    let alive=true;const connections=JSON.parse(declaredConnections);
    if(!connections.length){setDeclaredState({key:connectionKey,items:[],status:"ready"});return;}
    setDeclaredState({key:connectionKey,items:[],status:"loading"});
    // Reuse the existing access-controlled Post/Topic URL resolver. No graph
    // matching, numeric inference, publication or model request is introduced.
    import("../lib/research/post2029ReadingProjection.js").then(({resolvePostExperienceConnections}) => resolvePostExperienceConnections({connections}))
      .then(result => {if(alive)setDeclaredState({key:connectionKey,items:publicSurfaceFindingsFromConnections(result.connections),status:result.connections.some(row=>!row.href)?"partial":"ready"});})
      .catch(() => {if(alive)setDeclaredState({key:connectionKey,items:[],status:"unavailable"});});
    return () => {alive=false;};
  },[connectionKey]);
  const admittedDeclared = declaredState.key === connectionKey ? declaredState : {items:[],status:"loading"};
  const publicConnections = publicSurfaceFindingsFromConnections([...(projection?.publicConnections || []),...admittedDeclared.items]);
  const publicConnectionsSignature = JSON.stringify(publicConnections);
  const publicConnectionsState = goldenState.loading || admittedDeclared.status === "loading" ? "loading" : admittedDeclared.status === "partial" || admittedDeclared.status === "unavailable" ? admittedDeclared.status : currentHub?.sourceContext?.access?.scope === "public" && currentHub.sourceContext.access.available !== false ? "ready" : "unavailable";

  useEffect(() => {
    if (!projection) return undefined;
    // A section observer must not replace an explicitly selected calculation
    // while the shared Number sheet is using the same Research Context.
    if (research.context?.dimensions?.focusOrigin === "topic"
      && research.context?.dimensions?.topicSlug === projection.slug
      && research.context?.selection?.expression) return undefined;
    const subject = { id: projection.slug, type: "topic", label: projection.title, href: projection.canonicalPath };
    const selection = { entityId: projection.slug, entityType: "topic" };
    const heroNumber = projection.heroNumber ?? projection.highlightNumbers?.[0] ?? projection.numbers?.[0] ?? null;
    const dimensions = {
      ...(research.context?.dimensions || {}),
      surfaceContextHref: location.pathname + location.search,
      readingFocusSurfaceHref: location.pathname + location.search,
      readingFocus: { id: projection.slug, type: "topic", label: projection.displayTitle || projection.title, href: projection.canonicalPath, locator: "#" + (currentSection?.targetId || currentSectionId) },
      surfaceFindings: projection.withheld ? [] : publicConnections,
      surfaceFindingsState: projection.withheld ? "unavailable" : publicConnectionsState,
      bottomTrail: [
        { id: "topic", label: "טופיק" },
        { id: "section", label: currentSectionLabel },
        ...(heroNumber != null ? [{ id: "number", label: String(heroNumber), active: true }] : []),
      ],
      surfaceSections: navItems.map((item) => ({
        id: item.id,
        label: item.label,
        targetId: item.targetId || item.id,
      })),
      activeSectionId: currentSectionId,
      surfaceMapLabel: "בתוך הציר",
      surfaceFocus: {
        id: projection.slug,
        type: "topic",
        sectionLabel: currentSectionLabel,
        label: projection.displayTitle || projection.title,
        primary: heroNumber != null ? String(heroNumber) : projection.title,
        number: heroNumber,
        signals: projection.phrases?.slice(0, 3).map((row) => textOf(row)).filter(Boolean) || [],
        sourceLabel: projection.createdBy || null,
        locator: "#" + (currentSection?.targetId || currentSectionId),
      },
    };
    if (!research.context?.subject) research.setResearchContext?.({ subject, selection, lens: "topic", dimensions });
    else research.updateResearchContext?.({ subject, selection, lens: "topic", dimensions });
    return undefined;
  }, [projection?.slug, currentSectionId, sectionMapSignature, publicConnectionsSignature, publicConnectionsState, location.pathname, location.search]); // eslint-disable-line react-hooks/exhaustive-deps

  const rememberGallerySource = (item, slotKey, sectionId) => {
    if (!projection || projection.withheld || item?.access?.scope !== "public") return;
    const locator = `#${slotKey}`;
    research.updateResearchContext?.({ returnTo: {
      href: projection.canonicalPath + locator, label: projection.title,
      subject: { id: projection.slug, type: "topic", label: projection.title, href: projection.canonicalPath },
      selection: { entityId: item.galleryImageId, entityType: "image", sourceRef: item.sourceRef, locator },
      lens: "topic", dimensions: { ...(research.context?.dimensions || {}), activeSectionId: sectionId,
        galleryImageId: item.galleryImageId, galleryNumberPath: "stored_tag_not_verified_calculation" },
      journey: research.context?.journey || null,
    } });
    // Preserve the exact card in the previous history entry as well, including
    // when the destination's existing capability gate shows a maintenance page.
    if (location.hash !== locator) navigate(projection.canonicalPath + locator, { replace: true });
  };

  const openExpressionFocus = async (row, origin) => {
    if (!projection || projection.withheld) return false;
    const request = ++expressionRequestRef.current;
    // Browser history changes before React's passive slug effect may run.
    // A held source/profile result must not open a sheet on the next route.
    const startedPath = window.location.pathname;
    const isCurrentRequest = () => request === expressionRequestRef.current && window.location.pathname === startedPath;
    setExpressionOpenState({ key: origin.key, error: null });
    try {
      const fromSource = origin.kind === "gallery_text_selection";
      if (fromSource) {
        const currentSource = await fetchGallerySourceContext({ imageIds: [origin.galleryImageId] });
        if (!isCurrentRequest()) return false;
        const item = currentSource.items?.find((entry) => entry.galleryImageId === origin.galleryImageId);
        if (!item) setUnavailableSourceIds((ids) => [...new Set([...ids, origin.galleryImageId])]);
        if (!gateSourceSelectionIsCurrent(item, origin)
          || row.text !== origin.sourceText.slice(origin.selectionStart, origin.selectionEnd)) {
          setExpressionOpenState({ key: null, error: EXPRESSION_ERRORS.source_selection_changed, errorKey: origin.key });
          return false;
        }
      }
      const resolved = await resolveTopicExpressionFocus2029(row);
      if (!isCurrentRequest()) return false;
      const focus = resolved.focus;
      // No method in the source: the window still opens on the author's own expression, with every engine method; none is attributed to the source.
      if (resolved.status === "needs_method" && !fromSource && shell.openNumber) {
        shell.openNumber({ type: "phrase", id: resolved.expression, label: resolved.expression, expression: resolved.expression });
        setExpressionOpenState({ key: null, error: null });
        return true;
      }
      if (resolved.status !== "ready" || !focus?.method) {
        setExpressionOpenState({ key: null, error: EXPRESSION_ERRORS[resolved.status] || EXPRESSION_ERRORS.profile_unavailable, errorKey: origin.key });
        return false;
      }
      if (fromSource && !gatePublicMethodRows(focus.rows).some((entry) => entry.methodKey === focus.method
        && entry.computedValue === focus.resultValue)) {
        setExpressionOpenState({ key: null, error: EXPRESSION_ERRORS.method_unavailable_or_value_mismatch, errorKey: origin.key });
        return false;
      }

      const topicSubject = {
        id: projection.slug,
        type: "topic",
        label: projection.title,
        href: projection.canonicalPath,
      };
      const sourceRef = fromSource ? origin.sourceRef : projection.sourceRef;
      const topicSelection = { entityId: fromSource ? origin.galleryImageId : projection.slug,
        entityType: fromSource ? "image" : "topic", sourceRef, locator: origin.locator };
      const current = research.context || {};
      const focusId = `topic:${projection.slug}:${resolved.sourcePath || origin.key}`;
      const methodVersion = focus.rows.find((entry) => entry.methodKey === focus.method)?.definitionVersion;
      if (origin.expectedMethodVersion != null && String(methodVersion ?? "") !== String(origin.expectedMethodVersion)) {
        setExpressionOpenState({ key: null, error: EXPRESSION_ERRORS.method_definition_changed, errorKey: origin.key });
        return false;
      }
      const surfaceFocus = { id: focusId, type: "gematria_expression", label: focus.expression, primary: focus.expression,
        expression: focus.expression, method: focus.method, resultValue: focus.resultValue, number: focus.resultValue,
        locator: origin.locator, sourceLabel: projection.title, href: projection.canonicalPath + origin.locator };
      const returnDimensions = { ...(current.dimensions || {}), activeSectionId: origin.sectionId,
        topicAuthoredSourcePath: origin.kind === "method_profile" || fromSource ? null : resolved.sourcePath,
        topicPresentationSlot: origin.kind === "method_profile" ? resolved.sourcePath : null,
        topicExpressionOrigin: fromSource ? "user_selected_stored_ocr" : origin.kind === "method_profile" ? "method_profile" : "authored_expression",
        galleryImageId: fromSource ? origin.galleryImageId : null,
        storedTextSelectionKind: fromSource ? "stored_ocr" : null,
        storedTextSelectionStart: fromSource ? origin.selectionStart : null,
        storedTextSelectionEnd: fromSource ? origin.selectionEnd : null,
        storedTextSelectionSourceRef: fromSource ? sourceRef : null,
        sourceMethodPairing: fromSource ? "not_asserted" : null };

      const expressionContext = {
        subject: {
          id: String(focus.root),
          type: "number",
          label: String(focus.root),
          href: focus.href,
        },
        selection: {
          entityId: focusId,
          entityType: "gematria_expression",
          sourceRef,
          locator: origin.locator,
          expression: focus.expression,
          method: focus.method,
          methodVersion: methodVersion == null ? null : String(methodVersion),
          resultValue: focus.resultValue,
          focusKind: "expression",
        },
        lens: "gematria",
        locale: current.locale || "he",
        dimensions: {
          ...returnDimensions,
          expressionFocusExplicit: true,
          focusOrigin: "topic",
          topicSlug: projection.slug,
          topicSourceRef: projection.sourceRef,
          topicClaimStatus: fromSource ? "selected_text_profile_match_not_source_method_claim" : resolved.claimStatus,
          surfaceFocus,
        },
        journey: current.journey || null,
        returnTo: {
          href: projection.canonicalPath + origin.locator,
          label: projection.title,
          subject: topicSubject,
          selection: topicSelection,
          lens: "topic",
          dimensions: returnDimensions,
          journey: current.journey || null,
        },
      };
      // The existing activation API seeds a generic selection. Commit the richer
      // checked Topic context after it, within the same batch, so source/version
      // and exact return are not dropped by that generic activation.
      shell.openNumber?.({ ...surfaceFocus, type: "phrase", source: fromSource ? "topic-gallery-text-selection" : origin.kind === "method_profile" ? "topic-method-profile" : "topic-authored-expression" });
      research.setResearchContext?.(expressionContext);
      setExpressionOpenState({ key: null, error: null });
      return true;
    } catch {
      if (isCurrentRequest()) setExpressionOpenState({ key: null, error: EXPRESSION_ERRORS.profile_unavailable, errorKey: origin.key });
      return false;
    }
  };

  useEffect(() => {
    if (!projection) return undefined;
    applySeo({
      title: projection.title + " · " + projection.publicLabel,
      description: projection.description,
      path: projection.canonicalPath,
    });
    setConvergenceJsonLd({
      title: projection.title,
      description: projection.description,
      path: projection.canonicalPath,
      numbers: projection.numbers,
    });
    return () => clearConvergenceJsonLd();
  }, [projection?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.loading) return <FrameState kind="loading" title="פותח את הציר">טוען את המספרים, הפוסטים והמקורות שמתחברים אליו.</FrameState>;
  if (state.error || !projection) return <FrameState kind="error" title="הציר לא נמצא">לא נציג תוכן משוער. אפשר לחזור לעולם ולבחור ציר קיים.</FrameState>;

  const primaryNumbers = [...new Set([...projection.highlightNumbers, ...projection.numbers])].slice(0, 6);
  const secondaryNumbers = primaryNumbers.filter((value) => value !== projection.heroNumber);
  const sparse = golden?.density === "sparse";
  const discoveryIntro = sourceDiscoveryEnabled && !projection.withheld && ({
    '1237': 'סף צירים למועמדות, תיעוד הקורונה והביטויים ״וראית את אחרי״ ו״התגלות״. אירועים שונים מתחברים כאן דרך המקורות, החישובים ופרשנות המחברים.',
    '424-mashiach-ben-david': 'מן השעה המצולמת בכותל אל דונלד טראמפ ואל הביטוי ״משיח בן דוד״. אפשר לפתוח את המקור ואת השיטה, ואז להבין את החיבור לאירועים אחרים.',
    trump: 'אדם אחד, כמה אירועים: המועמדות הרפובליקנית, הביקור בכותל ותיעוד מאוחר יותר. כל מעבר שומר את שנתו, את תפקיד המספר ואת המקור שלו.',
  })[projection.slug];

  if (revelationGate) {
    return <article className="sod29-topic2029 sod29-topic-gate-1237" data-entity-type="convergence" data-canonical-slug={projection.slug}
      onClickCapture={(event) => {
        const href = event.target.closest?.('a[href^="#"]')?.getAttribute("href");
        const section = navItems.find((item) => `#${item.targetId || item.id}` === href);
        if (section) setActiveSectionId(section.id);
      }}>
      <React.Suspense fallback={<FrameState kind="loading" title="פותח את השער">טוען את 1,237 — התגלות.</FrameState>}>
        <Revelation1237Gate2029 readers={REVELATION_GATE_READERS} relatedPosts={projection.relatedPosts || []}
          onOpenExpression={openExpressionFocus} onRememberSource={rememberGallerySource} unavailableSourceIds={unavailableSourceIds} openingKey={expressionOpenState.key}
          focusError={expressionOpenState.error} focusErrorKey={expressionOpenState.errorKey} />
      </React.Suspense>
      {projection.phrases.length || hasFindings ? <section className="sod29-section" aria-label="העמקה בציר">
        <div className="sod29-section-head"><div><div className="sod29-kicker">העמקה</div><h2>המשך הציר כפי שנשמר</h2></div></div>
      </section> : null}
      <TopicPhrases rows={projection.phrases} onOpenExpression={openExpressionFocus} openingKey={expressionOpenState.key} />
      {expressionOpenState.error && !/^rv-(?:method|source)-/.test(expressionOpenState.errorKey || "") ? <div className="sod29-topic-focus-error" role="status">{expressionOpenState.error}</div> : null}
      <TopicFindings projection={projection} onOpenExpression={openExpressionFocus} openingKey={expressionOpenState.key} />
      <TopicNumberResearch2029 key={projection.slug} projection={projection} />
      <StoryTreeSequence2029 anchorNodeId={storyNodeId} anchorLabel={projection.displayTitle || projection.title} research={research} />
      <TopicAuthoredConnections projection={projection} />
      <TopicCaveats projection={projection} />
    </article>;
  }

  return <article className={`sod29-topic2029 is-${golden?.density || "medium"}`} data-entity-type="convergence" data-canonical-slug={projection.slug} data-topic-density={golden?.density || "medium"}>
    <header className="sod29-topic-hero">
      <div className="sod29-topic-hero-copy">
        <div className="sod29-kicker">ציר</div>
        {projection.heroNumber != null ? <Link data-action-id="topic.number" className="sod29-topic-hero-number" to={NUMBER_PAGE_BASE + "/" + projection.heroNumber}>{projection.heroNumber}</Link> : null}
        <h1>{projection.displayTitle || projection.title}</h1>
        <p className="sod29-topic-summary"><ResearchText2029 text={discoveryIntro || projection.description} numbers={projection.numbers} /></p>
        <div className="sod29-topic-meta">
          {projection.authoredRows.length ? <span>{projection.authoredRows.length} שוויונות מרכזיים</span> : null}
          {projection.relatedPosts.length ? <span>{projection.relatedPosts.length} פוסטים בציר</span> : null}
          {projection.authoredConnections.length ? <span>{projection.authoredConnections.length} חיבורי המשך</span> : null}
          {golden?.people?.length ? <span>תרומה · {golden.people.join(" · ")}</span> : null}
        </div>
        <ConvergenceRatings2029 className="sod29-topic-ratings" quality={projection.quality} meterScore={projection.meterScore} highlightNumbers={projection.highlightNumbers} numbers={projection.numbers} autoTiers />
        <div className="sod29-actions">
          <button data-action-id="topic.raziel" className="sod29-action primary" type="button" disabled={shell.razielLocked} onClick={() => shell.openRaziel({ topicSlug: projection.slug, topicTitle: projection.title })}>{shell.razielLocked ? "✦ רזיאל · נעול" : "✦ שאל את רזיאל על הציר"}</button>
          {projection.canonicalPath ? <ShareActions type="topic" url={"https://sod1820.co.il" + projection.canonicalPath} title={projection.title} channels={["native","copy"]} force /> : null}
        </div>
      </div>
      {secondaryNumbers.length ? <div className="sod29-topic-anchor-cluster" aria-label="מספרים נוספים בציר">
        {secondaryNumbers.map((value) => <Link data-action-id="topic.anchor" to={NUMBER_PAGE_BASE + "/" + value} className="sod29-topic-anchor" key={value}><strong>{value}</strong><small>חיבור נוסף</small></Link>)}
      </div> : null}
    </header>

    <SurfaceSectionNav2029
      items={navItems}
      activeId={activeSectionId}
      onSelect={(item) => setActiveSectionId(item.id)}
      ariaLabel="ניווט בטופיק"
    />

    <section className="sod29-section sod29-topic-intro" id="topic-essential">
      <div className="sod29-kicker">העיקר</div>
      <h2>מה מחבר את הציר הזה?</h2>
      <p><ResearchText2029 text={discoveryIntro || projection.description} numbers={projection.numbers} /></p>
      {discoveryIntro ? <details><summary>התקציר השמור של הטופיק</summary><p>{projection.description}</p><p>הנוסח השמור נשאר כלשונו. בקריאה המחוברת, 1237 מצוין כסף צירים למועמדות ולא כמספר אלקטורים בבחירות הכלליות.</p></details> : null}
      {sparse && !discoveryIntro ? <div className="sod29-topic-sparse-callout"><strong>יש כאן כרגע מעט חומר ישיר.</strong><span>הציר נשאר ממוקד, והחיבורים יצטברו רק כשיש להם מקור ברור.</span></div> : null}
    </section>

    {projection.withheld ? <FrameState kind="unavailable" title="גוף ההתכנסות אינו מוצג לציבור">קיימת זהות ציבורית, אבל מקור התוכן סימן את הגוף כלא־מיועד לפרסום. לא נעקוף את הסימון.</FrameState> : <>
      {sourceDiscoveryEnabled ? <WorldSourceStory research={research} shell={shell} topicSlug={projection.slug} /> : null}
      <TopicPhrases rows={projection.phrases} onOpenExpression={openExpressionFocus} openingKey={expressionOpenState.key} />
      {expressionOpenState.error ? <div className="sod29-topic-focus-error" role="status">{expressionOpenState.error}</div> : null}
      <TopicFindings projection={projection} onOpenExpression={openExpressionFocus} openingKey={expressionOpenState.key} />
      <TopicNumberResearch2029 key={projection.slug} projection={projection} />
      <TopicPosts projection={projection} />
      <StoryTreeSequence2029 anchorNodeId={projection.entityRef?.replace(/^node:/, '')} anchorLabel={projection.displayTitle || projection.title} research={research} />
      <TopicAuthoredConnections projection={projection} />
      <TopicRelatedAxes projection={projection} />
      <TopicSourcesMedia golden={golden} projection={projection} />
      <TopicProminence golden={golden} loading={goldenMatchesTopic && goldenState.loading && !currentHub} />
      <TopicGraphConnections golden={golden} />
      <TopicCaveats projection={projection} />
    </>}

    <section className="sod29-section sod29-topic-journey" id="topic-journey">
      <div className="sod29-section-head"><div><div className="sod29-kicker">המשך</div><h2>רוצה להעמיק?</h2></div></div>
      <p>אפשר לפתוח את המספר המוביל, לראות את הציר בעולם או לשאול את רזיאל על חיבור מסוים.</p>
      <div className="sod29-actions">
        {/* אל הצומת של הנושא עצמו בעץ האחד, עם כתובת חזרה מדויקת. נושא בלי צומת פותח את העולם. */}
        <Link data-action-id="topic.world" className="sod29-action primary" to={worldNodeLocation(clean(projection.entityRef).replace(/^node:/, "")) || "/world"}
          state={worldReturnLinkState(projection.canonicalPath)}>פתח בעולם</Link>
        {PUBLIC_READING_RELEASE && projection.imageIds.length ? <Link className="sod29-action" to={`/reality#card=${encodeURIComponent(projection.slug)}`}>התיעודים לפי שנים</Link> : null}
        {primaryNumbers[0] != null ? <Link data-action-id="topic.lead" className="sod29-action" to={NUMBER_PAGE_BASE + "/" + primaryNumbers[0]}>פתח מספר מוביל</Link> : null}
        <button data-action-id="topic.step" className="sod29-action" type="button" disabled={shell.razielLocked} onClick={() => shell.openRaziel({ topicSlug: projection.slug, topicTitle: projection.title, intent: "topic_next_step" })}>{shell.razielLocked ? "✦ רזיאל · נעול" : "✦ מה כדאי לבדוק עכשיו?"}</button>
      </div>
    </section>
  </article>;
}

export default function Topic2029Page() {
  return <Sod2029Shell
    surface="topic"
    symbol="✦"
    eyebrow="SOD1820 · ציר"
    title="טופיק"
    contentHeading
    description="מספרים, ביטויים, פוסטים ומקורות שמתחברים סביב אותו ציר."
    status="Topic"
  >
    <TopicBody />
    <NumbersInPlace2029 except=".sod29-topic-equation-value" />
  </Sod2029Shell>;
}
