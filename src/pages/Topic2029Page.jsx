import CanonicalMediaFigure2029 from "../components/experience2029/CanonicalMediaFigure2029.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import Sod2029Shell, { FrameState, use2029Shell } from "../components/experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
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
import RoyalSheet2029, { RoyalAround2029, RoyalHeart2029, RoyalNumber2029, RoyalRoom2029 } from "../components/royalRoom2029/RoyalRoom2029.jsx";
import { gateTitle2029 } from "../components/royalRoom2029/gateTitle2029.js";
import { SYSTEM_BYLINE, publicAuthorName } from "../lib/publicIdentity.js";
import WaitingLine from "../components/WaitingLine.jsx";

const clean = (value) => value == null ? "" : String(value).trim();
// השם שמור כפי שהוא. לציבור מוצג אדם בשמו, וזהות פנימית או מנוע אינם מוצגים כתורמים.
const publicPeople = (names) => [...new Set(names.filter(Boolean).map(publicAuthorName))].filter((name) => name !== SYSTEM_BYLINE);
const AROUND = 8;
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
  const { hash } = useLocation();
  const list = rows.map((row, index) => ({ row, text: textOf(row), id: expressionElementId(row, "phrase-" + index) })).filter((item) => item.text);
  const [all, setAll] = useState(false);
  if (!list.length) return null;
  // חזרה לביטוי מסוים פותחת את כולם, כדי שהמקום המדויק יהיה בעמוד.
  const open = all || list.slice(AROUND).some((item) => hash === "#" + item.id || hash === "#" + encodeURIComponent(item.id));
  const draw = ({ row, text, id }) => <button data-action-id="topic.phrase" key={row.sourcePath || id} id={id} className="sod29-topic-phrase" type="button" disabled={openingKey === id} aria-busy={openingKey === id || undefined} onClick={() => onOpenExpression?.({ ...row, text: row.text || text }, { key: id, locator: "#" + encodeURIComponent(id), sectionId: "topic-phrases" })}>{text}{openingKey === id ? <WaitingLine as="small">פותח…</WaitingLine> : null}</button>;
  return <RoyalAround2029 id="topic-phrases" title="הביטויים" rows={list.slice(0, AROUND).map(draw)}
    more={list.length > AROUND ? (open ? <ul>{list.slice(AROUND).map((item) => <li key={item.id}>{draw(item)}</li>)}</ul>
      : <button type="button" className="rr29-door" onClick={() => setAll(true)}>עוד {list.length - AROUND} ביטויים</button>) : null} />;
}

function TopicFindings({ projection, onOpenExpression, openingKey = null }) {
  const S = projection.sections || {};
  const headline = (S.headline || []).map(textOf).filter(Boolean);
  const hints = (S.hint || []).map(textOf).filter((text) => text && text !== clean(projection.description)); // משפט הפתיחה כבר עומד בלב העמוד
  const bullets = (S.bullets || []).map(textOf).filter(Boolean);
  const concepts = (S.concepts || []).filter(Boolean);
  const rows = (S.rows || []).filter(Boolean);
  const numericClaims = (S.numericClaims || []).filter(Boolean);
  if (!headline.length && !hints.length && !bullets.length && !concepts.length && !rows.length && !numericClaims.length) return null;

  return <RoyalRoom2029 id="topic-findings" icon="signal" title="הרמזים המרכזיים">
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
              ? <button data-action-id="topic.equation" type="button" className="sod29-topic-equation-phrase" data-long={phrase?.length > 90 || undefined} disabled={opening} onClick={open}>{phrase}</button>
              : <span className="sod29-topic-equation-phrase" data-long={phrase?.length > 90 || undefined}>{phrase || "חיבור מספרי"}</span>}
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
                    {supportingRows.map((row, i) => renderEquation(row, i, "supporting"))}
        </div> : null}
        {depthRows.length ? <details className="sod29-topic-depth-equations">
          <summary>עוד גימטריות של {projection.heroNumber} <span>{depthRows.length}</span></summary>
          <div>{depthRows.map((row, i) => renderEquation(row, i, "depth"))}</div>
        </details> : null}
      </div>;
    })() : null}
  </RoyalRoom2029>;
}

function TopicAuthoredConnections({ projection }) {
  const connections = Array.isArray(projection.sections?.connections) ? projection.sections.connections : [];
  if (!connections.length) return null;
  return <RoyalRoom2029 id="topic-authored-connections" icon="hash" title="מספרים שממשיכים מכאן">
    <div className="sod29-topic-axis-grid rr29-pairs">
      {connections.map((row, index) => {
        const number = Number(row.number);
        const labels = Array.isArray(row.links) ? row.links.filter(Boolean) : [];
        return <article key={row.sourcePath || index}>
          {Number.isFinite(number) ? <RoyalNumber2029 data-action-id="topic.axis" value={number} to={NUMBER_PAGE_BASE + "/" + number} /> : null}
          <strong>{labels.join(" · ") || textOf(row) || "קשר"}</strong>
          {row.note ? <p><ResearchText2029 text={row.note} numbers={projection.numbers} /></p> : null}
        </article>;
      })}
    </div>
  </RoyalRoom2029>;
}

const KIND_LABELS = Object.freeze({ post: "פוסט", event: "אירוע", source: "מקור", research: "מחקר" });

const RELATION_LABELS = Object.freeze({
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

// ליד השם מוצג רק מה שמשנה את הקריאה בו. ״מקור מתועד״ נכון לכולם, ושאר הסימנים הם של מנגנון הסידור ונשארים בנתונים.
const SIGNAL_LABELS = Object.freeze({
  engine_match: "אימות חישובי",
  decision_changing_negative_or_control: "דורש תשומת לב מחקרית",
});

/** שני הקוראים מביאים לעתים אותו שם. כל שם עומד פעם אחת, עם הקישור של מי שיש לו קישור. */
function surroundings(golden, shown) {
  const names = new Map();
  const at = (label) => { const key = clean(label); if (!key || shown.includes(Number(key))) return null; if (!names.has(key)) names.set(key, { key, value: /^\d{1,6}$/.test(key) ? key : null, notes: [] }); return names.get(key); };
  for (const item of golden?.prominenceItems || []) {
    const row = at(item.label), why = item.explainWhy || {}, tier = clean(why?.humanCuration?.tier);
    if (!row) continue;
    row.say ||= item.summary;
    row.notes = [...new Set([...row.notes, ...(Array.isArray(why.researchStrengthSignals) ? why.researchStrengthSignals.map((signal) => SIGNAL_LABELS[signal]) : []),
      tier ? CURATION_LABELS[tier.toLowerCase()] || tier : null, why.uncertainty ? "אי־ודאות גלויה" : null].filter(Boolean))];
  }
  for (const item of golden?.graphConnections || []) {
    const row = at(item.label);
    if (!row) continue;
    row.href ||= item.href;
    row.notes = [...new Set([...row.notes, KIND_LABELS[item.targetType], RELATION_LABELS[item.relationType]].filter(Boolean))];
  }
  return [...names.values()];
}

function TopicSurroundings({ golden, shown = [], loading = false }) {
  const all = surroundings(golden, shown), numbers = all.filter((row) => row.value), names = all.filter((row) => !row.value);
  if (!loading && !all.length) return null;
  return <RoyalRoom2029 id="topic-surroundings" icon="cosmos" title="עוד סביב הנושא">
    {loading ? <div className="sod29-topic-loading">מחבר את מה שעומד סביב הנושא…</div> : null}
    {numbers.length ? <div className="rr29-near">{numbers.map((row) => <RoyalNumber2029 data-action-id="topic.anchor" aria-label={row.value + " חיבור נוסף"} key={row.key} value={row.value} to={NUMBER_PAGE_BASE + "/" + row.value} />)}</div> : null}
    {names.length ? <ul className="rr29-names" data-rank-owner="research_gold_hints_law-v3">
      {names.map((row) => { const inside = <><strong>{row.key}</strong>{row.say ? <span>{row.say}</span> : null}{row.notes.length ? <small>{row.notes.join(", ")}</small> : null}</>;
        return <li key={row.key} data-says={row.say ? "yes" : undefined}>{row.href ? <Link data-action-id="topic.connection" to={row.href}>{inside}</Link> : <span>{inside}</span>}</li>; })}
    </ul> : null}
    {all.length ? <small>הבולטות כאן עוזרת להתמצא, והיא אינה משנה את המקורות או את האימות.</small> : null}
  </RoyalRoom2029>;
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
  // שם התורם עומד בלב העמוד. חדר המקורות נפתח רק כשיש בו מקור.
  if (!sources.length && !media.length && sourceContext?.access?.available !== false) return null;
  return <RoyalRoom2029 id="topic-sources" icon="gallery" title="תיעודים ומקורות" count={media.length}>
    {sourceContext?.access?.available === false ? <p role="status">לא ניתן לטעון כרגע את המקורות. אפשר לנסות שוב בפתיחה הבאה.</p> : null}
    {sourceContext?.coverage?.sourceCount ? <details className="rr29-note"><summary>על סדר המקורות</summary><p data-source-coverage>
      {sourceContext.coverage.sourceCount} מקורות · {sourceContext.coverage.occurrenceCount} הופעות מתועדות.
      {" "}הרצף שומר את סדר השיוכים בטופיק; הוא אינו ציר זמן של האירועים.
      {sourceContext.coverage.membershipsTruncated || sourceContext.coverage.occurrencesTruncated ? " חלק מהמקורות או המיקומים אינם נכללים בחלון הנוכחי." : ""}
      {["source_unavailable_or_changed", "source_read_failed"].includes(sourceContext.coverage.captain) ? " לא ניתן להציג כרגע את המקור המצולם מהפוסט." : ""}
    </p></details> : null}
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
    {sources.length ? <ul className="rr29-lines">{sources.slice(0, 12).map((row) => <li key={row.id}><span><strong>{row.label}</strong></span></li>)}</ul> : null}
  </RoyalRoom2029>;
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
  return <RoyalRoom2029 id="topic-posts" icon="posts" title="פוסטים בנושא" count={posts.length}>
    <ul className="rr29-lines">
      {posts.map((row, index) => {
        const slug = clean(row.slug);
        return slug ? <li key={row.sourcePath || (slug + "-" + index)}><Link data-action-id="topic.post" to={row.href || "/post/" + encodeURIComponent(slug)} onClick={(event) => rememberSource(row, event)}>
          <strong>{clean(row.title || row.text) || "פוסט קשור"}</strong>{row.note ? <span>{row.note}</span> : null}</Link></li> : null;
      })}
    </ul>
  </RoyalRoom2029>;
}

function TopicRelatedAxes({ projection }) {
  const rememberSource = useTopicSourceNavigation(projection);
  const related = projection.relatedConvergences || [];
  if (!related.length) return null;
  return <RoyalRoom2029 id="topic-related" icon="door" title="נושאים קשורים">
    <nav className="rr29-gates" aria-label="נושאים קשורים">
      {related.map((row, index) => {
        const slug = clean(row.slug), label = clean(row.title || row.note) || "נושא קשור", value = /\d{2,6}/.exec(label)?.[0];
        return slug ? <Link data-action-id="topic.related" to={row.href || "/topic/" + encodeURIComponent(slug)} onClick={(event) => rememberSource(row, event)} key={row.sourcePath || (slug + "-" + index)}>
          {value ? <RoyalNumber2029 value={value} /> : <i className="r29-medal" aria-hidden="true"><NavigationIcon2029 name="graph" size={26} /></i>}
          <strong>{label}</strong>{row.note && row.note !== label ? <small>{row.note}</small> : null}
        </Link> : null;
      })}
    </nav>
  </RoyalRoom2029>;
}

function TopicCaveats({ projection }) {
  const caveats = (projection.caveats || []).map(textOf).filter(Boolean);
  if (!caveats.length) return null;
  return <section className="rr29-word" id="topic-boundary" aria-label="הסתייגויות וגבולות">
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
    ...(projection.phrases.length ? [{ id: "topic-phrases", label: "ביטויים" }] : []),
    ...(hasFindings ? [{ id: "topic-findings", label: "הרמזים המרכזיים" }] : []),
    ...(projection.numbers.some((value) => Number.isSafeInteger(value) && value >= 0)
      ? [{ id: "topic-number-research", label: "ממצאים דרך המספר" }] : []),
  ] : [
    { id: "topic-essential", label: "עיקר" },
    ...(sourceDiscoveryEnabled && DISCOVERY_TOPIC_SLUGS.includes(projection.slug) && !projection.withheld ? [{ id: 'topic-discovery', label: 'קריאה במקורות' }] : []),
    ...((projection.phrases.length || projection.numericClaims.length || projection.authoredRows.length) ? [{ id: "topic-phrases", label: "ביטויים", targetId: projection.phrases.length ? "topic-phrases" : "topic-findings" }] : []),
    ...(hasFindings ? [{ id: "topic-findings", label: "רמזים" }] : []),
    ...(!projection.withheld && projection.numbers.some((value) => Number.isSafeInteger(value) && value >= 0)
      ? [{ id: "topic-number-research", label: "ממצאים דרך המספר" }] : []),
    ...(projection.relatedPosts.length ? [{ id: "topic-posts", label: "פוסטים" }] : []),
    ...((golden?.sources?.length || golden?.media?.length) ? [{ id: "topic-sources", label: "תיעודים ומקורות" }] : []),
    ...(projection.relatedConvergences.length ? [{ id: "topic-related", label: "נושאים קשורים" }] : []),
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
        sourceLabel: publicPeople([projection.createdBy])[0] || null,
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

  if (state.loading) return <FrameState kind="loading" title="פותח את הנושא">טוען את המספרים, הפוסטים והמקורות שמתחברים אליו.</FrameState>;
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
      <React.Suspense fallback={<div className="rr29-hold"><FrameState kind="loading" title="פותח את השער">טוען את 1,237 — התגלות.</FrameState></div>}>
        <Revelation1237Gate2029 readers={REVELATION_GATE_READERS} relatedPosts={projection.relatedPosts || []}
          onOpenExpression={openExpressionFocus} onRememberSource={rememberGallerySource} unavailableSourceIds={unavailableSourceIds} openingKey={expressionOpenState.key}
          focusError={expressionOpenState.error} focusErrorKey={expressionOpenState.errorKey} />
      </React.Suspense>
      <div className="r29 rr29 tr29">
      <TopicPhrases rows={projection.phrases} onOpenExpression={openExpressionFocus} openingKey={expressionOpenState.key} />
      {expressionOpenState.error && !/^rv-(?:method|source)-/.test(expressionOpenState.errorKey || "") ? <div className="sod29-topic-focus-error" role="status">{expressionOpenState.error}</div> : null}
      <TopicFindings projection={projection} onOpenExpression={openExpressionFocus} openingKey={expressionOpenState.key} />
      <TopicNumberResearch2029 key={projection.slug} projection={projection} />
      <StoryTreeSequence2029 anchorNodeId={storyNodeId} anchorLabel={projection.displayTitle || projection.title} plainTitle research={research} />
      <TopicAuthoredConnections projection={projection} />
      <TopicCaveats projection={projection} /></div>
    </article>;
  }

  const people = publicPeople(golden?.people || []);
  return <RoyalSheet2029 className="rr29-topic" data-entity-type="convergence" data-canonical-slug={projection.slug} data-topic-density={golden?.density || "medium"}>
    <RoyalHeart2029 id="topic-essential" title={gateTitle2029(projection.displayTitle || projection.title, projection.heroNumber)}
      number={projection.heroNumber != null ? <RoyalNumber2029 data-action-id="topic.number" className="sod29-topic-hero-number" value={projection.heroNumber} to={NUMBER_PAGE_BASE + "/" + projection.heroNumber} /> : null}
      near={secondaryNumbers.length ? secondaryNumbers.map((value) => <RoyalNumber2029 data-action-id="topic.anchor" aria-label={value + " חיבור נוסף"} key={value} value={value} to={NUMBER_PAGE_BASE + "/" + value} />) : null}
      around={projection.withheld || !projection.phrases.length ? null : <TopicPhrases rows={projection.phrases} onOpenExpression={openExpressionFocus} openingKey={expressionOpenState.key} />}>
      <p className="rr29-say"><ResearchText2029 text={discoveryIntro || projection.description} numbers={projection.numbers} /></p>
      {discoveryIntro ? <details className="rr29-note"><summary>התקציר השמור של הנושא</summary><p>{projection.description}</p><p>הנוסח השמור נשאר כלשונו. בקריאה המחוברת, 1237 מצוין כסף צירים למועמדות ולא כמספר אלקטורים בבחירות הכלליות.</p></details> : null}
      {people.length ? <p className="rr29-by">מאת {people.join(", ")}</p> : null}
      <ConvergenceRatings2029 className="sod29-topic-ratings" quality={projection.quality} meterScore={projection.meterScore} highlightNumbers={projection.highlightNumbers} numbers={projection.numbers} autoTiers />
      <div className="rr29-doors">
        <button data-action-id="topic.raziel" className="rr29-door" type="button" disabled={shell.razielLocked} onClick={() => shell.openRaziel({ topicSlug: projection.slug, topicTitle: projection.title })}>{shell.razielLocked ? "✦ רזיאל · נעול" : "שאלו את רזיאל"}</button>
        {projection.canonicalPath ? <ShareActions type="topic" url={"https://sod1820.co.il" + projection.canonicalPath} title={projection.title} channels={["native","copy"]} force /> : null}
      </div>
    </RoyalHeart2029>
    {expressionOpenState.error ? <div className="sod29-topic-focus-error" role="status">{expressionOpenState.error}</div> : null}

    <SurfaceSectionNav2029
      items={navItems}
      activeId={activeSectionId}
      onSelect={(item) => setActiveSectionId(item.id)}
      ariaLabel="ניווט בנושא"
    />

    {projection.withheld ? <FrameState kind="unavailable" title="גוף ההתכנסות אינו מוצג לציבור">קיימת זהות ציבורית, אבל מקור התוכן סימן את הגוף כלא־מיועד לפרסום. לא נעקוף את הסימון.</FrameState> : <>
      {sourceDiscoveryEnabled ? <WorldSourceStory research={research} shell={shell} topicSlug={projection.slug} /> : null}
      <TopicFindings projection={projection} onOpenExpression={openExpressionFocus} openingKey={expressionOpenState.key} />
      <TopicSourcesMedia golden={golden} projection={projection} />
      <TopicPosts projection={projection} />
      <StoryTreeSequence2029 anchorNodeId={projection.entityRef?.replace(/^node:/, '')} anchorLabel={projection.displayTitle || projection.title} plainTitle research={research} />
      <TopicAuthoredConnections projection={projection} />
      <TopicRelatedAxes projection={projection} />
      <TopicSurroundings golden={golden} shown={primaryNumbers} loading={goldenMatchesTopic && goldenState.loading && !currentHub} />
      <TopicNumberResearch2029 key={projection.slug} projection={projection} />
      <TopicCaveats projection={projection} />
    </>}

    <RoyalRoom2029 className="sod29-topic-journey" id="topic-journey" icon="journey" title="להמשיך מכאן" doors={<>
      {/* אל הצומת של הנושא עצמו בעץ האחד, עם כתובת חזרה מדויקת. נושא בלי צומת פותח את העולם. */}
      <Link data-action-id="topic.world" to={worldNodeLocation(clean(projection.entityRef).replace(/^node:/, "")) || "/world"}
        state={worldReturnLinkState(projection.canonicalPath)}>בעולם</Link>
      {primaryNumbers[0] != null ? <Link data-action-id="topic.timeline" to={"/timeline?number=" + primaryNumbers[0]}>בציר ההתגלות</Link> : null}
      {PUBLIC_READING_RELEASE && projection.imageIds.length ? <Link to={`/reality#card=${encodeURIComponent(projection.slug)}`}>התיעודים לפי שנים</Link> : null}
      {primaryNumbers[0] != null ? <Link data-action-id="topic.lead" to={NUMBER_PAGE_BASE + "/" + primaryNumbers[0]}>דף המספר {primaryNumbers[0]}</Link> : null}
      <button data-action-id="topic.step" className="rr29-door" type="button" disabled={shell.razielLocked} onClick={() => shell.openRaziel({ topicSlug: projection.slug, topicTitle: projection.title, intent: "topic_next_step" })}>{shell.razielLocked ? "מה כדאי לבדוק עכשיו? · נעול" : "מה כדאי לבדוק עכשיו?"}</button>
    </>}>
      {/* נושא דל אומר זאת בגלוי, במקום שבו הקורא מחליט לאן להמשיך. */}
      {sparse && !discoveryIntro ? <p className="sod29-topic-sparse">יש כאן כרגע מעט חומר ישיר. הנושא נשאר ממוקד, והחיבורים יצטברו רק כשיש להם מקור ברור.</p> : null}
    </RoyalRoom2029>
  </RoyalSheet2029>;
}

export default function Topic2029Page() {
  return <Sod2029Shell
    surface="topic"
    symbol="✦"
    eyebrow="העולם · נושא"
    title="נושא"
    contentHeading
    description=""
    status="Topic"
  >
    <TopicBody />
    <NumbersInPlace2029 except=".sod29-topic-equation-value" />
  </Sod2029Shell>;
}
