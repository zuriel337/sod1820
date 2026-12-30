import { publicContextLabel, contextDisplayTitle, entityTypeNounHe } from "./razielSessionSeam2029.js";
import StepArrow2029 from "./StepArrow2029.jsx";
import React, { Suspense, lazy, useEffect, useState } from "react";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { researchContextNumber } from "../../lib/research/researchContext.js";
import ContextualInspector2029 from "./ContextualInspector2029.jsx";
import SurfaceProgressSpine2029, { revealAndScrollTo } from "./SurfaceProgressSpine2029.jsx";
import LearnMark2029 from "./LearnMark2029.jsx";
import WaitingLine from "../WaitingLine.jsx";
// The event sequence opens only inside the closed "רצף האירועים" section of the mobile sheet: it loads on that open, not with the frame on every page
// (shell budget, ZURIEL 16.11.2026). It brings its own readers (source updates, lineage) with it.
const MapUnitContext2029 = import.meta.env.VITE_MAP_READING_RELEASE === "true"
  ? lazy(() => import("./MapUnitContext2029.jsx")) : null;
const EventSequencePanel2029 = lazy(() => import("./EventSequencePanel2029.jsx"));
import { NUMBER_PAGE_BASE } from "../../lib/research/numberPageAddress.js";
const GoldenProjectorModeLayer2029 = lazy(() => import("./GoldenProjectorModeLayer2029.jsx"));
// The contextual video layer shows only to the administrator, after its own research read; it loads only for the administrator
// and no longer with the frame on every page (shell weight 3/8, SHELL_WEIGHT_REDUCTION_20261118).
const ContextualVideoLayer2029 = lazy(() => import("./ContextualVideoLayer2029.jsx"));
import { buildLearnHelpSeed, getLearnFragment } from "../../lib/entryLearnFragments2029.js";
import {
  emitEntryLearn,
  getConceptFamiliarity,
  isEntryLearnSurfaceActive,
  LEARN_LAYER,
  LEARN_SCOPE,
  markConceptFamiliarity,
} from "../../lib/entryLearn2029.js";


const CONTEXT_TYPE_LABEL = Object.freeze({ post: "פוסט", number: "מספר", topic: "נושא", world: "עולם", phrase: "ביטוי", researcher: "כותב", book: "ספר" });

function ContextContents({
  focus,
  context,
  surface = "world",
  onOpenNumber,
  onOpenWorld,
  onAskRaziel,
  onOpenContext,
  onOpenSheet,
  onNavigate,
  onFollowConnection: follow,
  departure,
  sheet = false,
  onNeedHelp,
  compact = false,
  suppressLearn = false,
}) {
  const subject = focus || context?.dimensions?.surfaceFocus || context?.selection || context?.subject || null;
  const number = researchContextNumber(subject?.number ?? subject?.resultValue ?? (subject?.type === "number" ? subject?.id : null));
  const hasNumber = Number.isSafeInteger(number);
  const title = publicContextLabel(subject?.primary || subject?.label || subject?.expression, 120) || contextDisplayTitle(context, subject) || "ההקשר הנוכחי";
  const subtitle = String(subject?.type === "verse" ? (subject?.reference || subject?.label || "פסוק") : (subject?.sectionLabel || subject?.subtitle || CONTEXT_TYPE_LABEL[subject?.type] || entityTypeNounHe(subject?.type)));
  const signals = Array.isArray(subject?.signals) ? subject.signals.filter(Boolean).slice(0, 4) : [];
  const sections = Array.isArray(context?.dimensions?.surfaceSections) ? context.dimensions.surfaceSections : [];
  const activeSectionId = context?.dimensions?.activeSectionId || null;
  const mapLabel = String(context?.dimensions?.surfaceMapLabel || (
    surface === "post" ? "בתוך הפוסט"
      : surface === "topic" ? "בתוך הציר"
        : surface === "heichal" ? "מה אנחנו בודקים"
          : surface === "world" ? "מה מחובר עכשיו"
            : "איפה אני כאן"
  ));
  const defaultKicker = sections.length
    ? (surface === "post" || surface === "topic" ? "פתוח עכשיו" : mapLabel)
    : surface === "heichal"
      ? "מה אנחנו בודקים עכשיו"
      : surface === "world"
        ? "מה מחובר עכשיו"
        : "הקשר פעיל";
  const resultValue = researchContextNumber(subject?.resultValue);
  const hasMethodContext = Boolean(subject?.expression && subject?.method && Number.isSafeInteger(resultValue));
  // Post/Topic: REST orients (where am I, outward connections, pointer to in-body depth).
  // Only an explicit expression FOCUS replaces it; reading alone never traces or calculates here.
  const documentSurface = surface === "post" || surface === "topic";
  const restMode = documentSurface && !hasMethodContext && subject?.type !== "gematria_expression";
  const activeSection = sections.find((item) => item?.id === activeSectionId) || null;
  const conceptKey = restMode ? null : hasMethodContext ? "method" : hasNumber ? "anchor" : null;
  const fragment = conceptKey && isEntryLearnSurfaceActive(surface) && !suppressLearn ? getLearnFragment(conceptKey) : null;
  const research = useResearch();
  const onFollowConnection = follow || (departure && ((event, finding) => {
    const { location, currentLabel, go } = departure;
    if (!finding?.href?.startsWith("/") || finding.href.startsWith("//") || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const locator = context?.selection?.locator || context?.dimensions?.surfaceFocus?.locator || context?.dimensions?.readingFocus?.locator;
    const href = location.pathname + location.search + (locator?.startsWith("#") ? locator : location.hash);
    research.updateResearchContext?.(current => ({
      returnTo: { href, label: currentLabel, subject: current?.subject || null, selection: current?.selection || null, lens: current?.lens || null, dimensions: current?.dimensions || {}, journey: current?.journey || null },
      dimensions: { surfaceContextHref: null, surfaceFocus: null, readingFocus: null, surfaceFindings: [], surfaceSections: [], bottomTrail: [], activeSectionId: null },
    }));
    go(finding.href === "/world" ? "/world?focus=context" : finding.href, { preserve: false, state: { sodResearchIntent: "continue" } });
  }));
  const { isAdmin, loading: identityLoading } = useAuth();
  const findings = Array.isArray(context?.dimensions?.surfaceFindings) ? context.dimensions.surfaceFindings : [];
  const focusedFinding = subject?.type === "finding";
  const setSurfaceFocus = (surfaceFocus) => research.updateResearchContext?.({
    dimensions: { ...(context?.dimensions || {}), surfaceFocus },
  });
  const focusFinding = (finding) => setSurfaceFocus({
    id: finding.id,
    type: "finding",
    sectionLabel: "חיבור נוסף",
    label: finding.label,
    primary: finding.label,
    number: finding.value != null && /^\d+$/.test(finding.value) ? Number(finding.value) : undefined,
    reason: finding.reason,
    href: finding.href,
    sourceLabel: finding.sourceLabel || finding.kind,
  });
  const restFromFinding = () => {
    const reading = context?.dimensions?.readingFocus || {};
    setSurfaceFocus({
      id: reading.id, type: "post_region", sectionLabel: "הסיפור", label: reading.label,
      primary: reading.primary, signals: reading.signals, number: reading.number ?? undefined,
      sourceLabel: reading.sourceLabel, locator: reading.locator,
    });
  };
  const [conceptFamiliarity, setConceptFamiliarity] = useState(() => conceptKey ? getConceptFamiliarity(conceptKey) : null);

  useEffect(() => {
    setConceptFamiliarity(conceptKey ? getConceptFamiliarity(conceptKey) : null);
  }, [conceptKey]);

  if (!subject) return null;

  const openLearn = () => {
    if (!conceptKey || !fragment) return;
    const familiarity = markConceptFamiliarity(conceptKey, "seen", fragment.version);
    setConceptFamiliarity(familiarity);
    emitEntryLearn("learn_opened", {
      entrySurface: surface,
      conceptKey,
      layer: LEARN_LAYER.SEE,
      manifestVersion: fragment.version,
    });
    emitEntryLearn("learn_layer", {
      entrySurface: surface,
      conceptKey,
      layer: LEARN_LAYER.EXPLAIN,
      manifestVersion: fragment.version,
    });
  };

  const askForLearnHelp = () => {
    if (!conceptKey || !fragment) return;
    const tried = conceptFamiliarity?.stage === "tried";
    const learnStage = tried ? LEARN_LAYER.TRY : LEARN_LAYER.EXPLAIN;
    const actionTried = tried && hasNumber ? "open_number" : null;
    emitEntryLearn("learn_help_requested", {
      entrySurface: surface,
      conceptKey,
      layer: learnStage,
      actionId: actionTried,
      manifestVersion: fragment.version,
    });
    onNeedHelp?.({
      initialText: buildLearnHelpSeed(conceptKey),
      capability: hasNumber ? "number" : null,
      concept: conceptKey,
      learnStage,
      actionTried,
    });
  };

  const jumpToDepth = () => {
    if (activeSection) revealAndScrollTo(activeSection.targetId || activeSection.id);
  };

  const tryLearn = () => {
    if (!conceptKey || !fragment || !hasNumber) return;
    const stage = hasMethodContext ? "tried" : "seen";
    const familiarity = markConceptFamiliarity(conceptKey, stage, fragment.version);
    setConceptFamiliarity(familiarity);
    emitEntryLearn(hasMethodContext ? "method_tried" : "example_tried", {
      entrySurface: surface,
      conceptKey,
      layer: LEARN_LAYER.TRY,
      actionId: "open_number",
      targetSurface: "number",
      manifestVersion: fragment.version,
    });
    emitEntryLearn("continued_to_research", {
      entrySurface: surface,
      conceptKey,
      layer: LEARN_LAYER.EXPLORE,
      actionId: "open_number",
      targetSurface: "number",
      manifestVersion: fragment.version,
    });
    onOpenNumber?.(hasMethodContext ? {
      id: String(subject.id || number),
      type: "phrase",
      label: String(subject.expression),
      href: subject.href || null,
      expression: String(subject.expression),
      method: String(subject.method),
      resultValue,
      locator: subject.locator || null,
      source: "contextual-learn",
    } : {
      id: String(number),
      type: "number",
      label: String(number),
      href: `${NUMBER_PAGE_BASE}/${number}`,
      source: "contextual-learn",
    });
  };

  // the prev / next stations walk the SECTIONS (level 1); an active child counts as its parent
  const stations = sections.filter((item) => item?.id && item?.label && item.level !== 2);
  const activeStationId = activeSection?.level === 2 ? activeSection.parentId : activeSectionId;
  const stationIndex = stations.findIndex((item) => item.id === activeStationId);
  const useLocator = !sheet && stations.length > 1 && stationIndex >= 0;
  const goStation = (offset) => {
    const next = stations[stationIndex + offset];
    if (!next) return;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    revealAndScrollTo(next.targetId || next.id, { behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  const openSheet = onOpenSheet || onOpenContext;
  const prevStation = stations[stationIndex - 1] || null;
  const nextStation = stations[stationIndex + 1] || null;

  if (MapUnitContext2029 && surface === "post" && context?.subject?.type === "post" && context.dimensions?.postMapReading) {
    return <Suspense fallback={null}><MapUnitContext2029 context={context} rail sheet={sheet}
      onNavigate={onNavigate} onFollowConnection={onFollowConnection} /></Suspense>;
  }

  return <>
    <ContextualInspector2029
      className={`sod29-surface-context-rail${sheet ? " is-sheet" : ""}${compact ? " is-compact" : ""}${restMode ? " is-rest" : documentSurface ? " is-focus" : ""}`}
      data-context-rail-mode={documentSurface ? (restMode ? "rest" : "focus") : undefined}
      ariaLabel="ההקשר הפעיל"
      contextId={subject.id || subject.entityId || subject.locator || title}
      kicker={subject.kicker || defaultKicker}
      title={title}
      subtitle={subtitle}
      actions={<div className="sod29-surface-context-actions">
        {hasNumber ? <button type="button" onClick={() => onOpenNumber?.({ id: String(number), type: "number", label: String(number), href: `${NUMBER_PAGE_BASE}/${number}` })}>פתח את {number}</button> : null}
        {onOpenWorld ? <button type="button" onClick={onOpenWorld}>פתח בעולם</button> : null}
        <button className="is-raziel" type="button" onClick={onAskRaziel} disabled={!onAskRaziel}>{onAskRaziel ? "✦ שאל את רזיאל" : "✦ רזיאל · נעול"}</button>
      </div>}
      footer={<button className="sod29-surface-context-deepen" type="button" onClick={onOpenContext}>פתח לעומק <span aria-hidden="true">←</span></button>}
    >
      {sections.length ? <div className="sod29-surface-context-progress">
        <div className="sod29-context-inspector-kicker">{mapLabel}</div>
        <SurfaceProgressSpine2029
          items={sections}
          activeId={activeSectionId}
          interactive
          onSelect={sheet ? onNavigate : undefined}
          ariaLabel={mapLabel}
        />
      </div> : null}
      {restMode && activeSection ? <button className="sod29-surface-context-depth-pointer" type="button" onClick={() => { jumpToDepth(); if (sheet) onNavigate?.(activeSection); }}>
        <small>העומק בגוף {surface === "post" ? "הפוסט" : "הציר"}</small>
        <b>{activeSection.label}</b>
        <span aria-hidden="true">↓</span>
      </button> : null}
      {subject.type === "verse" && subject.text ? <blockquote className="sod29-surface-context-verse">{subject.text}</blockquote> : null}
      {restMode ? null : subject.expression ? <div className="sod29-surface-context-expression"><span>{subject.expression}</span>{subject.method ? <small>{subject.method}</small> : null}{subject.resultValue != null ? <b>{subject.resultValue}</b> : null}</div> : null}
      {fragment ? <LearnMark2029
        className="sod29-surface-context-learn"
        scope={LEARN_SCOPE.CONCEPT}
        label={fragment.label}
        compact={Number(conceptFamiliarity?.v) === Number(fragment.version)}
        onOpen={openLearn}
        onStillUnclear={askForLearnHelp}
        actions={hasNumber ? <button type="button" onClick={tryLearn}>{hasMethodContext ? "ראה את החישוב" : `פתח את ${number}`}</button> : null}
      >
        <p>{fragment.explain}</p>
        {hasMethodContext ? <p><strong>{subject.expression}</strong> מוצג כאן בשיטה <strong>{subject.method}</strong> עם תוצאה <strong>{subject.resultValue}</strong>. ההסבר רק מתאר את המוקד הפעיל; הוא אינו מחשב את הערך בעצמו.</p> : null}
      </LearnMark2029> : null}
      {focusedFinding && subject.reason ? <p className="sod29-surface-context-reason" data-sidecar-finding-reason="true">{subject.reason}</p> : null}
      {focusedFinding && subject.href ? <a className="sod29-surface-context-deeplink" href={subject.href} onClick={event => onFollowConnection?.(event, subject)}>פתח את החיבור <span aria-hidden="true">←</span></a> : null}
      {!findings.length && ["post", "topic"].includes(surface) && context?.dimensions?.surfaceFindingsState === "loading" ? <WaitingLine>טוען את החיבורים הציבוריים…</WaitingLine> : null}
      {!findings.length && ["post", "topic"].includes(surface) && context?.dimensions?.surfaceFindingsState === "unavailable" ? <p role="status">החיבורים הנוספים אינם זמינים כרגע. המקור והמסלול שלך נשמרים.</p> : null}
      {context?.dimensions?.surfaceFindingsState === "partial" ? <p role="status">חלק מהיעדים עדיין לא אומתו לקריאה ציבורית.</p> : null}
      {findings.length ? <div className="sod29-surface-context-findings" data-sidecar-state={focusedFinding ? "focus" : "rest"}>
        {focusedFinding ? <button type="button" className="sod29-surface-context-findings-back" onClick={restFromFinding}>← כל החיבורים</button> : <>
          <div className="sod29-context-inspector-kicker">חיבורים נוספים</div>
          <ul>{findings.map((finding) => <li key={finding.id}><button type="button" onClick={() => focusFinding(finding)}>
            <span>{finding.label}</span>{finding.value ? <b>{finding.value}</b> : null}
          </button></li>)}</ul>
        </>}
      </div> : null}
      {sheet && restMode ? <details className="sod29-event-tree-details"><summary>רצף האירועים</summary><Suspense fallback={null}><EventSequencePanel2029 context={context} surface={surface} sheet onNavigate={onNavigate} /></Suspense></details> : null}
      {!identityLoading && isAdmin ? <Suspense fallback={null}><ContextualVideoLayer2029 subject={subject} context={context} /></Suspense> : null}
      {surface === "post" && !identityLoading && isAdmin ? <Suspense fallback={null}><GoldenProjectorModeLayer2029 context={context} surface={surface} /></Suspense> : null}
      {signals.length ? <div className="sod29-surface-context-signals">{signals.map((signal) => <span key={signal}>{signal}</span>)}</div> : null}
      {subject.sourceLabel ? <small className="sod29-surface-context-source">מקור · {subject.sourceLabel}</small> : null}
    </ContextualInspector2029>
    {sheet ? null : useLocator ? <nav
      className="sod29-glass-locator"
      aria-label={`${mapLabel} · תחנה ${stationIndex + 1} מתוך ${stations.length}`}
      data-experience-capability="glass-rolling-locator"
      data-station-index={stationIndex}
      data-station-count={stations.length}
    >
      <button type="button" className="sod29-glass-locator-step is-prev" disabled={!prevStation} onClick={() => goStation(-1)} aria-label={prevStation ? `לתחנה הקודמת: ${prevStation.label}` : "זו התחנה הראשונה"}>
        <span aria-hidden="true"><StepArrow2029 to="previous" down /></span>
        <small aria-hidden="true">{prevStation?.label || ""}</small>
      </button>
      <button type="button" className="sod29-glass-locator-core" onClick={openSheet} aria-haspopup="dialog" aria-label={`פתח הקשר: ${stations[stationIndex].label}`}>
        <small>{stationIndex + 1}/{stations.length}</small>
        <b>{stations[stationIndex].label}</b>
      </button>
      <button type="button" className="sod29-glass-locator-step is-next" disabled={!nextStation} onClick={() => goStation(1)} aria-label={nextStation ? `לתחנה הבאה: ${nextStation.label}` : "זו התחנה האחרונה"}>
        <small aria-hidden="true">{nextStation?.label || ""}</small>
        <span aria-hidden="true"><StepArrow2029 to="next" down /></span>
      </button>
    </nav> : <button className="sod29-surface-context-mobile-cue" type="button" onClick={openSheet} aria-label="פתח הקשר">
      <span className="sod29-surface-context-mobile-cue-icon">✦</span>
      <span className="sod29-surface-context-mobile-cue-copy">
        <small>{sections.length ? mapLabel : "הקשר"}</small>
        <b>{title}</b>
      </span>
      <span className="sod29-surface-context-mobile-cue-value">{hasNumber ? number : "פתח"}</span>
    </button>}
  </>;
}


// The compass is a projection of the shared frame and the current research
// selection. Keep the existing inspector, reading spine and path owner.
import "./royalHere2029.css";
import { resolveContextActions } from "../../lib/research/contextualCapabilities.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";

export default function SurfaceContextRail2029({compass, ...props}) {
  if (!compass) return <ContextContents {...props}/>;
  return <RoyalHere key={compass.entry} {...compass} context={props.context} sheet={props.sheet}>
    <ContextContents {...props}/>
  </RoyalHere>;
}

import { researchPathHref } from "../../lib/research/researchPathRuntime.js";
const SavedStrip2029 = lazy(() => import("./SavedStrip2029.jsx"));
// The community tab loads when it is opened, with its reader and its composer (337, 25.12.2026).
const HereCommunity2029 = lazy(() => import("./HereCommunity2029.jsx"));
import { selectedTopicSourceReturn, resolveJourneySourceReturn } from "../../lib/research/journeySourceReturn.js";

function stationName(point) {
  if (point.href?.includes("royal-room=heichal")) return point.href.includes("lab=") ? "מעבדת הגימטריה בהיכל" : "שער ההיכל";
  if (/^\/(2029\/)?gematria(?:[?#/]|$)/.test(point.href)) return "מחשבון הגימטריה";
  if (/^\/world(?:[?#/]|$)/.test(point.href)) return "העולם";
  if (/^\/(2029\/)?number\//.test(point.href)) return "דף " + point.href.split(/[?#]/)[0].split("/").pop();
  return publicContextLabel(point.label || point.subject?.label) || "המקום הקודם";
}

function RoyalHere({context,children,sheet,review,view,entry,currentLabel,currentHref,returns,returnExact,go,
    target,close,onNumber,numberAvailable,openInspect,openWorkspace,journeyLocked,outline,rose,surface}) {
  const research = useResearch();
  const [tab, setTab] = useState(0);
  const [error,setError] = useState("");
  const request = React.useRef(0);
  useEffect(()=>()=>{request.current++;},[entry,tab,currentHref,research.researchPathSteps]);
  const views = research.viewReturn;
  const [hint,setHint] = useState(()=>views?.read("here","hint"));
  const dims = context?.dimensions || {};
  const live = currentHref.includes("royal-room=heichal") && research.viewReturn?.read("heichal",entry);
  const selection = live?.selection || context?.selection;
  const lab = live && live.point?.context?.dimensions;
  const hall = currentHref.includes("royal-room=heichal");
  const calculator = /^\/(2029\/)?gematria(?:[?#/]|$)/.test(currentHref);
  const label = hall ? (currentHref.includes("lab=") ? "מעבדת הגימטריה בהיכל" : "שער ההיכל")
    : calculator ? "מחשבון הגימטריה" : surface === "number" && context?.subject?.id
    ? "דף " + context.subject.id : publicContextLabel(currentLabel) || "העמוד הנוכחי";
  const from = returns?.previous;
  const carried = dims.numberFocusSource && from?.lens === "heichal" && views?.read("heichal",from.dimensions?.viewEntry)?.selection;
  const sameCut = carried && carried.locator && carried.locator===selection?.locator && carried.locator===from.selection?.locator
    && carried.expression===selection.expression && carried.method===selection.method
    && String(carried.resultValue)===String(context.subject?.id) && !selection.crossingPartner;
  const number = selection?.resultValue ?? (sameCut ? carried.resultValue : null);
  const hasValue = Number.isSafeInteger(number) && number >= 0;
  const expression = selection?.expression;
  const method = selection?.method;
  const source = lab ? [live.origin?.subject?.id ? "עוגן "+live.origin.subject.id : "",lab.word8,lab.entryMethod,
    Number.isSafeInteger(lab.entryValue) ? lab.entryValue.toLocaleString("he-IL") : "",
    lab.title8 ? "חתך "+lab.title8 : "",lab.ids8?.length ? lab.ids8.length+" תאים" : ""].filter(Boolean).join(" · ")
    : dims.numberFocusSource;
  const active = hasValue ? {type:"number",id:String(number),label:String(number),expression,method,resultValue:number,locator:selection.locator} : null;
  const previous = returns ? returns.previous : context?.returnTo;
  const root = returns?.source;
  const canJump = !review && !journeyLocked && research.researchActionsAvailable
    && context?.journey?.kind==="research_path" && dims.journey2029Active!==false;
  const steps = canJump ? research.researchPathSteps || [] : [];
  const [sections, setSections] = useState([]);
  useEffect(()=>{
    if (!view || outline) {setSections([]);return;}
    // The post outline and authenticated map remain with their owners.
    // Read only published headings of mounted, visible sections. No new readers.
    const main = document.querySelector("main");
    const local = (dims.surfaceSections || []).filter(s=>s?.id && s.label && s.id!=="rf-arrival");
    function bind() {
      let rows = local;
      if (hall) rows = [{id:"hall-gematria",label:"מעבדת הגימטריה"},{id:"hall-gates",label:"שערים בבנייה"}];
      else if (calculator) rows = [{id:"calculator-pro-input",label:"שדה החישוב"}];
      else if (surface==="home" || surface==="world") {
        const selector = surface==="home" ? "section[data-home-living][id][aria-label]" : "#world-orbit,#world-public-updates,#world-plane-story";
        rows=Array.from(main?.querySelectorAll(selector) || [],node=>({
          id:node.id,label:node.getAttribute("aria-label") || node.querySelector("h2,h3")?.textContent
        }));
      }
      const visible=rows.filter(s=>s.label && document.getElementById(s.targetId || s.id)?.getClientRects().length);
      setSections(last=>last.length===visible.length && last.every((r,i)=>r.id===visible[i].id && r.label===visible[i].label && r.targetId===visible[i].targetId) ? last : visible);
      return rows.length && visible.length===rows.length;
    }
    const ready=bind();
    if (!main || (ready && surface!=="home") || (!local.length && surface!=="home" && surface!=="world" && !calculator)) return;
    let raf;
    const observer = new MutationObserver(()=>{
      if (!raf) raf=requestAnimationFrame(()=>{raf=0;if(bind() && surface!=="home") observer.disconnect();});
    });
    observer.observe(main,{childList:true,subtree:true});
    const timeout=setTimeout(()=>observer.disconnect(),8000);
    return ()=>{observer.disconnect();clearTimeout(timeout);cancelAnimationFrame(raf);};
  },[dims.surfaceSections,tab,currentHref,surface,view,hall,calculator,Boolean(outline)]);
  const actions = resolveContextActions({surface,target:active});
  const toNumber = active && numberAvailable && actions.some(a=>a.id==="number")
    ? numberExpressionFocusHref(number, {expression,method,crossingPartner:selection.crossingPartner}) : null;
  const numberHere = !calculator && surface==="number" && String(context?.subject?.id)===String(number);
  const visit = item=>{
    const id=item.targetId || item.id;
    if (!document.getElementById(id)) return;
    if(sheet) close();
    requestAnimationFrame(()=>revealAndScrollTo(id,{block:"start",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
  };
  async function verified(point) {
    const token=++request.current;
    if (!selectedTopicSourceReturn(point)) return true;
    const result=await resolveJourneySourceReturn(point, async args=>{
      const {fetchTopicSourceContext}=await import("../../lib/research/entityHubProjection.js");
      return fetchTopicSourceContext(args);
    });
    if (token!==request.current) return false;
    if(!result.ok) setError("המקור אינו זמין כעת. הבחירה נשמרה.");
    return result.ok;
  }
  async function station(index) {
    const step=steps[index];
    if (!canJump || !researchPathHref(step?.href) || !await verified(step.context)) return;
    const result=research.openResearchPathStep?.(index);
    if (!result?.ok) {setError("התחנה אינה זמינה כעת. הבחירה נשמרה.");return;}
    go(result.href,{preserve:false,state:{sodResearchIntent:"continue"}});
  }
  function hideHint(value) {
    views?.remember("here","hint",value);
    setHint(value);
  }
  const suggest = review && sameCut && !hint?.off && !(hint?.until>Date.now()) && hint?.locator!==carried.locator;
  const advice = suggest && <aside className="rh-hint">
    <button data-action-id="here.hint" type="button" className="rh-link" onClick={()=>{hideHint({locator:carried.locator});setTab(2);}}>הדרך חזרה לחתך בהיכל</button>
    <div>{[["סגירה",{locator:carried.locator}],["עוד חצי שעה",{later:true}],["כיבוי בלשונית",{off:true}]].map(([title,value])=>
      <button data-action-id="here.dismiss" type="button" key={title} onClick={()=>hideHint(value.later ? {until:Date.now()+1800000} : value)}>{title}</button>)}</div>
  </aside>;
  const tabs=["הקשר","מחקר","המסע שלי",...(review ? [] : ["קהילה"])];
  const origin = source || (dims.cutLabel && dims.cutValue!=null ? dims.cutLabel+" · "+dims.cutValue : null);
  const identity = <div className="rh-identity">
    <div className="rh-heading"><span>{label}</span>{hasValue && !numberHere && <bdi>{number.toLocaleString("he-IL")}</bdi>}</div>
    {origin && <p className="rh-source">{origin}</p>}
    {expression && <div className="rh-expression"><bdi>{expression}</bdi>{selection.crossingPartner && <> ↔ <bdi>{selection.crossingPartner}</bdi></>}</div>}
    {method && <small>{method}{hasValue && <> · תוצאה <bdi>{number}</bdi></>}</small>}
  </div>;
  const back = (point,kind,title) => point?.href && <button data-action-id="here.return" type="button" className="rh-stop" data-here-return={kind} onClick={async()=>{if(await verified(point))returnExact(kind);}}>
    <span>{title}<strong>{stationName(point)}</strong></span><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5v5a5 5 0 0 0 5 5h11m-5-5 5 5-5 5"/></svg>
  </button>;
  return <div className={sheet ? "rf-here" : "rf-here sod29-surface-context-rail"} data-compass="royal">
    {!sheet && <div className="cap">{rose}כאן</div>}
    <div className="sideTabs" role="group" aria-label="כאן">{tabs.map((name,i)=>
      <button data-action-id="here.tab" key={name} type="button" className="r29-btn is-quiet" aria-pressed={tab===i} onClick={()=>setTab(i)}>{name}</button>)}</div>
    <section className="rh-body" aria-label={tabs[tab]}>
    {tab===3 ? <Suspense fallback={<WaitingLine>פותח את הקהילה…</WaitingLine>}><HereCommunity2029 surface={surface} context={context} href={currentHref}
      about={hasValue ? {expression,method,value:number} : null} ends={[...new Set([root,previous,...(returns?.stations || [])].filter(point=>point?.href).map(stationName))].slice(0,5)}/></Suspense>
    : tab===0 ? view ? <>
      {identity}
      {outline || (sections.length ? <SurfaceProgressSpine2029 items={sections} activeId={sections.some(s=>s.id===dims.activeSectionId) ? dims.activeSectionId : null}
        interactive onSelect={sheet ? close : undefined} ariaLabel="מפת העמוד"/> : null)}
      {!sections.length && !outline && !expression && <p>{publicContextLabel(context?.subject?.label) || "כאן מוצגת הבחירה הפעילה בעמוד."}</p>}
      {back(previous,"previous","חזרה לתחנה הקודמת")}
    </> : children : tab===1 ? <>
      {identity}
      {toNumber && !numberHere && <button data-action-id="here.page" type="button" className="rh-primary" onClick={()=>go(toNumber)}>פתיחת דף {number}</button>}
      {toNumber && <button data-action-id="here.number" type="button" className="rh-link" onClick={()=>onNumber(active)}>חלונית מספר · {number}</button>}
      {sections.filter(s=>surface!=="number" || /^rf-(parts|cross|thread)$/.test(s.id)).slice(0,6).map(s=><button data-action-id="here.section" type="button" key={s.id} className="rh-link" onClick={()=>visit(s)}>{s.label}</button>)}
      {advice}
      {!view && target && <button data-action-id="here.inspect" className="rh-link" type="button" onClick={()=>openInspect(target)}>פתח לעומק</button>}
      {view && !toNumber && (outline ? <><p>בחרו יחידה בפוסט כדי לחקור את המקור במקומו.</p>{outline}</>
        : !sections.length && <p>בחירת ביטוי או תוצאה בעמוד תציג כאן את המחקר הפעיל.</p>)}
      <Suspense fallback={null}><SavedStrip2029 currentHref={currentHref} onOpen={href=>go(href)} onAll={openWorkspace}/></Suspense>
    </> : <>
      <div className="rh-heading">כעת · {label}</div>
      {back(previous,"previous","חזרה לתחנה הקודמת")}
      {back(root,"source","חזרה למקור המחקר")}
      {returns?.stations?.length>0 && <><h3>תחנות בדרך הנוכחית</h3>
        {returns.stations.map(stop=><button data-action-id="here.station" className="rh-link" type="button" data-here-station key={stop.href}
          onClick={async()=>{if(await verified(stop))returnExact({station:stop.href});}}>מעבר אל {stationName(stop)}</button>)}</>}
      {!previous && !root && <p>זו התחנה הראשונה בהקשר הנוכחי.</p>}
      {steps.length>0 && <><h3>מעבר לתחנה במסע</h3>{steps.map((step,i)=>
        <button data-action-id="here.step" key={i} className="rh-link" type="button" disabled={!researchPathHref(step.href) || step.href===currentHref} onClick={()=>station(i)}>
           {i+1} · {publicContextLabel(step.selection?.expression || step.label_key) || "תחנה במסע"}</button>)}</>}

      {review ? <p className="rh-note">התחנות האחרונות זמינות זמנית בלשונית הזו. רענון הדף מנקה את הדרך. לא נוצר מסע שמור.</p>
        : <button data-action-id="here.workspace" className="rh-link" type="button" onClick={openWorkspace}>מרחב העבודה שלי</button>}
    </>}
    {error && <p role="status">{error}</p>}
    </section>
  </div>;
}
