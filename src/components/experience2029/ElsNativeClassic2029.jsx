import { clearElsDraft, readElsDraft, writeElsDraft } from "../../lib/research/elsLocalRecovery.js";
import { startElsTelemetry, captureElsUi } from "../../lib/research/elsTelemetryRuntime2029.js";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useMatrixDrag, useMatrixPinch } from "./useMatrixDrag.js";
import { keyboardOpen } from "../../lib/keyboardClearance2029.js";
import { foldOptionsFor } from "../../lib/elsSplitMatrix.js";
import { CELL_MAX, CELL_MIN, clampZoom, fitCellPx, fitWindow, freeCellPx, letterPx, ZOOM_MIN, ZOOM_MAX } from "../../lib/elsMatrixZoom.js";
import ElsSavedPoster2029 from "./ElsSavedPoster2029.jsx";
import { elsMatrixLoadKey, hasExactSavedMatrix, savedMatrixMatchesAxis, savedMatrixWorkspaceHref } from "../../lib/elsSavedMatrix.js";
import { use2029Palette } from "../../lib/palette2029.js";
import { parseElsHitKey, buildJourneyPromotion } from "../../lib/elsJourney.js";
import { buildElsRazielMatrixContext } from "../../lib/research/elsRazielMatrixContext.js";
import { selectElsMatrixReading } from "../../lib/research/elsMatrixReadingPresentation.js";
import { projectElsReadingFindings } from "../../lib/research/elsMatrixReadingProjection.js";
import { findingColorChoices, nextFindingColor, projectFindingColor } from "./elsFindingColors2029.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import ContextualInspector2029 from "./ContextualInspector2029.jsx";
import TzofenEmbed from "../TzofenEmbed.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { captureElsResearchReturn, normalizeElsReturnProjection } from "../../lib/research/elsResearchReturnSnapshot.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import ElsSavePanel2029 from "./ElsSavePanel2029.jsx";
import ElsOperationMeter2029 from "./ElsOperationMeter2029.jsx";
import { cipherMediaPreview } from "./elsCipherMedia2029.js";
import ElsMatrixShare2029 from "./ElsMatrixShare2029.jsx";
import ElsFindingOrder2029 from "./ElsFindingOrder2029.jsx";
import CipherMeaning2029 from "./CipherMeaning2029.jsx";
import { projectSavedCipherMeaning } from "../../lib/research/cipherPresentationReview.js";
import { useSystemToolDock2029 } from "./SystemToolDock2029.jsx";
import { projectElsAxisWords } from "./elsAxisWords2029.js";
import { elsOpeningIntersection, elsPresentationZoom, focusElsPresentationStep, projectElsDiscoveryScenes, projectElsFindingOrder, projectElsOpeningWords, projectElsFilm, projectElsMeeting, projectVerseWords, projectPresentation } from "./elsPresentation2029.js";
import { elsLexiconWindowKey } from "../../lib/research/elsLexiconResearch.js";
import {
  ELS_CIPHER_DISCOVERY_PLAN_CONTRACT,
  projectElsGuidedOccurrenceCoverage,
  projectElsGuidedSourceContext,
} from "../../lib/research/elsAutomaticResearchPlan.js";
import "./royal2029.css";
import "./elsNativeClassic2029.css";
// Private search wall (ZURIEL 21.11.2026): loaded on demand; admin-only, never public. Settles in the module.
const logSearch = (...args) => void import("../../lib/searchLog2029.js").then(m => m.logSearch2029(...args)).catch(() => {});

const ElsGuidedMatrixSnapshot2029 = React.lazy(() => import("./ElsGuidedMatrixSnapshot2029.jsx"));
const ElsLexiconResearch2029 = React.lazy(() => import("./ElsLexiconResearch2029.jsx"));
const ElsMatrixReadingCard2029 = React.lazy(() => import("./ElsMatrixReadingCard2029.jsx"));
const ElsAxisResearch2029 = React.lazy(() => import("./ElsAxisResearch2029.jsx"));
const ElsSplitMatrix2029 = React.lazy(() => import("./ElsSplitMatrix2029.jsx"));
const ElsFoldedMatrix2029 = React.lazy(() => import("./ElsFoldedMatrix2029.jsx"));
const ElsPairPlanner2029 = React.lazy(() => import("./ElsPairPlanner2029.jsx"));
const ElsOccurrencePlanner2029 = React.lazy(() => import("./ElsOccurrencePlanner2029.jsx"));

const clean = (value) => String(value ?? "").trim();
// Words on one matrix (ZURIEL 18.11.2026: 24, was 12). The engine enforces the same number (MAX_FINDING_WORDS).
const ELS_MAX_FINDING_WORDS = 24;
const canonicalHebrew = (value) => clean(value).replace(/[^א-ת]/g, "").replace(/[ךםןףץ]/g, letter => ({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" })[letter]);
const safeGuidedAxis = (value) => {
  const term = clean(value), length = canonicalHebrew(term).length;
  return length >= 2 && length <= 12 ? term : "";
};
const safeGuidedContextTerms = (rows) => {
  const terms = [], seen = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    const term = clean(row?.term), key = canonicalHebrew(term);
    if (key.length < 2 || key.length > 24 || seen.has(key)) continue;
    seen.add(key);terms.push(term);
    if (terms.length >= 6) break;
  }
  return terms;
};
const scopeLabel = (scope) => scope === "tanakh" ? "כל התנ״ך" : "תורה";
const directionLabel = (direction) => direction === "back" ? "אחורה" : direction === "fwd" ? "קדימה" : "—";
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function MatrixSnapshot({ reviewLayout, state, onLetterClick, selectedLetterIndex, selectedFinding, visible, classicGlyphs, verseHighlight, presentation, presentationPlan, readingView, onZoomChange, readingFindings = [], selectedReading, readingFocus, openingIntersection, axisWords = [], axisReadingWord, highlightedFinding, uniformAxis = false, entry, research = false, layoutMode = false, mobileZoom = true }) {
  const palette = use2029Palette("research_lab");
  const matrix = state?.matrix;
  const manualSelection = useMemo(() => new Set(state?.ui?.selCells || []), [state?.ui?.selCells]);
  const geometry = state?.geometry;
  const scrollRef = useRef(null);
  const { dragRef, ...dragHandlers } = useMatrixDrag(scrollRef);
  const { currentZoom, pinchCommitRef, pinchSettledZoom } = useMatrixPinch({scrollRef, dragRef, state, visible, onZoomChange});
  const [boxWidth, setBoxWidth] = useState(0);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const measure = () => setBoxWidth(Math.round(el.clientWidth));
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, Boolean(matrix?.rows?.length)]);
  // "Fit to screen" sizes the cells so the box around everything marked fills the screen width and centres on it, like the classic matrix.
  // Every cell of the research window stays rendered (nothing is hidden, so AI-scan marks and the reading layout are never lost): the rest is a pan away.
  const viewportWidth = typeof window === "undefined" ? 800 : window.innerWidth || 800;
  const mobileClassic = mobileZoom && !research && viewportWidth <= 620;
  const centerAfterZoom = research || mobileClassic;
  const fitBox = useMemo(() => {
    if (!research || !matrix?.rows?.length || !geometry || !state?.ui?.fit || state?.ui?.selMode || readingView) return null;
    const marks = [...(matrix.marks || []).map(mark => ({ i: Number(mark.i), main: mark.type === "main" })), ...(matrix.sourceMarks || []).map(mark => ({ i: Number(mark.i) }))];
    return fitWindow({ S: matrix.S ?? geometry.S, r0: matrix.r0 ?? geometry.r0, r1: matrix.r1 ?? geometry.r1, c0: matrix.c0 ?? geometry.c0, cw: matrix.cw ?? geometry.cw, mainCol: geometry.mainCol },
      marks, viewportWidth, { hideMain: Boolean(state?.ui?.hideMain) });
  }, [research, matrix, geometry, state?.ui?.fit, state?.ui?.selMode, state?.ui?.hideMain, readingView, viewportWidth]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!visible || !el || !selectedReading?.visiblePositions.length) return;
    const cells = selectedReading.visiblePositions.map(i => el.querySelector(`[data-els-index="${i}"]`)).filter(Boolean);
    if (!cells.length) return;
    const rects = cells.map(cell => cell.getBoundingClientRect()), viewport = el.getBoundingClientRect();
    el.scrollLeft += (Math.min(...rects.map(r => r.left)) + Math.max(...rects.map(r => r.right))) / 2 - viewport.left - el.clientWidth / 2;
    el.scrollTop += (Math.min(...rects.map(r => r.top)) + Math.max(...rects.map(r => r.bottom))) / 2 - viewport.top - el.clientHeight / 2;
  }, [visible, selectedReading?.key, readingFocus]);

  // Entering or leaving fullscreen resizes the matrix box, and in "fit" the cells with it. The view is centred on the axis again once the new
  // size has settled; before, the axis slid out of view and the screen showed another part of the window. Other width changes (a pinned
  // panel) keep manual panning, as before.
  const layoutSettle = useRef({ mode: layoutMode, until: 0, width: null });
  if (layoutSettle.current.mode !== layoutMode) layoutSettle.current = { mode: layoutMode, until: Date.now() + 800, width: layoutSettle.current.width };
  if (Date.now() < layoutSettle.current.until) layoutSettle.current.width = boxWidth;
  useEffect(() => {
    const el = scrollRef.current;
    if (centerAfterZoom && pinchSettledZoom.current === currentZoom) {
      pinchSettledZoom.current = null;
      return;
    }
    if (visible && el && state?.status === "ready") {
      el.scrollLeft = el.scrollWidth - el.clientWidth;
      el.scrollTop = 0;
      return;
    }
    const axis = state?.axis;
    if (!visible || !el?.clientWidth || !el?.clientHeight || !axis?.hitId || pinchCommitRef.current) return;
    if (Number.isInteger(openingIntersection) && focusElsPresentationStep(el, { indices: [openingIntersection] })) return;
    const first = el.querySelector(`[data-els-index="${Number(axis.start)}"]`);
    const step = axis.direction === "back" ? -Number(axis.skip) : Number(axis.skip);
    const last = el.querySelector(`[data-els-index="${Number(axis.start) + step * (Number(axis.length) - 1)}"]`);
    if (!first || !last) return;
    const viewport = el.getBoundingClientRect();
    const a = first.getBoundingClientRect();
    const b = last.getBoundingClientRect();
    const left = Math.min(a.left, b.left);
    const right = Math.max(a.right, b.right);
    const top = Math.min(a.top, b.top);
    const bottom = Math.max(a.bottom, b.bottom);
    el.scrollLeft += (left + right) / 2 - viewport.left - el.clientWidth / 2;
    // Keep the whole axis in view when it fits; show the start and reading direction of long axes.
    el.scrollTop += bottom - top <= el.clientHeight - 24
      ? (top + bottom) / 2 - viewport.top - el.clientHeight / 2
      : axis.direction === "back"
        ? a.bottom - viewport.top - el.clientHeight + 24
        : a.top - viewport.top - 24;
    // Presentation only: marking, inspection and panel changes preserve manual panning.
  }, [visible, openingIntersection, readingView, state?.status, state?.scope, state?.term, state?.axis?.hitId, state?.axis?.length, geometry?.r0, geometry?.r1, geometry?.c0, geometry?.cw, centerAfterZoom ? state?.ui?.zoom : null, centerAfterZoom ? state?.ui?.fit : null, layoutMode, layoutSettle.current.width, reviewLayout ? boxWidth : null]);   // panning is preserved when findings are added: only zoom / fit re-centre

  const markMap = useMemo(() => {
    const map = new Map();
    for (const mark of matrix?.marks || []) map.set(Number(mark.i), mark.type === "finding" ? { ...mark, color: projectFindingColor(mark.color, palette) } : mark);
    return map;
  }, [matrix?.marks, palette]);
  const readingMarks = useMemo(() => {
    const map = new Map();
    // Selected occurrence wins only within this display overlay, never over the main axis.
    for (const finding of [...readingFindings.filter(f => f.key !== selectedReading?.key), ...(selectedReading ? [selectedReading] : [])]) {
      for (const i of finding.visiblePositions) map.set(i, { i, type: "finding", color: finding.color, readingKey: finding.key, start: i === finding.positions[0] });
    }
    return map;
  }, [readingFindings, selectedReading]);
  const axisWordCells = useMemo(() => {
    const cells = new Map();
    let offset = 0;
    axisWords.forEach((word, n) => word.indices.forEach((index, i) => {
      cells.set(index, { offset: offset++, boundary: n > 0 && i === 0, tone: word.tone, active: word === axisReadingWord });
    }));
    return cells;
  }, [axisWords, axisReadingWord]);
  const highlightedCells = useMemo(() => new Set(highlightedFinding?.indices), [highlightedFinding]);
  const readingSelection = useMemo(() => new Set(selectedReading?.visiblePositions || []), [selectedReading]);
  const sourceMap = useMemo(() => new Map((matrix?.sourceMarks || []).map((mark) => [Number(mark.i), {
    ...mark, type: "source", color: projectFindingColor(mark.color, palette),
  }])), [matrix?.sourceMarks, palette]);

  const activeFinding = useMemo(() => {
    if (!selectedFinding) return { indices: new Set((matrix?.marks || []).filter((mark) => mark.type === "main").map((mark) => Number(mark.i))), color: palette.matrix.axis };
    if (selectedFinding.scope !== state?.scope || selectedFinding.axisHitId !== state?.axis?.hitId) return null;
    const finding = state?.findings?.find((item) => item.t === selectedFinding.term);
    const hit = [...(finding?.hits || []), ...(finding?.sourceHits || [])].find((item) => item.hitId === selectedFinding.hitId && item.shown && item.withinRadius !== false && (item.verified || item.kind === "source-sequence"));
    const anchor = hit && parseElsHitKey(hit.hitId);
    if (!anchor || !Number.isInteger(anchor.start) || !Number.isInteger(anchor.skip) || anchor.skip < 1) return null;
    // Project only the selected engine-owned occurrence. No search or recoloring request.
    return { indices: new Set(Array.from(finding.t, (_, offset) => anchor.start + anchor.dir * anchor.skip * offset)), color: projectFindingColor(finding.color, palette) };
  }, [selectedFinding, state?.scope, state?.axis?.hitId, state?.findings, matrix?.marks, palette]);

  const heatMap = useMemo(() => new Map((matrix?.heat?.cells || [])
    .map((cell) => [Number(cell.i), clamp(Number(cell.strength) || 0, 0, 1)])), [matrix?.heat]);
  const niqqudMap = useMemo(() => new Map((matrix?.niqqud?.cells || [])
    .map((cell) => [Number(cell.i), String(cell.marks || "")])), [matrix?.niqqud]);

  const markSummary = useMemo(() => {
    let axis = 0;
    let findings = 0;
    for (const mark of matrix?.marks || []) {
      if (mark?.type === "main") axis += 1;
      else if (mark?.type === "finding") findings += 1;
    }
    return { axis, findings };
  }, [matrix?.marks]);

  if (!matrix?.rows?.length || !geometry) {
    const candidate = state?.status === "candidate";
    const empty = state?.status === "empty";
    const title = candidate
      ? "נמצא מועמד שעדיין לא אומת"
      : empty
        ? "אין כרגע מופע מאומת להצגה"
        : "חפשו מילה קצרה כדי לפתוח את המטריצה";
    const body = candidate
      ? "המטריצה תיפתח רק אחרי שהמופע יקבל MATCH מהמנוע הקנוני."
      : empty
        ? "זה אינו קובע שהמונח לא קיים. למצב הזה אין סמכות שלילית; אפשר לשנות את החיפוש או לפתוח את הכלים הקלאסיים."
        : "החיפוש רץ באותו מנוע ELS קנוני. כאן מוצגת רק הקרנה חדשה של אותה תוצאה.";
    return <div className="els29-native-empty" data-els-native-state={state?.status || "idle"}>
      <div className="els29-native-empty-orb">✦</div>
      <strong>{title}</strong>
      <span>{body}</span>
    </div>;
  }

  const summaryId = "els29-native-matrix-summary";
  const meetingPhase = presentation?.mode === "meeting" ? presentationPlan.steps[presentation.index]?.phase || "waiting" : null;
  const discoveryShared = presentation?.mode === "discovery" ? presentationPlan.steps[presentation.index]?.shared : undefined;
  const zoom = currentZoom;
  const fit = Boolean(state?.ui?.fit) && !state?.ui?.selMode;
  // Research mode only: the same cell rules as the classic engine (fit fills the width, free uses the base size, the zoom multiplies both
  // and the letter follows the cell). Every other surface keeps its original cell size.
  const minCell = state?.ui?.selMode ? 44 : undefined;
  const shownCols = matrix.cw || geometry.cw || 1;
  const mobileFitBase = mobileClassic && fit && !readingView
    ? fitCellPx(shownCols, (boxWidth || viewportWidth) - 20, 1, viewportWidth, { min: 16 }) : null;
  const cellPx = research
    ? (fitBox ? fitCellPx(fitBox.cw, boxWidth - 24, zoom, viewportWidth, { min: minCell }) : freeCellPx(shownCols, zoom, { min: minCell }))
    : mobileFitBase ? clamp(Math.round(mobileFitBase * zoom), CELL_MIN, CELL_MAX)
      : clamp(Math.round(26 * zoom), state?.ui?.selMode ? 44 : 16, 54);
  const rowFrom = 0, rowTo = matrix.rows.length - 1, colFrom = 0;

  return <div
    ref={scrollRef}
    className="els29-native-matrix-scroll"
    data-matrix-entry={entry}
    data-meeting-phase={meetingPhase || undefined}
    role="region"
    tabIndex={0}
    aria-label={state?.status === "ready" ? "טקסט התורה מבראשית, ללא צופן נבחר" : `מטריצת ELS עבור ${state.termRaw || state.term || "המונח הפעיל"}`}
    aria-describedby={summaryId}
    {...dragHandlers}
    onKeyDown={(event) => {
      const horizontal = entry ? -100 : 100;
      const moves = { ArrowLeft: [-horizontal, 0], ArrowRight: [horizontal, 0], ArrowUp: [0, -100], ArrowDown: [0, 100] };
      const move = moves[event.key];
      if (!move || event.target !== event.currentTarget) return;
      event.preventDefault();
      event.currentTarget.scrollBy({ left: move[0], top: move[1] });
    }}
  >
    <span id={summaryId} className="els29-native-sr-only">
      {state?.status === "ready" ? "תחילת ספר בראשית ברצף אותיות, ללא צופן או ממצא נבחר." : `${state.termRaw || state.term || "מונח פעיל"} · דילוג ${state?.axis?.skip ?? "לא ידוע"} · כיוון ${directionLabel(state?.axis?.direction)} · ${markSummary.axis} אותיות ציר מסומנות · ${markSummary.findings} אותיות ממצאים מסומנות · ${readingMarks.size} אותיות מתוצאות סריקת AI. אפשר להשתמש בכפתור מקור הממצא כדי לקרוא את הפסוקים במקלדת.`}
    </span>
    {readingView ? <p className="els29-native-reading-note" dir="rtl">
      רצף המקור בשורות רחבות · {state?.axis?.direction === "back" ? "קוראים את הסימון משמאל לימין, מלמטה למעלה" : "קוראים את הסימון מימין לשמאל, מלמעלה למטה"}
    </p> : null}
    <div
      className={`els29-native-matrix${research ? " is-research" : ""}${mobileClassic ? " is-mobile-zoom" : ""}${fit ? " is-fit" : ""}${readingView ? " is-reading" : ""}${classicGlyphs ? " is-classic-glyphs" : ""}${state?.ui?.niqqud ? " is-niqqud" : ""}`}
      aria-hidden={state?.ui?.selMode || research ? undefined : true}
      style={{ "--els29-cols": shownCols, "--els29-cell": `${cellPx}px`, ...(research ? { "--els29-font": `${letterPx(cellPx)}px` } : {}) }}
    >
      {matrix.rows.slice(rowFrom, rowTo + 1).map((row, shownRow) => {
        const rowOffset = rowFrom + shownRow;
        const chars = Array.from(row).slice(colFrom, colFrom + shownCols);
        return <div className="els29-native-matrix-row" key={`r-${rowOffset}`}>
          {chars.map((letter, shownCol) => {
            const colOffset = colFrom + shownCol;
            const absoluteRow = Number(matrix.r0 ?? geometry.r0 ?? 0) + rowOffset;
            const absoluteCol = Number(matrix.c0 ?? geometry.c0 ?? 0) + colOffset;
            const index = absoluteRow * Number(matrix.S ?? geometry.S ?? 0) + absoluteCol;
            const revealAt = presentationPlan.earliest.get(index);
            const concealed = presentation && (presentationPlan.omitted?.has(index) || revealAt != null && revealAt > presentation.index
              || meetingPhase && meetingPhase !== "overview" && revealAt == null);
            const sourceMark = concealed ? null : sourceMap.get(index);
            const readingMark = !presentation ? readingMarks.get(index) : null;
            const mark = concealed ? null : markMap.get(index) || readingMark || sourceMark;
            const verseParity = verseHighlight?.parity.get(index);
            const active = !!mark && activeFinding?.indices.has(index);
            const axisWordCell = mark?.type === "main" ? axisWordCells.get(index) : null;
            const heat = mark ? 0 : heatMap.get(index) || 0;
            const manualButton = state?.ui?.selMode && onLetterClick && letter !== " ";
            const axisButton = research && mark?.type === "main" && mark.start && onLetterClick && !presentation;
            const classes = [
              "els29-native-cell",
              verseParity != null ? "is-verse-word" : "",
              mark?.type === "main" ? "is-axis" : "",
              mark?.type === "finding" ? "is-finding" : "",
              sourceMark ? "is-source-text" : "",
              meetingPhase === "meeting" && index === presentationPlan.crossing ? "is-meeting-cell" : "",
              mark?.start ? "is-start" : "",
              active ? "is-active-finding" : "",
              readingMark ? "is-ai-reading" : "",
              readingMark && readingSelection.has(index) ? "is-ai-reading-selected" : "",
              selectedLetterIndex === index ? "is-selected" : "",
              manualSelection.has(index) ? "is-manually-marked" : "",
              heat > 0 ? "is-heat" : "",
            ].filter(Boolean).join(" ");
            return <span
              key={index}
              className={classes}
              data-els-index={index}
              data-reading-finding={readingMark?.readingKey}
              data-discovery-shared={index === discoveryShared ? "true" : undefined}
              data-verse-word={verseParity}
              data-axis-break={axisWordCell?.boundary ? state.axis.direction : undefined}
              data-axis-current={axisWordCell?.active || undefined}
              data-finding-current={mark && highlightedCells.has(index) || undefined}
              data-present-concealed={concealed ? "true" : undefined}
              title={state?.ui?.selMode ? "סימון חופשי — לחצו שוב להסרה" : sourceMark ? `רצף מקור: ${sourceMark.term} · הצג פסוק` : "הצג מקור ופעולות הציר"}
              aria-hidden={manualButton || axisButton ? undefined : true}
              role={manualButton || axisButton ? "button" : undefined}
              tabIndex={manualButton || axisButton ? 0 : undefined}
              aria-label={manualButton ? `אות ${letter} במיקום מקור ${index} (ספירה מאפס)` : axisButton ? "פתח פעולות לציר" : undefined}
              aria-pressed={state?.ui?.selMode && letter !== " " ? manualSelection.has(index) : undefined}
              onKeyDown={(event) => {
                if ((manualButton || axisButton) && ["Enter", " "].includes(event.key)) {
                  event.preventDefault();onLetterClick?.({ index, letter, mark });
                }
              }}
              onClick={() => {
                if (letter === " " || dragRef.current.moved || Date.now() < (dragRef.current.suppressClickUntil || 0)) return;
                onLetterClick?.({ index, letter, mark });
              }}
              style={{
                ...(axisWordCell ? { "--els29-word-color": uniformAxis ? "var(--els29-axis)" : axisWordCell.tone, "--els29-axis-delay": `${150 + 280 * axisWordCell.offset / Math.max(1, state.axis.length - 1)}ms` } : {}),
                ...(readingMark ? { "--els29-reading-color": readingMark.color } : {}),
                ...(verseParity != null ? { "--els29-verse-color": palette.matrix.findings[verseParity === 0 ? 1 : 4].color } : {}),
                ...(["finding", "source"].includes(mark?.type) && mark?.color ? { "--els29-mark": mark.color } : {}),
                ...(active ? { "--els29-active-mark": activeFinding.color, "--els29-mark": activeFinding.color } : {}),
                ...(heat > 0 ? { "--els29-heat": `${Math.round(heat * 72)}%` } : {}),
              }}
            >{letter === " " ? "\u00a0" : letter + (niqqudMap.get(index) || "")}</span>;
          })}
        </div>;
      })}
    </div>
  </div>;
}

function MatrixZoomControls({ state, onControl, active }) {
  const zoom = clampZoom(state?.ui?.zoom ?? 1);
  return <div className="els29-native-view-controls" dir="ltr" role="group" aria-label="זום במטריצה">
    <button type="button" className="r29-btn is-icon is-gold" disabled={!active || zoom <= ZOOM_MIN} onClick={() => onControl("zoom-out")} aria-label="הקטן מטריצה">−</button>
    <span aria-live="polite">{Math.round(zoom * 100)}%</span>
    <button type="button" className="r29-btn is-icon is-gold" disabled={!active || zoom >= ZOOM_MAX} onClick={() => onControl("zoom-in")} aria-label="הגדל מטריצה">+</button>
  </div>;
}

function MatrixControls({ state, onControl, busy, separateViewControls }) {
  const active = !busy && state?.status === "ok" && state?.verification?.state === "MATCH";
  const cross = Boolean(state?.search?.results?.items?.length);
  const count = Number(cross ? state.search.zones : state?.search?.occurrences?.total ?? state?.occurrence?.count) || 0;
  const index = Number(cross ? state.search.zoneIndex : state?.search?.occurrences ? state.search.occurrences.selectedOrdinal - 1 : state?.occurrence?.index) || 0;
  const current = count ? index + 1 : 0;
  const move = (delta) => cross
    ? onControl("meeting-select", { setId: state.search.results.id, index: (index + delta + count) % count })
    : onControl(delta < 0 ? "occurrence-prev" : "occurrence-next");
  const fit = Boolean(state?.ui?.fit);

  return <div className="els29-native-controls r29" role="group" aria-label="שליטה במטריצת ELS">
    <div className="els29-native-occ-controls" role="group" aria-label={cross ? "מעבר בין מפגשים" : "מעבר בין מופעים"}>
      <button type="button" className="r29-btn is-icon is-quiet" disabled={!active || count < 2} onClick={() => move(-1)} aria-label={cross ? "מפגש קודם" : "מופע קודם"}><bdi dir="ltr" aria-hidden="true">›</bdi></button>
      <span>{count ? <>{cross ? "מפגש " : ""}<bdi>{current}/{count}</bdi></> : "—"}</span>
      <button type="button" className="r29-btn is-icon is-quiet" disabled={!active || count < 2} onClick={() => move(1)} aria-label={cross ? "מפגש הבא" : "מופע הבא"}><bdi dir="ltr" aria-hidden="true">‹</bdi></button>
    </div>
    {!separateViewControls ? <><MatrixZoomControls state={state} onControl={onControl} active={active} />
    <div className="els29-native-view-options">
      <button type="button" className="r29-btn is-gold" disabled={!active} aria-pressed={fit} onClick={() => onControl("fit-toggle")}>
        <NavigationIcon2029 name={fit ? "expand" : "front"} size={16} />{fit ? "גודל חופשי" : "התאם למסך"}
      </button>
      <button type="button" className={`r29-btn ${state?.ui?.hideMain ? "is-gold" : "is-primary"}`} disabled={!active} aria-pressed={!state?.ui?.hideMain} onClick={() => onControl("axis-visibility")}>
        <NavigationIcon2029 name="research" size={16} />סימון הציר
      </button>
    </div></> : null}
  </div>;
}

// Research mode only. Exact divisors of the axis skip put whole rows between consecutive axis letters.
// The engine keeps the letters, coordinates and verification for every layout.
const ROW_GAP_LABELS = ["רגיל", "רווח של שורה אחת", "רווח של שתי שורות", "רווח של שלוש שורות", "רווח של ארבע שורות"];

function MatrixSideRail({ active, fold, onFold, fullscreen, onFullscreen, showFullscreen = true }) {
  return <div className="els29-native-side-rail r29" role="group" aria-label={showFullscreen ? "מסך מלא ופריסת שורות" : "פריסת שורות"}>
    {showFullscreen ? <><button type="button" className={`els29-fs-toggle r29-btn is-icon ${fullscreen ? "is-primary" : "is-gold"}`} disabled={!active && !fullscreen} aria-pressed={fullscreen} onClick={onFullscreen} aria-label={fullscreen ? "יציאה ממסך מלא" : "מסך מלא"} title={fullscreen ? "יציאה ממסך מלא" : "מטריצה במסך מלא"}>
      <NavigationIcon2029 name={fullscreen ? "back" : "expand"} size={18} />
    </button>
    <hr aria-hidden="true" /></> : null}
    <small>שורות רווח</small>
    <select className="els29-rail-select" aria-label="ריווח שורות" value={fold.option?.between ?? 0} disabled={!active}
      onChange={event => {
        const option = fold.options.find(item => item.between === Number(event.target.value));
        if (option && fold.option !== option) onFold(option.base ? null : option.width);
      }}>
      {ROW_GAP_LABELS.map((label, gap) => <option key={gap} value={gap} disabled={!fold.options.some(item => item.between === gap)}>
        {gap ? label : "ריווח רגיל"}
      </option>)}
    </select>
    {ROW_GAP_LABELS.map((label, gap) => {
      const option = fold.options.find(item => item.between === gap);
      return <button key={label} type="button" className={`els29-rail-width r29-btn is-icon ${fold.option?.between === gap ? "is-primary" : "is-gold"}`} aria-label={label}
        aria-pressed={fold.option?.between === gap} disabled={!active || !option}
        title={option ? label : `${label} לא זמין לציר הזה`}
        onClick={() => { if (fold.option !== option) onFold(option.base ? null : option.width); }}>{gap || label}</button>;
    })}
  </div>;
}

function LineExplorer({ result, findings, onAddFinding, addingFinding }) {
  const [selectedTerm, setSelectedTerm] = useState(null);
  const stripRef = useRef(null);
  const cells = result.cells || [];
  const words = result.scan?.words || [];
  const selected = words.find((word) => word.term === selectedTerm);
  const highlighted = useMemo(() => {
    const offsets = new Set();
    for (const match of selected?.matches || []) {
      for (let index = match.at; index < match.at + match.length; index++) offsets.add(index);
    }
    return offsets;
  }, [selected]);

  useEffect(() => {
    const strip = stripRef.current;
    const target = strip?.querySelector(selected ? ".is-word" : ".is-main");
    if (!strip || !target) return;
    const viewport = strip.getBoundingClientRect();
    const cell = target.getBoundingClientRect();
    // Move only this strip. scrollIntoView can also pan the matrix or the document.
    strip.scrollLeft += cell.left + cell.width / 2 - viewport.left - strip.clientWidth / 2;
  }, [result.hitId, selected]);

  return <div className="els29-native-source-list" data-experience-capability="els-line-inspection">
    <strong>לאורך הציר · {result.word}</strong>
    <small>{result.target?.kind === "source-sequence" ? "רצף המקור" : `דילוג ${result.skip}`} · {directionLabel(result.direction)} · עד 80 אותיות לפני ואחרי</small>
    <div ref={stripRef} className="els29-native-line-scroll" tabIndex={0} role="region" aria-label={`רצף הציר של ${result.word}`}>
      <div className="els29-native-line-cells" dir="rtl">
        {cells.map((cell, offset) => <span key={cell.i}
          className={`${cell.main ? "is-main" : ""}${highlighted.has(offset) ? " is-word" : ""}`}
        >{cell.letter}</span>)}
      </div>
    </div>
    <small>המילה שבחרתם מודגשת. גללו לצדדים כדי לקרוא את המשך הרצף.</small>
    <div className="els29-native-hit-actions">
      {selected ? <button type="button" onClick={() => setSelectedTerm(null)}>חזור למילת הציר</button> : null}
    </div>
    {result.scan ? <>
      <small>מילים מהמאגר הקיים בשני כיווני הקריאה · מועמדות לבדיקה</small>
      <div className="els29-native-line-words" aria-label="מילים מזוהות לאורך הציר">
        {words.map((word) => {
          const added = findings.some((finding) => finding.t === word.term);
          return <div key={word.term} className="els29-native-line-word">
            <button type="button" aria-pressed={selectedTerm === word.term} onClick={() => setSelectedTerm(word.term)}
              aria-label={`סמן את ${word.label} ברצף`}>
              <b>{word.label}</b><small>{word.matches.length} ברצף{word.matches.some(match => match.direction === -1) ? " · גם בקריאה הפוכה" : ""}</small>
            </button>
            <button type="button" disabled={addingFinding || added || findings.length >= ELS_MAX_FINDING_WORDS} onClick={() => onAddFinding(word.term)}
              aria-label={`הוסף את ${word.label} לממצאים`}>{added ? "נוסף" : "הוסף"}</button>
          </div>;
        })}
      </div>
      {!words.length ? <p className="els29-native-muted">לא זוהו מילים נוספות מהמאגר ברצף הזה. אפשר להמשיך לקרוא את האותיות או לבדוק מופע אחר.</p> : null}
      {result.scan.truncated ? <small>הרשימה חלקית: הוצגה תקרת המילים או המופעים של הסריקה.</small> : null}
      <small>הסימון מציג התאמה ברצף. הוספה לממצאים מפעילה את הבדיקה הרגילה לפני הצגה במטריצה.</small>
    </> : null}
  </div>;
}

function SourceLens({ lensResult, findings, onAddLineFinding, addingFinding, onHighlightVerse, verseHighlight, onSelectOccurrence, onOpenOccurrence }) {
  if (!lensResult) return <p className="els29-native-muted">לחצו על אות במטריצה כדי לראות את המקור שלה, או השתמשו ב״מקור הממצא״ לקריאה נגישה של פסוקי הציר.</p>;
  if (lensResult.ok === false) return <p className="els29-native-muted">המקור לא זמין לתא הזה במצב הנוכחי.</p>;

  if (lensResult.lens === "letter-context") {
    return <div className="els29-native-source-card">
      <div className="els29-native-source-letter">{lensResult.letter || "א"}</div>
      <div>
        <strong>{lensResult?.location?.ref || lensResult?.verse?.ref || "מקור"}</strong>
        <p>{lensResult?.verse?.text || "טקסט הפסוק נטען מהמנוע הקנוני."}</p>
        <button type="button" aria-pressed={verseHighlight?.from === lensResult?.verse?.from} onClick={() => onHighlightVerse(lensResult.verse)}>הדגש פסוק</button>
        {lensResult.occurrences?.length ? <div className="els29-letter-occurrences" aria-label="צירים שעוברים באות">
          <p>צירים מאומתים שעוברים באות הזאת</p>
          {lensResult.occurrences.map(item => <div key={`${item.term}:${item.hitId}`}>
            <strong>{item.term}{item.primary ? " · הציר הראשי" : ""}</strong>
            <button type="button" disabled={addingFinding} onClick={() => onSelectOccurrence(item)}>בחר כציר לסריקה</button>
            {!item.primary && onOpenOccurrence ? <button type="button" disabled={addingFinding} onClick={() => onOpenOccurrence(item)}>פתח מטריצה של המופע</button> : null}
          </div>)}
        </div> : null}
      </div>
    </div>;
  }

  if (lensResult.lens === "line-context") {
    return <LineExplorer key={lensResult.hitId} result={lensResult} findings={findings}
      onAddFinding={onAddLineFinding} addingFinding={addingFinding} />;
  }
  if (lensResult.lens === "verse-context") {
    const verses = Array.isArray(lensResult.verses) ? lensResult.verses : [];
    return <div className="els29-native-source-list">
      <strong>{lensResult?.span?.fromRef === lensResult?.span?.toRef
        ? lensResult?.span?.fromRef
        : `${lensResult?.span?.fromRef || ""} → ${lensResult?.span?.toRef || ""}`}</strong>
      {verses.map((verse) => <div key={verse.verseIndex}><p><b>{verse.ref}</b> · {verse.text}</p><button type="button" aria-label={`הדגש פסוק ${verse.ref}`} aria-pressed={verseHighlight?.from === verse.from} onClick={() => onHighlightVerse(verse)}>הדגש פסוק</button></div>)}
      {lensResult.truncated ? <small>מוצג חלק מטווח הפסוקים הארוך.</small> : null}
    </div>;
  }
  return null;
}

function SearchProgress({ operation, onCancel }) {
  const [now, setNow] = useState(Date.now());
  const pending = ["searching", "verifying"].includes(operation?.status);
  useEffect(() => {
    if (!pending) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [pending, operation?.requestId]);
  if (!pending) return null;
  const elapsed = Math.max(operation.elapsedMs || 0, now - (operation.startedAt || now), 0) / 1000;
  const progress = operation.progress;
  const remaining = progress?.completed >= 8 && progress.completed < progress.total && progress.phaseElapsedMs >= 500
    ? Math.ceil(progress.phaseElapsedMs / progress.completed * (progress.total - progress.completed) / 1000) : null;
  return <div className="els29-native-progress" aria-label={operation.kind === "findings" ? "התקדמות חיפוש משני" : "התקדמות החיפוש"}>
    <div role="status"><strong>{operation.status === "verifying" ? "בודק את המופעים שנמצאו…" : progress?.phase === "cross" ? "סורק מפגשים סביב הצירים…" : "מחפש…"}</strong>
      <small>עברו {elapsed.toFixed(1)} שניות · {remaining === null ? "זמן הסיום עדיין לא ידוע" : `הערכה: עוד כ־${remaining} שניות לסריקת הצירים`}</small>
      {progress?.total > 0 ? <><progress max={progress.total} value={progress.completed} aria-label="מיקומי ציר שנבדקו" /><small>נבדקו {progress.completed} מתוך {progress.total} מיקומי ציר בסריקה הזאת</small></> : null}
      {Number.isInteger(operation.found) ? <small data-els-found-so-far={operation.found}>{elsFoundSoFar(operation)}</small> : null}
    </div>
    <button type="button" onClick={onCancel} disabled={operation.stopping === true}>{operation.kind === "findings" ? "בטל חיפוש משני"
      : operation.stopping ? "עוצר…" : operation.found > 0 ? "עצור והצג את מה שנמצא" : "בטל חיפוש"}</button>
  </div>;
}

// The count the engine reports while it works: verified occurrences of a regular search, meetings of a crossed one.
const elsFoundSoFar = operation => `נמצאו עד כה: ${operation.found} ${["cross", "cross-three", "cross-continue", "cross-three-continue"].includes(operation.searchKind) ? "מפגשים" : "מופעים מאומתים"}`;

const guidedFailureLabel = category => ({
  vocabulary: "אוצר המילים המצומצם לא זיהה עדיין שתי מילים מחברות",
  recognition_normalization: "נמצאו מועמדים, אך הם לא עברו זיהוי ואימות מלא",
  geometry: "לא נמצאה גיאומטריה חזקה בין שני ממצאים",
  ranking: "לא נוצר זוג שאפשר לדרג בבטחה",
  matrix_bounds: "לא נמצא זוג בחלון המקומי המוגבל",
  ui_projection: "בדיקת המופע לא הושלמה במסך",
  UNRESOLVED: "הסיבה עדיין לא סווגה",
})[category] || "הסיבה עדיין לא סווגה";

const guidedReadingLabel = relation => ({
  "exact-lexicon-match": "התאמה לאוצר הלשון",
  "defective-spelling": "כתיב חסר/מלא",
  "prefixed-form": "צורה עם תחילית",
  "suffixed-form": "צורה עם סופית",
  "prefixed-suffixed-form": "צורה עם תחילית וסופית",
  "construct-form": "סמיכות/צורת נסמך אפשרית",
  "mater-omission": "קריאה אפשרית בלי אם־קריאה",
  "bounded-word-split": "חלוקה תחומה לשתי מילים",
})[relation] || "קריאה לשונית אפשרית";

const guidedLexiconSourceLabel = source => ({
  "tanakh-lexicon": "לשון התנ״ך",
  "maftech-core": "מילון הליבה",
  "tanakh-core-lexicon": "לשון התנ״ך + מילון הליבה",
  story: "מונח מהסיפור",
  "bounded-dictionary": "מילון המחקר המצומצם",
})[source] || "מקור לשוני תחום";

function GuidedCoveragePanel({ coverage, exactTotal, pending, currentHitId, onOpen, onContinue, onAddSupports,
  onOpenSource, onCloseSource, sourceContext, sourcePendingItemId, onHighlightVerse, verseHighlight }) {
  if (!coverage) return pending ? <section className="els29-guided-coverage" aria-label="בדיקת מופעי הציר"><p role="status">ממתין לאימות הציר והמופעים…</p></section> : null;
  const recommendation = coverage.recommendation;
  const rawPatterns = [...new Map(coverage.inspections.flatMap(inspection => inspection.rawPatterns || []).map(pattern => [pattern.term, pattern])).values()];
  const failures = [...new Set(coverage.inspections.map(inspection => inspection.failure?.category).filter(Boolean))];
  const languageInspections = coverage.inspections.map(inspection => inspection.languageInspection).filter(Boolean);
  const languageReadings = languageInspections.flatMap(inspection => inspection.readings || []).slice(0, 8);
  const languageSegmentations = languageInspections.flatMap(inspection => inspection.segmentations || []).slice(0, 4);
  const languageBoundaries = languageInspections.flatMap(inspection => inspection.boundaries || []).sort((first, second) =>
    first.focusDistance - second.focusDistance || second.profileScore - first.profileScore
    || first.rayId.localeCompare(second.rayId) || first.boundaryOffset - second.boundaryOffset).slice(0, 8);
  const languageRayCount = languageInspections.reduce((sum, inspection) => sum + (inspection.coverage?.returnedRays || 0), 0);
  const dynamicLanguageProfile = languageInspections.find(inspection => inspection.dynamicLexicon)?.dynamicLexicon || null;
  const languageWindowCount = languageInspections.reduce((sum, inspection) => sum + (inspection.coverage?.candidatesExamined || 0), 0);
  const languageLookupCount = languageInspections.reduce((sum, inspection) => sum + (inspection.coverage?.lexiconLookups || 0), 0);
  const snapshotReady = coverage.matrixSnapshot?.items?.length > 0;
  // Do not expose a moving ranked target while the bounded wave is still adding reports.
  // The stable snapshot appears when the approved wave stops, so a user's click always keeps
  // the exact item identity it showed at click time.
  const displaySnapshot = coverage.status === "INSPECTING" ? null : coverage.matrixSnapshot;
  return <section className="els29-guided-coverage" data-els-guided-occurrence-coverage="v1" aria-label="חבילת הגילוי המודרך">
    <header>
      <div><small>הציר המדויק</small><strong>{exactTotal || 0} מופעים מאומתים</strong></div>
      <span className={`els29-guided-state is-${coverage.status.toLowerCase()}`}>{coverage.status === "INSPECTING" ? "בודק סביב המופעים" : recommendation ? "נמצא חיבור חזק" : snapshotReady ? "תמונת המטריצה מוכנה" : coverage.status === "AWAITING_CONTINUATION" ? "הבדיקה הראשונה הושלמה" : "הבדיקה המוגבלת הושלמה"}</span>
    </header>
    <div className="els29-guided-progress" role="status" aria-live="polite">
      <progress max={Math.max(1, coverage.coverage.scheduledCount)} value={coverage.coverage.inspectedCount} aria-label="מופעי ציר שנבדקו" />
      <small>נבדקו {coverage.coverage.inspectedCount} מתוך {coverage.coverage.scheduledCount} המופעים שאושרו לגל הזה. מופע שלא נבדק אינו ראיה שלילית.</small>
    </div>
    <React.Suspense fallback={null}><ElsGuidedMatrixSnapshot2029 snapshot={displaySnapshot} currentHitId={currentHitId}
      onOpen={onOpen} onAddSupports={onAddSupports} onOpenSource={onOpenSource} sourceContext={sourceContext}
      onCloseSource={onCloseSource} sourcePendingItemId={sourcePendingItemId} onHighlightVerse={onHighlightVerse} verseHighlight={verseHighlight} /></React.Suspense>
    {!recommendation && coverage.status === "AWAITING_CONTINUATION" ? <div className="els29-guided-next-wave">
      <p>בארבעת המופעים הראשונים לא נמצא עדיין זוג חזק שעבר אימות. אפשר לבדוק עוד ארבעה—לא מעבר לכך בחתך הזה.</p>
      <button type="button" onClick={onContinue}>בדוק עוד עד 4 מופעים</button>
    </div> : null}
    {!recommendation && coverage.status === "BOUNDED_EMPTY" ? <div className="els29-guided-empty">
      <strong>{snapshotReady ? "לא נמצא זוג נוסף שעבר את סף החיבור החזק." : "לא נמצא חיבור חזק בגבול שנבדק."}</strong>
      {failures.length ? <ul>{failures.map(category => <li key={category}>{guidedFailureLabel(category)}</li>)}</ul> : <p>נדרשת אבחנה לפני הרחבת החיפוש.</p>}
    </div> : null}
    {rawPatterns.length ? <details className="els29-guided-raw"><summary>מתקדם · דפוסים גולמיים ({rawPatterns.length})</summary>
      <p>אלה רצפי אותיות שחזרו בחלון. הם אינם מילים מזוהות ואינם מוצגים כממצא.</p>
      <ul>{rawPatterns.slice(0, 12).map(pattern => <li key={pattern.term}><bdi>{pattern.term}</bdi> · חזר {pattern.occurrenceCount} פעמים · {pattern.matrixStage === "A" ? "ללא פער במטריצה" : "מבנה עם פער"}</li>)}</ul>
    </details> : null}
    {languageInspections.length ? <details className="els29-guided-raw" data-els-language-inspection="candidate-only"><summary>מתקדם · מפת לשון מקומית ({languageRayCount} קווים)</summary>
      <p>האותיות נלקחו מהמטריצה הקנונית. חלוקה למילים, כתיב ומשמעות הם קריאות מועמדות בלבד—לא ממצא ולא עובדה.</p>
      {dynamicLanguageProfile ? <section data-els-dynamic-lexicon="lazy-bounded">
        <strong>אוצר לשון רחב, סריקה מקומית בלבד</strong>
        <p>האוצר נטען רק אחרי שנבחר ציר מאומת. לא נסרקו {dynamicLanguageProfile.entryCount.toLocaleString("he-IL")} מילים מול המטריצה; נבדקו {languageWindowCount.toLocaleString("he-IL")} חלונות מתוך 24 קרניים מקומיות באמצעות {languageLookupCount.toLocaleString("he-IL")} בדיקות אינדקס ישירות.</p>
        <small>מקורות: לשון התנ״ך ומילון הליבה · ללא קריאת AI · ללא קידום אוטומטי לממצא.</small>
      </section> : null}
      {languageBoundaries.length ? <section data-els-language-boundaries="unverified"><strong>גבולות חלוקה אפשריים</strong>
        <p>פרופיל קטן של לשון התורה מדרג רק היכן עשוי לעבור רווח. הוא אינו מחזיק מילון ואינו קובע שאלה מילים.</p>
        <ul>{languageBoundaries.map(boundary => <li key={`${boundary.rayId}:${boundary.readingDirection}:${boundary.boundaryOffset}`}>
          <bdi>{boundary.leftContext}</bdi> <b aria-hidden="true">|</b> <bdi>{boundary.rightContext}</bdi>
          <small> · {boundary.focusDistance} אותיות ממוקד הקרן · לא מאומת</small>
        </li>)}</ul>
      </section> : null}
      {languageSegmentations.length ? <ul>{languageSegmentations.map(reading => <li key={`${reading.rayId}:${reading.start}:${reading.step}:${reading.length}`}><bdi>{reading.exactLetters}</bdi> → {reading.tokens.map(token => token.label || token.baseTerm).join(" · ")} · {guidedReadingLabel(reading.relation)}</li>)}</ul> : null}
      {languageReadings.length ? <ul>{languageReadings.map(reading => <li key={`${reading.rayId}:${reading.start}:${reading.step}:${reading.length}:${reading.baseTerm}`}><bdi>{reading.exactLetters}</bdi> → {reading.label || reading.baseTerm} · {guidedReadingLabel(reading.relation)} · {guidedLexiconSourceLabel(reading.source)} · לא מאומת</li>)}</ul> : <p>לא נמצאה עדיין חלוקה לשונית חזקה. הקווים נשמרו כקלט תחום להמשך מחקר.</p>}
      <small>AI: אפס קריאות · אין הוספה אוטומטית למטריצה · גם לאחר replay של האותיות, קריאה ומשמעות נשארות פרשנות לא מאומתת.</small>
    </details> : null}

  </section>;
}

function CrossSearchSuggestion({ terms, onSearch }) {
  const [axis, setAxis] = useState(terms[0]);
  const [term, setTerm] = useState(terms[1]);
  const keys = [axis, term].map(canonicalHebrew);
  const ready = keys.every(key => key.length >= 2) && keys[0] !== keys[1];
  return <form className="els29-cross-suggestion r29" aria-label="הצעה לחיפוש מוצלב" onSubmit={event => {
    event.preventDefault();
    if (ready) onSearch(clean(axis), clean(term));
  }}>
    <p>לבדוק אם שתי המילים נפגשות במטריצה?</p>
    <div className="els29-cross-suggestion-terms">
      <label className="r29-field"><span>מונח ראשון</span><input className="r29-input" value={axis}
        maxLength={40} autoComplete="off" onChange={event => setAxis(event.target.value)} /></label>
      <label className="r29-field"><span>מונח שני</span><input className="r29-input" value={term}
        maxLength={40} autoComplete="off" onChange={event => setTerm(event.target.value)} /></label>
    </div>
    {!ready ? <small role="status">כתבו שני מונחים שונים, עם לפחות שתי אותיות בעברית בכל אחד.</small> : null}
    <button type="submit" className="r29-btn is-primary" disabled={!ready}>חפש הצלבה</button>
  </form>;
}

function RegularResultsRail({ state, pending, operation, visible, crossSuggestion, onSearchSuggestedPair, guided = false, guidedCoverage = null, onGuidedContinue, onGuidedAddSupports,
  onGuidedOpenSource, onGuidedCloseSource, guidedSourceContext, guidedSourcePendingItemId, onHighlightVerse, verseHighlight, onSelect, onRetry, onContinue,
  research = false, inspectionResponse, inspectionChannel, onInspect }) {
  const [inspectionOpen, setInspectionOpen] = useState(false);
  const results = state?.search?.occurrences;
  const continuation = results?.continuation;
  const blocked = pending || ["empty", "error", "cancelled"].includes(operation?.status);
  const items = blocked ? [] : results?.items || [];
  const resultButtons = items.map((item) => <button type="button" key={item.hitId} className="els29-native-result" aria-label={`פתח מופע ${item.ordinal}`} aria-pressed={state.axis?.hitId === item.hitId}
    onClick={() => onSelect("occurrence-select", { setId: results.id, index: item.index, hitId: item.hitId })}>
    <b>{item.ordinal}. דילוג <bdi>{item.direction === "back" ? "−" : ""}{item.skip}</bdi></b>
    <span>{item.ref || item.book}</span><small>{directionLabel(item.direction)}</small>
  </button>);
  return <div className="els29-native-workrail els29-native-results" hidden={!visible} aria-label="רשימת תוצאות החיפוש" aria-busy={pending}>
    {!crossSuggestion ? <strong>{pending ? "מחפש מופעים…" : items.length ? `${results.total} מופעים מאומתים` : "תוצאות החיפוש"}</strong> : null}
    <p className="els29-native-muted">{items.length ? state?.termRaw || state?.term : operation?.payload?.term || state?.termRaw || state?.term} · {scopeLabel(items.length ? state?.scope : operation?.payload?.scope || state?.scope)}</p>
    {items.length ? <>
      <small>בחרו מופע לפתיחת המטריצה שלו. מוצגים רק מופעים שעברו אימות.</small>
      {guided ? <GuidedCoveragePanel coverage={guidedCoverage} exactTotal={results.total} pending={pending} currentHitId={state.axis?.hitId}
        onOpen={(occurrence) => onSelect("occurrence-select", { setId: results.id, index: occurrence.index, hitId: occurrence.hitId })}
        onContinue={onGuidedContinue} onAddSupports={onGuidedAddSupports} onOpenSource={onGuidedOpenSource} onCloseSource={onGuidedCloseSource}
        sourceContext={guidedSourceContext} sourcePendingItemId={guidedSourcePendingItemId}
        onHighlightVerse={onHighlightVerse} verseHighlight={verseHighlight} /> : null}
      {results.capped ? <small>הסריקה מוגבלת; זאת רשימת המופעים שנמצאו בסריקה הזאת, ולא כל המופעים האפשריים.</small> : null}
      {results.discoveryComplete ? <small>החיפוש הנוכחי הסתיים ללא עצירה בתקרת התוצאות. אין המשך סריקה זמין.</small>
        : results.ordered?.completeThrough >= 2 ? <small>הושלמה סריקה בשני הכיוונים בדילוגים 2–{results.ordered.completeThrough}. הדילוגים שמעבר לכך עדיין חלקיים.</small> : null}
      {continuation?.kind === "retry" ? <small role="status">סריקת הדילוגים הקטנים לא הושלמה. אפשר לנסות שוב.</small> : null}
      {!guided && continuation ? <>
        <button type="button" disabled={pending} onClick={() => onContinue(results.id)}>
          {continuation.kind === "page" ? `המשך מופעים בדילוגים ${continuation.min}–${continuation.max}` : continuation.kind === "retry" ? "נסה שוב סריקת דילוגים" : `המשך סריקה בדילוגים ${continuation.min}–${continuation.max}`}
        </button>
        <small>המשך בדיקת הטווח שטרם הושלם; אין הבטחה שיימצאו מופעים נוספים.</small>
      </> : !guided && !results.discoveryComplete && results.ordered?.completeThrough >= 500 ? <small>הסריקה המסודרת הושלמה עד דילוג 500. מעבר לכך מוצגים ממצאי הסריקה המוגבלת.</small> : null}
      <div className="els29-native-results-pages" role="group" aria-label="עמודי תוצאות">
        <button type="button" disabled={results.page === 0} onClick={() => onSelect("occurrence-page", { setId: results.id, page: results.page - 1 })}>עמוד קודם</button>
        <span>עמוד <bdi>{results.page + 1} / {Math.ceil(results.total / results.pageSize)}</bdi></span>
        <button type="button" disabled={(results.page + 1) * results.pageSize >= results.total} onClick={() => onSelect("occurrence-page", { setId: results.id, page: results.page + 1 })}>עמוד הבא</button>
      </div>
      {research && !guided ? <details className="els29-planner-entry" onToggle={event => setInspectionOpen(event.currentTarget.open)}>
        <summary>בחירת מופעים להעמקה · עד שלושה</summary>
        {inspectionOpen ? <React.Suspense fallback={<p>טוען את כלי הבחירה…</p>}>
          <ElsOccurrencePlanner2029 key={`${state.scope}:${results.id}:${results.page}`} results={results} scope={state.scope} term={state.termRaw || state.term}
            response={inspectionResponse} channel={inspectionChannel} onRequest={onInspect} onOpen={onSelect} />
        </React.Suspense> : null}
      </details> : null}
      {guided ? <details className="els29-guided-occurrences"><summary>כל מופעי הציר ({results.total})</summary>{resultButtons}</details> : resultButtons}
    </> : <p role="status">{pending ? "התוצאות יופיעו כאן בסיום החיפוש והאימות." : operation?.status === "error" ? operation.message || "החיפוש או האימות לא הושלמו. נסו שוב." : operation?.status === "cancelled" ? "החיפוש בוטל." : operation?.status === "empty" ? (crossSuggestion ? "לא נמצאו מופעים לביטוי השלם בסריקה הזאת." : "לא נמצאו מופעים מאומתים בסריקה הזאת. אפשר לשנות מונח או היקף ולנסות שוב.") : "חפשו מונח כדי לראות כאן את המופעים שלו."}</p>}
    {crossSuggestion ? <CrossSearchSuggestion key={operation.requestId} terms={crossSuggestion} onSearch={onSearchSuggestedPair} />
      : ["error", "empty", "cancelled"].includes(operation?.status) ? <button type="button" onClick={onRetry}>נסה שוב</button> : null}
  </div>;
}

function CrossResultsRail({ state, pending, outcome, visible, onSelect, onContinue, onContinueTriple, onRetry, searchTerms, crossProgress }) {
  const [sort, setSort] = useState("rank");
  const [page, setPage] = useState(0);
  const [minSkip, setMinSkip] = useState("");
  const [maxSkip, setMaxSkip] = useState("");
  const results = state?.search?.results;
  const items = pending || ["empty", "error", "cancelled"].includes(outcome) ? [] : (results?.items || []).filter((item) => item.available);
  useEffect(() => { setMinSkip(""); setMaxSkip(""); }, [results?.id]);
  useEffect(() => { setPage(0); }, [results?.id, sort, minSkip, maxSkip]);
  const shown = items.filter((item) => (!minSkip || item.skip >= Number(minSkip)) && (!maxSkip || item.skip <= Number(maxSkip)));
  shown.sort((a, b) => sort === "skip" ? a.skip - b.skip || a.index - b.index : sort === "distance" ? a.distance - b.distance || a.index - b.index : a.index - b.index);
  return <div className="els29-native-workrail els29-native-results" hidden={!visible} aria-label="רשימת מפגשי ההצלבה" aria-busy={pending}>
    <strong>{pending ? "מחפש מפגשים…" : items.length ? `${items.length} מפגשי הצלבה` : "תוצאות הצלבה"}</strong>
    {searchTerms?.length === 3 && !pending && ["done", "empty"].includes(outcome) ? <div role="status">
      <p>נבדקו {crossProgress?.scanned ?? 0} מתוך {crossProgress?.available ?? 0} מופעים זמינים. מאגר המופעים ורשימת המפגשים עשויים להיות חלקיים; זו אינה סריקה מלאה של כל הטקסט.</p>
      {crossProgress?.pendingCandidates > 0 ? <small>{crossProgress.pendingCandidates} מועמדי מפגש נוספים ממתינים לאימות.</small> : null}
      {crossProgress?.canContinue ? <button type="button" onClick={() => onContinueTriple(crossProgress.token)}>המשך לגל הבא</button> : <small>הגלים על המופעים הזמינים הסתיימו; ייתכן שקיימים מופעים נוספים שלא נטענו.</small>}
    </div> : null}
    {items.length ? <>
      <p className="els29-native-muted">{searchTerms?.length === 3 ? crossProgress?.thirdRequired === false
        ? <>{searchTerms.slice(0, 2).join(" × ")} · מונח נוסף לבדיקה: {searchTerms[2]} (לא חובה)</> : searchTerms.join(" × ")
        : <>{state.search.crossA} × {state.search.crossB}</>}</p>
      {state.search.coverage?.truncated ? <small>סריקה מוגבלת: נבדקו {state.search.coverage.scanned} מתוך {state.search.coverage.available} מיקומי הציר שנמצאו. רשימת הצירים עצמה עשויה להיות חלקית.</small> : null}
      <details><summary>מיון וסינון</summary>
      <label>מיון <select aria-label="מיון מפגשי ההצלבה" value={sort} onChange={(event) => setSort(event.target.value)}>
        <option value="rank">סדר המנוע</option><option value="skip">דילוג: מקטן לגדול</option><option value="distance">מרחק מהציר</option>
      </select></label>
      <div className="els29-native-results-filter">
        <label>דילוג מ־<input aria-label="דילוג מינימלי בתוצאות" type="number" min="2" value={minSkip} onChange={(event) => setMinSkip(event.target.value)} /></label>
        <label>עד<input aria-label="דילוג מרבי בתוצאות" type="number" min="2" value={maxSkip} onChange={(event) => setMaxSkip(event.target.value)} /></label>
      </div>
      <small>מציג {shown.length} מתוך {items.length} בחיפוש המוגבל הזה. בחירת מפגש פותחת את הציר ובודקת את הממצאים.</small>
      </details>
      {state.search.coverage?.canContinue && searchTerms?.length !== 3 ? <button type="button" disabled={pending} onClick={() => onContinue(results.id)}>המשך סריקת צירים</button> : null}
      {shown.length > 40 ? <div className="els29-native-results-pages" role="group" aria-label="עמודי מפגשים">
        <button type="button" disabled={page===0} onClick={() => setPage(value=>value-1)}>מפגשים קודמים</button>
        <span>עמוד {page+1} / {Math.ceil(shown.length/40)}</span>
        <button type="button" disabled={(page+1)*40>=shown.length} onClick={() => setPage(value=>value+1)}>מפגשים נוספים</button>
      </div> : null}
      {shown.slice(page*40,(page+1)*40).map((item) => <button type="button" key={item.index} className="els29-native-result" disabled={pending}
        aria-label={`פתח מפגש ${item.index + 1}`} aria-pressed={state.search.zoneIndex === item.index}
        onClick={() => onSelect("meeting-select", { setId: results.id, index: item.index })}>
        <b>{item.index + 1}. {item.axis} · דילוג {item.skip}</b>
        <span>{item.terms.join(" · ")}</span><small>{item.book} · מרחק בחיפוש {item.distance} תאים</small>
        {item.optionalThird ? <small>{item.optionalThird.term}: {item.optionalThird.status === "VERIFIED" ? "נמצא ואומת גם המונח השלישי" : item.optionalThird.status === "SOURCE_EXACT" ? "נמצא ברצף המקור, ללא דילוג" : item.optionalThird.status === "UNVERIFIED" ? "לא אומת; הזוג נשמר" : "לא נמצא בבדיקה המקומית; הזוג נשמר"}</small> : null}
        <small>הערכת המנוע: {item.stars}/5</small>
        {item.sourceSequence ? <small>כולל התאמה ברצף המקור, ללא דילוג</small> : null}
      </button>)}
      {!shown.length ? <p>אין מפגשים בטווח הדילוגים הזה.</p> : null}
      {items.length === 1 ? <p className="els29-native-muted">נמצא מפגש אחד בחלון הזה. אפשר להגדיל את חלון החיפוש ולחפש שוב.</p> : null}
    </> : <p className="els29-native-muted">{outcome === "empty" ? "לא נמצא מפגש בגל שנבדק. אפשר להגדיל את החלון או לשנות מרחק ולחפש שוב." : outcome === "error" ? "ההצלבה או האימות לא הושלמו. נסו שוב." : outcome === "cancelled" ? "החיפוש בוטל." : pending ? "מפגשים מאומתים יופיעו כאן בסיום החיפוש." : "פתחו „הצלבה בין צירים” וחפשו שני מונחים כדי לקבל רשימה ממוספרת."}</p>}
    {["error", "cancelled"].includes(outcome) ? <button type="button" onClick={onRetry}>נסה שוב הצלבה</button> : null}
  </div>;
}

function FindingsRail({ review, discoveryAction, onHighlightVerse, verseHighlight, activeTool, state, selected, lensResult, lensPending, operation, searchPending, onCancel, onScan, onSource, onSelectTarget, onAxisControl, onAddLineFinding, onFindingsChange, onFindingControl, onOpenOccurrence, onLocateFinding, foldedSearch, readingCount = 0 }) {
  const palette = use2029Palette("research_lab");
  const colorChoices = findingColorChoices(palette);
  const findings = Array.isArray(state?.findings) ? state.findings : [];
  const verified = state?.status === "ok" && state?.verification?.state === "MATCH";
  const showN = clamp(Math.round(Number(state?.ui?.showN) || 1), 1, 15);
  const radius = state?.ui?.findingRadius ?? null;
  const [draft, setDraft] = useState("");
  const [expandedFinding, setExpandedFinding] = useState(null);
  const railScrollRef = useRef(null);
  const inspectionRef = useRef(null);
  const findingPending = ["searching", "verifying"].includes(operation?.status);
  const pending = searchPending || findingPending;
  const windowPending = foldedSearch === null;
  const foldedMarks = foldedSearch ? new Set(foldedSearch.marks.map(mark => mark.hitId)) : null;
  const allHits = (finding) => [...(finding?.hits || []), ...(finding?.sourceHits || [])];
  const eligible = (finding) => allHits(finding).filter((hit) => (hit.verified || hit.kind === "source-sequence") && hit.shown && hit.withinRadius !== false);
  const selectedFinding = selected?.term ? findings.find((finding) => finding.t === selected.term) : null;
  const selectedHit = eligible(selectedFinding).find((hit) => hit.hitId === selected?.hitId);
  const selectionValid = selected && selected.scope === state?.scope && selected.axisHitId === state?.axis?.hitId && selectedFinding && (selectedHit || findingPending);
  const target = selectionValid ? { term: selected.term, hitId: selected.hitId, ...(selectedHit?.kind === "source-sequence" ? { kind: "source-sequence" } : {}) } : { hitId: state?.axis?.hitId };
  const targetLabel = selectionValid ? selected.term : state?.termRaw || state?.term || "הציר הראשי";
  const targetReady = verified && !!target.hitId;

  useEffect(() => {
    if (selected && !selectionValid) {
      onSelectTarget(null);
    }
  }, [selected, selectionValid, onSelectTarget]);

  useLayoutEffect(() => {
    if (!lensResult || !railScrollRef.current || !inspectionRef.current) return;
    const content = railScrollRef.current;
    const rail = content.closest(".is-unified-workspace.is-fullscreen .els29-native-panel-wrap") || content;
    const box = rail.getBoundingClientRect();
    const result = inspectionRef.current.getBoundingClientRect();
    const headerHeight = rail === content ? 0 : content.closest(".els29-native-context-panel")?.querySelector(".els29-native-panel-head")?.offsetHeight || 0;
    rail.scrollTop = clamp(rail.scrollTop + result.top - box.top - headerHeight - 8, 0, rail.scrollHeight - rail.clientHeight);
  }, [lensResult]);

  const selectTarget = (term, hitId) => {
    onSelectTarget(term ? { term, hitId, scope: state.scope, axisHitId: state.axis.hitId } : null);
  };
  const projected = () => findings.map((finding) => ({ t: finding.t, color: finding.color }));
  const addFinding = (input = draft) => {
    const term = clean(input);
    if (!term || !verified || pending || windowPending || (findings.length >= ELS_MAX_FINDING_WORDS && !(review && findings.some(f=>f.t===term)))) return;
    const existing = projected();
    if (!existing.some(finding => finding.t === term)) existing.push({ t: term, color: nextFindingColor(findings, palette) });
    onFindingsChange(existing, { ...(review ? { searchTerm: term } : {}),
      ...(foldedSearch ? { preserveRead: true, foldSearch: { windowId: foldedSearch.id, term } } : {}) });
    setDraft("");
  };
  const removeFinding = (index) => onFindingsChange(projected().filter((_, itemIndex) => itemIndex !== index));
  const changeFindingColor = (index, color) => onFindingsChange(projected().map((finding, itemIndex) => itemIndex === index ? { ...finding, color } : finding));

  // Keep engine indices for edit actions even when terms are grouped differently.
  const confirmed = [], unlocated = [], other = [];
  findings.forEach((finding, index) => {
    const hasEvidence = allHits(finding).some(hit => (hit.selected ?? hit.shown)
      && (hit.verified || hit.kind === "source-sequence"));
    const group = finding.noCoordinates ? unlocated : hasEvidence ? confirmed : other;
    group.push({ finding, index });
  });
  useLayoutEffect(() => {
    if (activeTool !== "findings" || !railScrollRef.current) return;
    railScrollRef.current.scrollTop = 0;
    const overlay = railScrollRef.current.closest(".is-fullscreen .els29-native-panel-wrap");
    if (overlay) overlay.scrollTop = 0;
  }, [activeTool, state?.axis?.hitId]);

  const renderFinding = ({ finding, index }) => {
    const hits = eligible(finding);
    const visibleHits = foldedMarks ? allHits(finding).filter(hit => foldedMarks.has(hit.hitId)) : hits;
    const firstHit = visibleHits[0] || hits[0];
    const chosen = selectionValid && selected.term === finding.t;
    const displayHit = chosen ? selectedHit : firstHit;
    const isDistant = hit => foldedMarks ? !foldedMarks.has(hit.hitId) : hit.outsideWindow;
    const distant = displayHit && isDistant(displayHit) ? displayHit : hits.find(isDistant);
    const displayColor = projectFindingColor(finding.color, palette);
    const hasVerified = (finding.hits || []).some((hit) => hit.verified);
    const emptyLabel = pending ? "מחפש…" : finding.candidateShown ? "מועמד שטרם אומת"
      : hasVerified || finding.plainTextCount ? "אין מופע מוצג בטווח שנבחר" : "אין מופע מאומת להצגה";
    return <div className={`els29-native-finding-group${chosen ? " is-selected" : ""}`} style={{ "--els29-mark": displayColor }} key={finding.t}>
      <div className="els29-native-finding">
        {finding.noCoordinates ? <div className="els29-unlocated-term">
          <b>{finding.t}</b><small>מונח חיפוש ללא מיקום שמור</small>
        </div> : <button type="button" className="els29-native-finding-select" aria-label={`בחר ציר לסריקה: ${finding.t}`} aria-pressed={!!chosen}
          disabled={!firstHit || pending} onClick={() => selectTarget(finding.t, firstHit.hitId)}>
          <i className="els29-native-color-dot" style={{ "--els29-mark": displayColor }} aria-hidden="true" />
          <span><b>{finding.t}</b><small>{windowPending ? "מעדכן את החלון…" : foldedMarks ? `${visibleHits.length} מוצגים בחלון` : `מוצגים ${hits.length} · ${finding.inWindow || 0} בחלון`}</small>
            {displayHit ? <small>{displayHit.kind === "source-sequence" ? "רצף מקור, ללא דילוג" : `דילוג ${displayHit.skip}`}{foldedMarks ? (isDistant(displayHit) ? " · מחוץ לחלון" : "") : ` · מרחק ${displayHit.axisDistance} תאים`}</small> : <small>{emptyLabel}</small>}
          </span>
        </button>}
        <button type="button" aria-label={`מופעים וצבע של ${finding.t}`} title="מופעים, צבע ופעולות" aria-expanded={expandedFinding === finding.t}
          aria-controls={`els29-finding-extra-${index}`} onClick={() => setExpandedFinding((term) => term === finding.t ? null : finding.t)}>⋯</button>
      </div>
      {distant ? <button className="els29-locate-finding" type="button" disabled={pending}
        aria-label={`הצג את ${finding.t} במטריצה`} onClick={() => onLocateFinding(finding.t, distant.hitId)}>הצג ממצא מחוץ לחלון הציר</button> : null}
      {chosen && selectedHit && hits.length > 1 ? <label className="els29-native-selected-occurrence">מופע לסריקה
        <select aria-label={`מופע לסריקה של ${finding.t}`} disabled={pending} value={selectedHit.hitId} onChange={(event) => selectTarget(finding.t, event.target.value)}>
          {hits.map((hit, hitIndex) => <option key={hit.hitId} value={hit.hitId}>מופע {hitIndex + 1} · {hit.kind === "source-sequence" ? "רצף מקור" : `דילוג ${hit.skip}`} · מרחק {hit.axisDistance}</option>)}
        </select>
      </label> : null}
      <div className="els29-native-finding-extra" id={`els29-finding-extra-${index}`} hidden={expandedFinding !== finding.t}>
        <div className="els29-native-finding-actions">
          <button type="button" disabled={pending || index === 0} aria-label={`העלה את ${finding.t}`} onClick={() => onFindingControl(finding.t, "move-up")}>↑</button>
          <button type="button" disabled={pending || index === findings.length - 1} aria-label={`הורד את ${finding.t}`} onClick={() => onFindingControl(finding.t, "move-down")}>↓</button>
          <button type="button" disabled={pending} onClick={() => removeFinding(index)} aria-label={`מחק את המילה ${finding.t} וכל מופעיה`}>מחק</button>
        </div>
        {allHits(finding).filter(hit => !hit.selectedOnly).map((hit, hitIndex) => <div className="els29-native-hit-actions" key={hit.hitId || `${hit.revision}:${hit.candidateIndex}`}>
          <label><input type="checkbox" disabled={pending} checked={hit.selected ?? hit.shown} onChange={() => onFindingControl(finding.t, "toggle-hit", hit.hitId, hit)} />
            <span><b>מופע {hit.ordinal || hitIndex + 1} · {hit.shown ? (hit.verified || hit.kind === "source-sequence" ? "מוצג" : "בבדיקה") : hit.withinRadius === false && (hit.verified || hit.kind === "source-sequence") ? "מחוץ לטווח" : "מוסתר"}</b>
              <small>{hit.kind === "source-sequence" ? `רצף מקור · מרחק ${hit.axisDistance} תאים` : hit.verified ? `דילוג ${hit.skip} · מרחק ${hit.axisDistance} תאים` : "מועמד לבדיקה"}</small></span>
          </label>
        </div>)}
        {finding.pageTotal > 1 ? <div className="els29-native-results-pages" role="group" aria-label={`עמודי מופעים של ${finding.t}`}>
          <button type="button" disabled={pending || finding.page === 0} onClick={() => onFindingControl(finding.t, "page", null, {revision:finding.revision || 0,candidateIndex:finding.page-1})}>מופעים קודמים</button>
          <span>עמוד {finding.page + 1} / {finding.pageTotal} · {finding.available} בטווח</span>
          <button type="button" disabled={pending || finding.page + 1 >= finding.pageTotal} onClick={() => onFindingControl(finding.t, "page", null, {revision:finding.revision || 0,candidateIndex:finding.page+1})}>מופעים נוספים</button>
        </div> : null}
        <div className="els29-native-system-colors" role="group" aria-label={`צבע הממצא ${finding.t}`}>
          {colorChoices.map((choice) => <button type="button" key={choice.label} aria-label={`צבע ${choice.label} לממצא ${finding.t}`} disabled={pending} aria-pressed={displayColor === choice.color}
            onClick={() => changeFindingColor(index, choice.stored)} style={{ "--els29-mark": choice.color }}><i aria-hidden="true" /><span>{choice.label}</span>{displayColor === choice.color ? " ✓" : ""}</button>)}
        </div>
      </div>
    </div>;
  };

  return <div className="els29-native-unified-rail" hidden={activeTool !== "findings"}>
    <div ref={railScrollRef} className="els29-native-rail-scroll r29" hidden={activeTool === "research"}>
      {verified ? <>
        <div className="els29-evidence-counts">
          <span>ממצאים מאומתים <bdi>{confirmed.length}</bdi></span>
          <span>ללא מיקום <bdi>{unlocated.length}</bdi></span>
        </div>
        {unlocated.length ? <section className="els29-native-findings els29-unlocated" aria-label="מונחי חיפוש ללא מיקום">
          {unlocated.map(renderFinding)}
        </section> : null}
        {discoveryAction}
        {review && unlocated.length ? <div className="els29-review-actions">
          <small>תוצאת החיפוש המקורי אינה ידועה. חיפוש חדש יירשם בנפרד.</small>
          {unlocated.map(({finding}) => <button key={finding.t} type="button" className="r29-btn is-quiet"
            disabled={pending || windowPending} onClick={() => addFinding(finding.t)}>חפש כעת · {finding.t}</button>)}
        </div> : null}
      </> : null}
      <div className="els29-native-rail-head">
        <label className="els29-native-secondary-label" htmlFor="els29-secondary-term">חיפוש משני במטריצה</label>
        <small>{findings.length}/{ELS_MAX_FINDING_WORDS} מונחים</small>
      </div>
      <div className="els29-native-finding-add">
        <input id="els29-secondary-term" value={draft} onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addFinding(); } }}
          disabled={!verified || pending || windowPending || findings.length >= ELS_MAX_FINDING_WORDS} maxLength={26}
          placeholder={verified ? "כתבו מילה נוספת…" : "התחילו בחיפוש ראשי"} aria-label="חיפוש משני במטריצה" />
        <button type="button" aria-label="חפש במטריצה" onClick={() => addFinding()} disabled={!verified || pending || windowPending || !clean(draft) || findings.length >= ELS_MAX_FINDING_WORDS}>{pending ? "מחפש…" : "חפש"}</button>
      </div>
      <SearchProgress operation={operation} onCancel={onCancel} />
      <div className="els29-native-secondary-status" role="status" aria-live="polite" aria-busy={pending}>
        {review?.latest && operation?.requestId === review.latest.seq ? review.latest.message :
          searchPending ? "ממתין לסיום החיפוש הראשי…" : operation?.status === "searching" ? "מחפש את המילה במטריצה…" : operation?.status === "verifying" ? "בודק את המופעים שנמצאו…" : operation?.status === "error" ? operation.message || "החיפוש לא הושלם. נסו שוב." : operation?.status === "done" ? "החיפוש הושלם. הממצאים מופיעים ברשימה." : "החיפוש מתבצע סביב הציר הראשי הנוכחי."}
      </div>
      <label className="els29-native-radius">
        <span>מרחק מרבי מהציר הראשי</span>
        <select aria-label="מרחק מרבי מהציר הראשי" value={radius === null ? "all" : radius} disabled={!verified || pending}
          onChange={(event) => onAxisControl("finding-radius", event.target.value === "all" ? null : Number(event.target.value))}>
          <option value="all">כל המרחקים בחלון</option>
          {[0, 1, 2, 3, 5, 10, 15, 20, 30, 50, 100].map((value) => <option key={value} value={value}>{value === 0 ? "נוגע בציר · 0 תאים" : `עד ${value} תאים`}</option>)}
        </select>
      </label>
      <div className="els29-native-rail-head"><strong>הציר והממצאים המאומתים</strong>{readingCount ? <small>{readingCount} מתוצאות AI</small> : null}</div>
      <div className="els29-native-findings">
        {verified ? <div className={`els29-native-finding-group is-primary${!selectionValid ? " is-selected" : ""}`} style={{ "--els29-mark": palette.matrix.axis }} data-experience-capability="els-axis-actions">
          <button type="button" className="els29-native-finding-select" aria-label={`בחר ציר לסריקה: ${state.termRaw || state.term}`}
            aria-pressed={!selectionValid} disabled={searchPending} onClick={() => review ? onSelectTarget({axis:true}) : selectTarget("", state.axis.hitId)}>
            <i className="els29-native-color-dot" aria-hidden="true" />
            <span><b>{state.termRaw || state.term}</b><small>ציר ראשי · דילוג {state.axis?.skip}</small><small>מופע {state.search?.occurrences?.selectedOrdinal || (state.occurrence?.index || 0) + 1}/{state.search?.occurrences?.total || state.occurrence?.count || 1}</small></span>
          </button>
        </div> : <p className="els29-native-muted">אחרי החיפוש הראשי יופיעו כאן הציר והממצאים שלו.</p>}
        {confirmed.map(renderFinding)}
        {other.length > 0 ? <div className="els29-native-rail-head"><strong>מונחים נוספים לבדיקה</strong><bdi>{other.length}</bdi></div> : null}
        {other.map(renderFinding)}
      </div>
      {lensPending || lensResult ? <details ref={inspectionRef} key={lensResult?.target?.nativeSeq || "pending"} className="els29-native-inline-inspection" open>
        <summary>{lensResult?.lens === "line-context" ? "תוצאות סריקת הציר" : lensPending ? "טוען…" : "מקור ופסוק"}</summary>
        {lensPending ? <p role="status">טוען את הציר הנבחר…</p> : <SourceLens onHighlightVerse={onHighlightVerse} verseHighlight={verseHighlight} lensResult={lensResult} findings={findings} onAddLineFinding={onAddLineFinding} addingFinding={pending}
          onSelectOccurrence={item => selectTarget(item.primary ? "" : item.term, item.hitId)} onOpenOccurrence={onOpenOccurrence} />}
      </details> : null}
      <details className="els29-native-findings-options"><summary>אפשרויות תצוגת ממצאים</summary>
        <label className="els29-native-proximity"><span>מופעים להצגה לכל מילה <output>{showN}</output></span>
          <input type="range" min="1" max="15" step="1" value={showN} aria-label="מופעים לכל ממצא" disabled={!verified || pending}
            onChange={(event) => onAxisControl("finding-count", Number(event.target.value))} />
        </label>
      </details>
    </div>
    <div className="els29-native-scan-action" hidden={activeTool === "research"}>
      <small>הציר הנבחר: <b>{targetLabel}</b></small>
      <button type="button" aria-label="סרוק לאורך הציר הנבחר" disabled={!targetReady || lensPending || pending} onClick={() => onScan(target)}>{lensPending ? "טוען…" : "סרוק ציר"}</button>
      <button type="button" aria-label="מקור הממצא הנבחר" disabled={!targetReady || lensPending || pending} onClick={() => onSource(target)}>מקור ופסוק</button>
    </div>
  </div>;
}

export default function ElsNativeClassic2029({ initialSeed = "", matrix = null, active = true, researchProfile = false, guidedProfile = false, advancedSearch = null, advancedSearchRequestKey = null, researchLoad = null, discoveryId = null, researchProbe = null, onResearchProbeResult, onResearchLoadError, onResearchRestore, onSearchStart, onSaved, onRazielMatrix, matrixReading = null, formsPreviewRequest = null, onFormsPreviewResult, publicClassic = false, matrixFirst = false, meetingPreview = false, compactWorkspace = false, compactProfiles = null, unifiedWorkspace = false, matrixOpenKey = null, review = null, initialFindingsOpen = false, publicationEntry = false, publicationPoster = null, onResearchProfileChange, researchContinuation = null, unifiedReturn = null }) {
  const palette = use2029Palette("research_lab");
  const { user, isAdmin, verified, loading: authLoading } = useAuth();
  const [query, setQuery] = useState(clean(initialSeed));
  // The iframe source stays stable after mount. User-initiated searches travel through native-search,
  // so changing a term/scope never creates a second engine instance or remounts the canonical one.
  const [engineSeed] = useState(() => clean(initialSeed));
  const [engineState, setEngineState] = useState(null);
  const [engineReady, setEngineReady] = useState(false);
  const readingContext = useMemo(() => buildElsRazielMatrixContext(engineState), [engineState]);
  const { result: readingResult, active: readingActive, matching: readingPending } = selectElsMatrixReading(matrixReading?.session, readingContext?.axis);
  const readingProjection = useMemo(() => {
    const projection = projectElsReadingFindings(readingPending ? null : readingResult, readingContext?.axis, engineState?.matrix);
    return { ...projection, findings: projection.findings.map((finding, i) => ({ ...finding, color: palette.matrix.findings[i % palette.matrix.findings.length].color })) };
  }, [readingResult, readingPending, readingContext, engineState?.matrix, palette]);
  const [draftRestore, setDraftRestore] = useState(null);
  const restoredDraft = draftRestore?.owner === (user?.is_anonymous ? null : user?.id ?? null) && draftRestore?.record === (matrix?.id ?? null) ? draftRestore : null;
  const journeyTarget = restoredDraft?.item ?? (researchLoad?.researchCommand === true ? null : researchLoad);
  const [readingDisplay, setReadingDisplay] = useState(null);
  const researchWorkspace = researchProfile && !guidedProfile;
  const readingOverlayVisible = researchWorkspace && !!readingProjection.findings.length && !(readingDisplay?.result === readingResult && readingDisplay.hidden);
  const showReadingFinding = key => {
    setPresentation(null);
    setReadingDisplay(current => ({ result: readingResult, key, hidden: false, focus: (current?.focus || 0) + 1 }));
    const region = cameraStageRef.current?.querySelector(".els29-native-matrix-scroll");
    region?.focus({ preventScroll: true }); region?.scrollIntoView({ block: "center", behavior: "instant" });
  };
  const selectedReading = readingOverlayVisible && readingDisplay?.result === readingResult ? readingProjection.findings.find(f => f.key === readingDisplay.key) : null;
  const engineStateRef = useRef(null);
  const matrixRecordIdRef = useRef(matrix?.id);
  matrixRecordIdRef.current = matrix?.id;
  const telemetryOperations = useRef({});
  const telemetrySource = () => ({mode:guidedProfile?'guided':researchProfile?'research':'classic',scope:engineStateRef.current?.scope,isAdmin});
  const beginTelemetry = (kind,requestId,source={}) => {
    telemetryOperations.current[kind]?.tracker.update('tracking_stopped',{reason:'superseded'});
    const tracker=startElsTelemetry(kind,{...telemetrySource(),...source});
    telemetryOperations.current[kind]={requestId,tracker};return tracker;
  };
  useEffect(() => {
    const finish = (event) => {
      if (event?.persisted) return;
      for (const value of Object.values(telemetryOperations.current)) {
        value.tracker.update("tracking_stopped", { reason: "page_departed", keepalive: true });
      }
      telemetryOperations.current = {};
    };
    window.addEventListener("pagehide", finish);
    return () => { window.removeEventListener("pagehide", finish); finish(); };
  }, [user?.id]);
  const [classicOpen, setClassicOpen] = useState(false);
  useEffect(() => { if (researchProfile) setClassicOpen(false); }, [researchProfile]);
  const [activeTool, setActiveTool] = useState(() => !matrixFirst && !unifiedWorkspace && window.matchMedia("(min-width:981px)").matches ? "findings" : null);
  const [panelPinned, setPanelPinned] = useState(true);
  const [heightExpanded, setHeightExpanded] = useState(false);
  const [expandedStageHeight, setExpandedStageHeight] = useState(null);
  const expandStage = expanded => {
    const stage = cameraStageRef.current?.querySelector(".els29-native-stage");
    if (expanded && stage?.clientHeight && !fullscreen) setExpandedStageHeight(Math.round(stage.getBoundingClientRect().height * 1.5));
    setHeightExpanded(expanded);
  };
  const [surfaceSizeOpen, setSurfaceSizeOpen] = useState(false);
  const [surfaceHeight, setSurfaceHeight] = useState(0);
  const surfaceSizeTrigger = useRef(null);
  const [fullscreen, setFullscreen] = useState(false);   // The same ELS surface fills the screen.
  const [fsQueryOpen, setFsQueryOpen] = useState(false);
  const sectionRef = useRef(null);
  const nativeFullscreenRef = useRef(false);
  const { elsResearchOperation } = useResearch();
  const restoredProjectionRef = useRef(null);
  const [foldWidth, setFoldWidth] = useState(null);   // research mode only: null = the engine's matrix (row width = skip); otherwise the same text in rows of this width
  const [foldRequest, setFoldRequest] = useState(null);
  const [foldResponse, setFoldResponse] = useState(null);
  const [distantFinding, setDistantFinding] = useState(null);
  const [matrixOptionsOpen, setMatrixOptionsOpen] = useState(false);
  const matrixOptionsTriggerRef = useRef(null);
  const [classicGlyphs, setClassicGlyphs] = useState(false);
  const [verseRead, setVerseRead] = useState(false);
  const verseReadRef = useRef(false);
  const [verseHighlight, setVerseHighlight] = useState(null);
  const [presentation, setPresentation] = useState(null);
  const [researchOpen, setResearchOpen] = useState(false);
  const discoveryView = matrixFirst && !(compactWorkspace ? researchProfile : researchOpen);
  const presentationReturn = useRef(null);
  const watchButton = useRef(null);
  const heightExpandedInView = heightExpanded && !discoveryView;
  const [operations, setOperations] = useState({ search: null, findings: null });
  const [loadError, setLoadError] = useState(null);
  const [completedLoadKey, setCompletedLoadKey] = useState(null);
  const [paintedPlan, setPaintedPlan] = useState(null);
  const [revealingLoad, setRevealingLoad] = useState(null);
  const [revealedLoad, setRevealedLoad] = useState(null);
  const [matrixInView, setMatrixInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [cameraVisible, setCameraVisible] = useState(false);
  const [reducedCameraMotion, setReducedCameraMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const handledCameraAxis = useRef(null);
  const cameraStageRef = useRef(null);
  const openedMatrix = useRef(null);
  useLayoutEffect(() => {
    if (!active || !matrixOpenKey || openedMatrix.current === matrixOpenKey) return undefined;
    // Let the route frame restore its scroll before aligning this exact saved entry.
    const frame = requestAnimationFrame(() => {
      const stage = cameraStageRef.current?.querySelector(".els29-native-stage");
      if (!stage?.getClientRects().length) return;
      openedMatrix.current = matrixOpenKey;
      stage.focus({ preventScroll: true });
      stage.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [active, matrixOpenKey]);
  const [cameraNativeFullscreen, setCameraNativeFullscreen] = useState(false);
  const [cameraFullscreenFallback, setCameraFullscreenFallback] = useState(false);
  const cameraFullscreen = cameraNativeFullscreen || cameraFullscreenFallback;
  const [guidedMatrixOpen, setGuidedMatrixOpen] = useState(false);
  const [lexiconVisited, setLexiconVisited] = useState(researchWorkspace && !unifiedWorkspace);
  const [discoveryOpen, setResearchToolsOpen] = useState(true);
  const [quickDiscoveryOpen, setQuickDiscoveryOpen] = useState(false);
  const researchToolsOpen = (researchWorkspace || quickDiscoveryOpen) && discoveryOpen && (!unifiedWorkspace || !activeTool);
  const anchoredMatrixPanel = unifiedWorkspace && !fullscreen && !cameraFullscreen
    && (activeTool === "findings" || activeTool === "results" || (quickDiscoveryOpen && researchToolsOpen));
  const [matrixPanelExpanded, setMatrixPanelExpanded] = useState(false);
  useEffect(() => { if (researchToolsOpen) setLexiconVisited(true); }, [researchToolsOpen]);
  const [quickDiscovery, setQuickDiscovery] = useState(null);
  const discoveryAddition = useRef(null);
  const keepDiscoveryFullscreen = useRef(false);
  const [discoveryNotice, setDiscoveryNotice] = useState(null);
  const [discoveryResults, setDiscoveryResults] = useState(null);
  const [discoveryPlan, setDiscoveryPlan] = useState(null);
  const [researchView, setResearchView] = useState("discovery");
  const [readingExtensionVisited, setReadingExtensionVisited] = useState(false);
  const [readingExtensionOpen, setReadingExtensionOpen] = useState(false);
  const [advancedSummary, setAdvancedSummary] = useState("");
  const [advancedSelected, setAdvancedSelected] = useState(false);
  const [structuresVisited, setStructuresVisited] = useState(false);
  const [lexiconPhase, setLexiconPhase] = useState(null);
  useEffect(() => {
    if (!researchProfile || !discoveryId) return;
    setLexiconVisited(true); setResearchToolsOpen(true); setResearchView("discovery");
  }, [discoveryId, researchProfile, user?.id]);
  const researchToolsRef = useRef(null);
  const axisTabRef = useRef(null);
  const axisFocusPending = useRef(false);
  const attachAxisTab = node => {
    axisTabRef.current = node;
    if (node && axisFocusPending.current) { node.focus({ preventScroll: true }); axisFocusPending.current = false; }
  };
  const openAxisResearch = () => {
    if (unifiedWorkspace) setActiveTool(null);
    axisFocusPending.current = true;
    setLexiconVisited(true);
    setResearchView("axis");
    setResearchToolsOpen(true);
    setFsQueryOpen(false);
    requestAnimationFrame(() => {
      if (!fullscreen) researchToolsRef.current?.scrollIntoView({ block: "nearest" });
      axisTabRef.current?.focus({ preventScroll: true });
      if (axisTabRef.current) axisFocusPending.current = false;
    });
  };
  const [lexiconResponse, setLexiconResponse] = useState(null);
  const [splitResponse, setSplitResponse] = useState(null);
  const [splitRelation, setSplitRelation] = useState(null);
  useEffect(() => {
    const sync = () => setCameraNativeFullscreen(document.fullscreenElement === cameraStageRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const sourcePlan = useMemo(() => projectPresentation(engineState), [engineState]);
  const savedAxisMatches = savedMatrixMatchesAxis(matrix, engineState);
  const [findingOrder, setFindingOrder] = useState(null);
  const cameraAxis = engineState?.axis?.hitId ? `${matrix?.id || ""}:${engineState.scope}:${engineState.axis.hitId}` : null;
  const findingOrderKey = JSON.stringify([user?.id, cameraAxis, engineState?.verification?.corpus_id]);
  const canEditFindingOrder = Boolean(unifiedWorkspace && user?.id && !user.is_anonymous && !authLoading
    && (!savedAxisMatches || isAdmin || (matrix.owner_user_id === user.id && matrix.visibility === "private")));
  const currentFindingOrder = canEditFindingOrder && findingOrder?.key === findingOrderKey ? findingOrder : null;
  const progressivePlan = useMemo(() => projectElsFindingOrder(sourcePlan, currentFindingOrder), [sourcePlan, currentFindingOrder]);
  const meetingPlan = useMemo(() => meetingPreview && savedAxisMatches ? projectElsMeeting(sourcePlan, engineState) : null,
    [meetingPreview, savedAxisMatches, sourcePlan, engineState]);
  const openingIntersection = useMemo(() => meetingPlan?.crossing ?? (matrixFirst && !compactWorkspace ? elsOpeningIntersection(progressivePlan) : null),
    [matrixFirst, compactWorkspace, progressivePlan, meetingPlan]);
  const filmMode = presentation?.mode === "film";
  const tourMode = presentation?.mode === "tour";
  const meetingMode = presentation?.mode === "meeting";
  const wordsMode = presentation?.mode === "words";
  const discoveryMode = presentation?.mode === "discovery";
  const axisWords = useMemo(() => compactWorkspace ? projectElsAxisWords(engineState, savedAxisMatches ? matrix?.title : null, savedAxisMatches ? matrix?.positions?.axisReading : null) : [],
    [compactWorkspace, engineState, savedAxisMatches, matrix?.title, matrix?.positions?.axisReading]);
  const [focusedReading, setFocusedReading] = useState(null);
  const [dismissedOpening, setDismissedOpening] = useState(null);
  const readingStrip = useRef(null);
  const findingsStrip = useRef(null);
  const revealFinding = useRef(null);
  const savedLoadKey = matrixFirst ? elsMatrixLoadKey(matrix, researchLoad?.researchCommand === true ? null : researchLoad) : null;
  const savedLoadComplete = Boolean(savedLoadKey && completedLoadKey === savedLoadKey);
  const exactSavedLocation = hasExactSavedMatrix(matrix);
  const progressiveSavedOpen = compactWorkspace && exactSavedLocation;
  const progressiveLoading = progressiveSavedOpen && Boolean(savedLoadKey && operations.load?.requestId === savedLoadKey
    && ["axis-ready", "restoring-findings"].includes(operations.load.status));
  const wordsPlan = useMemo(() => projectElsOpeningWords(progressivePlan, axisWords, cameraAxis, progressiveLoading, unifiedWorkspace),
    [progressivePlan, axisWords, cameraAxis, progressiveLoading, unifiedWorkspace]);
  const readingFindings = unifiedWorkspace && !progressiveLoading ? progressivePlan.steps.slice(1) : [];
  const presentationPlan = useMemo(() => discoveryMode && discoveryPlan ? discoveryPlan : meetingMode && meetingPlan ? meetingPlan
    : filmMode ? projectElsFilm(progressivePlan, engineState?.matrix) : wordsMode ? wordsPlan : progressivePlan,
  [discoveryMode, discoveryPlan, meetingMode, meetingPlan, filmMode, wordsMode, wordsPlan, progressivePlan, engineState?.matrix]);
  const savedQuality = savedAxisMatches ? matrix.positions?.quality : null;
  const savedMeaning = useMemo(() => {
    if (!savedAxisMatches) return null;
    const savedTerms = new Set((matrix.positions?.findings || []).map(finding => canonicalHebrew(finding.t)));
    return projectSavedCipherMeaning(matrix, sourcePlan.steps.slice(1).filter(step => savedTerms.has(canonicalHebrew(step.label))));
  }, [matrix, sourcePlan, savedAxisMatches]);
  const quality = savedQuality || engineState?.provenance?.quality;
  const qualityStars = Number.isInteger(quality?.stars) && quality.stars >= 1 && quality.stars <= 5 ? quality.stars : null;
  const cameraViewport = () => cameraStageRef.current?.querySelector(".els29-native-matrix-scroll");
  const matrixBusy = ["opening", "verifying", "restoring-findings"].includes(operations.load?.status)
    || [operations.search, operations.findings].some(operation => ["searching", "verifying"].includes(operation?.status));
  const axisVisible = savedLoadComplete || (progressiveLoading && !publicationEntry);
  const paintPlan = matrixFirst && active && !classicOpen && !loadError && axisVisible
    && engineState?.verification?.state === "MATCH" && (compactWorkspace || !matrixBusy)
    ? (compactWorkspace ? cameraAxis : progressivePlan.key) : null;
  const playbackVisible = matrixFirst ? matrixInView && pageVisible : cameraVisible;
  const firstReveal = savedLoadKey !== revealedLoad;
  const matrixEntry = matrixFirst ? !firstReveal || reducedCameraMotion ? "ready"
    : playbackVisible && revealingLoad === savedLoadKey ? "revealing" : "waiting" : undefined;
  useEffect(() => {
    if (!matrixFirst || !paintPlan) return undefined;
    const view = cameraViewport();
    if (!view || typeof IntersectionObserver === "undefined") return undefined;
    const threshold = unifiedWorkspace ? .2 : .5;
    const observer = new IntersectionObserver(([entry]) => {
      setMatrixInView(entry.isIntersecting && entry.intersectionRatio >= threshold);
    }, { threshold });
    observer.observe(view);
    return () => { observer.disconnect(); setMatrixInView(false); };
  }, [matrixFirst, Boolean(paintPlan), savedLoadKey, researchProfile, unifiedWorkspace]);
  useEffect(() => {
    if (!paintPlan || !playbackVisible) return undefined;
    let paintFrame, revealTimer;
    // The load acknowledgement follows restoration. Give the committed grid a
    // paint before starting a timer, and require an actual indexed cell.
    const renderFrame = requestAnimationFrame(() => {
      paintFrame = requestAnimationFrame(() => {
        const view = cameraViewport();
        if (view?.clientWidth && view.clientHeight && view.querySelector("[data-els-index]")) {
          if (firstReveal && publicationEntry) focusElsPresentationStep(view, sourcePlan.steps[0], { nearest: unifiedWorkspace });
          const finish = () => { setRevealedLoad(savedLoadKey); setPaintedPlan(paintPlan); };
          if (firstReveal && !reducedCameraMotion) {
            setRevealingLoad(savedLoadKey);
            revealTimer = setTimeout(finish, 720);
          } else finish();
        }
      });
    });
    return () => {
      cancelAnimationFrame(renderFrame);
      if (paintFrame != null) cancelAnimationFrame(paintFrame);
      clearTimeout(revealTimer);
    };
  }, [paintPlan, playbackVisible, savedLoadKey, firstReveal, reducedCameraMotion, publicationEntry]);
  const presentationReady = !matrixFirst || Boolean(paintPlan && paintedPlan === paintPlan);
  const activePresentation = active && !classicOpen && presentationReady && presentation?.key === presentationPlan.key ? presentation : null;
  const compactPlayback = compactWorkspace && Boolean(activePresentation) && (filmMode || meetingMode || wordsMode);
  const presentationView = compactPlayback && !unifiedWorkspace;
  const inlinePlayer = compactPlayback && unifiedWorkspace;
  const meetingPhase = meetingMode && activePresentation ? presentationPlan.steps[activePresentation.index]?.phase : null;
  const waitingForMeeting = discoveryView && meetingPlan && !reducedCameraMotion && !activePresentation
    && handledCameraAxis.current !== cameraAxis;
  const currentStep = presentationPlan.steps[activePresentation?.index];
  const currentFrameSeconds = currentStep?.seconds ?? (unifiedWorkspace && wordsMode && (currentStep?.axisWord || activePresentation?.index === 0) ? 1.3 : undefined);
  const preparingOpening = unifiedWorkspace && discoveryView && savedAxisMatches && !meetingPlan && dismissedOpening !== cameraAxis
    && !fullscreen && !cameraFullscreen && !reducedCameraMotion && handledCameraAxis.current !== cameraAxis;
  const revealPresentation = tourMode ? null : activePresentation || (preparingOpening ? { mode: "words", index: -1 } : null);
  const stopCameraMove = () => {
    const view = cameraViewport();
    view?.scrollTo({ left: view.scrollLeft, top: view.scrollTop, behavior: "instant" });
  };
  const rememberPresentationView = () => {
    if (!compactWorkspace || presentationReturn.current) return;
    const view = cameraViewport();
    if (view) presentationReturn.current = { axis: cameraAxis, left: view.scrollLeft, top: view.scrollTop, pageTop: window.scrollY };
  };
  const pauseCamera = () => {
    if (unifiedWorkspace && cameraAxis && handledCameraAxis.current !== cameraAxis) setDismissedOpening(cameraAxis);
    if (cameraAxis) handledCameraAxis.current = cameraAxis;
    if (tourMode || wordsMode || discoveryMode) stopCameraMove();
    setPresentation(current => current?.mode === "meeting" || (current?.mode === "discovery" && current.index >= 0)
      ? null : current?.auto ? { ...current, auto: false } : current);
  };
  useLayoutEffect(() => {
    if (compactPlayback || !presentationReturn.current) return;
    const saved = presentationReturn.current;
    presentationReturn.current = null;
    if (saved.axis !== cameraAxis) return;
    cameraViewport()?.scrollTo({ left: saved.left, top: saved.top, behavior: "instant" });
    if (!unifiedWorkspace) {
      window.scrollTo({ top: saved.pageTop, behavior: "instant" });
      watchButton.current?.focus({ preventScroll: true });
    }
  }, [compactPlayback, cameraAxis, unifiedWorkspace]);
  useEffect(() => {
    const stage = cameraStageRef.current?.querySelector(".els29-native-stage");
    if (!stage) return undefined;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const frame = stage.closest("[data-frame-reduced-motion]");
    const sync = () => setReducedCameraMotion(media.matches || frame?.dataset.frameReducedMotion === "true");
    sync();
    const observer = typeof IntersectionObserver === "undefined" ? null
      : new IntersectionObserver(([entry]) => setCameraVisible(entry.isIntersecting && entry.intersectionRatio >= .2), { threshold: .2 });
    observer?.observe(stage);
    const attribute = frame && new MutationObserver(sync);
    attribute?.observe(frame, { attributes: true, attributeFilter: ["data-frame-reduced-motion"] });
    media.addEventListener("change", sync);
    const onVisibility = () => {
      setPageVisible(!document.hidden);
      if (!document.hidden) return;
      stopCameraMove();
      setPresentation(current => current?.mode === "meeting" || (current?.mode === "discovery" && current.index >= 0)
        ? null : current?.auto ? { ...current, auto: false } : current);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer?.disconnect();
      attribute?.disconnect();
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  useEffect(() => {
    const atEnd = activePresentation && activePresentation.index >= presentationPlan.steps.length - 1;
    const finishOpening = atEnd && inlinePlayer && activePresentation.entryPlayback;
    if (presentation && (!activePresentation || (atEnd && !finishOpening && !(wordsMode && progressiveLoading)) || reducedCameraMotion)) {
      setPresentation(current => !activePresentation || (finishOpening && reducedCameraMotion) ? null
        : current?.auto ? { ...current, auto: false } : current);
    }
    if (!activePresentation?.auto || reducedCameraMotion || !playbackVisible || (atEnd && !finishOpening)
      || (atEnd && wordsMode && progressiveLoading)) {
      if ((tourMode || wordsMode || discoveryMode) && (!activePresentation || !playbackVisible || reducedCameraMotion)) stopCameraMove();
      return;
    }
    const seconds = currentFrameSeconds ?? (matrixFirst && tourMode && activePresentation.index === 0 ? 1.2 : activePresentation.seconds);
    const timer = setTimeout(() => setPresentation(current => current === activePresentation
      ? finishOpening ? null : { ...current, index: current.index + 1 } : current), seconds * 1000);
    return () => clearTimeout(timer);
  }, [activePresentation, presentationPlan.key, presentationPlan.steps.length, currentFrameSeconds, reducedCameraMotion, playbackVisible, tourMode, wordsMode, discoveryMode, matrixFirst, progressiveLoading, inlinePlayer]);
  const frameIndex = activePresentation?.index ?? -1;
  const discoveryZoom = discoveryMode ? engineState?.ui?.zoom : null;
  const discoveryFrameVisible = discoveryMode && playbackVisible;
  const widenedDiscoveryFrame = useRef(null);
  const activeWordFrame = wordsMode ? presentationPlan.steps[frameIndex] : null;
  useEffect(() => {
    const target = revealFinding.current;
    if (!target || target.seq !== operations.findings?.requestId) return;
    if (operations.findings.status === "done") {
      const item = [...(findingsStrip.current?.querySelectorAll("[data-els-order-term]") || [])]
        .find(el => canonicalHebrew(el.dataset.elsOrderTerm) === target.term);
      if (item) {
        if (window.matchMedia("(max-width:980px)").matches && activeTool === "findings") closeTool();
        requestAnimationFrame(() => {
          if (item.isConnected) item.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        });
        revealFinding.current = null;
      }
    } else if (["cancelled", "error"].includes(operations.findings.status)) revealFinding.current = null;
  }, [operations.findings, readingFindings]);
  const manualReading = focusedReading?.axis === cameraAxis ? focusedReading : null;
  const axisReadingWord = activeWordFrame?.axisWord ? activeWordFrame
    : activeWordFrame ? null : axisWords[manualReading?.index];
  const highlightedFinding = unifiedWorkspace && (discoveryMode && activePresentation ? currentStep
    : activeWordFrame && !activeWordFrame.axisWord ? activeWordFrame
    : manualReading?.finding ? readingFindings.find(step => step.label === manualReading.finding) : null);
  const highlightedFindingColor = highlightedFinding && (highlightedFinding.color
    || projectFindingColor(engineState?.findings?.find(item => item.t === highlightedFinding.label)?.color, palette));
  useEffect(() => {
    const strip = readingStrip.current;
    if (!activeWordFrame || !strip || strip.scrollWidth <= strip.clientWidth) return;
    const button = strip.querySelector('button[aria-pressed="true"]');
    if (!button) return;
    const viewport = strip.getBoundingClientRect();
    const word = button.getBoundingClientRect();
    const offset = word.left < viewport.left ? word.left - viewport.left : Math.max(0, word.right - viewport.right);
    if (offset) strip.scrollBy({ left: offset, behavior: "instant" });
  }, [activeWordFrame]);
  useEffect(() => {
    if (frameIndex < 0 || !playbackVisible || document.hidden) return;
    const openingFrame = tourMode && frameIndex === 0 && Number.isInteger(openingIntersection);
    const step = presentationPlan.steps[frameIndex], view = cameraViewport();
    const context = discoveryMode && step?.cameraIndices ? { indices: step.cameraIndices, anchor: step.shared } : null;
    if (context && !unifiedWorkspace && !reducedCameraMotion) {
      const frame = `${presentationPlan.key}:${frameIndex}`;
      if (widenedDiscoveryFrame.current !== frame) {
        widenedDiscoveryFrame.current = frame;
        const zoom = clampZoom(discoveryZoom ?? 1);
        const target = clampZoom(elsPresentationZoom(view, context, zoom));
        if (target < zoom - .04) requestControl("zoom-pinch", target);
      }
    }
    focusElsPresentationStep(view, (unifiedWorkspace ? null : context) || (openingFrame ? { indices: [openingIntersection] } : step), {
      smooth: (tourMode || wordsMode || discoveryMode) && !reducedCameraMotion,
      nearest: unifiedWorkspace || filmMode,
    });
  }, [frameIndex, presentationPlan.key, filmMode, tourMode, wordsMode, discoveryMode, openingIntersection, discoveryZoom, discoveryFrameVisible, unifiedWorkspace]);
  useEffect(() => {
    if (!cameraFullscreen) keepDiscoveryFullscreen.current = false;
    if (activePresentation || keepDiscoveryFullscreen.current) return;
    if (cameraFullscreenFallback) setCameraFullscreenFallback(false);
    if (cameraStageRef.current && document.fullscreenElement === cameraStageRef.current) document.exitFullscreen?.().catch(() => {});
  }, [Boolean(activePresentation), cameraFullscreen, cameraFullscreenFallback]);
  useEffect(() => {
    if (!cameraFullscreenFallback) return undefined;
    const previousOverflow = document.documentElement.style.overflow;
    const stage = cameraStageRef.current;
    document.documentElement.style.overflow = "hidden";
    const onKey = event => {
      if (event.key === "Escape") { event.preventDefault(); setCameraFullscreenFallback(false); return; }
      if (event.key !== "Tab") return;
      const controls = [...stage.querySelectorAll('button:not([disabled]),[tabindex="0"]')].filter(node => node.getClientRects().length);
      const current = document.activeElement;
      if (!controls.includes(current) || current === controls.at(event.shiftKey ? 0 : -1)) {
        event.preventDefault();
        controls.at(event.shiftKey ? -1 : 0)?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [cameraFullscreenFallback]);
  const toggleCameraFullscreen = async () => {
    if (cameraFullscreenFallback) { setCameraFullscreenFallback(false); return; }
    if (document.fullscreenElement === cameraStageRef.current) {
      await document.exitFullscreen?.().catch(() => {});
      return;
    }
    try {
      if (cameraStageRef.current?.requestFullscreen) { await cameraStageRef.current.requestFullscreen(); return; }
    } catch { /* On mobile, keep the same matrix in the viewport instead. */ }
    if (unifiedWorkspace) setCameraFullscreenFallback(true);
    else setNotice("מסך מלא אינו זמין כרגע; אפשר להמשיך בהצגה בתוך העמוד.");
  };
  // Fullscreen for the whole ELS surface (matrix, search windows and tool panels). The browser's fullscreen is used when it exists;
  // phones that do not offer it (iOS Safari) get the same layout as a fixed full-viewport surface.
  const enterFullscreen = async () => {
    const node = sectionRef.current;
    nativeFullscreenRef.current = false;
    try {
      if (node?.requestFullscreen) { await node.requestFullscreen(); nativeFullscreenRef.current = true; }
    } catch { nativeFullscreenRef.current = false; }
    setFullscreen(true);
  };
  const exitFullscreen = async () => {
    setFullscreen(false); setFsQueryOpen(false);
    try { if (document.fullscreenElement && document.fullscreenElement === sectionRef.current) await document.exitFullscreen(); } catch { /* already left */ }
  };
  const toggleFullscreen = () => (fullscreen ? exitFullscreen() : enterFullscreen());
  useEffect(() => {
    if (!fullscreen) return undefined;
    // The camera view takes the browser's fullscreen for the stage inside this section and then hands it back; only a fullscreen element
    // outside the section (or none) ends this mode. Before, coming back from the camera left the section fullscreen without its layout.
    const onChange = () => {
      const element = document.fullscreenElement;
      if (nativeFullscreenRef.current && !(element && sectionRef.current?.contains(element))) { setFullscreen(false); setFsQueryOpen(false); }
    };
    const onKey = event => { if (event.key === "Escape" && !nativeFullscreenRef.current && !event.defaultPrevented) { setFullscreen(false); setFsQueryOpen(false); } };
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = previousOverflow;
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);
  useEffect(() => {
    if (fullscreen && (!active || guidedProfile || (!researchProfile && !unifiedWorkspace))) exitFullscreen();
  }, [fullscreen, active, researchProfile, guidedProfile, unifiedWorkspace]);
  const highlightVerse = (verse) => {
    const projected = projectVerseWords(verse);
    if (!projected) { setVerseHighlight(null); setNotice("אין כרגע התאמה מלאה בין מילות הפסוק לאותיות המטריצה."); return; }
    if (guidedProfile) setGuidedMatrixOpen(true);
    verseReadRef.current = true;setVerseRead(true);setVerseHighlight(projected);
  };
  const toggleVerseRead = () => {
    const enabled = !verseReadRef.current;
    verseReadRef.current = enabled;setVerseRead(enabled);
    if (!enabled) setVerseHighlight(null);
    else if (lensResult?.ok && lensResult.lens === "letter-context") highlightVerse(lensResult.verse);
  };
  const [shortSkipView, setShortSkipView] = useState("reading");
  const toolRailRef = useRef(null);
  const panelRef = useRef(null);
  const resultsScrollRequest = useRef(null);
  const queryRef = useRef(null);
  useLayoutEffect(() => {
    if (!anchoredMatrixPanel) return undefined;
    const stage = cameraStageRef.current?.querySelector(".els29-native-stage");
    const panel = panelRef.current;
    if (!stage || !panel) return undefined;
    const measure = () => {
      const height = stage.getBoundingClientRect().height;
      if (height > 0) panel.style.setProperty("--els29-inspector-height", `${height}px`);
    };
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    observer?.observe(stage);
    measure();
    return () => { observer?.disconnect(); panel.style.removeProperty("--els29-inspector-height"); };
  }, [anchoredMatrixPanel]);
  useEffect(() => {
    const section = sectionRef.current;
    const viewport = window.visualViewport;
    if (!active || (!unifiedWorkspace && activeTool !== "research") || !section || !viewport) return undefined;
    const update = () => {
      const focused = document.activeElement;
      if (section.contains(focused) && window.matchMedia("(max-width:980px)").matches
        && keyboardOpen({ innerHeight: window.innerHeight, visualHeight: viewport.height, active: focused })) {
        section.style.setProperty("--els29-keyboard-inset", `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`);
        section.style.setProperty("--els29-keyboard-available", `${viewport.height}px`);
      } else {
        section.style.removeProperty("--els29-keyboard-inset");
        section.style.removeProperty("--els29-keyboard-available");
      }
    };
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    section.addEventListener("focusin", update);
    section.addEventListener("focusout", update);
    update();
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      section.removeEventListener("focusin", update);
      section.removeEventListener("focusout", update);
      section.style.removeProperty("--els29-keyboard-inset");
      section.style.removeProperty("--els29-keyboard-available");
    };
  }, [active, unifiedWorkspace, activeTool]);
  const panelTriggerRef = useRef(null);
  const discoveryTriggerRef = useRef(null);
  const discoveryToolRef = useRef(null);
  const toolActionsRef = useRef(null);
  useLayoutEffect(() => {
    const requestId = resultsScrollRequest.current;
    if (!active || activeTool !== "results" || requestId == null || operations.search?.requestId !== requestId) return undefined;
    // The result panel and the new matrix enter the layout together. Align the committed panel, not the geometry from the preceding search.
    const frame = requestAnimationFrame(() => {
      resultsScrollRequest.current = null;
      if (fullscreen || anchoredMatrixPanel || !window.matchMedia("(max-width:980px)").matches) return;
      const panel = panelRef.current?.querySelector("#els29-context-panel");
      if (panel?.getClientRects().length) panel.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [active, activeTool, operations.search, anchoredMatrixPanel, fullscreen]);
  const panelOffScreen = () => {
    const rect = panelRef.current?.getBoundingClientRect();
    return Boolean(rect) && rect.height > 0 && (rect.top > window.innerHeight - 140 || rect.bottom < 140);
  };
  const openTool = (tool, trigger, focusWord = false) => {
    if (trigger) {
      const triggerRef = tool === "discovery" ? discoveryTriggerRef : panelTriggerRef;
      triggerRef.current = trigger;
    }
    setClassicOpen(false);
    if (unifiedWorkspace && fullscreen) {
      pauseCamera();
      setPresentation(null);
    }
    if (tool !== activeTool) setMatrixPanelExpanded(false);
    if (tool === "discovery") {
      if (unifiedWorkspace) setActiveTool(null);
      setLexiconVisited(true); setFsQueryOpen(false); setResearchToolsOpen(true);
      if (trigger) requestAnimationFrame(() => researchToolsRef.current?.scrollIntoView({ block: "nearest" }));
      return;
    }
    if (fullscreen && trigger) setFsQueryOpen(false);
    if (quickDiscoveryOpen) {
      setQuickDiscoveryOpen(false);
      setResearchToolsOpen(false);
    }
    setActiveTool(tool);
    if (trigger) requestAnimationFrame(() => {
      const openingAttached = unifiedWorkspace && !fullscreen && !cameraFullscreen && (tool === "findings" || tool === "results");
      const narrow = window.matchMedia("(max-width:980px)").matches;
      if (review && openingAttached && narrow && tool === "findings") {
        panelRef.current?.scrollIntoView({block:"start",behavior:"instant"});
      } else if (openingAttached && narrow && trigger.closest(".els29-matrix-secondary-tools")) {
        const tools = trigger.closest(".els29-matrix-secondary-tools").getBoundingClientRect();
        const top = panelRef.current?.getBoundingClientRect().top;
        if (top && tools.bottom > top) {
          window.scrollBy({ top: tools.bottom - top + 8, behavior: "instant" });
        }
      } else if (openingAttached && !narrow) {
        const stage = cameraStageRef.current?.querySelector(".els29-native-stage");
        const stageTop = stage?.getBoundingClientRect().top;
        if (stage && (stageTop < parseFloat(getComputedStyle(stage).scrollMarginTop) || stageTop > window.innerHeight - 140)) {
          stage.scrollIntoView({ block: "start", behavior: "instant" });
        }
      } else if (!fullscreen && !openingAttached && !(narrow && tool === "research") && (narrow || panelOffScreen())) {
        panelRef.current?.querySelector("#els29-context-panel")?.scrollIntoView({ block: "start", behavior: "instant" });
      }
      const wordForm = focusWord && panelRef.current?.querySelector(".els29-native-finding-add");
      if (wordForm) {
        wordForm.scrollIntoView({ block: "center", behavior: "instant" });
        wordForm.querySelector("input")?.focus({ preventScroll: true });
        const button = wordForm.querySelector("button");
        // An explicit jump gets one short cue, never an automatic search or a permanent blink.
        button?.getAnimations().filter(animation => animation.id === "els29-find-word-cue").forEach(animation => animation.cancel());
        const ring = { outline: "2px solid var(--s29-focus-ring)", outlineOffset: "3px", opacity: 1 };
        const reduced = window.matchMedia("(prefers-reduced-motion:reduce)").matches
          || wordForm.closest('[data-frame-reduced-motion="true"]');
        button?.animate(reduced ? [ring, ring] : [{ ...ring, opacity: .55 }, ring, { ...ring, opacity: .55 }, ring],
          { id: "els29-find-word-cue", duration: 1600, easing: "ease-in-out" });
      } else panelRef.current?.querySelector('[aria-label="סגור כלי מטריצה"]')?.focus({ preventScroll: true });
    });
  };
  const closeTool = () => {
    setActiveTool(null);
    setMatrixPanelExpanded(false);
    panelTriggerRef.current?.focus({ preventScroll: true });
  };
  const closeDiscoveryDetails = () => {
    setResearchToolsOpen(false);
    setQuickDiscoveryOpen(false);
    setMatrixPanelExpanded(false);
    const trigger = discoveryTriggerRef.current;
    (trigger?.getClientRects().length ? trigger : discoveryToolRef.current)?.focus({ preventScroll: true });
  };
  toolActionsRef.current = {
    search: () => {
      setClassicOpen(false);
      queryRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
      queryRef.current?.querySelector("input")?.focus({ preventScroll: true });
    },
    // Pressing the tool that is already open closes it on a wide screen, unless the panel is out of view: then the press brings it into view.
    select: (tool, trigger) => activeTool === tool && !classicOpen && window.matchMedia("(min-width:981px)").matches && !panelOffScreen() ? closeTool() : openTool(tool, trigger),
  };
  const sideRail = researchProfile && !guidedProfile;   // research mode only; the classic matrix keeps its current layout
  const foldOptionList = useMemo(() => foldOptionsFor(engineState?.axis?.skip, engineState?.axis?.length)
    .filter(option => option.m === 1 && option.between <= 4), [engineState?.axis?.skip, engineState?.axis?.length]);
  const foldOption = foldOptionList.find(option => option.width === foldWidth) || foldOptionList.find(option => option.base) || foldOptionList[0];
  const foldActive = sideRail && foldOption && !foldOption.base;
  const foldIdentity = `${engineState?.scope}|${engineState?.axis?.hitId || ""}`;
  useEffect(() => { setFoldWidth(null); setFoldRequest(null); setFoldResponse(null); setDistantFinding(null); }, [foldIdentity]);
  const displayedDistant = distantFinding?.axis === foldIdentity && engineState?.findings?.find(f => f.t === distantFinding.term);
  const focusHit = displayedDistant && [...displayedDistant.hits, ...(displayedDistant.sourceHits || [])]
    .find(h => h.hitId === distantFinding.hitId && h.shown && (h.verified || h.kind === "source-sequence"));
  const projectedOption = foldActive ? foldOption : focusHit ? foldOptionList.find(option => option.base) : null;
  const expectedFocus = focusHit?.hitId || engineState?.axis?.hitId;
  const foldBand = foldResponse?.bands?.[0];
  const foldScanWindow = projectedOption ? (
    foldResponse?.ok && foldBand && foldRequest && foldRequest.foldWindowId === foldResponse.target?.foldWindowId
      && foldResponse.width === projectedOption.width && foldRequest.axisHitId === engineState.axis?.hitId
      && foldRequest.initialFocus === expectedFocus
      && foldRequest.scope === engineState.scope
      ? { id: foldRequest.foldWindowId, rowGap: projectedOption.between, marks: foldBand.marks, geometry: {
        S: foldResponse.width, r0: foldResponse.r0, r1: foldResponse.r1, c0: foldBand.c0, cw: foldBand.c1 - foldBand.c0 + 1,
      } }
      : null
  ) : undefined;
  const restoreJourney = !!researchLoad?.hitId && engineState?.axis?.hitId === researchLoad?.hitId
    && engineState?.verification?.corpus_id === researchLoad?.corpusId;
  const projectionKey = restoreJourney ? researchLoad.researchNonce : savedAxisMatches && !researchLoad ? savedLoadKey : null;
  const restoreProjection = projectionKey ? normalizeElsReturnProjection(
    restoreJourney ? researchLoad.matrixProjection : matrix?.positions?.view?.matrixProjection, engineState?.axis) : null;
  useEffect(() => {
    if (!projectionKey || !restoreProjection || restoredProjectionRef.current === projectionKey) return;
    restoredProjectionRef.current = projectionKey;
    setFoldWidth(restoreProjection.width);
  }, [projectionKey, foldIdentity, restoreProjection?.width]);
  const returnProjection = foldActive && foldScanWindow ? {
    kind: "row-spacing", width: foldOption.width, rowGap: foldOption.between,
    r0: foldResponse.r0, r1: foldResponse.r1, c0: foldBand.c0, c1: foldBand.c1,
  } : null;
  const returnProjectionKey = JSON.stringify(returnProjection);
  const matrixView = { classicGlyphs, heightExpanded, shortSkipView,
    ...(returnProjection ? { matrixProjection: returnProjection } : {}) };
  useEffect(() => {
    if (active) elsResearchOperation?.observeElsProjection?.(engineState, returnProjection);
  }, [active, engineState, returnProjectionKey, elsResearchOperation?.observeElsProjection]);
  const submitReading = (context, options = {}) => onRazielMatrix?.(context, {
    ...options, returnSnapshot: captureElsResearchReturn(engineState, returnProjection),
  });
  const dockProjection = useMemo(() => ({
    surface: "els",
    actions: [
      ...(guidedProfile
        ? [["results", "הגילוי", "גילוי", "posts"], ["findings", "מקור וממצאים", "מקור", "els"], ["research", "שמירת הגילוי", "שמירה", "books"]]
        : [["findings", "סריקה וממצאים", "סריקה", "els"], ["results", "תוצאות", "תוצאות", "posts"], ["research", "שמירה", "שמירה", "books"]]).map(([id, label, shortLabel, icon]) => ({
        id, label, shortLabel, icon, expanded: !classicOpen && activeTool === id,
        controls: "els29-context-panel", onSelect: (trigger) => toolActionsRef.current.select(id, trigger),
      })),
    ],
  }), [activeTool, classicOpen, guidedProfile]);
  const hasSystemDock = useSystemToolDock2029(active && !unifiedWorkspace && !discoveryView && !presentationView ? dockProjection : null);
  useEffect(() => {
    if (!active || (!activeTool && !anchoredMatrixPanel) || classicOpen || (discoveryView && !anchoredMatrixPanel) || presentationView) return;
    const onKey = (event) => {
      if (event.target.closest?.('[role="dialog"]')) return;
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        if (activeTool) closeTool();
        else closeDiscoveryDetails();
      }
    };
    const onOutside = (event) => {
      if (anchoredMatrixPanel || window.matchMedia("(max-width:980px)").matches || event.target.closest?.(".sod29-command-island,.els29-matrix-view-actions,.els29-native-side-rail")) return;
      if (panelPinned || panelRef.current?.contains(event.target) || toolRailRef.current?.contains(event.target)) return;
      setActiveTool(null);
    };
    const onResize = () => {
      if (fullscreen || anchoredMatrixPanel || activeTool === "research" || !window.matchMedia("(max-width:980px)").matches) return;
      const panel = panelRef.current?.querySelector("#els29-context-panel");
      // Keep the tool being used visible when the phone viewport shrinks; do not pull readers back from the matrix.
      if (panel?.contains(document.activeElement)) panel.scrollIntoView({ block: "start", behavior: "instant" });
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
      window.removeEventListener("resize", onResize);
    };
  }, [active, activeTool, anchoredMatrixPanel, classicOpen, panelPinned, fullscreen, discoveryView, presentationView]);
  const [notice, setNotice] = useState("");
  const [accountRequired, setAccountRequired] = useState(false);
  const [controlRequest, setControlRequest] = useState(null);
  const controlSeqRef = useRef(0);
  const [searchRequest, setSearchRequest] = useState(null);
  const [cancelRequest, setCancelRequest] = useState(null);
  const searchSeqRef = useRef(0);
  const [findingsRequest, setFindingsRequest] = useState(null);
  const findingsSeqRef = useRef(0);
  const [findingControlRequest, setFindingControlRequest] = useState(null);
  const [contextRequest, setContextRequest] = useState(null);
  const [saveRequest, setSaveRequest] = useState(null);
  const [savePending, setSavePending] = useState(false);
  const [saveResult, setSaveResult] = useState(null);
  const [workspaceRequest, setWorkspaceRequest] = useState(null);
  const actionSeqRef = useRef(0);
  const [crossOpen, setCrossOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const openedAdvancedRequest = useRef(null);
  useEffect(() => {
    if (!advancedSearch || !advancedSearchRequestKey || !researchProfile || guidedProfile || openedAdvancedRequest.current === advancedSearchRequestKey) return;
    openedAdvancedRequest.current = advancedSearchRequestKey;
    setAdvancedSelected(true); setAdvancedOpen(true);
  }, [advancedSearchRequestKey, researchProfile, guidedProfile]);
  const advancedSearchOpen = Boolean(advancedSearch) && researchProfile && !guidedProfile && advancedOpen;
  const [pairPlannerOpen, setPairPlannerOpen] = useState(false);
  const crossSearchOpen = researchProfile && crossOpen;
  const [crossTerm, setCrossTerm] = useState("");
  const [crossThirdTerm, setCrossThirdTerm] = useState("");
  const [thirdRequired, setThirdRequired] = useState(false);
  const lastSearchKindRef = useRef(null);
  // The search form was edited after the last submit. Such a draft is the person's next search: a result that arrives meanwhile does not
  // rewrite it, and it can be submitted while the previous search still runs (the new request supersedes the old one in the engine).
  const [draftDirty, setDraftDirty] = useState(false);
  const draftDirtyRef = useRef(false);
  const markDraft = dirty => { draftDirtyRef.current = dirty; setDraftDirty(dirty); };
  useEffect(() => { if (matrix) lastSearchKindRef.current = null; }, [matrix]);
  const [crossRadius, setCrossRadius] = useState(18);
  const [crossLetterGap, setCrossLetterGap] = useState(0);
  const [windowSize, setWindowSize] = useState("small");
  const draftOwner = user?.is_anonymous ? null : user?.id ?? null;
  const draftRecord = matrix?.id ?? null;
  const allowGuestDraft = draftRecord === null || matrix?.visibility === "public";
  const draftContext = JSON.stringify([draftOwner, draftRecord]);
  const [allowedDraftContext, setAllowedDraftContext] = useState(null);
  const draftOptIn = allowedDraftContext === draftContext && !authLoading;
  const [draftOffer, setDraftOffer] = useState(null);
  const [draftForm, setDraftForm] = useState(null);
  const [draftWarning, setDraftWarning] = useState(false);
  const draftTarget = `/code?mode=${researchProfile ? "research" : "classic"}${draftRecord ? `&record=${encodeURIComponent(draftRecord)}` : ""}`;
  useEffect(() => {
    setAllowedDraftContext(null); setDraftRestore(null); setDraftForm(null); setDraftWarning(false);
    setDraftOffer(authLoading ? null : readElsDraft(() => window.sessionStorage, draftOwner, draftRecord, allowGuestDraft));
  }, [authLoading, draftOwner, draftRecord, allowGuestDraft]);
  useEffect(() => {
    if (!draftOptIn || draftOffer || (draftRestore?.item && completedLoadKey !== elsMatrixLoadKey(null, draftRestore.item))) return;
    const form = draftForm?.hitId === engineState?.axis?.hitId ? draftForm : null;
    const success = writeElsDraft(() => window.sessionStorage, { owner: draftOwner, record: draftRecord },
      engineState, { query, crossTerm, crossThirdTerm, crossOpen, thirdRequired, crossRadius, crossLetterGap, windowSize },
      matrixView, form);
    setDraftWarning(!success);
  }, [draftOptIn, draftOffer, draftRestore, completedLoadKey, draftOwner, draftRecord, draftForm, engineState, query, crossTerm,
    crossThirdTerm, crossOpen, thirdRequired, crossRadius, crossLetterGap, windowSize, classicGlyphs, heightExpanded, shortSkipView, returnProjectionKey]);
  const restoreLocalDraft = () => {
    if (!draftOffer) return;
    const { input, item, view, form } = draftOffer;
    setDraftRestore({ item: item && { ...item, researchNonce: "local-recovery" }, form, owner: draftOwner, record: draftRecord });
    if (input) {
      markDraft(true); setQuery(input.query || ""); setCrossTerm(input.crossTerm || ""); setCrossThirdTerm(input.crossThirdTerm || "");
      setCrossOpen(input.crossOpen === true); setThirdRequired(input.thirdRequired === true); setCrossRadius(input.crossRadius ?? 18);
      setCrossLetterGap(input.crossLetterGap ?? 0); setWindowSize(input.windowSize ?? "small");
    }
    setClassicGlyphs(view?.classicGlyphs === true); setHeightExpanded(view?.heightExpanded === true);
    setShortSkipView(view?.shortSkipView === "columns" ? "columns" : "reading");
    setDraftForm(form); setDraftOffer(null); setAllowedDraftContext(draftContext);
    if (item) { setResearchOpen(true); setActiveTool("research"); }
  };
  const discardLocalDraft = () => {
    clearElsDraft(() => window.sessionStorage, draftOwner, draftRecord, allowGuestDraft);
    setAllowedDraftContext(null); setDraftOffer(null); setDraftWarning(false);
  };
  const crossRadiusDraftRef = useRef({ edited: false, revision: 0, submitted: null });
  const [lensRequest, setLensRequest] = useState(null);
  const lensRequestRef = useRef(null);
  lensRequestRef.current = lensRequest;
  const [researchInspectionResponse, setResearchInspectionResponse] = useState(null);
  const lensSeqRef = useRef(0);
  const [lensResult, setLensResult] = useState(null);
  const [lensPending, setLensPending] = useState(false);
  const [selectedLetterIndex, setSelectedLetterIndex] = useState(null);
  const [selectedFinding, setSelectedFinding] = useState(null);
  const guidedContextRef = useRef(null);
  const guidedLensSeqRef = useRef(0);
  const guidedSourceQueueRef = useRef(null);
  const guidedSourceActiveRef = useRef(false);
  const guidedDeferredInspectionRef = useRef(null);
  const [guidedSourceActive, setGuidedSourceActive] = useState(false);
  const [guidedRun, setGuidedRun] = useState({ key: "", inspections: [], approvedBatches: 1, pendingHitId: null });
  useEffect(() => {
    if (!matrix) return;
    setQuery(matrix.search_term || "");setClassicOpen(false);setLoadError(null);
    setResearchOpen(false);
    if (unifiedWorkspace) {
      setActiveTool(null);
      setMatrixPanelExpanded(false);
      setQuickDiscoveryOpen(false);
      if (!discoveryId) setResearchToolsOpen(false);
    }
    setSearchRequest(null);setFindingsRequest(null);setOperations({ search: null, findings: null });
    setSaveResult(null);
    const view = matrix.positions?.view || {};
    setClassicGlyphs(view.classicGlyphs === true);setHeightExpanded(view.heightExpanded === true);
    setShortSkipView(view.shortSkipView === "columns" ? "columns" : "reading");
  }, [matrix?.id]);

  const activeScope = engineState?.scope === "tanakh" ? "tanakh" : "torah";
  const [draftScope, setDraftScope] = useState(null);
  const queryScope = unifiedWorkspace ? draftScope ?? activeScope : activeScope;
  useEffect(() => { if (matrix?.id) setDraftScope(null); }, [matrix?.id]);

  const resetReadContext = ({ preserveGuidedSource = false } = {}) => {
    if (!preserveGuidedSource) {
      guidedSourceQueueRef.current = null;guidedSourceActiveRef.current = false;guidedDeferredInspectionRef.current = null;setGuidedSourceActive(false);
    }
    ++lensSeqRef.current;
    setLensRequest(null);
    setLensResult(null);
    setLensPending(false);
    setSelectedLetterIndex(null);
    setVerseHighlight(null);setPresentation(null);
  };
  const resetGuidedRun = () => {
    ++guidedLensSeqRef.current;
    setGuidedRun({ key: "", inspections: [], approvedBatches: 1, pendingHitId: null });
  };
  const selectFinding = (selection) => {
    setSelectedFinding(selection);
    resetReadContext();
  };

  // origin: "user" for a search the person asked for; "command" for one started by a research load. The page drops older loads and
  // opens a new subject only for the first.
  const pendingSearchKey = useRef(null);
  const historyRequests = useRef({});
  const trackSearch = (kind, seq, searchKind, terms, scope, window) => {
    if (!review || !terms?.length) return;
    const state = engineStateRef.current;
    const request = { id: "els:search:" + crypto.randomUUID(), kind, seq, searchKind,
      term: terms.join(" × "), terms, scope, window, startedAt: Date.now(),
      engine: state?.verification?.policy || "ADAPTIVE_CAPPED_V1",
      corpusId: kind === "findings" ? state?.verification?.corpus_id : review.corpus(scope),
      axis: kind === "findings" ? state?.axis?.hitId : null };
    stopTrackedSearch(kind);
    historyRequests.current[kind] = request;
    review.record(request,{kind,requestId:seq,status:"searching"});
  };
  const stopTrackedSearch = kind => {
    const pending = historyRequests.current[kind];
    if (!pending) return;
    review?.record(pending,{kind,requestId:pending.seq,status:"cancelled"});
    delete historyRequests.current[kind];
  };
  useEffect(() => () => { stopTrackedSearch("search"); stopTrackedSearch("findings"); }, []);
  const requestSearch = (kind, payload = {}, origin = "user") => {
    const key = JSON.stringify([kind, payload, windowSize]);
    if (pendingSearchKey.current?.key === key) return;
    pendingSearchKey.current = { key, seq: searchSeqRef.current + 1 };
    lastSearchKindRef.current = kind;
    markDraft(false);
    setFsQueryOpen(false);
    onSearchStart?.(kind, payload, origin);
    resetReadContext();
    setLoadError(null);
    setNotice("");
    setAccountRequired(false);
    setClassicOpen(false);
    resetGuidedRun();
    ++findingsSeqRef.current;
    const seq = ++searchSeqRef.current;
    stopTrackedSearch("findings");
    trackSearch("search",seq,kind,payload.terms || [payload.axis,payload.term].filter(Boolean),
      payload.scope || activeScope, payload.windowSize || windowSize);
    const tracker = beginTelemetry("search",seq,{scope:payload.scope||engineStateRef.current?.scope});
    setOperations({ search: { kind: "search", searchKind: kind, requestId: seq, status: "searching", startedAt: Date.now(), previousAxis: engineStateRef.current?.axis?.hitId, payload }, findings: null });
    setActiveTool("results");
    setSearchRequest({ kind, windowSize, ...payload, seq, interactionId: tracker.operationId });
  };

  useEffect(() => {
    if (researchLoad?.researchCommand !== true || researchLoad.contract !== "els_anchor_context_request_v1") return;
    if (guidedContextRef.current?.nonce === researchLoad.researchNonce) return;
    const term = safeGuidedAxis(researchLoad.term);
    if (!term) return;
    const searchMode = ["crossed_pair", "crossed_three"].includes(researchLoad.searchMode) ? researchLoad.searchMode : "anchor_context";
    const requestedAxes = Array.isArray(researchLoad.axes) ? researchLoad.axes.map(safeGuidedAxis).filter(Boolean).slice(0, 3) : [term];
    const secondaryAxis = searchMode === "crossed_pair" ? requestedAxes[1] : "";
    if (searchMode === "crossed_pair" && !secondaryAxis) return;
    if (searchMode === "crossed_three" && (requestedAxes.length !== 3 || requestedAxes[0] !== term)) return;
    guidedContextRef.current = {
      nonce: researchLoad.researchNonce,
      anchorTerm: term,
      anchorKey: canonicalHebrew(term),
      searchMode,
      axes: requestedAxes,
      scope: researchLoad.scope === "tanakh" ? "tanakh" : "torah",
      terms: safeGuidedContextTerms(researchLoad.contextTerms),
      goal: researchLoad.discoveryGoal || null,
    };
    setQuery(term);
    setCrossTerm(secondaryAxis);
    setCrossThirdTerm("");
    setCrossOpen(searchMode === "crossed_pair");
    if (searchMode === "crossed_three") {
      requestSearch("cross-three", { terms: requestedAxes, scope: researchLoad.scope === "tanakh" ? "tanakh" : "torah", radius: 18 }, "command");
    } else if (searchMode === "crossed_pair") {
      requestSearch("cross", { axis: term, term: secondaryAxis, scope: researchLoad.scope === "tanakh" ? "tanakh" : "torah", radius: 18 }, "command");
    } else {
      requestSearch("regular", { term, scope: researchLoad.scope === "tanakh" ? "tanakh" : "torah" }, "command");
    }
  }, [researchLoad?.researchNonce]);
  useEffect(() => {
    if (researchLoad?.guidedDiscovery === true) setGuidedMatrixOpen(false);
  }, [researchLoad?.researchNonce]);

  const requestFindingsChange = (findings, { preserveRead = false, pending = false, foldSearch, searchTerm } = {}) => {
    if (!Array.isArray(findings)) return;
    const previousTerms = (engineStateRef.current?.findings || []).map((finding) => finding.t);
    const membershipChanged = findings.length !== previousTerms.length || findings.some((finding) => !previousTerms.includes(finding.t));
    if (membershipChanged && !preserveRead) resetReadContext();
    const seq = ++findingsSeqRef.current;
    if (review && searchTerm) {
      const current = engineStateRef.current;
      pending = true;
      trackSearch("findings",seq,"window",[searchTerm],current.scope,returnProjection || current.geometry);
      findings = findings.map(w => canonicalHebrew(w.t) === canonicalHebrew(searchTerm) ? {...w,researchQuery:true} : w);
    } else stopTrackedSearch("findings");
    const tracker = membershipChanged || pending || foldSearch ? beginTelemetry("findings",seq) : null;
    if (membershipChanged || pending || foldSearch) setOperations((current) => ({ ...current, findings: { kind: "findings", requestId: seq, status: "searching", startedAt: Date.now() } }));
    if (foldSearch) revealFinding.current = { term: canonicalHebrew(foldSearch.term), seq };
    setFindingsRequest({ findings, seq, foldSearch, interactionId: tracker?.operationId });
    return seq;
  };

  const handleOperation = (operation) => {
    const kind = operation?.kind;
    if(kind==='load'&&operation.status==='opening'&&telemetryOperations.current.load?.requestId!==operation.requestId)beginTelemetry('load',operation.requestId,{interactionId:operation.interactionId});
    const observed=telemetryOperations.current[kind];
    if(observed?.requestId===operation.requestId)observed.tracker.update(operation.status,{partial:operation.partial,count:operation.found,reason:operation.reason});
    if (kind === "load") {
      if (operation.status === "opening") {
        setLoadError(null); setNotice(""); setDistantFinding(null);
        setCompletedLoadKey(null); setPaintedPlan(null); setRevealingLoad(null); setRevealedLoad(null);
      }
      if (operation.status === "done") setCompletedLoadKey(operation.requestId);
      setOperations(current => ({ ...current, load: operation }));
      return;
    }
    if (kind !== "search" && kind !== "findings") return;
    const expected = kind === "search" ? searchSeqRef.current : findingsSeqRef.current;
    if (operation.requestId !== expected) return;
    const tracked = historyRequests.current[kind];
    if (tracked?.seq === expected && ["done","empty","error","cancelled"].includes(operation.status)) {
      review?.record(tracked,operation);
      delete historyRequests.current[kind];
    }
    setOperations((current) => ({ ...current, [kind]: { ...current[kind], ...operation, startedAt: current[kind]?.startedAt || Date.now() - (operation.elapsedMs || 0) } }));
    if (kind === "search" && operation.status === "error") setNotice(operation.message || "החיפוש לא הושלם. נסו שוב.");
    if (kind === "search" && operation.status === "done" && operation.partial) setNotice(operation.message || "החיפוש נעצר. מוצג מה שנמצא עד העצירה.");
    if (kind === "search" && operation.status === "cancelled") setNotice("החיפוש בוטל.");
    if (kind === "search" && operation.status === "empty") setNotice(["cross", "cross-three"].includes(lastSearchKindRef.current)
      ? "לא נמצא מפגש בין המונחים בסריקה הזאת. אפשר להגדיל את החלון או את המרחק, או לשנות מונח ולחפש שוב."
      : "לא נמצאו מופעים בסריקה הזאת. אפשר לשנות את המונח ולנסות שוב.");
    if (kind === "search" && ["done", "empty", "error", "cancelled"].includes(operation.status)) {
      if (pendingSearchKey.current?.seq === operation.requestId) pendingSearchKey.current = null;
      resultsScrollRequest.current = operation.requestId;
      openTool("results");
    }
  };

  useEffect(() => {
    if (engineReady || !searchRequest) return;
    const timer = setTimeout(() => {
      setSearchRequest(null);
      handleOperation({ kind: "search", requestId: searchRequest.seq, status: "error", reason: "timeout",
        message: "כלי החיפוש לא נטען בזמן. אפשר לנסות שוב." });
    }, 20000);
    return () => clearTimeout(timer);
  }, [engineReady, searchRequest]);

  const submit = (event) => {
    event?.preventDefault?.();
    if (crossSearchOpen) { submitCross(); return; }
    const term = clean(query);
    if (term.length < 2) {
      setNotice("כתבו לפחות שתי אותיות.");
      return;
    }
    logSearch(term, null, "els");
    requestSearch("regular", { term, scope: queryScope });
  };

  const switchScope = (scope) => {
    if (unifiedWorkspace) { setDraftScope(scope); return; }
    if (crossSearchOpen) { submitCross(scope); return; }
    const term = clean(query) || clean(engineState?.termRaw || engineState?.term);
    if (term.length < 2) {
      setNotice("בחרו מונח ואז עברו בין תורה לכל התנ״ך.");
      return;
    }
    requestSearch("regular", { term, scope });
  };

  const submitCross = (scope = queryScope, {
    axis = clean(query) || clean(engineState?.termRaw || engineState?.term),
    term = clean(crossTerm),
    third = clean(crossThirdTerm),
  } = {}) => {
    if (axis.length < 2 || term.length < 2) {
      setNotice("להצלבה צריך שני מונחים של לפחות שתי אותיות.");
      return;
    }
    if (third) {
      const terms = [axis, term, third], keys = terms.map(canonicalHebrew);
      if (keys.some(key => key.length < 2 || key.length > 12) || new Set(keys).size !== 3) {
        setNotice("להצלבה משולשת נדרשים שלושה מונחים שונים, בני 2–12 אותיות כל אחד.");
        return;
      }
      requestSearch("cross-three", { terms, thirdRequired, scope, radius: crossRadius, maxLetterGap: crossLetterGap });
      return;
    }
    crossRadiusDraftRef.current.submitted = { value: crossRadius, revision: crossRadiusDraftRef.current.revision };
    requestSearch("cross", { axis, term, scope, radius: crossRadius, maxLetterGap: crossLetterGap });
  };

  const failedExpression = operations.search?.searchKind === "regular" && operations.search.status === "empty"
    && !operations.search.partial && !guidedProfile && unifiedWorkspace
    ? clean(operations.search.payload?.term).split(/\s+/) : [];
  const crossSuggestion = failedExpression.length === 2 && failedExpression.every(word => canonicalHebrew(word).length >= 2)
    && canonicalHebrew(failedExpression[0]) !== canonicalHebrew(failedExpression[1]) ? failedExpression : null;

  const handleEngineState = (next) => {
    const previous = engineStateRef.current;
    if (previous?.axis?.hitId !== next?.axis?.hitId || previous?.scope !== next?.scope || previous?.term !== next?.term || next?.status !== "ok") {
      resetReadContext({ preserveGuidedSource: Boolean(guidedSourceQueueRef.current) });
      if (previous?.axis?.hitId !== next?.axis?.hitId || previous?.scope !== next?.scope || previous?.term !== next?.term) {
        ++findingsSeqRef.current;
        setOperations((current) => ({ ...current, findings: null }));
      }
    }
    if (next?.termRaw && !draftDirtyRef.current && !(["cross-three", "cross-three-continue"].includes(lastSearchKindRef.current) && next?.search?.mode === "cross-free") && (next.termRaw !== previous?.termRaw || next?.search?.crossA !== previous?.search?.crossA)) setQuery(next.search?.mode === "cross-simple" ? next.search.crossA : next.termRaw);
    if (next?.ui?.windowRequested !== previous?.ui?.windowRequested && ["small", "medium", "large"].includes(next?.ui?.windowRequested)) setWindowSize(next.ui.windowRequested);
    const canonicalRadius = Number(next?.search?.crossRadius);
    if (Number.isInteger(canonicalRadius) && canonicalRadius >= 2 && canonicalRadius <= 20) {
      const draft = crossRadiusDraftRef.current;
      const submitted = draft.submitted;
      if (submitted?.value === canonicalRadius) {
        if (submitted.revision === draft.revision) {
          setCrossRadius(canonicalRadius);
          draft.edited = false;
        }
        draft.submitted = null;
      } else if (!draft.edited && canonicalRadius !== previous?.search?.crossRadius) {
        setCrossRadius(canonicalRadius);
      }
    }
    engineStateRef.current = next;
    setEngineState(next);
  };

  const requestControl = (action, value, { suppressScroll = false, preserveGuidedSource = false, revealGuidedMatrix = true } = {}) => {
    if (!action) return;
    if (guidedProfile && revealGuidedMatrix && ["occurrence-select", "meeting-select"].includes(action)) setGuidedMatrixOpen(true);
    if (action === "occurrence-prev" || action === "occurrence-next" || action === "meeting-select" || action === "occurrence-select") {
      resetReadContext({ preserveGuidedSource });
      ++findingsSeqRef.current;
      setOperations((current) => ({ ...current, findings: null }));
    }
    if (action === "finding-radius" || action === "finding-count") resetReadContext();
    setControlRequest({ action, ...(value === undefined ? {} : { value }), seq: ++controlSeqRef.current });
    if (!suppressScroll && ["occurrence-select", "meeting-select"].includes(action)) requestAnimationFrame(() => {
      if (window.matchMedia("(max-width:980px)").matches) cameraStageRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  };

  const requestLens = (lens, target = {}, { revealTool = true } = {}) => {
    // The existing inspector remains the default; Guided may project the same exact lens inline.
    setClassicOpen(false);
    if (revealTool) openTool("findings");
    const seq = ++lensSeqRef.current;
    beginTelemetry("lens",seq);
    setLensResult(null);
    setLensPending(true);
    setLensRequest({ lens, target: { ...target, nativeSeq: seq } });
  };

  const handleLens = (result) => {
    const observed=telemetryOperations.current.lens;
    if(observed && result?.target?.nativeSeq===observed.requestId&&!result.pending)observed.tracker.update(result.ok?'done':'error');
    if (result?.lens === "matrix-lexicon") { setLexiconResponse(result); return; }
    if (result?.lens === "matrix-window") {
      if (result.target?.foldSeq == null) setSplitResponse(result);
      else if (foldRequest && result.target.foldWindowId === foldRequest.foldWindowId && result.target.foldSeq === foldRequest.foldSeq) {
        setFoldResponse(previous => result.ok || previous?.target?.foldWindowId !== result.target.foldWindowId ? result : { ...previous, refreshError: result });
      }
      return;
    }
    if (result?.target?.researchOccurrenceInspection === true) {
      if (result.target.inspectionRun === lensRequestRef.current?.target?.inspectionRun) setResearchInspectionResponse(result);
      return;
    }
    if (result?.target?.guidedOccurrenceCoverage === true) {
      if (result.target.guidedSeq !== guidedLensSeqRef.current) return;
      if (guidedSourceActiveRef.current) { guidedDeferredInspectionRef.current = result;return; }
      setGuidedRun((current) => current.key === result.target.guidedKey && current.pendingHitId === result.target.hitId
        ? { ...current, pendingHitId: null, inspections: [...current.inspections, result] }
        : current);
      return;
    }
    if (result?.target?.nativeSeq !== lensSeqRef.current) return;
    if (result?.lens === "verse-context" && result?.target?.guidedSnapshotSource === true
      && guidedSourceQueueRef.current?.guidedSnapshotItemId === result.target.guidedSnapshotItemId) {
      guidedSourceQueueRef.current = null;
    }
    setLensResult(result);
    setLensPending(false);
    if (result?.ok && result.lens === "letter-context" && verseReadRef.current) highlightVerse(result.verse);
  };
  const requestFindingControl = (term, action, hitId, hit = {}) => {
    resetReadContext();
    setFindingControlRequest({ term, action, hitId, axisHitId: engineStateRef.current?.axis?.hitId, candidateIndex: hit.candidateIndex, revision: hit.revision, seq: ++actionSeqRef.current });
  };
  const requestContext = (delta) => {
    resetReadContext();
    setContextRequest({ delta, seq: ++actionSeqRef.current });
  };
  const requestSave = (draft) => {
    if (!draft) { setActiveTool("research"); return; }
    if (savePending) return;
    setSaveResult(null);setSavePending(true);
    beginTelemetry("save",actionSeqRef.current+1);
    setSaveRequest({ ...draft, seq: ++actionSeqRef.current, axisHitId: engineStateRef.current?.axis?.hitId,
      view: matrixView });
  };

  const addLineFinding = (term) => {
    const findings = engineStateRef.current?.findings || [];
    if (!term || ["searching", "verifying"].includes(operations.findings?.status) || ["searching", "verifying"].includes(operations.search?.status) || findings.length >= ELS_MAX_FINDING_WORDS || findings.some((finding) => finding.t === term)) return;
    // Append through the existing canonical editor. Preserve the read-only line inspector:
    // adding a term does not change its axis, corpus or selected occurrence.
    requestFindingsChange([...findings.map((finding) => ({ t: finding.t, color: finding.color })), { t: term, color: nextFindingColor(findings, palette) }], { preserveRead: true });
  };

  const searchPending = ["searching", "verifying"].includes(operations.search?.status);
  const matrixEditsPending = searchPending || ["searching", "verifying"].includes(operations.findings?.status);
  const openSaveTool = (event) => {
    pauseCamera();
    setResearchOpen(true);
    openTool("research", event.currentTarget);
  };
  const loadPhase = { opening: "פותח את המטריצה…", verifying: "מאמת את הציר השמור…", "restoring-findings": "משחזר את הממצאים השמורים…" }[operations.load?.status];
  const guidedResults = guidedProfile && !["crossed_pair", "crossed_three"].includes(guidedContextRef.current?.searchMode)
    && engineState?.status === "ok" && engineState?.verification?.state === "MATCH"
    && canonicalHebrew(engineState?.termRaw || engineState?.term) === guidedContextRef.current?.anchorKey
    ? engineState.search?.occurrences : null;
  const guidedKey = guidedResults ? `${guidedContextRef.current?.nonce || ""}:${guidedResults.id}:${guidedContextRef.current?.anchorKey || ""}` : "";
  const guidedCoverage = useMemo(() => {
    if (!guidedResults) return null;
    const activeRun = guidedRun.key === guidedKey ? guidedRun : { inspections: [], approvedBatches: 1 };
    return projectElsGuidedOccurrenceCoverage({
      plan: { contract: ELS_CIPHER_DISCOVERY_PLAN_CONTRACT, scope: guidedContextRef.current?.scope, anchorTerm: guidedContextRef.current?.anchorTerm },
      occurrences: guidedResults.items || [],
      inspections: activeRun.inspections,
      approvedBatches: activeRun.approvedBatches,
      resultSetId: guidedResults.id,
    });
  }, [guidedResults, guidedKey, guidedRun]);
  const guidedSourceContext = useMemo(() => projectElsGuidedSourceContext({
    snapshot: guidedCoverage?.matrixSnapshot,
    lensResult,
  }), [guidedCoverage?.matrixSnapshot, lensResult]);
  const guidedSourcePendingItemId = lensPending && lensRequest?.target?.guidedSnapshotSource === true
    ? String(lensRequest.target.guidedSnapshotItemId || "")
    : String(guidedSourceQueueRef.current?.guidedSnapshotItemId || "");
  const openGuidedSource = (item) => {
    const occurrence = item?.occurrence;
    if (!item?.id || !occurrence?.hitId || !occurrence.resultSetId || !Number.isSafeInteger(occurrence.index)) return;
    const target = {
      guidedSnapshotSource: true, guidedSnapshotItemId: item.id, hitId: occurrence.hitId,
      resultSetId: occurrence.resultSetId, setId: occurrence.resultSetId, index: occurrence.index,
      occurrenceRef: occurrence.ref, lensRequested: false,
    };
    guidedSourceActiveRef.current = true;setGuidedSourceActive(true);
    // A direct user action outranks the bounded background inspection. Invalidate any in-flight
    // discovery lens and clear its pending marker so a late response cannot move or mix the source.
    ++guidedLensSeqRef.current;
    setGuidedRun((current) => current.pendingHitId ? { ...current, pendingHitId: null } : current);
    guidedSourceQueueRef.current = target;
    if (engineStateRef.current?.axis?.hitId === occurrence.hitId) {
      target.lensRequested = true;
      requestLens("verse-context", target, { revealTool: false });
      return;
    }
    requestControl("occurrence-select", { setId: occurrence.resultSetId, index: occurrence.index, hitId: occurrence.hitId },
      { suppressScroll: true, preserveGuidedSource: true, revealGuidedMatrix: false });
  };
  const closeGuidedSource = () => {
    const deferred = guidedDeferredInspectionRef.current;
    guidedDeferredInspectionRef.current = null;
    resetReadContext();
    if (deferred) setGuidedRun((current) => current.key === deferred.target.guidedKey && current.pendingHitId === deferred.target.hitId
      ? { ...current, pendingHitId: null, inspections: [...current.inspections, deferred] }
      : current);
  };
  useEffect(() => {
    const target = guidedSourceQueueRef.current;
    if (!target || engineState?.verification?.state !== "MATCH") return;
    if (engineState?.axis?.hitId !== target.hitId) {
      target.lensRequested = false;
      requestControl("occurrence-select", { setId: target.resultSetId, index: target.index, hitId: target.hitId },
        { suppressScroll: true, preserveGuidedSource: true, revealGuidedMatrix: false });
      return;
    }
    if (target.lensRequested) return;
    target.lensRequested = true;
    requestLens("verse-context", target, { revealTool: false });
  }, [engineState?.axis?.hitId, engineState?.verification?.state]);
  useEffect(() => {
    if (!guidedCoverage || searchPending || !guidedKey || guidedSourceActive) return;
    if (guidedRun.key !== guidedKey) {
      setGuidedRun({ key: guidedKey, inspections: [], approvedBatches: 1, pendingHitId: null });
      return;
    }
    const next = guidedCoverage.nextOccurrence;
    if (!next || guidedRun.pendingHitId) return;
    const guidedSeq = ++guidedLensSeqRef.current;
    setGuidedRun((current) => current.key === guidedKey ? { ...current, pendingHitId: next.hitId } : current);
    setLensRequest({
      lens: "matrix-discovery",
      target: {
        guidedOccurrenceCoverage: true,
        guidedSeq,
        guidedKey,
        setId: guidedResults.id,
        resultSetId: guidedResults.id,
        page: guidedResults.page,
        hitId: next.hitId,
        contextTerms: guidedContextRef.current?.terms || [],
        discoveryGoal: guidedContextRef.current?.goal || null,
      },
    });
  }, [guidedCoverage?.nextOccurrence?.hitId, guidedKey, guidedRun.key, guidedRun.pendingHitId, searchPending, guidedSourceActive]);
  const continueGuidedCoverage = () => setGuidedRun((current) => current.key === guidedKey
    ? { ...current, approvedBatches: 2 } : current);
  const addGuidedSupports = (supports) => {
    const findings = engineStateRef.current?.findings || [], existing = new Set(findings.map(finding => canonicalHebrew(finding.t)));
    const next = findings.map(finding => ({ t: finding.t, color: finding.color }));
    for (const support of Array.isArray(supports) ? supports : []) {
      const term = clean(support?.label || support?.term), key = canonicalHebrew(term);
      if (!key || existing.has(key) || next.length >= ELS_MAX_FINDING_WORDS) continue;
      existing.add(key);next.push({ t: term, color: nextFindingColor(next, palette) });
    }
    if (next.length === findings.length) return;
    requestFindingsChange(next);openTool("findings");
  };

  const [inspection,inspect] = useState(null);
  useEffect(()=>{ if (inspection && (inspection.axis!==engineState?.axis?.hitId || matrixEditsPending)) inspect(null); },
    [inspection,engineState?.axis?.hitId,matrixEditsPending]);
  const closeInspection = React.useCallback(()=>inspect(null),[]);
  const occurrences = useMemo(() => review?.occurrences(engineState) || [], [review?.occurrences, engineState]);
  const inspectItems = matching => {
    if (!review || !matching.length || matrixEditsPending) return false;
    pauseCamera();
    inspect({axis:engineState.axis.hitId,ids:matching.map(item=>item.occurrenceId)});
    return true;
  };
  const inspected = review && inspection && inspection.axis===engineState?.axis?.hitId
    ? occurrences.filter(item=>inspection.ids.includes(item.occurrenceId)) : [];
  const inspectTerm = (term,hitId) => inspectItems(occurrences.filter(i=>
    (term ? i.label===term : i.axis) && (!hitId || i.hitId===hitId)));
  const focusReviewItem = i => {
    closeTool();
    selectFinding(i.axis ? null : {term:i.label,hitId:i.hitId,scope:engineState.scope,axisHitId:engineState.axis.hitId});
    const cell=sectionRef.current?.querySelector(`[data-els-index="${i.start}"]`);
    if (!i.axis && (!cell || i.outside)) setDistantFinding({term:i.label,hitId:i.hitId,axis:foldIdentity});
    else if (i.axis) setDistantFinding(null);
    (cell || cameraStageRef.current)?.scrollIntoView({block:"center",inline:"center"});
  };
  const handleLetterClick = ({ index, mark }) => {
    if (searchPending) return;
    if (engineStateRef.current?.ui?.selMode) {
      requestSelection("selection-toggle", index);return;
    }
    if (review && !verseReadRef.current && !activePresentation && inspectItems(occurrences.filter(item=>{
      const offset=(index-item.start)/(item.dir*item.skip);
      return Number.isInteger(offset) && offset>=0 && offset<item.term.length;
    }))) return;
    setSelectedLetterIndex(index);
    // Verse reading is an explicit mode the user turned on: there an axis letter shows its verse, as every other letter does.
    if (researchWorkspace && mark?.type === "main" && !activePresentation && !verseReadRef.current) {
      openAxisResearch();
      return;
    }
    requestLens("letter-context", { i: index });
  };
  const requestSelection = (action, index) => {
    const current = engineStateRef.current;
    if (action === "selection-mode" && !current?.ui?.selMode) setActiveTool(null);
    requestControl(action, { axisHitId: current?.axis?.hitId, scope: current?.scope, ...(index === undefined ? {} : { index }) });
  };
  const openLetterOccurrence = onResearchRestore ? item => {
    const current = engineStateRef.current, finding = current?.findings?.find(f => f.t === item.term);
    const hit = finding?.hits?.find(h => h.hitId === item.hitId && h.verified && h.shown);
    if (!hit || searchPending) return;
    const promotion = buildJourneyPromotion(current, { ...finding, shown: [item.hitId] }, { axisColor: palette.matrix.axis });
    if (!promotion.ok) return;
    resetReadContext();setSelectedFinding(null);
    if (review) {
      closeTool();
      onResearchRestore(promotion.loadItem,captureElsResearchReturn(current,returnProjection));
    } else onResearchRestore(promotion.loadItem);
  } : null;

  const matrixActive = !loadError && !loadPhase && engineState?.status === "ok" && engineState?.verification?.state === "MATCH";
  const guidedCrossActive = guidedProfile && ["crossed_pair", "crossed_three"].includes(guidedContextRef.current?.searchMode);
  const guidedCrossReady = guidedCrossActive && operations.search?.status === "done" && Array.isArray(engineState?.search?.results?.items)
    && engineState.search.results.items.some((item) => item.available);
  // Reading layout is only available for a complete, contiguous short-skip window.
  // CSS wraps the existing indexed cells; canonical geometry and crossing scans stay unchanged.
  const shortSkip = matrixActive && engineState.search?.mode === "regular" && engineState.matrix?.S >= 2
    && engineState.matrix.S <= 8 && engineState.matrix.c0 === 0 && engineState.matrix.cw === engineState.matrix.S;
  const readingView = shortSkip && shortSkipView === "reading";
  const resultsAreCross = operations.search ? ["cross", "cross-three", "cross-three-continue", "cross-continue"].includes(operations.search.searchKind) : Boolean(engineState?.search?.zones);
  const previousResult = matrixActive && operations.search?.previousAxis === engineState?.axis?.hitId
    && ["searching", "verifying", "empty", "error", "cancelled"].includes(operations.search?.status);
  const matrixStatus = loadPhase || (engineState?.status === "ready" ? "בראשית · מוכן לחיפוש" : previousResult
    ? searchPending ? "הממצא הקודם · החיפוש החדש מתבצע…"
      : operations.search.status === "error" ? "הממצא הקודם · החיפוש החדש לא הושלם"
        : operations.search.status === "cancelled" ? "הממצא הקודם · החיפוש החדש בוטל"
          : "הממצא הקודם · לא נמצאה תוצאה בחיפוש החדש"
    : matrixActive ? "מטריצה פעילה" : "הצופן התנ״כי");
  // keepPartial (ZURIEL 18.11.2026): stop the search and work with what it already found. The engine finishes the request with the
  // verified occurrences or meetings it holds; when it holds none it cancels as before and the earlier matrix stays.
  const cancelOperation = (kind, { keepPartial = false } = {}) => {
    const operation = operations[kind];
    if (!["searching", "verifying"].includes(operation?.status)) return;
    telemetryOperations.current[kind]?.tracker.cancel();
    if (kind === "search" && keepPartial) {
      setCancelRequest({ kind, requestId: operation.requestId, keepPartial: true, seq: ++actionSeqRef.current });
      setOperations((current) => ({ ...current, search: { ...current.search, stopping: true } }));
      return;
    }
    resetReadContext();
    stopTrackedSearch(kind);
    setCancelRequest({ kind, requestId: operation.requestId, seq: ++actionSeqRef.current });
    if (kind === "search") { ++searchSeqRef.current; setSearchRequest(null); setNotice("החיפוש בוטל."); }
    else { ++findingsSeqRef.current; setFindingsRequest(null); }
    setOperations((current) => ({ ...current, [kind]: { ...current[kind], status: "cancelled" } }));
  };
  const cameraAvailable = matrixActive && presentationReady && progressivePlan.steps.length > 0;
  const captureUnifiedReturn = () => {
    if (!savedAxisMatches || !matrix) return null;
    const viewport = cameraViewport();
    return {
      elsReviewRecord: matrix.id,
      elsReviewZoom: engineState.ui?.zoom ?? 1,
      elsReviewFit: engineState.ui?.fit === true,
      elsReviewLeft: viewport?.scrollLeft ?? 0, elsReviewTop: viewport?.scrollTop ?? 0,
      elsReviewFinding: selectedFinding?.hitId ?? null,
    };
  };
  const restoredUnifiedReturn = useRef(null);
  const unifiedReturnFit = useRef(null);
  const unifiedReturnZoom = useRef(null);
  useEffect(() => {
    if (!unifiedReturn || restoredUnifiedReturn.current === unifiedReturn || !savedAxisMatches
      || !savedLoadComplete || unifiedReturn.elsReviewRecord !== matrix?.id) return;
    const { elsReviewFinding, elsReviewZoom, elsReviewLeft, elsReviewTop } = unifiedReturn;
    if (typeof unifiedReturn.elsReviewFit === "boolean" && unifiedReturn.elsReviewFit !== engineState.ui?.fit
      && unifiedReturnFit.current !== unifiedReturn) {
      unifiedReturnFit.current = unifiedReturn;
      requestControl("fit-toggle");
      return;
    }
    if (Number.isFinite(elsReviewZoom) && Math.abs((engineState.ui?.zoom ?? 1) - elsReviewZoom) > 0.01
      && unifiedReturnZoom.current !== unifiedReturn) {
      unifiedReturnZoom.current = unifiedReturn;
      requestControl("zoom-pinch", elsReviewZoom);
      return;
    }
    const found = elsReviewFinding && engineState.findings?.find(finding =>
      [...(finding.hits || []), ...(finding.sourceHits || [])].some(hit => hit.hitId === elsReviewFinding && (hit.verified || hit.kind === "source-sequence")));
    restoredUnifiedReturn.current = unifiedReturn;
    if (found) selectFinding({ term: found.t, hitId: elsReviewFinding, scope: engineState.scope, axisHitId: engineState.axis.hitId });
    if (Number.isFinite(elsReviewLeft) && Number.isFinite(elsReviewTop)) {
      requestAnimationFrame(() => cameraViewport()?.scrollTo({ left: elsReviewLeft, top: elsReviewTop, behavior: "instant" }));
    }
  }, [unifiedReturn, savedAxisMatches, savedLoadComplete, engineState?.ui?.fit, engineState?.ui?.zoom]);
  const startUnifiedDiscovery = (event, finishWindow = false, cleanProfile = !!review) => {
    if (cameraFullscreen) keepDiscoveryFullscreen.current = true;
    presentationReturn.current = null;
    closePresentation();
    setDiscoveryNotice(null);
    setDiscoveryResults(null);
    setResearchView("discovery");
    discoveryTriggerRef.current = event.currentTarget;
    setLexiconVisited(true);
    setFsQueryOpen(false);
    setActiveTool(null);
    setQuickDiscoveryOpen(false);
    setResearchToolsOpen(false);
    const original = foldScanWindow
      ? new Set(foldScanWindow.marks.flatMap(mark => mark.cells.map(([row, col]) =>
        (foldScanWindow.geometry.r0 + row) * foldScanWindow.geometry.S + foldScanWindow.geometry.c0 + col)))
      : new Set(sourcePlan.earliest.keys());
    setQuickDiscovery({ finishWindow, clean: cleanProfile, stop: { current: false }, hitId: engineState.axis.hitId, corpusId: engineState.verification.corpus_id, original });
  };
  const finishUnifiedDiscovery = (quick, message, results) => {
    if (quick !== quickDiscovery) return;
    setQuickDiscovery(null);
    setDiscoveryNotice({ axis: cameraAxis, message });
    setDiscoveryResults(results ? { ...results, clean: quick.clean } : null);
  };
  const openAllDiscoveries = event => {
    if (cameraFullscreen) toggleCameraFullscreen();
    setQuickDiscoveryOpen(true);
    setResearchView("discovery");
    setMatrixPanelExpanded(false);
    discoveryTriggerRef.current = event.currentTarget;
    openTool("discovery");
    requestAnimationFrame(() => panelRef.current?.querySelector('[aria-label="סגור גילוי"]')?.focus({ preventScroll: true }));
  };
  const focusEngineDiscovery = item => {
    const finding = engineState.findings?.find(word => word.t === item.term);
    const verified = [...(finding?.hits || []), ...(finding?.sourceHits || [])].some(hit =>
      hit.hitId === item.hitId && hit.selected && (hit.verified || hit.kind === "source-sequence"));
    if (!verified) return;
    selectFinding({ term: item.term, hitId: item.hitId, scope: engineState.scope, axisHitId: engineState.axis.hitId });
    if (window.matchMedia("(max-width:980px)").matches && !fullscreen) closeDiscoveryDetails();
    requestAnimationFrame(() => {
      const view = cameraViewport();
      if (focusElsPresentationStep(view, { indices: item.positions }, { smooth: !reducedCameraMotion, nearest: true })) {
        view.scrollIntoView({ block: "nearest", behavior: "instant" });
        view.focus({ preventScroll: true });
      }
    });
  };
  const applyDiscoveryFindings = (findings, { quick, scenes } = {}) => {
    if (quick && quick !== quickDiscovery) return;
    const requestId = requestFindingsChange(findings, { preserveRead: true, pending: true });
    if (quick && Number.isInteger(requestId)) {
      const key = `discovery:${requestId}`;
      const steps = projectElsDiscoveryScenes(scenes);
      const earliest = new Map();
      steps.forEach((step, order) => step.indices.forEach(index => {
        if (!quick.original.has(index) && !earliest.has(index)) earliest.set(index, order);
      }));
      discoveryAddition.current = { requestId, axis: cameraAxis, corpusId: quick.corpusId, key, scenes, earliest };
      setDiscoveryPlan({ key, steps, earliest });
      setPresentation({ mode: "discovery", key, index: -1, auto: false, seconds: 2 });
    } else if (!quick && unifiedWorkspace && !researchWorkspace && Number.isInteger(requestId)) {
      discoveryAddition.current = { requestId, axis: cameraAxis, corpusId: engineState.verification?.corpus_id,
        previous: new Set(sourcePlan.steps.map(step => JSON.stringify(step))) };
    }
    return requestId;
  };
  useEffect(() => {
    const pending = discoveryAddition.current, operation = operations.findings;
    if (!pending) return;
    if (pending.axis !== cameraAxis || pending.corpusId !== engineState.verification?.corpus_id
      || operation?.requestId > pending.requestId || !active) {
      discoveryAddition.current = null;
      setPresentation(current => current?.key === pending.key ? null : current);
      return;
    }
    if (operation?.requestId !== pending.requestId || !["done", "error", "cancelled", "empty"].includes(operation.status)) return;
    if (pending.previous && operation.status === "done") {
      const addition = sourcePlan.steps.slice(1).find(step => !pending.previous.has(JSON.stringify(step)));
      if (!addition) return;
      const frame = requestAnimationFrame(() => {
        const view = cameraViewport();
        if (!focusElsPresentationStep(view, addition, { smooth: !reducedCameraMotion, nearest: unifiedWorkspace })) return;
        discoveryAddition.current = null;
        view.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reducedCameraMotion ? "instant" : "smooth" });
      });
      return () => cancelAnimationFrame(frame);
    }
    discoveryAddition.current = null;
    if (!pending.scenes) return;
    const admitted = operation.status !== "cancelled" ? pending.scenes.filter(({ item }) => {
      const finding = engineState.findings?.find(word => word.t === item.term);
      return [...(finding?.hits || []), ...(finding?.sourceHits || [])].some(hit =>
        hit.hitId === item.hitId && hit.selected && (hit.verified || hit.kind === "source-sequence"));
    }) : [];
    const steps = projectElsDiscoveryScenes(admitted);
    const earliest = new Map();
    steps.forEach((step, order) => step.indices.forEach(index => {
      if (pending.earliest.has(index) && !earliest.has(index)) earliest.set(index, order);
    }));
    setDiscoveryPlan({ key: pending.key, steps, earliest });
    setPresentation(current => current?.key === pending.key && steps.length ? {
      ...current, index: reducedCameraMotion ? steps.length - 1 : 0, auto: !reducedCameraMotion,
    } : current?.key === pending.key ? null : current);
    setDiscoveryNotice({ axis: cameraAxis, message: steps.length
      ? (steps.length === 1 ? "ממצא חדש אומת וסומן במטריצה." : `${steps.length} ממצאים חדשים אומתו וסומנו במטריצה.`)
      : operation.message || "לא צורפו ממצאים חדשים לאחר האימות." });
  }, [operations.findings, cameraAxis, active, engineState?.verification?.corpus_id, engineState?.findings, sourcePlan, reducedCameraMotion, unifiedWorkspace]);
  useEffect(() => { handledCameraAxis.current = null; }, [cameraAxis]);
  const canAutoTour = savedAxisMatches && !(unifiedWorkspace && progressiveLoading) && !quickDiscovery && !fullscreen && !cameraFullscreen
    && (compactWorkspace ? presentationReady && progressivePlan.steps.length > 0 : cameraAvailable) && !projectedOption && !searchPending && !engineState?.ui?.selMode
    && (!compactWorkspace || discoveryView)
    && (!guidedProfile || guidedMatrixOpen);
  const beginWords = (entryPlayback = false) => {
    if (!entryPlayback) rememberPresentationView();
    setFocusedReading(null);
    setPresentation({ mode: "words", key: wordsPlan.key, index: 0, auto: !reducedCameraMotion, seconds: 2.4, entryPlayback });
  };
  useEffect(() => {
    if (!active || classicOpen || !canAutoTour || !playbackVisible || document.hidden
      || !cameraAxis || handledCameraAxis.current === cameraAxis || (!compactWorkspace && progressivePlan.steps.length < 2)
      || (unifiedWorkspace && queryRef.current?.contains(document.activeElement))
      || (presentation && !activePresentation)) return;
    handledCameraAxis.current = cameraAxis;
    if (activePresentation) return;
    if (meetingPlan && discoveryView) {
      setPresentation({ mode: "meeting", key: meetingPlan.key, index: reducedCameraMotion ? meetingPlan.steps.length - 1 : 0, auto: !reducedCameraMotion });
      return;
    }
    if (reducedCameraMotion) return;
    if (compactWorkspace) { beginWords(unifiedWorkspace); return; }
    // Same player, existing marks. Keep every color visible during the camera tour.
    setPresentation({ mode: "tour", key: progressivePlan.key, index: 0, auto: true, seconds: 6 });
  }, [active, classicOpen, canAutoTour, playbackVisible, cameraAxis, progressivePlan.key, progressivePlan.steps.length, meetingPlan, discoveryView, reducedCameraMotion, presentation, activePresentation, compactWorkspace, unifiedWorkspace]);
  const startVisibleTour = () => {
    pauseCamera();
    if (meetingPlan) {
      setPresentation({ mode: "meeting", key: meetingPlan.key, index: reducedCameraMotion ? meetingPlan.steps.length - 1 : 0, auto: !reducedCameraMotion });
      return;
    }
    setPresentation({ mode: "tour", key: progressivePlan.key, index: 0, manual: true, auto: !reducedCameraMotion, seconds: 6 });
  };
  const tourSelected = !!activePresentation && tourMode;
  const stepSelected = !!activePresentation && !filmMode && !tourMode && !discoveryMode;
  const filmSelected = !!activePresentation && filmMode;
  const tourAction = <button type="button" className={`r29-btn ${tourSelected ? "is-primary" : "is-gold"}`} aria-pressed={tourSelected} disabled={!cameraAvailable || searchPending}
      onClick={() => {
        pauseCamera();
        setPresentation(activePresentation && tourMode ? null : { mode: "tour", key: progressivePlan.key, index: 0, auto: false, seconds: 6 });
      }}><NavigationIcon2029 name="scan" size={16} /><span>מצב מצלמה</span></button>;
  const stepAction = <button type="button" className={`r29-btn ${stepSelected ? "is-primary" : "is-gold"}`} aria-pressed={stepSelected} disabled={!cameraAvailable || searchPending}
      onClick={() => {
        pauseCamera();
        setPresentation(stepSelected ? null : { key: progressivePlan.key, index: -1, auto: false, seconds: 3 });
      }}><NavigationIcon2029 name="layers" size={16} /><span>הצגה מדורגת</span></button>;
  const startFilm = () => {
    if (!cameraAvailable || searchPending) return;
    rememberPresentationView();
    pauseCamera();
    const film = projectElsFilm(progressivePlan, engineState?.matrix);
    setPresentation({ mode: "film", key: film.key, index: matrixFirst ? 0 : -1, auto: !reducedCameraMotion, seconds: 0.15 });
  };
  const filmAction = <button type="button" className={`r29-btn ${filmSelected ? "is-primary" : "is-gold"}`} aria-pressed={filmSelected} disabled={!cameraAvailable || searchPending}
      onClick={() => {
        if (activePresentation && filmMode) { pauseCamera(); setPresentation(null); return; }
        startFilm();
      }}><NavigationIcon2029 name="video" size={16} /><span>סרט אות אחר אות</span></button>;
  const advancedCrossActive = matrixActive && !["regular", "cross-simple"].includes(engineState?.search?.mode);
  const changeWindowSize = (size) => {
    setWindowSize(size);
    if (!matrixActive || projectedOption || advancedCrossActive) return;
    const current = engineStateRef.current;
    if (current.search?.mode === "cross-simple") requestSearch("cross", { axis: current.search.crossA, term: current.search.crossB, scope: current.scope, radius: current.search.crossRadius, maxLetterGap: crossLetterGap, windowSize: size });
    else requestSearch("regular", { term: current.termRaw || current.term, scope: current.scope, windowSize: size });
  };
  const projectedMatrix = projectedOption ? <React.Suspense fallback={<p role="status">טוען את חלון המטריצה…</p>}>
    <ElsFoldedMatrix2029 state={engineState} option={projectedOption} windowSize={windowSize} focusHitId={focusHit?.hitId} busy={searchPending || !!loadPhase} response={foldResponse?.refreshError || foldResponse}
      presentation={revealPresentation} presentationPlan={presentationPlan} highlightedFinding={highlightedFinding}
      initialProjection={restoreProjection} restoreKey={restoreProjection ? projectionKey : null}
      onRequest={setFoldRequest} onZoomChange={zoom => requestControl("zoom-pinch", zoom)}
      onExit={() => { if (focusHit) setDistantFinding(null); else setFoldWidth(null); }}
      onAxis={matrixActive && !searchPending && researchWorkspace ? () => inspectTerm(null) || openAxisResearch() : undefined} />
  </React.Suspense> : null;
  const displayState = (matrixFirst && !axisVisible) || (loadPhase && engineState?.status !== "ok") ? null : engineState;
  const buildingMatrix = matrixFirst && !axisVisible && !loadError;
  const initialFindingsPending = useRef(initialFindingsOpen);
  useEffect(() => {
    if (!initialFindingsPending.current || !unifiedWorkspace || !matrixActive || !savedLoadComplete) return;
    initialFindingsPending.current = false;
    panelTriggerRef.current = sectionRef.current?.querySelector('.els29-matrix-secondary-tools [data-tool-action="findings"]');
    openTool("findings");
    const frame = requestAnimationFrame(() => {
      const stage = cameraStageRef.current?.querySelector(".els29-native-stage");
      const axis = stage?.querySelectorAll(".els29-native-matrix-scroll .is-axis");
      const drawerTop = panelRef.current?.getBoundingClientRect().top;
      if (review && stage) {
        const view = stage.querySelector(".els29-native-matrix-scroll");
        if (view && axis?.length) focusElsPresentationStep(view,{indices:Array.from(axis,cell=>Number(cell.dataset.elsIndex))});
        const title = sectionRef.current?.querySelector(".els29-royal-title");
        (title || stage).scrollIntoView({block:"start",behavior:"instant"});
      } else if (axis?.length && drawerTop && window.matchMedia("(max-width:980px)").matches) {
        const focus = axis[Math.floor(axis.length / 2)].getBoundingClientRect();
        const header = parseFloat(getComputedStyle(stage).scrollMarginTop) || 68;
        window.scrollBy({ top: focus.top + focus.height / 2 - (header + drawerTop) / 2, behavior: "instant" });
      } else stage?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [matrixActive, unifiedWorkspace, savedLoadComplete]);

  const discoveryMoving = discoveryMode && activePresentation?.auto;
  const discoveryWindow = foldScanWindow === undefined ? engineState : foldScanWindow && { ...engineState, geometry: foldScanWindow.geometry };
  const currentDiscoveryResults = discoveryResults?.windowKey === elsLexiconWindowKey(discoveryWindow) ? discoveryResults : null;
  const discoveryStatus = quickDiscovery ? lexiconPhase || "בודק את חלון המטריצה…"
    : discoveryMoving ? currentStep?.label : discoveryNotice?.axis === cameraAxis ? discoveryNotice.message : null;
  const discoveryDisabled = !presentationReady || matrixBusy || !!lexiconPhase || !!quickDiscovery || foldScanWindow === null;
  const discoveryAction = unifiedWorkspace && matrixActive && !buildingMatrix ? <>
    <button type="button" className="r29-btn is-gold els29-matrix-discover" disabled={discoveryDisabled}
        aria-busy={!!quickDiscovery} onClick={startUnifiedDiscovery}><NavigationIcon2029 name="discovery" size={20} />{activeTool === "findings" ? "גלה ממצאים נוספים" : "גלה עוד ממצאים"}</button>
    {review && <button type="button" className="r29-btn is-quiet" disabled={discoveryDisabled}
      onClick={event => startUnifiedDiscovery(event, false, false)}>גילוי מורחב · ניסיוני</button>}
  </> : null;
  const matrixDiscovery = discoveryAction ? <div className="els29-matrix-discovery r29">
    <div className="els29-matrix-discovery-actions">
      {activeTool !== "findings" ? discoveryAction : null}
      {!fullscreen && !inlinePlayer ? <button type="button" className="r29-btn is-icon is-quiet"
        aria-label={fullscreen || cameraFullscreen ? "יציאה ממסך מלא" : "מסך מלא"}
        onClick={cameraFullscreen ? toggleCameraFullscreen : toggleFullscreen}>
        <NavigationIcon2029 name={fullscreen || cameraFullscreen ? "back" : "expand"} size={18} />
      </button> : null}
      {quickDiscovery ? <button type="button" className="r29-btn is-quiet"
        onClick={() => { quickDiscovery.stop.current = true; quickDiscovery.stop.pause?.(); }}>עצור אחרי המקטע</button> : null}
      {discoveryMoving ? <button type="button" className="r29-btn is-quiet" onClick={pauseCamera}>עצור תנועה</button> : null}
    </div>
    <div className="els29-matrix-discovery-outcome" hidden={!discoveryStatus}>
      <span className="els29-matrix-discovery-status" role="status">{discoveryStatus}</span>
      {currentDiscoveryResults?.coverage?.cumulative && !quickDiscovery && !discoveryMoving ? <small>
        {review && (currentDiscoveryResults.clean ? "גילוי נקי · יציב · " : "גילוי מורחב · ניסיוני · ")}<bdi>{currentDiscoveryResults.coverage.completedSegments}/{currentDiscoveryResults.coverage.totalSegments}</bdi> מקטעים נבדקו · <bdi>{currentDiscoveryResults.coverage.uniqueCandidates}</bdi> מועמדים בסריקה · {currentDiscoveryResults.coverage.complete ? "החלון הושלם" : "כיסוי חלקי"}
      </small> : null}
      {currentDiscoveryResults?.resumable && !quickDiscovery && !matrixBusy && !discoveryMoving
        ? <button type="button" className="r29-btn is-quiet" onClick={event => startUnifiedDiscovery(event, true, currentDiscoveryResults.clean)}>השלם סריקת החלון</button> : null}
      {currentDiscoveryResults && !quickDiscovery && !matrixBusy && !discoveryMoving
        ? <button type="button" className="r29-btn is-quiet" aria-expanded={quickDiscoveryOpen && researchToolsOpen}
          aria-controls="els29-discovery-panel" onClick={openAllDiscoveries}>לכל הגילויים</button> : null}
    </div>
  </div> : null;
  // The live grid mounts beneath the poster. Its existing indexed-cell paint
  // acknowledgement starts the fade, including when findings arrive later.
  const handingOff = !buildingMatrix && !!paintPlan && firstReveal && savedAxisMatches && !reducedCameraMotion;
  const poster = buildingMatrix || handingOff ? cipherMediaPreview(matrix, 960) || (publicationEntry ? publicationPoster : null) : null;
  const [failedPoster, setFailedPoster] = useState(null);
  const openingPoster = poster && poster !== failedPoster ? poster : null;
  const openingAnchors = openingPoster && Array.isArray(matrix?.anchor_numbers)
    ? matrix.anchor_numbers.filter(number => Number.isSafeInteger(number) && number > 0).slice(0, 3) : [];

  const searchModeControls = <div className="els29-native-search-mode" role="group" aria-label="סוג החיפוש">
        {!unifiedWorkspace ? <span><strong>חיפוש חדש</strong></span> : null}
        {researchProfile || unifiedWorkspace ? <><button type="button" className="r29-btn is-quiet" aria-pressed={!crossSearchOpen && !advancedSearchOpen} onClick={() => { if (crossSearchOpen && ["cross", "cross-three", "cross-three-continue", "cross-continue"].includes(operations.search?.searchKind)) cancelOperation("search"); setCrossOpen(false); setAdvancedSelected(false); setAdvancedOpen(false); }}>חיפוש רגיל</button>
        <button type="button" className="r29-btn is-quiet" aria-label="הצלבה בין צירים" aria-pressed={crossSearchOpen && !advancedSearchOpen} aria-expanded={crossSearchOpen && !advancedSearchOpen}
          onClick={() => { if (unifiedWorkspace) onResearchProfileChange?.(true); setAdvancedSelected(false); setAdvancedOpen(false); setCrossOpen(true); }}>{unifiedWorkspace ? "הצלבה" : "הצלבה בין צירים"}</button>
        {advancedSearch ? <button type="button" className="r29-btn is-quiet" aria-pressed={advancedSearchOpen} aria-controls="els29-advanced-search"
          onClick={() => { if (unifiedWorkspace) onResearchProfileChange?.(true); setAdvancedSelected(true); setAdvancedOpen(true); if (!unifiedWorkspace) requestAnimationFrame(() => document.getElementById("els29-advanced-search")?.scrollIntoView({block:"start",behavior:"smooth"})); }}>חיפוש מתקדם</button> : !verified || !user?.id || user?.is_anonymous === true ? <a className="sod29-action" href="/login?returnTo=%2Fcode%3Fmode%3Dresearch" aria-label="התחברו או הירשמו לחיפוש מתקדם">🔒 חיפוש מתקדם · לרשומים</a> : null}</> : null}
      </div>;
  const scopeControls = <div className="els29-native-scope" role="group" aria-label="היקף החיפוש">
    <button type="button" className={`${unifiedWorkspace ? "r29-btn is-quiet " : ""}${queryScope === "torah" ? "is-active" : ""}`} aria-pressed={queryScope === "torah"} onClick={() => switchScope("torah")}>תורה</button>
    <button type="button" className={`${unifiedWorkspace ? "r29-btn is-quiet " : ""}${queryScope === "tanakh" ? "is-active" : ""}`} aria-pressed={queryScope === "tanakh"} onClick={() => switchScope("tanakh")}>כל התנ״ך</button>
  </div>;
  const searchCoach = researchProfile && !crossSearchOpen && (clean(query).split(/\s+/).length > 1 || clean(query).replace(/[^א-ת]/g, "").length >= 7) ? <div className="els29-native-search-coach" role="note">
    <span>אפשר לחפש את הביטוי בשלמותו, או לבדוק מפגש בין שתי מילים קצרות.</span>
    <button type="button" onClick={() => {
      const [first, ...rest] = clean(query).split(/\s+/);
      if (rest.length) { setQuery(first); setCrossTerm(rest.join(" ")); }
      setCrossOpen(true);
    }}>{clean(query).split(/\s+/).length > 1 ? "פצל והצלב" : "פתח חיפוש מוצלב"}</button>
  </div> : null;
  const advancedSearchPanel = researchProfile && !guidedProfile && advancedSearch ? <section className={`els29-advanced-below${advancedSearchOpen ? " is-expanded" : ""}`} aria-label={unifiedWorkspace ? "חיפוש מתקדם" : "חיפוש מורחב מתחת למטריצה"} hidden={unifiedWorkspace && !advancedSearchOpen}>
      {!unifiedWorkspace ? <><button type="button" className="r29-btn" aria-expanded={advancedSearchOpen} aria-controls="els29-advanced-search" onClick={() => { setAdvancedSelected(true); setAdvancedOpen(value => !value); }}>חיפוש מורחב</button>
      <p role="status">{advancedSummary || "חיפוש צירים ומטריצות לפי מונח וטווח דילוגים · ללא AI"}</p></> : null}
      <div id="els29-advanced-search" hidden={!advancedSearchOpen} data-els-research-tools="advanced-search-v1">
        {React.isValidElement(advancedSearch) ? React.cloneElement(advancedSearch, { active: researchProfile && !guidedProfile && advancedSelected, onSummaryChange: setAdvancedSummary,
          searchDraft: { term: query, scope: queryScope },
          activeAxis: matrixActive ? { term: engineState?.termRaw || engineState?.term, scope: activeScope } : null,
          onChooseCross: () => { setAdvancedSelected(false); setAdvancedOpen(false); setCrossOpen(true); },
        }) : advancedSearch}
      </div>
    </section> : null;
  const searchForm = <div id="els29-query" ref={queryRef}
      className={`els29-native-query${fsQueryOpen ? " is-fs-open" : ""}${unifiedWorkspace ? " r29 r29-hall els29-royal-query" : ""}`}
      aria-label={unifiedWorkspace ? "חיפוש צופן חדש" : "חיפוש ELS"} hidden={guidedProfile}>
      {!unifiedWorkspace ? searchModeControls : null}
      <form className="els29-native-basic-form" onSubmit={submit} hidden={advancedSearchOpen} data-cross-search={crossSearchOpen || undefined}>
      <div className="els29-native-query-terms">
      <label className={unifiedWorkspace ? "r29-field" : undefined}>
        <span>{crossSearchOpen ? "מונח ראשון" : unifiedWorkspace ? "מילה או ביטוי" : "מונח"}</span>
        <input
          className={unifiedWorkspace ? "r29-input" : undefined}
          value={query}
          onFocus={unifiedWorkspace ? pauseCamera : undefined}
          onChange={(event) => { markDraft(true); setQuery(event.target.value); }}
          maxLength={40}
          placeholder={unifiedWorkspace ? "חפש שם, מילה או ביטוי" : "למשל: משיח"}
          autoComplete="off"
          enterKeyHint={unifiedWorkspace ? "search" : undefined}
        />
      </label>
      {crossSearchOpen ? <div className="els29-native-cross-row" data-els-native-cross="simple">
        <label>
          <span>מונח שני</span>
          <input
            value={crossTerm}
            onChange={(event) => { markDraft(true); setCrossTerm(event.target.value); }}
            maxLength={40}
            placeholder="למשל: דוד"
            autoComplete="off"
          />
        </label>
        <div className="els29-native-third-term">
        <label>
          <span>מונח שלישי</span>
          <input value={crossThirdTerm} onChange={(event) => { markDraft(true); setCrossThirdTerm(event.target.value); }} maxLength={40}
            placeholder="אפשר להוסיף מונח לבדיקה בסביבת הזוג" autoComplete="off" aria-describedby="els29-third-help" />
        </label>
        <label className="els29-native-third-required">
          <input type="checkbox" checked={thirdRequired} disabled={!clean(crossThirdTerm)} onChange={event => setThirdRequired(event.target.checked)} />
          <span>חובה למצוא גם את המונח השלישי</span>
        </label>
        <small id="els29-third-help">{thirdRequired && clean(crossThirdTerm) ? "יוצגו רק מפגשים שבהם נמצאו ואומתו כל שלושת המונחים." : "שני המונחים הראשונים נדרשים. השלישי ייבדק סביב הזוגות; זוג יישאר בתוצאות גם בלעדיו."}</small>
        </div>
      </div> : null}
      {!unifiedWorkspace ? searchCoach : null}
      </div>
      <div className="els29-native-query-options">
      {!unifiedWorkspace ? scopeControls : null}
      {crossSearchOpen ? <>
        <label className="els29-native-cross-distance">
          <span>מרווח מרבי בין אותיות הממצא <output>{crossLetterGap === 0 ? "בלי רווח" : `עד ${crossLetterGap} תאים`}</output></span>
          <input type="range" min="0" max="20" step="1" value={crossLetterGap}
            aria-label="מרווח מרבי בין אותיות הממצא בהצלבה" onChange={event => setCrossLetterGap(Number(event.target.value))} />
        </label>
        <label className="els29-native-cross-distance">
          <span>מרחק מרבי מהציר בהצלבה <output>{crossRadius} תאים</output></span>
          <input type="range" min="2" max="20" step="1" value={crossRadius}
            aria-label="מרחק מרבי מהציר בהצלבה"
            onChange={(event) => {
              crossRadiusDraftRef.current.edited = true;
              crossRadiusDraftRef.current.revision += 1;
              setCrossRadius(Number(event.target.value));
            }} />
        </label>
      </> : null}
      <div className="els29-native-query-actions">
        <button className={unifiedWorkspace ? "r29-btn is-primary" : "els29-native-search"} type="submit" disabled={searchPending && !draftDirty}>
          {unifiedWorkspace ? <NavigationIcon2029 name="search" /> : null}
          {searchPending && !draftDirty ? "מחפש…" : crossSearchOpen ? "חפש הצלבה" : !unifiedWorkspace ? "חפש" : queryScope === "torah" ? "חפש בתורה" : "חפש בתנ״ך"}
        </button>
      </div>
      </div>
      </form>
      {unifiedWorkspace ? <details className="els29-royal-query-options">
        <summary aria-label="אפשרויות חיפוש"><NavigationIcon2029 name="filter" size={18} /><span>אפשרויות חיפוש</span></summary>
        {!advancedSearchOpen ? scopeControls : null}
        {searchModeControls}
        {searchCoach}
      </details> : null}
      {unifiedWorkspace ? advancedSearchPanel : null}
    </div>;
  const matrixHeader = <div className="els29-native-stage-head r29">
            <div>
              <small className="els29-native-matrix-status" role="status">{matrixStatus}</small>
              <h3>{researchWorkspace && matrixActive ? <button type="button" className="els29-axis-trigger"
                aria-label="פעולות לציר הנבחר" aria-controls="els29-research-tools" onClick={openAxisResearch}>{engineState.termRaw || engineState.term}</button>
                : engineState?.termRaw || engineState?.term || "הצופן הקלאסי"}</h3>
              {readingOverlayVisible ? <p className="els29-reading-matrix-caption" role="status">תוצאות סריקת AI · {readingProjection.visibleCount} מלאות{readingProjection.partialCount ? ` · ${readingProjection.partialCount} חלקיות` : ""}{selectedReading ? ` · נבחר: ${selectedReading.label}` : ""}{revealPresentation ? " · הסימונים מוסתרים בזמן ההצגה" : ""}</p> : null}
            </div>
            <div className="els29-native-stage-status">
              <span>{scopeLabel(engineState?.scope)}</span>
              {engineState?.axis?.skip != null ? <span>דילוג <bdi>{engineState.axis.direction === "back" ? "−" : ""}{engineState.axis.skip}</bdi></span> : null}
              {shortSkip ? <label className="els29-native-window-size">תצוגה
                <select aria-label="תצוגת דילוג קטן" value={shortSkipView} onChange={(event) => setShortSkipView(event.target.value)}>
                  <option value="reading">רצף רחב</option><option value="columns">עמודות הדילוג</option>
                </select>
              </label> : null}
              {engineState?.search?.zones ? <span className="els29-native-occ-badge">מפגש {engineState.search.zoneIndex + 1}/{engineState.search.zones}</span> : engineState?.occurrence?.count ? <span className="els29-native-occ-badge">מופע {engineState.search?.occurrences?.selectedOrdinal || (engineState.occurrence.index || 0) + 1}/{engineState.search?.occurrences?.total || engineState.occurrence.count}</span> : null}
              {!unifiedWorkspace ? <button type="button" className={`els29-native-niqqud r29-btn ${engineState?.ui?.niqqud ? "is-primary" : "is-gold"}`} aria-pressed={!!engineState?.ui?.niqqud} disabled={!matrixActive}
                title="הוסף ניקוד מנתוני התורה; בשאר התנ״ך האותיות נשארות ללא ניקוד" onClick={() => requestControl("niqqud-toggle")}>ניקוד</button> : null}
              <label className="els29-native-window-size">{!projectedOption && engineState?.ui?.windowRequested === "legacy" ? "החיפוש הבא" : "חלון חיפוש"}
                <select aria-label="גודל חלון החיפוש" value={windowSize} disabled={searchPending || (!projectedOption && advancedCrossActive) || ["searching", "verifying"].includes(operations.findings?.status)}
                  title={projectedOption ? "משנה את מספר השורות לסריקה סביב המקום הנוכחי" : advancedCrossActive ? "את חלון ההצלבה המתקדמת משנים בכלים המתקדמים" : "שינוי הגודל מפעיל חיפוש חדש באותם מונחים"}
                  onChange={(event) => changeWindowSize(event.target.value)}>
                  <option value="small">קטן · מהיר</option><option value="medium">רגיל</option><option value="large">גדול</option>
                </select>
              </label>
              {!projectedOption && engineState?.ui?.windowRequested === "small" && (["medium", "large"].includes(engineState?.ui?.windowSize) || engineState?.ui?.ctxR > 1)
                ? <small>החלון הורחב כדי להכיל את הציר והמרחק</small> : null}
              {matrixActive && !projectedOption && engineState?.ui?.windowRequested === "legacy" ? <small>מוצג החלון המקורי</small> : null}
              {engineState?.ui?.niqqud && activeScope === "tanakh" ? <span>ניקוד לתורה בלבד</span> : null}
            </div>
          </div>;
  const matrixControlsBusy = searchPending || ["searching", "verifying"].includes(operations.findings?.status);
  const matrixControls = <MatrixControls state={engineState} onControl={requestControl} busy={matrixControlsBusy} separateViewControls={unifiedWorkspace} />;
  const presentationModes = <div className="els29-matrix-mode-buttons r29">{tourAction}{stepAction}{unifiedWorkspace ? null : filmAction}</div>;
  const matrixResearchControls = <>
    {presentationModes}
    {matrixHeader}{matrixControls}
  </>;

  const playbackRate = activePresentation ? <label>{filmMode ? "שניות לכל אות" : "שניות לכל ממצא"} <select aria-label={filmMode ? "שניות לכל אות" : "שניות לכל ממצא"} value={activePresentation.seconds} onChange={(event) => setPresentation((current) => ({ ...current, seconds: Number(event.target.value) }))}>
              {(filmMode ? [0.08, 0.15, 0.3, 0.6] : tourMode ? [4, 6, 10] : [1, 2, 3, 5, 10]).map((seconds) => <option key={seconds} value={seconds}>{seconds}</option>)}
            </select></label> : null;
  const closePresentation = () => { pauseCamera(); setPresentation(null); };
  const endPresentation = <button type="button" className="r29-btn is-quiet" onClick={() => {
    closePresentation();
    if (unifiedWorkspace && !cameraFullscreen) requestAnimationFrame(() => watchButton.current?.focus({ preventScroll: true }));
  }}>{unifiedWorkspace || !compactPlayback ? "סיים הצגה" : "חזרה לצופן"}</button>;
  const playerOptions = <><button type="button" className="r29-btn is-quiet" onClick={toggleCameraFullscreen}>{cameraFullscreen ? "צא ממסך מלא" : "מסך מלא"}</button>{endPresentation}</>;
  const compactPlayer = compactPlayback ? <>
    {reducedCameraMotion || fullscreen ? <>
      <button type="button" className="r29-btn is-quiet" disabled={activePresentation.index <= 0} onClick={() => setPresentation(current => ({ ...current, index: current.index - 1, auto: false }))}>הקודם</button>
      <button type="button" className="r29-btn is-quiet" disabled={activePresentation.index >= presentationPlan.steps.length - 1}
        onClick={() => setPresentation(current => ({ ...current, index: current.index + 1, auto: false }))}>הבא</button>
    </> : null}
    {!reducedCameraMotion ? <button type="button" className="r29-btn is-quiet" onClick={() => activePresentation.auto ? pauseCamera()
      : setPresentation(current => ({ ...current, auto: true, entryPlayback: false, index: current.index >= presentationPlan.steps.length - 1 ? 0 : current.index }))}>
      {activePresentation.auto ? "עצור" : "המשך"}
    </button> : null}
    {unifiedWorkspace && fullscreen && filmMode ? playbackRate : null}
    {endPresentation}
    {unifiedWorkspace && !fullscreen ? <button type="button" className="r29-btn is-icon is-quiet" onClick={toggleFullscreen}
      aria-label="מסך מלא" title="מסך מלא">
      <NavigationIcon2029 name="expand" size={18} />
    </button> : null}
    {wordsMode ? <p className="els29-compact-word" data-reading-accent={activeWordFrame?.axisWord ? "true" : undefined} role="status" aria-live={activePresentation.auto ? "off" : "polite"}>
      {presentationPlan.steps[activePresentation.index]?.label}
    </p> : null}
  </> : null;
  const playbackControls = inlinePlayer ? <div className="els29-matrix-presentation-controls els29-inline-player" role="group" aria-label="מצלמה והצגת המטריצה"
    onKeyDown={event => { if (event.key === "Escape" && !fullscreen && !cameraFullscreen) closePresentation(); }}>{compactPlayer}</div> : null;
  const watchAction = <button ref={watchButton} type="button" data-els-control="watch" className="r29-btn is-gold" disabled={!cameraAvailable}
    onClick={() => { pauseCamera(); beginWords(); }}><NavigationIcon2029 name="video" />צפה בצופן</button>;
  const changeResearchMode = () => {
    presentationReturn.current = null;
    closePresentation();
    setQuickDiscovery(null);
    setQuickDiscoveryOpen(false);
    onResearchProfileChange?.(!researchWorkspace);
    setActiveTool(null);
    setMatrixPanelExpanded(false);
    setResearchToolsOpen(false);
    setFsQueryOpen(false);
  };
  const researchModeAction = <button type="button" className="r29-btn els29-matrix-mode is-primary"
    aria-pressed={researchWorkspace} data-els-control="research_mode" onClick={changeResearchMode}>
    <NavigationIcon2029 name={researchWorkspace ? "back" : "research"} />
    <span>{researchWorkspace ? "חזור לצפייה" : "פתח למחקר"}</span>
  </button>;
  const MatrixTitle = unifiedWorkspace ? "h2" : "h1";
  const matrixShare = <ElsMatrixShare2029 state={engineState}
    title={savedAxisMatches ? matrix?.title : undefined} axisReading={savedAxisMatches ? matrix?.positions?.axisReading : undefined} disabled={!matrixActive || searchPending || ["searching", "verifying"].includes(operations.findings?.status)} />;
  const surfaceSizeControls = <>
    <button type="button" aria-pressed={surfaceHeight === 0 && !heightExpanded} onClick={() => { setSurfaceHeight(0); setHeightExpanded(false); }}>גובה רגיל</button>
    <button type="button" aria-pressed={surfaceHeight === 0 && heightExpanded} onClick={() => { setSurfaceHeight(0); expandStage(true); }}>גובה מרווח</button>
    <button type="button" aria-pressed={surfaceHeight === 100} onClick={() => setSurfaceHeight(100)}>לפי גובה המסך</button>
    <label>גובה מותאם<input type="range" aria-label="גובה משטח מותאם" min="60" max="160" step="5" value={surfaceHeight || 100}
      onChange={event => setSurfaceHeight(Number(event.target.value))} /></label>
    <small>{surfaceHeight ? `גובה מותאם: ${surfaceHeight}% מגובה המסך` : heightExpanded ? "גובה מרווח לפי גודל המסך" : "גובה רגיל לפי גודל המסך"}</small>
    {matrixActive && foldOptionList.every(option => option.base) ? <small>בדילוג {engineState.axis.skip} אין חלוקה מדויקת לרווח של 1–4 שורות השומרת על הציר בטור אחד. הדילוג צריך להתחלק ב־2, 3, 4 או 5.</small> : null}
  </>;

  const savedCipherLayers = matrixActive && savedAxisMatches && !classicOpen && !fullscreen && !cameraFullscreen ? <section className="els29-saved-cipher-layers" aria-label="שכבות הצופן השמור">
          {unifiedWorkspace ? savedMeaning?.links.length || savedMeaning?.dates.length ? <details>
            <summary>מספרי עוגן ומשמעות הצופן</summary>
            <CipherMeaning2029 context={savedMeaning} />
          </details> : null : <CipherMeaning2029 context={savedMeaning} />}
          <details onToggle={event => {
            if (event.currentTarget.open && !(lensResult?.target?.savedSource && lensResult.target.hitId === engineState.axis.hitId)) {
              pauseCamera();
              requestLens("verse-context", { hitId: engineState.axis.hitId, positionsOnly: true, savedSource: true }, { revealTool: false });
            }
          }}>
            <summary>פסוקי המקור של הציר</summary>
            {lensResult?.target?.hitId === engineState.axis.hitId && lensResult?.target?.savedSource ? <SourceLens
              lensResult={lensResult} onHighlightVerse={verse => { pauseCamera(); highlightVerse(verse); }} verseHighlight={verseHighlight} /> :
              lensPending ? <p role="status">טוען פסוקים…</p> : <p>פתחו את השכבה שוב כדי לקרוא את פסוקי הציר הנוכחי.</p>}
          </details>
          <details>
            <summary>ממצאים וקישורי מחקר</summary>
            {readingFindings.map(step => <button key={step.label} type="button" disabled={!cameraAvailable}
              onClick={() => inspectTerm(step.label) || focusReadingFinding(step)}>{step.label}</button>)}
            <p><a href={"/gematria?q=" + encodeURIComponent(matrix.search_term)}>גימטריה של ציר הצופן</a>
              {!unifiedWorkspace && matrix.visibility === "public" && matrix.slug ? <> · <a href={"/codes/" + encodeURIComponent(matrix.slug)}>לפרסום הצופן בספרייה</a></> : null}</p>
          </details>
        </section> : null;
  const toolsByMatrix = unifiedWorkspace && matrixActive && !fullscreen && !cameraFullscreen && !presentationView;
  const resultsLabel = resultsAreCross ? "תוצאות ההצלבה" : "מופעי החיפוש";
  const resultsCount = Number(resultsAreCross ? engineState?.search?.zones
    : engineState?.search?.occurrences?.total ?? engineState?.occurrence?.count) || 0;
  const royalTools = unifiedWorkspace && (matrixActive || fullscreen);
  const matrixTools = [["findings", royalTools ? "ממצאים וחקירה" : "סריקה וממצאים", "els"],
    ["results", royalTools ? resultsLabel : "תוצאות", "posts"], ["research", "שמירה", "books"]].map(([tool, label, icon]) => <button
    type="button" key={tool} className={royalTools ? "r29-btn is-primary els29-royal-tool" : undefined}
    data-tool-action={tool} aria-label={label} title={label}
    data-els-control={toolsByMatrix && tool === "research" ? "save_cipher" : undefined}
    disabled={toolsByMatrix && tool === "research" && (savePending || matrixEditsPending)}
    aria-expanded={activeTool === tool && !fsQueryOpen} aria-controls="els29-context-panel"
    onClick={event => {
      if (review && tool==="findings" && !fullscreen && activeTool===tool && panelOffScreen()) {
        panelRef.current?.scrollIntoView({block:"start",behavior:"instant"});
      } else if (activeTool === tool && !classicOpen && !fsQueryOpen) closeTool();
      else if (toolsByMatrix && tool === "research") openSaveTool(event);
      else openTool(tool, event.currentTarget);
    }}
  ><NavigationIcon2029 name={icon} /><small>{tool === "findings" && !royalTools ? "סריקה" : label}</small>
    {toolsByMatrix && tool === "results" && resultsCount > 0 ? <bdi className="els29-matrix-result-count">{resultsCount}</bdi> : null}
  </button>);
  const discoveryTool = researchWorkspace ? <button ref={discoveryToolRef} type="button"
    className={toolsByMatrix ? "r29-btn is-primary els29-discovery-trigger" : "els29-discovery-trigger"}
    data-tool-action="discovery" aria-label="כלי מחקר" aria-expanded={researchToolsOpen} aria-controls="els29-discovery-panel"
    onClick={event => researchToolsOpen ? closeDiscoveryDetails() : openTool("discovery", event.currentTarget)}>
    <NavigationIcon2029 name="discovery" /><small>{lexiconPhase ? "סורק" : toolsByMatrix ? "כלי מחקר" : "גילוי"}</small>
  </button> : null;
  const selectSearchResult = (action, value) => {
    if (anchoredMatrixPanel && window.matchMedia("(max-width:980px)").matches && ["occurrence-select", "meeting-select"].includes(action)) closeTool();
    requestControl(action, value);
  };
  const expandMatrixPanel = anchoredMatrixPanel ? <button type="button" className="els29-expand-matrix-panel"
    aria-pressed={matrixPanelExpanded} onClick={() => setMatrixPanelExpanded(value => !value)}>{matrixPanelExpanded ? "צמצם" : "הרחב"}</button> : null;
  const quickDiscoveryView = unifiedWorkspace && !researchWorkspace && researchToolsOpen;
  const canShowSave = matrixActive && !classicOpen && !presentationView && !fullscreen && !cameraFullscreen
    && (!unifiedWorkspace || !compactWorkspace || researchWorkspace);
  const savedNotice = canShowSave && saveResult?.ok && saveResult.axisHitId === engineState.axis.hitId
    ? <div className="r29 els29-matrix-save">
      <span role="status">{saveResult.row?.visibility === "public" ? "הממצא פורסם" : "הצופן נשמר"}</span>
      <a className="r29-btn is-quiet" href={savedMatrixWorkspaceHref(saveResult.row || { id: saveResult.id })}>פתח מחדש</a>
    </div> : null;
  const saveActions = canShowSave ? <div className={royalTools ? "els29-tool-save" : "r29 els29-matrix-save"}>
    <div className="els29-matrix-save-actions" role="group" aria-label="שמירה ופרסום">
      {royalTools ? matrixTools[2] : <button type="button" className="r29-btn is-primary" disabled={savePending || matrixEditsPending}
        data-els-control="save_cipher" aria-controls="els29-context-panel"
        aria-expanded={activeTool === "research"} onClick={openSaveTool}>שמור ופרסם את הצופן</button>}
    </div>
  </div> : null;
  const qualitySummary = matrixActive && !classicOpen && (!revealPresentation || meetingPhase === "overview") && qualityStars !== null
    ? <p className="els29-native-quality-summary" aria-label="איכות הצופן">
      <strong>איכות הצופן</strong> · <bdi>{qualityStars}/5</bdi> כוכבים
      {Number.isFinite(quality.rarity) ? <> · נדירות שמורה <bdi>1:{quality.rarity}</bdi></> : null}
      <small>הערכת המנוע</small>
    </p> : null;
  const focusReadingFinding = step => {
    presentationReturn.current = null;
    closePresentation();
    setFocusedReading({ axis: cameraAxis, finding: step.label });
    if (focusElsPresentationStep(cameraViewport(), step, { smooth: !reducedCameraMotion, nearest: true })) return;
    const finding = engineState.findings.find(item => item.t === step.label);
    const hit = [...(finding?.hits || []), ...(finding?.sourceHits || [])]
      .find(item => item.shown && item.withinRadius !== false && (item.verified || item.kind === "source-sequence"));
    if (hit) setDistantFinding({ term: step.label, hitId: hit.hitId, axis: foldIdentity });
  };
  const editFindingOrder = (label, target) => {
    if (!canEditFindingOrder || !researchWorkspace) return;
    const order = readingFindings.map(step => step.label);
    const from = order.indexOf(label);
    const to = target ? order.indexOf(target) : -1;
    if (from < 0 || (target && (to < 0 || to === from))) return;
    closePresentation();
    order.splice(from, 1);
    if (target) order.splice(to, 0, label);
    else if (manualReading?.finding === label) setFocusedReading(null);
    const previous = currentFindingOrder;
    const omitted = currentFindingOrder?.omitted || [];
    setFindingOrder({ key: findingOrderKey, order, omitted: target ? omitted : [...omitted, label], previous });
  };
  const matrixViewControls = <footer className={`els29-native-bottom-controls${unifiedWorkspace ? " els29-unified-view-toolbar" : ""}`}
    hidden={unifiedWorkspace ? !matrixActive || classicOpen : presentationView || (discoveryView && !compactWorkspace)} role="group" onClickCapture={pauseCamera} aria-label="תצוגת המטריצה">
    {unifiedWorkspace ? <MatrixZoomControls state={engineState} onControl={requestControl} active={matrixActive && !matrixControlsBusy} /> : null}
    {unifiedWorkspace || (compactWorkspace && discoveryView) ? null : researchProfile ? <button type="button" className="els29-matrix-quick-action els29-matrix-height-trigger"
      ref={surfaceSizeTrigger} aria-label="גודל משטח המחקר" aria-expanded={surfaceSizeOpen} aria-controls="els29-surface-size"
      onClick={() => setSurfaceSizeOpen(value => !value)}><NavigationIcon2029 name="tools" /><span>משטח</span></button> :
    <button type="button" className="els29-matrix-quick-action els29-matrix-height-trigger"
      aria-label={heightExpanded ? "חזור לגובה הרגיל" : "הגדל גובה ב־50%"}
      title={heightExpanded ? "חזור לגובה הרגיל" : "הגדל את גובה המטריצה ב־50%"}
      aria-pressed={heightExpanded} onClick={() => expandStage(!heightExpanded)}>
      <bdi dir="ltr">{heightExpanded ? "100%" : "+50%"}</bdi><span>{heightExpanded ? "רגיל" : "גובה"}</span>
    </button>}
    {!unifiedWorkspace && !discoveryView ? <button type="button" className="els29-matrix-quick-action" aria-label="סימון חופשי"
      aria-pressed={!!engineState?.ui?.selMode} disabled={!matrixActive || searchPending}
      onClick={() => requestSelection("selection-mode")}><NavigationIcon2029 name="check" /><span>סימון</span></button> : null}
    {unifiedWorkspace || !discoveryView ? matrixShare : null}
    <button ref={matrixOptionsTriggerRef} type="button" className="els29-matrix-quick-action els29-matrix-more-trigger"
      aria-label="עוד אפשרויות תצוגה" aria-expanded={matrixOptionsOpen} aria-controls="els29-matrix-display-options"
      onClick={() => setMatrixOptionsOpen(value => !value)}><NavigationIcon2029 name="tools" /><span>עוד</span></button>
    {researchProfile && !unifiedWorkspace ? <div id="els29-surface-size" className="els29-matrix-display-options" hidden={!surfaceSizeOpen || fullscreen}
      role="group" aria-label="הגדרות גודל משטח המחקר" onKeyDown={event => {
        if (event.key === "Escape") { event.stopPropagation(); setSurfaceSizeOpen(false); surfaceSizeTrigger.current?.focus(); }
      }}>
      {surfaceSizeControls}
    </div> : null}
    <div id="els29-matrix-display-options" className="els29-matrix-display-options" hidden={!matrixOptionsOpen}
      role="group" aria-label="אפשרויות תצוגת המטריצה"
      onKeyDown={event => { if(event.key === "Escape") { event.stopPropagation();setMatrixOptionsOpen(false);matrixOptionsTriggerRef.current?.focus(); } }}>
    {!unifiedWorkspace && compactWorkspace && discoveryView ? <>{matrixShare}<button type="button" disabled={!matrixActive} onClick={toggleFullscreen}>{fullscreen ? "יציאה ממסך מלא" : "מסך מלא"}</button></> : null}
    {unifiedWorkspace && !fullscreen ? researchProfile
      ? <details className="els29-unified-surface-options"><summary>גודל משטח המחקר</summary>{surfaceSizeControls}</details>
      : <button type="button" aria-pressed={heightExpanded} onClick={() => expandStage(!heightExpanded)}>{heightExpanded ? "חזור לגובה הרגיל" : "הגדל גובה ב־50%"}</button> : null}
    {unifiedWorkspace ? <button type="button" aria-label="סימון חופשי" aria-pressed={!!engineState?.ui?.selMode}
      disabled={!matrixActive || searchPending} onClick={() => requestSelection("selection-mode")}>סימון חופשי</button> : null}
    <button type="button" aria-label="התאם מטריצה למסך" aria-pressed={!!engineState?.ui?.fit}
      disabled={!matrixActive || searchPending || ["searching", "verifying"].includes(operations.findings?.status)}
      onClick={() => requestControl("fit-toggle")}>התאמה למסך</button>
    <button type="button" aria-pressed={!!engineState?.ui?.heat} disabled={!matrixActive}
      title="צפיפות סביב אותיות הציר והממצאים המאומתים" onClick={() => requestControl("heat-toggle")}>מפת חום</button>
    <button type="button" aria-label="סימון הציר הראשי" aria-pressed={!engineState?.ui?.hideMain}
      disabled={!matrixActive} onClick={() => requestControl("axis-visibility")}>
      {engineState?.ui?.hideMain ? "הצג ציר" : "סימון הציר"}
    </button>
    <button type="button" aria-pressed={classicGlyphs} onClick={() => setClassicGlyphs((value) => !value)}>אותיות קלאסיות</button>
    {/* ZURIEL 18.11.2026: vowels also among these display options, in Classic and Research and in fullscreen (where the status row above
        the matrix is hidden). The same engine control as the status-row button; the name differs only so the two stay distinguishable. */}
    <button type="button" aria-label="ניקוד במטריצה" aria-pressed={!!engineState?.ui?.niqqud} disabled={!matrixActive}
      title="הוסף ניקוד מנתוני התורה; בשאר התנ״ך האותיות נשארות ללא ניקוד" onClick={() => requestControl("niqqud-toggle")}>ניקוד</button>
    <button type="button" aria-label="הדגש פסוק במטריצה" aria-pressed={verseRead} disabled={!matrixActive} onClick={toggleVerseRead}>הדגש פסוק</button>
    {verseRead ? <small role="status">{verseHighlight ? `${verseHighlight.ref} — המילים מודגשות לסירוגין בתכלת ובכתום.` : "געו באות במטריצה כדי להדגיש את הפסוק שלה."}</small> : null}
    {engineState?.ui?.heat ? <small>מפת החום מציגה צפיפות סביב האותיות המסומנות.</small> : null}
    {engineState?.ui?.niqqud && activeScope === "tanakh" ? <small>הניקוד קיים לתורה בלבד; בשאר התנ״ך האותיות נשארות ללא ניקוד.</small> : null}
    </div>
  </footer>;
  return <section ref={sectionRef} data-els-native-telemetry="v1" onClickCapture={event=>captureElsUi(event,telemetrySource())} onChangeCapture={event=>captureElsUi(event,telemetrySource())} className={`els29-native-classic${matrixFirst ? " is-matrix-first" : ""}${compactWorkspace ? " is-compact-workspace" : ""}${unifiedWorkspace ? " r29 is-unified-workspace" : ""}${presentationView ? " is-cipher-presenting" : ""}${discoveryView ? " is-discovery-view" : matrixFirst ? " is-research-view" : ""}${fullscreen ? " is-fullscreen" : ""}${heightExpandedInView ? " is-height-expanded" : ""}${guidedProfile ? " is-guided-surface" : ""}${guidedMatrixOpen ? " is-guided-matrix-open" : ""}`}
    data-els-native-classic="v4" {...(guidedProfile ? { "data-els-guided-result-surface": "results-first-v1" } : {})}
    style={{ ...(researchProfile && !fullscreen && surfaceHeight ? { "--els29-stage-height": `max(300px, calc(${surfaceHeight}dvh - 140px))` } : !fullscreen && heightExpandedInView && expandedStageHeight ? { "--els29-stage-height": `${expandedStageHeight}px` } : {}), "--els29-canvas": palette.matrix.surface, "--els29-letter-ink": palette.matrix.ink, "--els29-frame": palette.matrix.frame, "--els29-axis": palette.matrix.axis, "--els29-mark-ink": palette.matrix.onMark }}>
    {unifiedWorkspace ? <style>{`
      .els29-unified-view-toolbar:not([hidden]) {display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px}
      .els29-unified-view-toolbar .els29-native-view-controls {justify-content:center; font-variant-numeric:tabular-nums}
      .els29-unified-view-toolbar .els29-native-view-controls span {min-inline-size:4ch; text-align:center}
      .els29-unified-view-toolbar .els29-native-view-controls button {font-size:1.25rem}
      .els29-native-classic .els29-unified-view-toolbar > button {display:inline-flex; align-items:center; justify-content:center; min-block-size:44px; padding:5px 8px}
      .els29-unified-view-toolbar .els29-native-view-controls button,.els29-unified-view-toolbar > button {
        border-color:color-mix(in srgb,var(--r29-gold) 38%,var(--s29-line)); background:var(--s29-panel-soft);
      }
      .els29-unified-view-toolbar > :is(.els29-matrix-display-options,.els29-matrix-share) {flex-basis:100%}
      .els29-unified-view-toolbar .els29-unified-surface-options {grid-column:1/-1}
      .els29-unified-surface-options summary {cursor:pointer; padding:8px}
      .is-unified-workspace .els29-reading-findings {min-inline-size:0; scroll-margin-block-end:var(--els29-controls-clearance)}
      .is-unified-workspace :is(.els29-axis-phrase,.els29-reading-findings) .r29-btn[aria-pressed="true"] {
        --els29-active-button:var(--els29-selection-accent,var(--els29-word-color,var(--els29-axis)));
        color:var(--s29-ink); border-color:var(--els29-active-button);
        background:color-mix(in srgb,var(--els29-active-button) 25%,var(--s29-panel));
        box-shadow:inset 0 0 0 1px var(--els29-active-button),0 0 8px color-mix(in srgb,var(--els29-active-button) 45%,transparent);
      }
    `}</style> : null}
    {review && matrixActive && inspected.length>0 && !matrixEditsPending ? <review.Inspector
      items={inspected} close={closeInspection} back={review.back} credit={savedAxisMatches || review.back ? review.credit : null}
      promote={i=>openLetterOccurrence({term:i.label,hitId:i.hitId})}
      focus={focusReviewItem} proposal={(item,close)=>review.proposal(engineState,item,close)}
      lens={(i,lens)=>requestLens(lens,{hitId:i.hitId,...(!i.axis?{term:i.label}:{}),
        ...(i.skip===1?{kind:"source-sequence"}:{}),...(lens==="line-context"?{scan:true}:{})})}
      pairs={i=>submitCross(engineState.scope,{axis:engineState.term,term:i.term,third:""})}
      discover={(_,event)=>startUnifiedDiscovery(event)} save={(_,event)=>openSaveTool(event)}
    /> : null}
    {review?.back && !fullscreen ? <button className="r29-btn is-quiet" disabled={matrixEditsPending}
      onClick={review.back.go}>{`חזרה אל ${review.back.label}`}</button> : null}
    {review && !fullscreen ? <review.History rows={review.history} persisted={review.persisted} clear={review.clear}
      state={engineState} busy={matrixEditsPending} fold={foldScanWindow} expand={() => requestContext(1)}
      repeat={entry => {
        const {terms} = entry.metadata;
        if (entry.searchKind === "window") {
          const words = (engineState.findings || []).map(({t,color}) => ({t,color}));
          if (!words.some(w => canonicalHebrew(w.t) === canonicalHebrew(entry.term))) words.push({t:entry.term,color:nextFindingColor(words,palette)});
          requestFindingsChange(words,{searchTerm:entry.term, ...(foldScanWindow ? {preserveRead:true,foldSearch:{windowId:foldScanWindow.id,term:entry.term}} : {})});
          openTool("findings");
        } else if (terms.length === 1) {
          setQuery(entry.term); setDraftScope(entry.scope);
          requestSearch("regular",{term:entry.term,scope:entry.scope});
        } else submitCross(entry.scope,{axis:terms[0],term:terms[1],third:terms[2] || ""});
      }}
      resume={() => requestSearch("continue",{setId:engineState.search.occurrences.id,term:engineState.termRaw || engineState.term,scope:activeScope})}
    /> : null}
    {!matrixFirst || fullscreen || unifiedWorkspace ? searchForm : null}

    <ElsOperationMeter2029 phase={!active || (compactWorkspace && buildingMatrix) ? null
      : !engineReady ? "פותח את המטריצה והמנוע הקנוני…"
      : loadPhase ? loadPhase
      : operations.search?.status === "verifying" || operations.findings?.status === "verifying" ? `מאמת מול המנוע הקנוני…${Number.isInteger(operations.search?.found) && operations.search?.status === "verifying" ? ` · ${elsFoundSoFar(operations.search)}` : ""}`
      : operations.search?.status === "searching" ? `מחפש את המילה במטריצה…${Number.isInteger(operations.search?.found) ? ` · ${elsFoundSoFar(operations.search)}` : ""}`
      : operations.findings?.status === "searching" ? "סורק את הממצאים…"
      : savePending ? "שומר את הצופן…"
      : engineState?.qualityDetail?.mc?.state === "running" ? "מודד נדירות מול 400 חלונות אקראיים…"
      : researchWorkspace && lexiconPhase ? lexiconPhase
      : researchWorkspace && readingActive ? readingPending ? "Fable סורק את המטריצה…" : "Fable סורק מופע אחר…"
      : lensPending ? "טוען מקור והקשר…" : null} />
    <SearchProgress operation={operations.search} onCancel={() => cancelOperation("search", { keepPartial: operations.search?.found > 0 })} />
    {!classicOpen && !presentationView && draftOffer ? <div className="els29-local-draft">
      <div role="group" aria-label="שחזור טיוטת מחקר">
        <span>יש טיוטת מחקר מהכרטיסייה הזאת.</span>
        <button type="button" onClick={restoreLocalDraft}>שחזר טיוטה</button>
        <button type="button" onClick={discardLocalDraft}>מחק טיוטה</button>
      </div>
    </div> : null}
    {notice && !(crossSuggestion && activeTool === "results") ? <div className="els29-native-notice" role="status">{notice}{accountRequired ? <> · <a href="/login">כניסה לחשבון</a></> : null}</div> : null}

    {guidedProfile ? <section className="els29-guided-result-overview" aria-label="מצב חבילת הגילוי">
      <div className="els29-guided-result-title">
        <small>חבילת הגילוי</small>
        <strong>{guidedCrossActive ? (guidedContextRef.current?.axes || []).join(" × ") : engineState?.termRaw || engineState?.term || researchLoad?.term || "ממתינה לציר"}</strong>
        <span>{searchPending ? (guidedCrossActive ? "מאמת מפגשי הצלבה…" : "מאמת מופעים…") : guidedCrossReady ? "נמצאו מפגשים מאומתים" : guidedCrossActive ? "לא נמצא עדיין מפגש מאומת" : guidedCoverage?.recommendation ? "נמצא חיבור חזק" : guidedCoverage ? "בודק את הסביבה הקרובה" : "בונה תוצאה מאומתת"}</span>
      </div>
      <div className="els29-guided-result-route" aria-label="התקדמות המחקר">
        <span data-state="done"><b>1</b> סיפור</span>
        <span data-state={matrixActive ? "done" : "active"}><b>2</b> {guidedCrossActive ? "צירים מאומתים" : "ציר מאומת"}</span>
        <span data-state={guidedCrossReady || guidedCoverage?.matrixSnapshot?.items?.length ? "done" : "active"}><b>3</b> חיבורים</span>
      </div>
      <button type="button" className="els29-guided-matrix-toggle" data-els-guided-matrix-toggle="v1"
        aria-expanded={guidedMatrixOpen} disabled={!matrixActive}
        onClick={() => setGuidedMatrixOpen(value => !value)}>{guidedMatrixOpen ? "סגור מטריצה" : "פתח מטריצה מדויקת"}</button>
      <small className="els29-guided-result-note">{guidedContextRef.current?.searchMode === "crossed_three" ? "כל גל בודק עד 150 מופעים לכל ציר ועד 24 מועמדים לאימות; חיפוש שלא הושלם אינו שולל ממצאים אחרים. " : ""}המטריצה היא כלי אימות. היא נפתחת רק כשמבקשים לראות את המיקום המדויק.</small>
    </section> : null}

    <div className={`els29-native-layout${classicOpen ? " is-classic-open" : ""}${panelPinned ? " is-panel-pinned" : ""}${hasSystemDock ? " has-system-dock" : ""}${anchoredMatrixPanel ? " is-matrix-inspector" : ""}`}>
      <>
        <div ref={cameraStageRef} className={`els29-native-stage-column${cameraFullscreenFallback ? " is-camera-viewport" : ""}`} data-els-guided-matrix="exact-v1"
          role={cameraFullscreenFallback ? "dialog" : undefined} aria-modal={cameraFullscreenFallback || undefined} aria-label={cameraFullscreenFallback ? "מטריצה במסך מלא" : undefined}
          hidden={classicOpen || (guidedProfile && !guidedMatrixOpen)}>
        <main className={`els29-native-stage${(matrixFirst || unifiedWorkspace) && (matrixActive || buildingMatrix || progressiveLoading) && !heightExpandedInView && !surfaceHeight && !fullscreen && !cameraFullscreen ? " is-auto-sized" : ""}`}
          data-saved-matrix-entry={matrixOpenKey ? "true" : undefined} tabIndex={matrixOpenKey ? -1 : undefined} aria-label={matrixOpenKey ? "מטריצת הצופן" : undefined}
          hidden={classicOpen} aria-busy={searchPending || !!loadPhase || buildingMatrix}
          onPointerDownCapture={event => { if (event.target.closest(".els29-native-matrix-scroll")) pauseCamera(); }}
          onWheelCapture={event => { if (event.target.closest(".els29-native-matrix-scroll")) pauseCamera(); }}
          onClickCapture={event => { if (!event.target.closest(".els29-matrix-presentation-controls")) pauseCamera(); }}
          onKeyDownCapture={event => {
            if (compactPlayback && event.key === "Escape" && !fullscreen && !cameraFullscreen) { event.preventDefault(); closePresentation(); return; }
            if (event.key === "Escape" || event.target.closest(".els29-native-matrix-scroll")) pauseCamera();
          }}>
          {matrixFirst && !fullscreen && !cameraFullscreen ? <header className={`els29-matrix-first-title${unifiedWorkspace ? " r29-hall els29-royal-title" : ""}`}>
            {unifiedWorkspace ? <span className="r29-medal" aria-hidden="true"><NavigationIcon2029 name="els" /></span> : null}
            <MatrixTitle>{matrixActive && !savedAxisMatches && engineState.provenance?.editId !== matrix?.id ? engineState.termRaw || engineState.term : matrix?.title || matrix?.search_term}</MatrixTitle>
            <span className={unifiedWorkspace ? "r29-chip" : undefined}>דילוג <bdi>{matrixActive ? engineState.axis?.skip : matrix?.skip_distance}</bdi></span>
            {compactWorkspace && !unifiedWorkspace && !presentationView ? <div className="els29-compact-actions">
              {compactProfiles}
              <button ref={watchButton} type="button" className="sod29-action primary" disabled={!cameraAvailable}
                onClick={() => { pauseCamera(); beginWords(); }}>צפה בצופן</button>
            </div> : null}
          </header> : cameraFullscreen && unifiedWorkspace ? null : <>{matrixHeader}{matrixControls}</>}
          {matrixFirst && unifiedWorkspace && matrix && !exactSavedLocation && !fullscreen && !cameraFullscreen && !presentationView
            ? <p className="els29-native-notice" role="status">צופן ותיק · המיקום המקורי חסר. המטריצה נבנית מחיפוש מחדש לפי המונח והדילוג.</p> : null}
          {!inlinePlayer && (compactWorkspace ? activePresentation : matrixFirst || cameraAvailable) ? <div className="els29-matrix-presentation-controls" role="group" aria-label="מצלמה והצגת המטריצה">
            {compactPlayer}
            {matrixFirst && !compactWorkspace && !fullscreen && !cameraFullscreen ? <div className="els29-matrix-view-actions">
              <button type="button" className="els29-watch-cipher r29-btn is-quiet" disabled={!cameraAvailable} onClick={startFilm}>צפה בצופן</button>
              <button type="button" className="r29-btn is-quiet" aria-expanded={researchOpen} aria-controls="els29-saved-research-tools"
                onClick={() => { if (meetingMode) pauseCamera(); setResearchOpen(open => !open); }}>{researchOpen ? "חזור לגילוי" : "פתח למחקר"}</button>
              {discoveryView && (tourMode || meetingMode) && activePresentation?.auto
                ? <button type="button" className="r29-btn is-quiet" onClick={pauseCamera}>עצור תנועה</button> : null}
              {discoveryView && !((tourMode || meetingMode) && activePresentation?.auto) && !activePresentation?.manual
                ? <button type="button" className="r29-btn is-quiet" disabled={!cameraAvailable || progressivePlan.steps.length < 2}
                  onClick={startVisibleTour}>{meetingPlan ? "הצג מפגש" : "סיור במטריצה"}</button> : null}
            </div> : null}
            {meetingPhase ? <div className="els29-meeting-legend" role="group" aria-label="הביטויים במפגש">
              <span style={{ "--els29-meeting-color": palette.matrix.axis }}>{meetingPlan.axisLabel}</span>
              <span style={{ "--els29-meeting-color": projectFindingColor(meetingPlan.findingColor, palette) }}>{meetingPlan.findingLabel}</span>
            </div> : null}
            {!matrixFirst ? presentationModes : null}
        {activePresentation && !discoveryMode && !compactPlayback && !meetingMode && (!discoveryView || filmMode || activePresentation.manual) ? <section className="els29-native-presenter" aria-label="מצב מצלמה" onKeyDown={(event) => {
          if (event.key === "Escape") { event.stopPropagation(); pauseCamera(); setPresentation(null); }
        }}>
          <p role="status" aria-live={filmMode && activePresentation.auto ? "off" : "polite"}><bdi>{activePresentation.index + 1} / {presentationPlan.steps.length}</bdi> · {presentationPlan.steps[activePresentation.index]?.label || "מוכן — לחצו הבא להצגת הציר הראשי"}</p>
          <div>
            <button type="button" disabled={activePresentation.index < 0} onClick={() => { pauseCamera(); setPresentation(current => ({ ...current, index: current.index - 1 })); }}>הקודם</button>
            <button type="button" disabled={activePresentation.index >= presentationPlan.steps.length - 1} onClick={() => { pauseCamera(); setPresentation(current => ({ ...current, index: current.index + 1 })); }}>הבא</button>
            <button type="button" aria-pressed={activePresentation.auto} disabled={reducedCameraMotion} onClick={() => {
              if (activePresentation.auto) { pauseCamera(); return; }
              setPresentation(current => ({ ...current, auto: true, index: current.index >= presentationPlan.steps.length - 1 ? -1 : current.index }));
            }}>{activePresentation.auto ? tourMode ? "עצור תנועה" : "השהה הצגה" : "הצגה אוטומטית"}</button>
            {!discoveryView ? <>{playbackRate}{playerOptions}</> : endPresentation}
          </div>
          {!matrixFirst ? <small>{tourMode ? "המצלמה עוברת בין סימונים שכבר מופיעים במטריצה." : "אפשר להקליט את ההצגה באמצעות כלי צילום המסך במכשיר."}</small> : null}
        </section> : null}
          </div> : null}
          {compactWorkspace && axisVisible && axisWords.length > 0 ? <div ref={readingStrip} className="els29-axis-phrase" dir="rtl">
            {axisWords.length ? <div className="els29-axis-words" role="group" aria-label="קריאת הציר הראשי">
              {axisWords.map((word, index) => <button type="button" className="r29-btn is-quiet" key={word.indices[0]} aria-pressed={axisReadingWord?.indices[0] === word.indices[0]} style={{ "--els29-word-color": word.tone }}
                onClick={() => {
                  if (unifiedWorkspace) { presentationReturn.current = null; closePresentation(); }
                  else {
                    pauseCamera();
                    if (wordsMode) setPresentation(current => current && ({ ...current, index: index + 1, auto: false }));
                  }
                  setFocusedReading({ axis: cameraAxis, index });
                  focusElsPresentationStep(cameraViewport(), word, { smooth: !reducedCameraMotion, nearest: unifiedWorkspace });
                }}>{word.label}</button>)}
            </div> : null}
          </div> : null}
          {handingOff && openingPoster ? <ElsSavedPoster2029 className={`els29-saved-poster els29-poster-handoff is-${matrixEntry}`}
            src={openingPoster} alt="" eager onError={() => setFailedPoster(openingPoster)} /> : null}
          {buildingMatrix ? <div className="els29-matrix-entry-loading" role="status" data-saved-poster={openingPoster ? "true" : undefined}>
            {openingPoster ? <ElsSavedPoster2029 className="els29-saved-poster" src={openingPoster} alt="תמונת המטריצה השמורה" eager
              onError={() => setFailedPoster(openingPoster)} /> : null}
            <div aria-hidden="true" className="els29-matrix-entry-pattern">
              {compactWorkspace && !openingPoster ? <><span /><span /><span /><span /></> : null}
            </div>
            <strong>{loadPhase || "טוען את המטריצה…"}
              {openingAnchors.length ? <small className="els29-poster-anchors">עוגנים <bdi>{openingAnchors.join(" · ")}</bdi></small> : null}
            </strong>
          </div> : (sideRail || unifiedWorkspace) ? <div className="els29-native-matrix-with-rail">
            {sideRail ? <MatrixSideRail active={matrixActive && !searchPending} fullscreen={fullscreen} onFullscreen={toggleFullscreen}
              showFullscreen={!unifiedWorkspace}
              fold={{ options: foldOptionList, option: foldOption }} onFold={width => { setDistantFinding(null); setFoldWidth(width); }} /> : null}
            <div className="els29-native-matrix-with-rail-body">
            {projectedMatrix || <MatrixSnapshot reviewLayout={!!review} research={sideRail} entry={matrixEntry} axisWords={axisWords} axisReadingWord={axisReadingWord} highlightedFinding={highlightedFinding} uniformAxis={unifiedWorkspace} layoutMode={fullscreen} state={displayState} onZoomChange={zoom => requestControl(sideRail ? "zoom-pinch" : "zoom-set", zoom)} onLetterClick={matrixActive && (sideRail || !discoveryView) ? handleLetterClick : null} selectedLetterIndex={selectedLetterIndex} selectedFinding={selectedFinding} visible={!classicOpen} classicGlyphs={classicGlyphs} verseHighlight={verseHighlight} presentation={revealPresentation} presentationPlan={presentationPlan} openingIntersection={openingIntersection} readingView={readingView} mobileZoom={!guidedProfile}
              readingFindings={readingOverlayVisible ? readingProjection.findings : []} selectedReading={selectedReading} readingFocus={readingDisplay?.focus} />}
            {unifiedWorkspace && !cameraFullscreen ? playbackControls || (matrixActive && (!activePresentation || discoveryMode) && (!fullscreen || matrixFirst)
              ? <div className="els29-matrix-presentation-controls els29-viewer-actions r29" role="group" aria-label="אפשרויות צפייה">
                {watchAction}{matrixFirst ? filmAction : null}
              </div> : null) : null}
            {matrixDiscovery}
            </div>
          </div> : projectedMatrix ||
          <MatrixSnapshot state={displayState} entry={matrixEntry} axisWords={axisWords} axisReadingWord={axisReadingWord} highlightedFinding={highlightedFinding} uniformAxis={unifiedWorkspace} onZoomChange={zoom => requestControl("zoom-set", zoom)} onLetterClick={matrixActive && !discoveryView ? handleLetterClick : null} selectedLetterIndex={selectedLetterIndex} selectedFinding={selectedFinding} visible={!classicOpen} classicGlyphs={classicGlyphs} verseHighlight={verseHighlight} presentation={waitingForMeeting ? { mode: "meeting", index: -1 } : revealPresentation} presentationPlan={waitingForMeeting ? meetingPlan : presentationPlan} openingIntersection={openingIntersection} readingView={readingView} mobileZoom={!guidedProfile}
            readingFindings={readingOverlayVisible ? readingProjection.findings : []} selectedReading={selectedReading} readingFocus={readingDisplay?.focus} />}
        </main>
        {toolsByMatrix ? <div className="els29-matrix-secondary-tools r29" role="group" aria-label="כלים ליד המטריצה" onClickCapture={pauseCamera}>
          <section className="els29-royal-tools" aria-label="פעולות הצופן">
            {matrixTools.slice(0, 2)}
            {saveActions}
          </section>
          {researchModeAction}
          {discoveryTool}
        </div> : null}
        {unifiedWorkspace ? matrixViewControls : null}
        {(readingFindings.length > 0 || currentFindingOrder) && !cameraFullscreen ? <div ref={findingsStrip} className="els29-reading-findings" style={{ "--els29-selection-accent": highlightedFindingColor || undefined }}>
          <ElsFindingOrder2029 findings={readingFindings} selected={manualReading?.finding ?? activeWordFrame?.label}
            editable={canEditFindingOrder && researchWorkspace && !matrixEditsPending}
            onSelect={review ? step=>inspectTerm(step.label) || focusReadingFinding(step) : focusReadingFinding} onMove={editFindingOrder} onRemove={editFindingOrder}
            onUndo={currentFindingOrder ? () => { closePresentation(); setFindingOrder(currentFindingOrder.previous); } : null} />
        </div> : null}
        {cameraFullscreen ? playbackControls : null}
        {!unifiedWorkspace || fullscreen || cameraFullscreen ? <>{!unifiedWorkspace ? saveActions : null}{qualitySummary}</> : null}
        {savedNotice}
        {unifiedWorkspace && !presentationView && !fullscreen && !cameraFullscreen && (qualitySummary || savedCipherLayers)
          ? <section className="els29-cipher-details r29-card" aria-label="פרטי הצופן">{qualitySummary}{savedCipherLayers}</section> : null}
        {!unifiedWorkspace ? savedCipherLayers : null}
        {matrixFirst && !fullscreen && !cameraFullscreen ? unifiedWorkspace
          ? <details id="els29-saved-research-tools" className="els29-matrix-first-tools" hidden={discoveryView || presentationView}>
              <summary>הצגה, מופעים וחלון המחקר</summary>
              {matrixResearchControls}
            </details>
          : <div id="els29-saved-research-tools" className="els29-matrix-first-tools" hidden={discoveryView}>{matrixResearchControls}</div>
          : null}
        {!unifiedWorkspace ? matrixViewControls : null}
        {matrixActive && (engineState.ui?.selMode || engineState.ui?.selCells?.length > 0) ? <section className="els29-manual-selection" hidden={!unifiedWorkspace && discoveryView} aria-label="סימון חופשי במטריצה">
          <div className="els29-manual-selection-value" role="status">
            <bdi className="els29-manual-text">{engineState.ui.selText || (engineState.ui.selMode ? "געו באותיות לסימון" : "לא נבחרו אותיות")}</bdi>
            <span><bdi>{engineState.ui.selCells?.length || 0}/64</bdi> אותיות</span>
          </div>
          <small>סימון זמני · לא נשמר לחשבון</small>
          <div className="els29-manual-selection-actions">
            <button type="button" className="els29-manual-search" aria-label="חפש את הבחירה כציר" disabled={searchPending || (engineState.ui.selCells?.length || 0) < 2}
              onClick={() => { const term = engineStateRef.current?.ui?.selText; if (term?.length >= 2) { setQuery(term);requestSearch("regular", { term, scope: activeScope }); } }}>חפש כציר</button>
            <button type="button" aria-label="נקה סימונים" disabled={searchPending || !engineState.ui.selCells?.length} onClick={() => requestSelection("selection-clear")}>נקה</button>
            <details className="els29-manual-help"><summary aria-label="איך עובד הסימון החופשי?" title="איך עובד הסימון החופשי?">?</summary>
              <div>
                <p>געו באותיות לפי הסדר הרצוי. לחיצה נוספת מסירה סימון; גרירה מזיזה את המטריצה. כיבוי ״סימון״ משאיר את ההדגשות.</p>
                <p>הסימונים זמניים במופע הזה ונשארים במעבר בין מצבי התצוגה. הם אינם ממצא מאומת ואינם נשמרים לחשבון.</p>
                <p>״חפש כציר״ פותח חיפוש חדש. המופעים שיימצאו עשויים להיות במיקום אחר מהאותיות שסימנתם.</p>
              </div>
            </details>
          </div>
        </section> : null}

        </div>
        {/* Fullscreen is the same interface in another layout (ZURIEL 18.11.2026). The strip below is the page's own tool strip; in fullscreen it
            also carries the fullscreen search window and exit controls. The search form,
            the tool panels and the research tools they open are the very elements of the page, so a change to any of them is a change here. */}
        <div className="els29-native-toolstrip" ref={toolRailRef} hidden={classicOpen || presentationView || toolsByMatrix || (discoveryView && !(compactWorkspace && fullscreen))} role="group" aria-label="כלי המטריצה" onClickCapture={pauseCamera}>
          {fullscreen ? <>
            <button type="button" className="els29-fs-window" aria-pressed={fsQueryOpen} aria-controls="els29-query" aria-label="חלון החיפוש" title="חלון החיפוש"
              onClick={() => {
                if (!fsQueryOpen) {
                  setActiveTool(null);
                  setMatrixPanelExpanded(false);
                  setQuickDiscoveryOpen(false);
                  setResearchToolsOpen(false);
                }
                setFsQueryOpen(!fsQueryOpen);
              }}><NavigationIcon2029 name="search" /><small>חיפוש</small></button>
          </> : null}
          {fullscreen && unifiedWorkspace ? researchModeAction : null}
          {!toolsByMatrix ? discoveryTool : null}
          {!toolsByMatrix ? matrixTools : null}
          {fullscreen ? <button type="button" className="els29-fs-exit" onClick={exitFullscreen} aria-label="יציאה ממסך מלא" title="יציאה ממסך מלא"><span aria-hidden="true">✕</span><small>{unifiedWorkspace ? "יציאה ממסך מלא" : "יציאה"}</small></button> : null}
        </div>
        <div ref={panelRef} className={`els29-native-panel-wrap${researchWorkspace || quickDiscoveryView ? " has-discovery" : ""}${researchToolsOpen && activeTool ? " has-two-panels" : ""}${matrixPanelExpanded ? " is-panel-expanded" : ""}${activeTool === "research" ? " has-save-panel" : ""}`} hidden={classicOpen || presentationView || (fullscreen && fsQueryOpen) || (discoveryView && !anchoredMatrixPanel && !quickDiscoveryOpen && !(compactWorkspace && fullscreen)) || (!activeTool && !researchToolsOpen)}>
        <ContextualInspector2029 hidden={!researchToolsOpen} id="els29-discovery-panel" className="els29-native-context-panel els29-discovery-inspector" ariaLabel="חלונית גילוי">
          <header className={`els29-native-panel-head${unifiedWorkspace ? " r29-card els29-royal-research-head" : ""}`} data-tone={unifiedWorkspace ? "teal" : undefined}><strong>{quickDiscoveryOpen ? "גילויים במטריצה" : unifiedWorkspace ? "מחקר הצופן" : "גילוי · כלי המחקר"}</strong>
            {expandMatrixPanel}
            <button type="button" aria-label="סגור גילוי" onClick={closeDiscoveryDetails}>×</button>
          </header>
        <section ref={researchToolsRef} hidden={!researchToolsOpen} className="els29-native-structure-entry els29-discovery-panel" aria-label="כלי מחקר במטריצה">
          <div id="els29-research-tools" hidden={!researchToolsOpen}>
            {lexiconVisited ? <React.Suspense fallback={<p role="status">טוען כלי מחקר…</p>}>
              <ElsLexiconResearch2029 telemetrySource={telemetrySource()} key={user?.id || "guest"} state={engineState} visible={active && (researchToolsOpen || !!quickDiscovery)}
                compactWorkflow={unifiedWorkspace} quickDiscovery={quickDiscovery} onQuickDiscoveryHandled={finishUnifiedDiscovery}
                allResults={quickDiscoveryOpen ? currentDiscoveryResults?.runId : null}
                onFocusEngine={unifiedWorkspace ? focusEngineDiscovery : undefined}
                viewNavigation={researchWorkspace || quickDiscoveryOpen ? <div className="els29-research-result-navigation">
                  {!unifiedWorkspace ? <p>הצגת תוצאות המחקר · המעבר בין הלשוניות אינו מפעיל סריקה</p> : null}
                  <div className="els29-research-views" role="group" aria-label="תצוגות כלי המחקר">
                    {[["discovery", "ממצאים"], ["structures", "מבנים וקבוצות"], ...(researchWorkspace ? [["axis", "העמקה"]] : []), ...(researchWorkspace && researchContinuation && unifiedWorkspace ? [["continuation", "עולם והיכל"]] : [])].map(([id, label]) =>
                      <button className={`r29-btn${researchView === id ? " is-primary" : ""}`} key={id} ref={id === "axis" ? attachAxisTab : null} type="button" aria-pressed={researchView === id}
                        onClick={() => {
                          if (id === "structures") setStructuresVisited(true);
                          setResearchView(id);
                        }}>{label}</button>)}
                  </div>
                </div> : null}
                scanWindow={foldScanWindow} returnProjection={returnProjection} discoveryId={discoveryId}
                view={researchView} onOpenDiscovery={() => setResearchView("discovery")} onProgress={setLexiconPhase}
                busy={searchPending || !!loadPhase || ["searching", "verifying"].includes(operations.findings?.status)} response={lexiconResponse}
                onRequest={target => setLensRequest({ lens: "matrix-lexicon", target: review && target.plan?.mode === "language" ? {...target, readingOptions:true} : target })} onRestore={onResearchRestore}
                onAdd={applyDiscoveryFindings}
                findingsOperation={operations.findings} onShowStructure={setSplitRelation} onQualityRun={() => requestControl("quality-mc-run")}
                color={findings => nextFindingColor(findings, palette)} onFocus={selectFinding}
                onFindWords={event => { openTool("findings", event.currentTarget, true); }}
                projection={projectedOption || quickDiscoveryOpen ? null : readingProjection} onShow={showReadingFinding} selectedKey={selectedReading?.key}
                onOpenFable={researchWorkspace && !quickDiscoveryOpen && !publicClassic && (matrixReading || onRazielMatrix) ? () => { setReadingExtensionVisited(true); setReadingExtensionOpen(value => !value); } : null}
                readingExtension={researchWorkspace && !quickDiscoveryOpen && !publicClassic && (matrixReading || onRazielMatrix) ? () => <section className="els29-reading-extension" hidden={!readingExtensionOpen} aria-label="אפשרויות Fable">
                  <button type="button" className="r29-btn" onClick={() => setReadingExtensionOpen(false)}>סגור אפשרויות Fable</button>
                  {projectedOption ? <p>Fable זמין כרגע בחלון הציר הראשי. אפשר לסרוק את החלון המוצג באמצעות הגילוי המקומי.</p>
                    : readingExtensionVisited ? <React.Suspense fallback={<p role="status">טוען אפשרויות סריקה…</p>}>
                    {matrixReading ? <ElsMatrixReadingCard2029 embedded context={readingContext} reading={matrixReading} pending={searchPending || Boolean(lexiconPhase)} onSubmit={submitReading}
                      projection={readingProjection} overlayVisible={readingOverlayVisible}
                      onToggleOverlay={() => setReadingDisplay({ result: readingResult, hidden: readingOverlayVisible })} />
                      : <button type="button" disabled={!readingContext || searchPending || Boolean(lexiconPhase)}
                        onClick={() => submitReading(readingContext)}>בקש מרזיאל לבדוק את המטריצה</button>}
                  </React.Suspense> : null}
                </section> : null}
                structureTools={structuresVisited ? <>
                  <details className="els29-planner-entry" onToggle={event => setPairPlannerOpen(event.currentTarget.open)}>
                    <summary>הכנת זוגות לחיפוש</summary>
                    {pairPlannerOpen ? <React.Suspense fallback={<p>טוען את כלי ההכנה…</p>}>
                      <ElsPairPlanner2029 axis={query} scope={activeScope} radius={crossRadius} letterGap={crossLetterGap} disabled={searchPending}
                        onSearchPair={pair => {
                          setQuery(pair.axis); setCrossTerm(pair.term); setCrossThirdTerm(""); setCrossOpen(true);
                          requestSearch("cross", { axis: pair.axis, term: pair.term, scope: activeScope, radius: crossRadius, maxLetterGap: crossLetterGap });
                        }} />
                    </React.Suspense> : null}
                  </details>
                  <React.Suspense fallback={<p role="status">טוען אפשרויות לפיצול המטריצה…</p>}>
                    <ElsSplitMatrix2029 state={engineState}
                      visible={active && researchWorkspace && researchView === "structures"}
                      relation={splitRelation} layoutWidth={projectedOption?.width ?? engineState?.geometry?.S}
                      busy={searchPending || Boolean(lexiconPhase) || ["searching", "verifying"].includes(operations.findings?.status)} response={splitResponse}
                      onRequest={target => setLensRequest({ lens: "matrix-window", target })} />
                  </React.Suspense>
                </> : null} />
              {researchView === "axis" ? <ElsAxisResearch2029 state={engineState} pending={searchPending}
                onSource={event => {
                  setSelectedLetterIndex(engineState.axis.start);
                  openTool("findings", event.currentTarget);
                  requestLens("letter-context", { i: engineState.axis.start }, { revealTool: false });
                }} /> : null}
              {researchView === "continuation" ? researchContinuation?.(captureUnifiedReturn) : null}
            </React.Suspense> : null}
          </div>
        </section>
        </ContextualInspector2029>
        <ContextualInspector2029 hidden={!activeTool} id="els29-context-panel" className="els29-native-context-panel" ariaLabel="כלי ELS והקשר המטריצה">
          <header className="els29-native-panel-head">
            <strong>{activeTool === "research" ? "שמירה ופרסום הצופן" : activeTool === "results" ? (guidedProfile ? "חבילת הגילוי" : royalTools ? resultsLabel : resultsAreCross ? "תוצאות הצלבה" : "תוצאות החיפוש") : royalTools ? "ממצאים וחקירה" : "סריקה וממצאים"}</strong>
            {expandMatrixPanel}
            <button type="button" hidden={guidedProfile || anchoredMatrixPanel} className="els29-native-pin" aria-pressed={panelPinned} onClick={() => setPanelPinned((value) => !value)}>{panelPinned ? "בטל הצמדה" : "הצמד"}</button>
            <button type="button" hidden={guidedProfile} onClick={closeTool} aria-label="סגור כלי מטריצה" title="סגור את הסרגל">×</button>
          </header>
        <CrossResultsRail searchTerms={["cross-three", "cross-three-continue"].includes(operations.search?.searchKind) ? operations.search.payload?.terms : null} crossProgress={operations.search?.progress?.phase === "cross-three-wave" ? operations.search.progress : null}
          onContinueTriple={token => requestSearch("cross-three-continue", {token, terms:operations.search?.payload?.terms, scope:operations.search?.payload?.scope || activeScope})}
          onContinue={setId => requestSearch("cross-continue", {setId, scope:activeScope})} onRetry={() => requestSearch(operations.search?.searchKind || "cross", operations.search?.payload || {})} state={engineState} pending={searchPending || ["searching", "verifying"].includes(operations.findings?.status)}
          outcome={operations.search?.status} visible={activeTool === "results" && resultsAreCross} onSelect={selectSearchResult} />
        <RegularResultsRail onContinue={setId => requestSearch("continue", {setId, term:engineState?.termRaw || engineState?.term, scope:activeScope})} state={engineState} pending={searchPending} operation={operations.search} visible={activeTool === "results" && !resultsAreCross}
          crossSuggestion={crossSuggestion} onSearchSuggestedPair={(axis, term) => submitCross(operations.search.payload.scope, { axis, term, third: "" })}
          research={researchProfile && active} inspectionResponse={researchInspectionResponse} inspectionChannel={lensRequest}
          onInspect={target => {
            // Cleanup must not replace a newer user request in the shared lens channel.
            if (target.cancel && lensRequestRef.current?.target?.inspectionRun !== target.inspectionRun) return;
            const request = { lens: "matrix-discovery", target };
            lensRequestRef.current = request; setLensRequest(request);
          }}
          guided={guidedProfile} guidedCoverage={guidedCoverage} onGuidedContinue={continueGuidedCoverage} onGuidedAddSupports={addGuidedSupports}
          onGuidedOpenSource={openGuidedSource} onGuidedCloseSource={closeGuidedSource}
          guidedSourceContext={guidedSourceContext} guidedSourcePendingItemId={guidedSourcePendingItemId}
          onHighlightVerse={highlightVerse} verseHighlight={verseHighlight}
          onSelect={selectSearchResult} onRetry={() => requestSearch(operations.search?.searchKind || "regular", operations.search?.payload || { term: query, scope: activeScope })} />
        <ElsSavePanel2029 visible={activeTool === "research"} state={engineState} matrix={matrix} user={draftOwner ? user : null}
          isAdmin={isAdmin} onPublishPending={setSavePending} onPublished={row => {
            const current = engineStateRef.current;
            if (matrixRecordIdRef.current !== matrix?.id || !savedMatrixMatchesAxis(row, current)) return;
            setSaveResult({ ok: true, id: row.id, row, axisHitId: current.axis.hitId, status: "published-on-page" });
            onSaved?.(row);
          }}
          loginHref={`/login?returnTo=${encodeURIComponent(draftTarget)}`} restoredForm={restoredDraft?.form} onDraftChange={setDraftForm}
          draftControls={!draftOffer ? <div className="els29-local-draft">
            <label><input type="checkbox" checked={draftOptIn}
              onChange={event => event.target.checked ? setAllowedDraftContext(draftContext) : discardLocalDraft()} />
              שמור טיוטה בכרטיסייה הזאת לשחזור אחרי רענון או התחברות
            </label>
            {draftWarning ? <p role="status">לא ניתן לשמור טיוטה בכרטיסייה. אפשר להמשיך לעבוד ולשמור את הצופן בחשבון.</p> : null}
          </div> : null}
          pending={savePending} busy={matrixEditsPending} result={saveResult}
          onSave={requestSave} onWorkspace={publicClassic ? undefined : () => setWorkspaceRequest({ seq: ++actionSeqRef.current })}
          />
        <FindingsRail review={review} discoveryAction={activeTool === "findings" ? discoveryAction : null}
          readingCount={researchWorkspace ? readingProjection.findings.length : 0}
          onHighlightVerse={highlightVerse} verseHighlight={verseHighlight}
          selected={selectedFinding}
          onCancel={() => cancelOperation("findings")}
          activeTool={activeTool}
          state={loadPhase ? null : engineState}
          lensResult={lensResult}
          lensPending={lensPending}
          operation={operations.findings}
          searchPending={searchPending}
          onSelectTarget={target=>{
            if (target?.axis) {selectFinding(null);inspectTerm(null);return;}
            selectFinding(target);
            if (target) inspectTerm(target.term,target.hitId);
          }}
          onLocateFinding={(term, hitId) => {
            selectFinding({ term, hitId, scope: engineState.scope, axisHitId: engineState.axis.hitId });
            setDistantFinding({ term, hitId, axis: foldIdentity });
            cameraStageRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
          }}
          onOpenOccurrence={openLetterOccurrence}
          onScan={(target) => requestLens("line-context", { ...target, scan: true })}
          onSource={(target) => requestLens("verse-context", target)}
          onAxisControl={requestControl}
          onAddLineFinding={addLineFinding}
          onFindingControl={requestFindingControl}
          foldedSearch={foldScanWindow}
          onFindingsChange={requestFindingsChange}
        />
        </ContextualInspector2029>
        </div>
      </>

      {matrixFirst && !fullscreen && !unifiedWorkspace ? <details className="els29-matrix-first-tools els29-matrix-first-search" hidden={discoveryView && !compactWorkspace}><summary>חיפוש חדש</summary>{searchForm}</details> : null}
      <div className={classicOpen ? "els29-classic-fallback is-open" : "els29-classic-fallback"}>
        <TzofenEmbed
          seed={engineSeed || undefined}
          matrix={matrix}
          journeyLoad={journeyTarget}
          exactSkipProbe={researchProbe}
          onExactSkipProbeResult={onResearchProbeResult}
          formsPreviewRequest={formsPreviewRequest}
          onFormsPreviewResult={onFormsPreviewResult}
          full={classicOpen}
          hiddenBridge
          experience2029
          progressiveOpen={progressiveSavedOpen}
          engineOnly={!classicOpen}
          showResearchBusWhenHiddenBridge
          onState={handleEngineState}
          onEngineReady={() => setEngineReady(true)}
          onOperation={handleOperation}
          onGate={() => { pendingSearchKey.current = null; setClassicOpen(false); setOperations({ search: null, findings: null }); setAccountRequired(true); setNotice("פעולה זו זמינה דרך החשבון באתר."); }}
          onOnboardingRequired={() => { setClassicOpen(false); setNotice("התחילו במילה קצרה, ואז בדקו את המקור והמילים שסביבה."); }}
          lensRequest={lensRequest}
          matrixWindowRequest={projectedOption ? foldRequest : null}
          onLens={handleLens}
          controlRequest={controlRequest}
          searchRequest={searchRequest}
          cancelRequest={cancelRequest}
          findingsRequest={findingsRequest}
          findingControlRequest={findingControlRequest}
          contextRequest={contextRequest}
          saveRequest={saveRequest}
          onSaveResult={(result) => { if (result.requestId !== saveRequest?.seq) return;telemetryOperations.current.save?.tracker.update(result.ok?"done":"error",{reason:result.error});setSavePending(false);setSaveResult({ ...result, axisHitId: saveRequest.axisHitId });if (result.ok) onSaved?.(result.row); }}
          onLoadError={(error) => {
            if (restoredDraft?.item) {
              setAllowedDraftContext(null);
              setDraftRestore(null);
              setDraftOffer(readElsDraft(() => window.sessionStorage, draftOwner, draftRecord, allowGuestDraft));
              setNotice("אימות הטיוטה לא הושלם. היא נשארה בכרטיסייה ואפשר לנסות שוב.");
              return;
            }
            setLoadError(error); if (researchLoad) onResearchLoadError?.(error); setNotice(error?.reason === "corpus-mismatch"
            ? "המופע השמור שייך לקורפוס אחר (תורה או תנ״ך) מזה שנפתח, ולכן לא שוחזר. שום מופע אחר לא הוצג במקומו."
            : error?.reason === "occurrence-mismatch"
              ? "מזהה המופע השמור סותר את המיקום שלו, ולכן לא שוחזר. שום מופע אחר לא הוצג במקומו."
              : researchLoad
                ? "לא הצלחנו למצוא או לאמת מופע בדילוג שביקשתם. אפשר לשנות דילוג או מונח ולנסות שוב."
                : "לא הצלחנו לשחזר את המיקום השמור. אפשר לנסות חיפוש חדש; הצופן המקורי נשאר שמור."); }}
          workspaceRequest={workspaceRequest}
          onWorkspaceAdded={() => setNotice("הממצא נוסף לתיק המחקר שלך.")}
        />
      </div>
    </div>

    {review && matrixActive && !fullscreen && !classicOpen ? <review.Timeline
      matrix={savedAxisMatches ? review.original : null} state={engineState} items={occurrences}
      credit={review.credit} proposals={review.proposals} save={openSaveTool}
      owned={savedAxisMatches && matrix?.owner_user_id===user?.id} busy={matrixEditsPending}
      openItem={item=>{focusReviewItem(item);inspectItems([item]);}} /> : null}
    {!unifiedWorkspace ? advancedSearchPanel : null}
  </section>;
}
