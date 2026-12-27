import { ROYAL_SHELL_PREVIEW } from "../experience2029/royalShellPreview2029.js";
import { RazielSeal } from "../experience2029/RoyalMotion2029.jsx";
import FusionDial from "./RoyalHeroArt2029.jsx";
import MethodTraceExplanation2029 from "../gematria2029/MethodTraceExplanation2029.jsx";
import SignatureResearchIcon from "../SignatureResearchIcon.jsx";
import React, { useEffect, useId, useMemo, useState } from "react";
import { canonicalMethodPublicLabel, canonicalResearchPublicLabel } from "../../lib/presentation/canonicalPresentation.js";
import { worldColor } from "../../lib/worlds.js";
import CurationMark2029 from "../experience2029/CurationMark2029.jsx";
import MethodLens2029 from "../gematria2029/MethodLens2029.jsx";
import { GemExpression2029, GemValue2029, CoverText2029 } from "../experience2029/GemOperand2029.jsx";
import SpatialMethodStage2029 from "../gematria2029/SpatialMethodStage2029.jsx";
import { numberConnectionLocator } from "../../lib/research/numberReadingOrder.js";
import "./numberCore2029.css";
import WaitingLine from "../WaitingLine.jsx";

const NumberAiAnalysis2029 = React.lazy(() => import("./NumberAiAnalysis2029.jsx"));

// The embedded Number window inherits the same semantic palette as its Frame.
const TABS = Object.freeze([
  { key: "calc", label: "חישוב" },
  { key: "learn", label: "למד" },
  { key: "raziel", label: "רזיאל" },
  { key: "worlds", label: "עולמות" },
]);

function publicMethodLabel(method) {
  return canonicalMethodPublicLabel({
    method_key: method?.methodKey,
    display_label: method?.displayLabel,
  });
}

function publicMethodMeta(method) {
  const atomic = String(method?.atomicOrComposite || "").toLowerCase();
  const category = String(method?.category || "").toLowerCase();
  const execution = String(method?.executionKind || "").toLowerCase();
  if (atomic === "composite" || category === "composite" || execution === "composite_engine" || String(method?.methodKey || "").includes("+")) return "שיטה משולבת";
  if (execution === "context_activated") return "שיטה הקשרית";
  return "";
}


function MethodInspector({
  method,
  projection,
  tab,
  setTab,
  traceState,
  traceDetail,
  onRazielAction,
  onExpandRaziel,
  onOpenHeichal,
  onMethodLensExpression,
  onOpenMethodLesson,
  onClose,
}) {
  const inspectorId = useId();
  if (!method) return null;
  const worlds = Array.isArray(projection?.worlds) ? projection.worlds : [];
  const raziel = projection?.razielMicro;
  const methodLensSelection = {
    expression: projection?.expression || "",
    methodKey: method.methodKey,
    methodLabel: publicMethodLabel(method),
    resultValue: method.computedValue ?? null,
  };

  return <div className="sod29-number-method-inspector" data-method-inspector={method.methodKey}>
    <div className="sod29-number-method-inspector-head">
      <SignatureResearchIcon name="number" label="דף המספר" />
      <div>
        <span>השיטה שבחרתם</span>
        <strong>{publicMethodLabel(method)}</strong>
        <small><GemExpression2029 phrase={projection.expression} value={method.computedValue} method={method.methodKey} /> → <GemValue2029 value={method.computedValue} phrase={projection.expression} method={method.methodKey}>{method.computedValue ?? "—"}</GemValue2029></small>
      </div>
      <button type="button" className="close" onClick={onClose} aria-label="סגור פירוט שיטה">×</button>
    </div>

    <div className="sod29-number-method-inspector-tabs" role="tablist" aria-label="פירוט השיטה" onKeyDown={(event) => {
      const current = TABS.findIndex((item) => item.key === tab);
      const next = event.key === "Home" ? 0 : event.key === "End" ? TABS.length - 1
        : event.key === "ArrowLeft" ? (current + 1) % TABS.length
        : event.key === "ArrowRight" ? (current - 1 + TABS.length) % TABS.length : null;
      if (next == null) return;
      event.preventDefault();
      setTab(TABS[next].key);
      event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
    }}>
      {TABS.map((item) => <button
        type="button"
        role="tab"
        id={`${inspectorId}-${item.key}`}
        aria-controls={`${inspectorId}-panel`}
        aria-selected={tab === item.key}
        tabIndex={tab === item.key ? 0 : -1}
        className={tab === item.key ? "is-active" : ""}
        key={item.key}
        onClick={() => setTab(item.key)}
      >{item.label}</button>)}
    </div>

    {tab === "calc" ? <div role="tabpanel" id={`${inspectorId}-panel`} aria-labelledby={`${inspectorId}-calc`} className="sod29-number-method-inspector-pane">
      <div className="sod29-number-method-calc-line">
        <span>{projection.expression}</span>
        <b>{publicMethodLabel(method)}</b>
        <strong>{method.computedValue ?? "—"}</strong>
      </div>
      <p>בחרו אות או צעד בהמחשה. בלשונית למד תמצאו הסבר ודוגמה עם הביטוי שלכם.</p>
      <div className="sod29-number-method-inspector-actions">
        {method.computedValue == null ? <span className="sod29-number-method-result-note">נדרש הקשר לחישוב</span> : Number(method.computedValue) !== Number(projection.root)
          ? <span className="sod29-number-method-result-note">תוצאת השיטה שונה ממספר הדף</span>
          : <span className="sod29-number-method-result-note">תוצאת השיטה זהה למספר הדף</span>}
      </div>
      {traceState?.error ? <div className="sod29-number-core2029-note">פירוט החישוב אינו זמין כרגע.</div> : null}
      <SpatialMethodStage2029
        expression={projection.expression}
        methodKey={method.methodKey}
        trace={traceDetail}
        expectedValue={method.computedValue ?? null}
        contextRequired={method.executionKind === "context_activated"}
        depth="S2"
        loading={traceState?.loading === true}
        onRazielAction={onRazielAction}
        onOpenHeichal={onOpenHeichal}
      />
      <MethodLens2029 selection={methodLensSelection} compact onOpenExpression={onMethodLensExpression} />
    </div> : null}

    {tab === "learn" ? <div role="tabpanel" id={`${inspectorId}-panel`} aria-labelledby={`${inspectorId}-learn`} className="sod29-number-method-inspector-pane sod29-number-method-learn">
      <MethodTraceExplanation2029 method={method} methods={projection.methods} expression={projection.expression} trace={traceDetail} loading={traceState?.loading} />
      {onOpenMethodLesson ? <div className="sod29-number-method-inspector-actions">
        <button type="button" onClick={() => onOpenMethodLesson(method)}>למדו את השיטה בבית המדרש</button>
      </div> : null}
    </div> : null}

    {tab === "raziel" ? <div role="tabpanel" id={`${inspectorId}-panel`} aria-labelledby={`${inspectorId}-raziel`} className="sod29-number-method-inspector-pane sod29-number-method-raziel">
      <div className="sod29-number-method-raziel-mini">
        <div className="orb" aria-hidden="true"><i /></div>
        <div>
          <span>RAZIEL MICRO · אותו רזיאל</span>
          <strong>✦ <GemExpression2029 phrase={projection.expression} value={method.computedValue} method={method.methodKey} /> · {publicMethodLabel(method)} → <GemValue2029 value={method.computedValue} phrase={projection.expression} method={method.methodKey}>{method.computedValue ?? "—"}</GemValue2029></strong>
          <p>{raziel?.text || "אפשר להסביר את השיטה, להשוות אותה לשיטות אחיות או לבחור את הצעד המחקרי הבא."}</p>
        </div>
      </div>
      <div className="sod29-number-core2029-raziel-actions">
        <button type="button" onClick={() => onRazielAction?.("explain_method", { kind: "method", methodKey: method.methodKey, methodLabel: publicMethodLabel(method), resultValue: method.computedValue ?? null })}>הסבר את השיטה</button>
        <button type="button" onClick={() => onRazielAction?.("compare_methods", { kind: "method", methodKey: method.methodKey, methodLabel: publicMethodLabel(method), resultValue: method.computedValue ?? null })}>השווה שיטות</button>
        <button type="button" onClick={() => onRazielAction?.("next_research_step", { kind: "method", methodKey: method.methodKey, methodLabel: publicMethodLabel(method), resultValue: method.computedValue ?? null })}>מה לבדוק עכשיו?</button>
        <button type="button" className="expand" onClick={() => onExpandRaziel?.()}>הרחב לרזיאל ←</button>
      </div>
    </div> : null}

    {tab === "worlds" ? <div role="tabpanel" id={`${inspectorId}-panel`} aria-labelledby={`${inspectorId}-worlds`} className="sod29-number-method-inspector-pane">
      {worlds.length ? <>
        <p>עולמות המחקר המחוברים כרגע ל־Root {projection.root}. הם הקשר/Projection — לא תוצאה של השיטה עצמה.</p>
        <div className="sod29-number-core2029-world-grid">
          {worlds.slice(0, 8).map((world) => <article key={world.label}>
            <span>{world.count || 0} פריטים</span>
            <strong>{world.label}</strong>
            {world.samples?.length ? <small>{world.samples.slice(0, 2).join(" · ")}</small> : null}
          </article>)}
        </div>
      </> : <div className="sod29-number-core2029-note">אין כרגע עולם מחקר זמין ל־Root הזה.</div>}
    </div> : null}
  </div>;
}

// Typography V2: the expression is the focal identity of the page. Its size follows its length (visible letters, not niqqud)
// so a long verse wraps as readable text instead of shrinking or overflowing. Display only; no data or structure changes.
// "expression · method = value ↔ partner · method = value": the four operands are the shared controls (each carries its own expression and the method of the line).
function CrossingMethodLine({ expression, partner, method, label, phrase }) {
  const text = String(expression ?? "");
  return <>
    {phrase ? <GemExpression2029 phrase={text} value={method.value} method={method.methodKey}>{text}</GemExpression2029> : text} · {label} = <GemValue2029 value={method.value} phrase={phrase ? text : null} method={method.methodKey} />
    {" ↔ "}<GemExpression2029 phrase={partner} value={method.value} method={method.methodKey}>{partner}</GemExpression2029> · {label} = <GemValue2029 value={method.value} phrase={partner} method={method.methodKey} />
  </>;
}

function expressionSizeTier(value) {
  const length = [...String(value ?? "").replace(/[\u0591-\u05C7]/g, "").replace(/\s+/g, " ").trim()].length;
  if (length <= 14) return "short";
  if (length <= 32) return "medium";
  if (length <= 64) return "long";
  return "xl";
}

import FusionNumberStage from "./FusionNumberStage2029.jsx";

export default function NumberCore2029({
  fusion = null,
  projection,
  curation = null,
  curationCatalog = null,
  stageProjection = null,
  stageLoading = false,
  materialStatus = "ready",
  methodsLoading = false,
  methodsError = false,
  onRetryMethods,
  languageBridges = [],
  regularExpressions = [],
  regularExpressionsLoading = false,
  hiddenCrossings = [],
  hiddenCrossingsLoading = false,
  hiddenCrossingsError = null,
  systemMethods = [],
  systemMethodsLoading = false,
  mode = "page",
  traceState = null,
  traceDetail = null,
  onMethodSelect,
  onOpenCrossing,
  onOpenZero,
  onOpenPage,
  onOpenWorld,
  personalActions = null,
  onOpenJourney,
  onOpenLife,
  onOpenHeichal,
  onOpenResult,
  rootOpeningState = "ready",
  onResolveQuery,
  onExpressionSelect,
  journeyLabel = null,
  onRazielAction,
  onExpandRaziel,
  onOpenMethodLesson,
} = {}) {
  const [inspectorMethodKey, setInspectorMethodKey] = useState(null);
  const [inspectorTab, setInspectorTab] = useState("calc");
  const [showCalculation, setShowCalculation] = useState(false);
  const [showAiAnalysis, setShowAiAnalysis] = useState(false);
  const [showAllCrossings, setShowAllCrossings] = useState(false);
  const [showMoreMethods, setShowMoreMethods] = useState(false);
  const [focusedCrossingPartner, setFocusedCrossingPartner] = useState(null);
  const [query, setQuery] = useState("");

  if (!projection) return null;
  const compact = mode === "drawer";
  const root = projection.root;
  const active = projection.selectedMethod;
  const needsMethodContext = active?.executionKind === "context_activated";
  const methods = !methodsError && Array.isArray(projection.methods) ? projection.methods : [];
  const stage = stageProjection || projection;
  const stageRoot = Number.isSafeInteger(Number(stage?.root)) ? Number(stage.root) : root;
  const stageWorlds = Array.isArray(stage?.worlds) ? stage.worlds : [];
  const stageRelatedNumbers = Array.isArray(stage?.relatedNumbers) ? stage.relatedNumbers : [];
  const stageConnections = Array.isArray(stage?.connections) ? stage.connections : [];
  const regularExpressionSet = new Set(
    (Array.isArray(regularExpressions) ? regularExpressions : [])
      .map((item) => String(item?.phrase || item || "").trim())
      .filter(Boolean),
  );
  const visibleStageConnections = stageConnections.filter((item) => (
    !(item?.kind === "expression" && regularExpressionSet.has(String(item?.label || "").trim()))
  ));
  const stageLayers = Array.isArray(stage?.layers) ? stage.layers : [];
  const stageCoverage = stage?.coverage || { percent: 0, present: 0, total: stageLayers.length, note: "כיסוי שכבות" };
  const stagePulse = stage?.pulse || { activityCount: 0, meetingCount: 0, sourceCount: 0, worldCount: 0 };
  const rootCoverage = projection?.coverage || { present: 0, total: 0, percent: 0 };
  const rootPulse = projection?.pulse || { activityCount: 0, meetingCount: 0, sourceCount: 0, worldCount: 0 };
  const projectedCrossing = stage?.crossing || null;
  const projectedCrossings = Array.isArray(stage?.crossings) ? stage.crossings : (projectedCrossing ? [projectedCrossing] : []);
  // Hidden crossing (same-method, >=2 independent methods) is a different capability from cross-method intersection.
  // Both modes read the hidden slot only from the live hiddenCrossings feed; projected cross-method rows never enter it.
  const stageCrossings = Array.isArray(hiddenCrossings) ? hiddenCrossings : [];
  const crossMethodMeetings = projectedCrossings.filter((item) => item?.kind === "cross_method_intersection");
  const activeExpressionText = String(projection.expression || "").trim();
  const hasActivePhrase = Boolean(activeExpressionText) && !/^\d+$/.test(activeExpressionText);
  // ZURIEL 7.12.2026: the page's own expression and number are the same two shared controls (never a number typed as its own "expression").
  const activeMethodKey = active?.methodKey ?? null;
  const exprControl = (text, value, methodKey = activeMethodKey) => hasActivePhrase && String(text) === activeExpressionText ? <GemExpression2029 phrase={activeExpressionText} value={value} method={methodKey}>{text}</GemExpression2029> : text;
  const defaultStageCrossing = stageCrossings[0] || null;
  const focusedCrossing = focusedCrossingPartner
    ? stageCrossings.find((item) => String(item?.partner || "") === String(focusedCrossingPartner)) || null
    : null;
  const stageCrossing = focusedCrossing || defaultStageCrossing;
  const crossingFocusActive = Boolean(focusedCrossing);
  const secondaryCrossings = stageCrossing
    ? stageCrossings.filter((item) => String(item?.partner || "") !== String(stageCrossing.partner || ""))
    : stageCrossings;
  const stageZero = stage?.zeroScale || null;
  const raziel = projection.razielMicro;
  const result = active?.computedValue ?? projection.activeResult ?? null;
  const activeExpressionCuration = curationCatalog?.byLabel?.[String(projection.expression || "").trim()] || null;

  const sortedMethods = useMemo(() => (
    [...methods].sort((a, b) => {
      const ao = Number.isFinite(Number(a?.sortOrder)) ? Number(a.sortOrder) : Number.MAX_SAFE_INTEGER;
      const bo = Number.isFinite(Number(b?.sortOrder)) ? Number(b.sortOrder) : Number.MAX_SAFE_INTEGER;
      return ao - bo || String(a?.methodKey || "").localeCompare(String(b?.methodKey || ""), "he");
    })
  ), [methods]);
  const primaryMethods = useMemo(() => sortedMethods.slice(0, 6), [sortedMethods]);
  const remainingMethods = useMemo(() => sortedMethods.slice(primaryMethods.length), [sortedMethods, primaryMethods.length]);

  const inspectorMethod = useMemo(() => (
    methods.find((method) => method.methodKey === inspectorMethodKey)
    || methods.find((method) => method.methodKey === active?.methodKey)
    || primaryMethods[0]
    || null
  ), [methods, inspectorMethodKey, active?.methodKey, primaryMethods]);

  useEffect(() => {
    setInspectorMethodKey(active?.methodKey || primaryMethods[0]?.methodKey || null);
    setShowAllCrossings(false);
    setFocusedCrossingPartner(null);
  }, [active?.methodKey, root, projection.expression]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setInspectorTab("calc");
    setShowCalculation(false);
    setShowMoreMethods(false);
  }, [root, projection.expression]);

  const selectMethod = (method) => {
    setInspectorMethodKey(method.methodKey);
    onMethodSelect?.(method.methodKey);
  };

  const submitQuery = (event) => {
    event?.preventDefault?.();
    const raw = query.trim();
    if (!raw) return;
    onResolveQuery?.(raw);
  };

  const bridgeFlag = (lang) => ({ en: "🇺🇸", ru: "🇷🇺", ar: "🇸🇦", es: "🇪🇸", fr: "🇫🇷", de: "🇩🇪" }[lang] || "🌐");
  const coverageValue = Math.max(0, Math.min(100, Number(stageCoverage.percent) || 0));
  const activitySummary = [
    stagePulse.meetingCount ? `${stagePulse.meetingCount} ${canonicalResearchPublicLabel("convergence", { plural: true })}` : null,
    stagePulse.sourceCount ? `${stagePulse.sourceCount} מקורות` : null,
    stagePulse.worldCount ? `${stagePulse.worldCount} עולמות` : null,
    stagePulse.activityCount ? `${stagePulse.activityCount} פעילויות` : null,
  ].filter(Boolean);
  const lifeChannels = [
    { key: "meetings", label: canonicalResearchPublicLabel("convergence", { plural: true }), count: Number(rootPulse.meetingCount) || 0 },
    { key: "sources", label: "מקורות", count: Number(rootPulse.sourceCount) || 0 },
    { key: "worlds", label: "עולמות", count: Number(rootPulse.worldCount) || 0 },
    { key: "activity", label: "פעילות", count: Number(rootPulse.activityCount) || 0 },
  ];
  const liveChannelCount = lifeChannels.filter((item) => item.count > 0).length;
  const lifeCoverageValue = Math.max(0, Math.min(100, Number(rootCoverage.percent) || 0));
  const lifeAria = materialStatus !== "ready" ? (materialStatus === "failed" ? "קריאת החיבורים נכשלה" : "חיבורי המספר עדיין נטענים") : `חיי המספר ${root}: ${Number(rootCoverage.present) || 0} שכבות פעילות, ${lifeChannels.map((item) => `${item.count} ${item.label}`).join(", ")}. זהו כיסוי חומר, לא ציון אמת.`;

  const supplements = <>          {!compact && (systemMethodsLoading || systemMethods.length) ? <section className="sod29-number-v10-system-methods" data-experience-capability="number-system-methods">
            <div className="sod29-number-v10-panel-head sod29-number-v10-system-head">
              <div>
                <span>שיטות המערכת</span>
                <div className="sod29-number-v10-title-count"><strong>נגזרות סביב {stageRoot}</strong><small>{systemMethods.length}</small></div>
              </div>
            </div>
            {systemMethodsLoading ? <WaitingLine as="div" className="sod29-number-core2029-note">בודק אילו שיטות מערכת חלות על המספר…</WaitingLine> : <div className="sod29-number-v10-system-grid">
              {systemMethods.map((item) => <button
                type="button"
                key={item.key}
                onClick={() => item.target != null ? onOpenResult?.(item.target) : onRazielAction?.("explain_system_method", { kind: "system_method", ruleId: item.ruleId, resultValue: stageRoot })}
              >
                <span>{item.title}</span>
                <strong>{item.display}</strong>
                <small>{item.note}</small>
              </button>)}
            </div>}
          </section> : null}

          {compact && stageZero ? <section className="sod29-number-v10-zero">
            <div className="sod29-number-v10-panel-head">
              <div><span>סולם האפס</span><strong>{stageRoot}{stageZero.next != null ? ` → ${stageZero.next}` : ""}</strong></div>
              <span>◉</span>
            </div>
            <p>אותו שורש ספרתי · סדר גודל אחר · נגזרת, לא שוויון.</p>
            {stageZero.next != null ? <button type="button" onClick={() => onOpenZero?.(stageZero.next)}>פתח {stageZero.next}</button> : null}
          </section> : null}

          {languageBridges.length ? <section className="sod29-number-v10-languages">
            <div className="sod29-number-v10-panel-head"><div><span>גשרים חוצי־שפות</span><strong>{projection.expression}</strong></div><small>{languageBridges.length}</small></div>
            <div className="sod29-number-v10-language-list">
              {languageBridges.map((bridge) => <article key={bridge.id || `${bridge.lang}:${bridge.foreign_word}`}>
                <span>{bridgeFlag(bridge.lang)}</span>
                <div><strong>{projection.expression} ↔ {bridge.foreign_word}</strong><small>{bridge.relationship_type || bridge.method || "קשר שפה"} · מאומת אנושית</small></div>
              </article>)}
            </div>
          </section> : null}

          {(stageWorlds.length || stageRelatedNumbers.length) ? <section className="sod29-number-v10-world-teaser">
            <div className="sod29-number-v10-panel-head">
              <div><span>טעימה מהעולם</span><strong>מה מתחבר לתוצאה {stageRoot}</strong></div>
              <button type="button" onClick={() => onOpenWorld?.()}>פתח עולם ↗</button>
            </div>
            <div className="sod29-number-v10-world-row">
              {stageWorlds.slice(0, 3).map((world) => <button key={world.label} type="button" onClick={() => onRazielAction?.("explain_world", { kind: "world", world: world.label, count: world.count || 0, resultValue: stageRoot })}>
                <span>{world.label}</span><small>{world.count || 0}</small>
              </button>)}
              {stageRelatedNumbers.slice(0, 2).map((item) => <button key={`n:${item.value}`} type="button" onClick={() => onOpenResult?.(item.value)}>
                <strong>{item.value}</strong><small>{item.sourceKind === "meeting" ? canonicalResearchPublicLabel("convergence") : item.relationType}</small>
              </button>)}
            </div>
          </section> : null}
</>;
  const inspector = <>        <button type="button" className="sod29-number-v10-calculation-card" onClick={() => setShowCalculation((value) => !value)} aria-expanded={showCalculation}>
          <span>{needsMethodContext ? "פירוט השיטה" : "איך חישבנו?"}</span>
          <strong>{projection.expression} · {publicMethodLabel(active)}{result != null ? ` = ${result}` : " · לא התקבלה תוצאה"}</strong>
          <small>{showCalculation ? "סגור פירוט ▲" : "פתח פירוט חישוב ▼"}</small>
        </button>

        {showCalculation ? <MethodInspector
          method={inspectorMethod}
          projection={stage}
          tab={inspectorTab}
          setTab={setInspectorTab}
          traceState={traceState}
          traceDetail={traceDetail}
          onRazielAction={onRazielAction}
          onExpandRaziel={onExpandRaziel}
          onOpenHeichal={onOpenHeichal}
          onMethodLensExpression={(item) => onExpressionSelect?.(item?.phrase, inspectorMethod?.methodKey)}
          onOpenMethodLesson={onOpenMethodLesson}
          onClose={() => setShowCalculation(false)}
        /> : null}

</>;
  const renderAnalysis = (visible, onUsable) => visible ? <React.Suspense fallback={<WaitingLine>פותח את אפשרויות הניתוח…</WaitingLine>}>
          <NumberAiAnalysis2029 projection={projection} onUsable={onUsable} factsLoading={materialStatus === "loading"} />
        </React.Suspense> : null;
  if (!compact && fusion && ROYAL_SHELL_PREVIEW) {
    return <FusionNumberStage
      {...fusion} renderAnalysis={renderAnalysis} projection={projection} stage={stage} label={publicMethodLabel}
      method={active} methods={sortedMethods} selectMethod={selectMethod}
      methodsLoading={methodsLoading} methodsError={methodsError} retry={onRetryMethods}
      expressions={regularExpressions} expressionsLoading={regularExpressionsLoading}
      trace={traceDetail} loading={stageLoading} status={materialStatus}
      crossings={stageCrossings} crossingsLoading={hiddenCrossingsLoading}
      crossingsError={hiddenCrossingsError} meetings={crossMethodMeetings}
      onSearch={onResolveQuery} onResult={onOpenResult} onWorld={onOpenWorld}
      onJourney={onOpenJourney} onLife={onOpenLife} inspector={inspector}
      supplements={supplements} lifeAria={lifeAria} pulse={rootPulse}
    />;
  }
  return <section className={`sod29-number-core2029 sod29-number-v10 ${ROYAL_SHELL_PREVIEW ? "r29" : ""} ${compact ? "is-drawer" : "is-page"}`} data-number-core-root={root} style={{ "--sod29-number-digits": Math.max(4, String(root).length) }}>
    <header className="sod29-number-v10-identity">
      <div className="sod29-number-v10-expression">
        <span>ביטוי / מספר</span>
        <div className="sod29-number-v10-expression-line" data-expression-size={expressionSizeTier(projection.expression || root)}>
          {/* The one semantic H1 of the page: the expression or number itself is the focal identity. The compact drawer keeps a strong. */}
          {compact ? <strong>{exprControl(projection.expression || root, root)}</strong> : <h1 className="sod29-number-v10-h1">{exprControl(projection.expression || root, root)}</h1>}
          {activeExpressionCuration?.type === "entity" ? <CurationMark2029
            item={activeExpressionCuration}
            related={curation?.anchor ? [curation.anchor] : []}
            witnessCount={curation?.witnessCount || 0}
            catalog={curationCatalog}
            compact
          /> : null}
        </div>
        <small>Root {root} · השיטה הפעילה משנה את התוצאה, לא את זהות הביטוי</small>
      </div>
      <div className="sod29-number-v10-root sod29-number-core2029-root">
        <small>המספר</small>
        <div className="sod29-number-v10-root-line">
          {!compact && ROYAL_SHELL_PREVIEW && <FusionDial number={root} />}
          {!compact && onOpenResult ? <button type="button" className="sod29-number-root-open" onClick={() => onOpenResult(root)} aria-label={`פתח דף מספר ${root}`}
            disabled={rootOpeningState !== "ready"} aria-busy={rootOpeningState === "pending" || undefined}
            title={rootOpeningState === "pending" ? "ממתין לתוצאת השיטה; הביטוי נשמר" : rootOpeningState === "failed" ? "תוצאת השיטה אינה זמינה; הביטוי נשמר" : undefined}>
            <b className="sod29-number-value">{root}</b></button> : <b className="sod29-number-value"><GemValue2029 value={root} phrase={hasActivePhrase ? activeExpressionText : null} method={activeMethodKey}>{root}</GemValue2029></b>}
          {curation?.anchor ? <CurationMark2029
            item={curation.anchor}
            related={curation?.cores || []}
            witnessCount={curation?.witnessCount || 0}
            catalog={curationCatalog}
            compact
          /> : null}
        </div>
      </div>
      {compact ? <button type="button" className="sod29-number-v10-raziel-orb" onClick={() => onExpandRaziel?.()} aria-label="פתח את רזיאל">
        <i aria-hidden="true" />
        <span>רזיאל</span>
      </button> : <button
        type="button"
        className={`sod29-number-v10-life-seal${liveChannelCount ? " is-live" : " is-quiet"}`}
        data-experience-action="number-life-seal"
        onClick={() => onOpenLife?.()}
        aria-label={lifeAria}
        title={lifeAria}
        style={{ "--life-coverage": `${lifeCoverageValue * 3.6}deg` }}
      >
        <span className="sod29-number-v10-life-ring" aria-hidden="true">
          <i className="sod29-number-v10-life-core" />
          <span className="sod29-number-v10-life-dots">
            {lifeChannels.map((item) => <i key={item.key} className={item.count > 0 ? "is-on" : ""} />)}
          </span>
        </span>
        <span>חיים</span>
        <small>{materialStatus === "loading" ? "טוען שכבות…" : materialStatus === "failed" ? "לא זמין" : `${Number(rootCoverage.present) || 0} שכבות`}</small>
      </button>}
      {!compact && ROYAL_SHELL_PREVIEW && <nav className="stats" aria-label="מעבר ישיר למחקר">
        {[
          [regularExpressions.length,"ביטויים",".sod29-number-v11-regular-rail"],
          [methods.length,"שיטות",".sod29-number-v10-method-switcher"],
          [materialStatus==="ready"?liveChannelCount:0,"ערוצים",".sod29-number-v10-stage"]
        ].map(([count,label,target])=>count>0 ? <button type="button" key={label} className="st r29-btn is-quiet" onClick={event=>{
          const section=event.currentTarget.closest("[data-number-core-root]").querySelector(target)
          if(section){section.tabIndex=-1;section.focus({preventScroll:true});section.scrollIntoView({block:"start"})}
        }}><b>{count}</b>{label}</button>:null)}
      </nav>}
    </header>

    {onResolveQuery ? <form className="sod29-number-v10-search" onSubmit={submitQuery}>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="חפש מילה · ביטוי · מספר"
        aria-label="חפש מילה ביטוי או מספר"
      />
      <button type="submit">חפש ✦</button>
    </form> : null}

    {regularExpressions.length ? <section className={`sod29-number-v11-regular-rail${regularExpressions.length > 1 ? " has-overflow-hint" : ""}`} aria-label={`ביטויים רגילים על ${root}`}>
      <div className="sod29-number-v11-regular-head">
        <div>
          <span>רגיל = {root}</span>
          <strong>ביטויים רגילים על אותו מספר</strong>
        </div>
        <small>{regularExpressions.length} ביטויים · ↔ גרור ימינה / שמאלה</small>
      </div>
      <div className="sod29-number-v11-regular-track" data-experience-capability="number-regular-expressions" role="list" key={`regular-rail:${root}`}>
        {regularExpressions.map((item) => {
          const phrase = String(item?.phrase || item || "").trim();
          const selected = phrase === String(projection.expression || "").trim();
          const curatedPhrase = curationCatalog?.byLabel?.[phrase] || null;
          return <div
            role="listitem"
            key={phrase}
            className={`sod29-number-v11-regular-item${selected ? " is-active" : ""}`}
          >
            <button
              type="button"
              className="sod29-number-v11-regular-select"
              aria-pressed={selected}
              onClick={() => onExpressionSelect?.(phrase)}
            >
              <strong>{phrase}</strong>
              <small>= {root} · רגיל</small>
            </button>
            {curatedPhrase?.type === "entity" ? <CurationMark2029
              item={curatedPhrase}
              related={curation?.anchor ? [curation.anchor] : []}
              witnessCount={curation?.witnessCount || 0}
              catalog={curationCatalog}
              compact
            /> : null}
          </div>;
        })}
      </div>
    </section> : regularExpressionsLoading && !compact ? <section
      className="sod29-number-v11-regular-rail is-loading"
      data-experience-state="regular-expressions-loading"
      aria-hidden="true"
    >
      <div className="sod29-number-v11-regular-head">
        <div>
          <span>רגיל = {root}</span>
          <strong>ביטויים רגילים על אותו מספר</strong>
        </div>
        <WaitingLine as="small">טוען ביטויים…</WaitingLine>
      </div>
      <div className="sod29-number-v11-regular-track">
        <div className="sod29-number-v11-regular-placeholder" />
      </div>
    </section> : null}

    <section className="sod29-number-v10-method-switcher" aria-label="כל שיטות הגימטריה הזמינות">
      <div className="sod29-number-v10-method-head">
        <div><span>{compact ? "שש שיטות מהירות" : "שש שיטות ראשיות · כל השאר בעומק"}</span><strong>{methodsError ? "השיטות אינן זמינות כרגע; הביטוי נשמר" : methodsLoading ? "מחשב את השיטות של הביטוי החדש…" : compact ? "נגיעה מחליפה את כל המחקר שמתחת" : `${methods.length} שיטות זמינות · 6 גלויות מיד`}</strong></div>
        {methodsLoading ? <small className="is-loading">מתעדכן…</small>
          : methods.length > primaryMethods.length ? <small>6 מול העין · {methods.length - primaryMethods.length} בעומק</small>
          : null}
      </div>
      {methodsError ? <p role="alert">לא הצלחנו לקרוא את תוצאות השיטות. {onRetryMethods
        ? <button type="button" className="sod29-action" onClick={onRetryMethods}>נסה שוב את השיטות</button> : null}</p> : null}
      <div className="sod29-number-v10-method-grid" data-experience-capability="number-method-glance">
        {primaryMethods.map((method) => {
          const selected = method.methodKey === active?.methodKey;
          return <button
            type="button"
            key={method.methodKey}
            className={`${ROYAL_SHELL_PREVIEW ? "r29-chip " : ""}sod29-number-v10-method-card sod29-number-v7-method-main${selected ? " is-active" : ""}`}
            aria-pressed={selected}
            disabled={methodsLoading}
            onClick={() => selectMethod(method)}
          >
            <span>{publicMethodLabel(method)}</span>
            <strong>{method.computedValue ?? "—"}</strong>
            {publicMethodMeta(method) ? <small>{publicMethodMeta(method)}</small> : null}
          </button>;
        })}
      </div>
      {remainingMethods.length ? <>
        <button type="button" className="sod29-number-v10-more-methods" data-experience-action="number-more-methods" onClick={() => setShowMoreMethods((value) => !value)} aria-expanded={showMoreMethods}>
          <span>{showMoreMethods ? "סגור שיטות נוספות" : `＋ עוד ${remainingMethods.length} שיטות`}</span>
          <small>{showMoreMethods ? "▲" : "▼"}</small>
        </button>
        {showMoreMethods ? <div className="sod29-number-v10-more-methods-panel" aria-label="שיטות נוספות">
          {remainingMethods.map((method) => {
            const selected = method.methodKey === active?.methodKey;
            return <button
              type="button"
              key={method.methodKey}
              className={`${ROYAL_SHELL_PREVIEW ? "r29-chip " : ""}sod29-number-v10-method-card sod29-number-v7-method-main${selected ? " is-active" : ""}`}
              aria-pressed={selected}
              disabled={methodsLoading}
              onClick={() => selectMethod(method)}
            >
              <span>{publicMethodLabel(method)}</span>
              <strong>{method.computedValue ?? "—"}</strong>
              {publicMethodMeta(method) ? <small>{publicMethodMeta(method)}</small> : null}
            </button>;
          })}
        </div> : null}
      </> : <div className="sod29-number-v10-more-methods" aria-hidden="true" />}
    </section>

    {materialStatus !== "ready" ? <section className="sod29-number-v10-stage sod29-number-material-pending" aria-busy={materialStatus === "loading"}>
      <p role={materialStatus === "failed" ? "alert" : "status"}>{materialStatus === "failed" ? "לא הצלחנו לקרוא את החיבורים. החישוב והביטוי נשמרו; אפשר לנסות שוב בהמשך הדף." : <WaitingLine as="span" role={undefined}>החישוב זמין. המקורות והחיבורים עדיין נטענים…</WaitingLine>}</p>
    </section> : <section className="sod29-number-v10-stage" data-stage-root={stageRoot} aria-live="polite">
      {needsMethodContext ? <div className="sod29-number-core2029-note" role="status">
        <strong>{publicMethodLabel(active)}</strong>
        <p>השיטה דורשת סימון מפורש של אות רבתי במקור. אין תוצאה לחישוב בביטוי בלבד.</p>
      </div> : <>
      <header className="sod29-number-v10-stage-head">
        <div className={crossingFocusActive ? "is-crossing-focus" : ""} data-experience-state={crossingFocusActive ? "crossing-focus" : "number-result"}>
          {crossingFocusActive && stageCrossing ? <>
            <span>הצלבה נסתרת · פוקוס פעיל</span>
            <strong>{exprControl(projection.expression || root, stageRoot)} <em>↔</em> <GemExpression2029 phrase={stageCrossing.partner} value={stageRoot} method={activeMethodKey}>{stageCrossing.partner}</GemExpression2029></strong>
            <div className="sod29-number-v10-stage-cross-methods">
              {stageCrossing.methods.slice(0, 4).map((method) => <b key={method.methodKey}>
                <CrossingMethodLine expression={projection.expression || root} partner={stageCrossing.partner} method={method} label={publicMethodLabel(method)} phrase={hasActivePhrase} />
              </b>)}
            </div>
            <small>Root {stageRoot} נשאר העוגן · הפוקוס בלבד השתנה</small>
            <button type="button" className="sod29-number-v10-focus-reset" data-experience-action="crossing-focus-reset" onClick={() => setFocusedCrossingPartner(null)}>חזור ל־{stageRoot}</button>
          </> : <>
            <span>{publicMethodLabel(active)} · התוצאה הפעילה</span>
            <strong>{exprControl(projection.expression || root, stageRoot)} <em>→</em> {onOpenResult ? <button
              type="button"
              className="sod29-number-v10-stage-result-open"
              data-experience-action={compact ? "number-result-preview" : "number-result-page"}
              onClick={() => onOpenResult(stageRoot)}
              disabled={!compact && stageRoot === root && rootOpeningState !== "ready"}
              aria-busy={!compact && stageRoot === root && rootOpeningState === "pending" || undefined}
              aria-label={compact ? `פתח תצוגת מספר ${stageRoot}` : `פתח דף מספר ${stageRoot}`}
            >{stageRoot}</button> : stageRoot}</strong>
            <small>{stageLoading ? "מחבר את המחקר של התוצאה…" : "החלל שמתחת שייך עכשיו לתוצאה הזאת בלבד"}</small>
          </>}
        </div>
        <div className="sod29-number-v10-stage-meta" data-experience-capability="number-result-summary" aria-label={`${stageCoverage.present || 0} שכבות חומר זמינות לתוצאה ${stageRoot}`}>
          <strong>{stageCoverage.present || 0}</strong>
          <span>שכבות</span>
          <small>בתוצאה {stageRoot}</small>
        </div>
      </header>

      {activitySummary.length ? <div className="sod29-number-v10-pulse-row">
        {activitySummary.map((item) => <span key={item}>{item}</span>)}
      </div> : null}

      <div className={`sod29-number-v10-loading is-inline${stageLoading ? " is-loading" : " is-ready"}`} role="status">
        {stageLoading ? <><i /> מעדכן את החיבורים של {stageRoot} ברקע…</> : <><span aria-hidden="true">✓</span> החיבורים של {stageRoot} מעודכנים</>}
      </div>
        <div className="sod29-number-v10-research-grid">
          <section className="sod29-number-v10-convergence">
            <div className="sod29-number-v10-panel-head">
              <div>
                <span>התכנסויות וחיבורים</span>
                <div className="sod29-number-v10-title-count"><strong>מה חי סביב {stageRoot}</strong><small>{visibleStageConnections.length}</small></div>
              </div>
            </div>
            {visibleStageConnections.length ? <div className="sod29-number-v10-chip-list">
              {visibleStageConnections.slice(0, compact ? 6 : visibleStageConnections.length).map((item, index) => <button
                type="button"
                key={`${item.label}:${index}`}
                className={item.world ? "has-world" : "no-world"}
                id={!compact ? numberConnectionLocator(item.label, item.methodKey) : undefined}
                data-experience-action={compact ? "number-connection-explain" : "number-connection-page"}
                data-number-method={item.methodKey || undefined}
                disabled={!compact && (!item.methodKey || !onExpressionSelect)}
                style={item.world ? { "--world-color": worldColor(item.world) } : undefined}
                onClick={() => compact
                  ? onRazielAction?.("explain_connection", { kind: item.kind, label: item.label, note: item.note, resultValue: stageRoot })
                  : onExpressionSelect?.(item.label, item.methodKey, { returnLocator: `#${numberConnectionLocator(item.label, item.methodKey)}` })}
              >
                <strong>{item.label}</strong>
                {item.world ? <em className="sod29-number-v10-world-tag">{item.world}</em> : <small>{item.note}</small>}
                {item.world ? <small className="sod29-number-v10-method-note">{item.note}</small> : null}
              </button>)}
            </div> : <div className="sod29-number-core2029-note">{stageLoading ? `מעדכן התכנסויות של ${stageRoot}…` : "אין כרגע התכנסות נוספת להצגה בשיטה הזאת."}</div>}
          </section>

          {hasActivePhrase ? <section className="sod29-number-v10-crossing" data-experience-capability="number-hidden-crossing">
              <div className="sod29-number-v10-panel-head">
                <div>
                  <span>הצלבה נסתרת</span>
                  <div className="sod29-number-v10-title-count"><strong>{stageCrossing ? `${projection.expression || root} ↔ ${stageCrossing.partner}` : hiddenCrossingsError ? "ההצלבות אינן זמינות כרגע" : hiddenCrossingsLoading || stageLoading ? "בודק הצלבות במאגר…" : "אין כרגע הצלבה עצמאית"}</strong><small>{hiddenCrossingsLoading && !stageCrossings.length ? "…" : stageCrossings.length || 0}</small></div>
                </div>
              </div>
              {stageCrossing ? <>
                {/* ZURIEL 7.12.2026: the card is a group, not one button: the focus action is the stretched cover and the expression, the partner and the numbers are the shared controls above it. */}
                <div className={`sod29-number-v10-crossing-lead${crossingFocusActive ? " is-active" : ""}`} data-experience-capability="crossing-lead">
                  <button
                    type="button"
                    className="sod29-number-v10-crossing-cover"
                    data-experience-action="crossing-focus"
                    aria-pressed={crossingFocusActive}
                    onClick={() => compact ? setFocusedCrossingPartner(stageCrossing.partner) : onExpressionSelect?.(stageCrossing.partner, stageCrossing.methods.find(method => method.methodKey === active?.methodKey)?.methodKey || stageCrossing.methods[0]?.methodKey)}
                  ><CoverText2029>{`ההצלבה הנסתרת: ${activeExpressionText || root} = ${stageCrossing.partner}`}</CoverText2029></button>
                  <span>ההצלבה הנסתרת</span>
                  <strong>{exprControl(activeExpressionText || root, stageCrossing.methods[0]?.value, stageCrossing.methods[0]?.methodKey)} <b>=</b> <GemExpression2029 phrase={stageCrossing.partner} value={stageCrossing.methods[0]?.value} method={stageCrossing.methods[0]?.methodKey}>{stageCrossing.partner}</GemExpression2029></strong>
                  <div className="sod29-number-v10-crossing-methods">
                    {stageCrossing.methods.slice(0, 6).map((method) => <span key={method.methodKey}>
                      <CrossingMethodLine expression={projection.expression || root} partner={stageCrossing.partner} method={method} label={publicMethodLabel(method)} phrase={hasActivePhrase} />
                    </span>)}
                    {stageCrossing.methods.length > 6 ? <span>+{stageCrossing.methods.length - 6}</span> : null}
                  </div>
                  <small>אותן שיטות, אותם ערכים · נמצאה עכשיו מהמאגר המאומת</small>
                </div>
                {secondaryCrossings.length ? <div className="sod29-number-v10-crossing-more">
                  {secondaryCrossings.slice(0, showAllCrossings ? secondaryCrossings.length : 4).map((item, index) => <button
                    type="button"
                    key={`${item.partner}:${index}`}
                    data-experience-action="crossing-focus-secondary"
                    aria-pressed={String(item.partner) === String(focusedCrossingPartner || "")}
                    onClick={() => compact ? setFocusedCrossingPartner(item.partner) : onExpressionSelect?.(item.partner, item.methods.find(method => method.methodKey === active?.methodKey)?.methodKey || item.methods[0]?.methodKey)}
                  >
                    <strong>{item.partner}</strong>
                    <small>{item.methods.map((method) => publicMethodLabel(method)).join(" · ")}</small>
                  </button>)}
                </div> : null}
                <div className="sod29-number-v10-inline-actions">
                  {secondaryCrossings.length > 4 ? <button type="button" onClick={() => setShowAllCrossings((value) => !value)}>{showAllCrossings ? "צמצם הצלבות" : `עוד ${secondaryCrossings.length - 4} הצלבות`}</button> : null}
                  {crossingFocusActive ? <button type="button" onClick={() => setFocusedCrossingPartner(null)}>חזור למספר</button> : null}
                  <button type="button" onClick={() => onRazielAction?.("explain_crossing", { kind: "crossing", partner: stageCrossing.partner, methods: stageCrossing.methods, resultValue: stageRoot })}>✦ רזיאל</button>
                </div>
              </> : <p role={hiddenCrossingsError ? "alert" : "status"}>{hiddenCrossingsError ? "לא ניתן לקרוא כעת את ההצלבות מהמאגר. זו אינה תוצאה ריקה." : hiddenCrossingsLoading || stageLoading ? "סורק עכשיו את הביטוי מול המאגר המאומת…" : "לא נמצאה כרגע הצלבה נסתרת אמיתית לביטוי הזה."}</p>}
            </section> : null}

          {crossMethodMeetings.length ? <section className="sod29-number-v10-crossing sod29-number-v10-method-meeting" data-experience-capability="number-cross-method-intersection">
            <div className="sod29-number-v10-panel-head">
              <div>
                <span>מפגש בין שיטות</span>
                <div className="sod29-number-v10-title-count"><strong>אותו ערך {stageRoot} משיטות שונות</strong><small>{crossMethodMeetings.length}</small></div>
              </div>
            </div>
            <div className="sod29-number-v10-crossing-more">
              {crossMethodMeetings.slice(0, compact ? 4 : 8).map((item, index) => <div className="sod29-number-v10-crossing-card" key={`${item.partner}:${index}`}>
                <button
                  type="button"
                  className="sod29-number-v10-crossing-cover"
                  data-experience-action="cross-method-intersection-explain"
                  onClick={() => onRazielAction?.("explain_crossing", { kind: "cross_method_intersection", partner: item.partner, methods: item.methods, resultValue: stageRoot })}
                ><CoverText2029>{item.methods.map((method) => `${method.owner} · ${publicMethodLabel(method)} = ${method.value}`).join(" ↔ ")}</CoverText2029></button>
                <strong>{item.methods.map((method, at) => <React.Fragment key={at}>{at ? " ↔ " : null}<GemExpression2029 phrase={method.owner} value={method.value} method={method.methodKey}>{method.owner}</GemExpression2029> · {publicMethodLabel(method)} = <GemValue2029 value={method.value} phrase={method.owner} method={method.methodKey} /></React.Fragment>)}</strong>
              </div>)}
            </div>
          </section> : null}

          {supplements}
        </div>

      </>}
        {inspector}
        {renderAnalysis(showAiAnalysis)}

        <footer className="sod29-number-v10-stage-actions">
          <button type="button" onClick={() => onRazielAction?.("next_research_step", {
            kind: crossingFocusActive ? "crossing_focus" : "method_result",
            methodKey: active?.methodKey || null,
            methodLabel: publicMethodLabel(active),
            resultValue: stageRoot,
            crossingPartner: crossingFocusActive ? stageCrossing?.partner || null : null,
            crossingMethods: crossingFocusActive ? stageCrossing?.methods || [] : [],
          })}>✦ שאל את רזיאל</button>
          <button type="button" aria-expanded={showAiAnalysis} title="ניתוח בינה מלאכותית של הנתונים המוצגים כעת" onClick={() => setShowAiAnalysis((v) => !v)}>{ROYAL_SHELL_PREVIEW ? <><RazielSeal/> ניתוח בינה מלאכותית</> : "◈ ניתוח בינה מלאכותית"}</button>
          {onOpenHeichal ? <button type="button" className="primary" onClick={() => onOpenHeichal({
            kind: crossingFocusActive ? "crossing_focus_deep" : "method_result_deep",
            root,
            expression: projection.expression,
            methodKey: active?.methodKey || null,
            resultValue: stageRoot,
            crossingPartner: crossingFocusActive ? stageCrossing?.partner || null : null,
            crossingMethods: crossingFocusActive ? stageCrossing?.methods || [] : [],
          })}>◇ חקור בהיכל</button> : null}
        </footer>


    </section>}

    {compact ? personalActions : null}
    {compact ? <footer className="sod29-number-core2029-foot sod29-number-dashboard-actions">
      {onOpenJourney ? <button type="button" onClick={onOpenJourney}>🗺 {journeyLabel || "צא למסע"}</button>
        : onOpenWorld ? <button type="button" onClick={onOpenWorld}>🗺 עולם</button> : null}
      <button type="button" onClick={() => onRazielAction?.("compare_methods")}>⚖ השווה</button>
      <button type="button" onClick={() => onExpandRaziel?.()}>✨ רזיאל</button>
      {compact && onOpenPage ? <button type="button" className="primary" onClick={onOpenPage}>פתח דף מלא ↗</button> : null}
    </footer> : null}

    {stageZero && compact && stageZero.next != null ? <button className="sod29-number-dashboard-open-result" type="button" onClick={() => onOpenZero?.(stageZero.next)}>Zero Scale · {stageRoot} → {stageZero.next}</button> : null}
  </section>;
}
