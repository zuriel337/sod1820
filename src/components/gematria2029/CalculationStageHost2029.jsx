import React, { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCalculationTraceFinding, peekCalculationTraceFinding } from "../../lib/research/calculationTraceCache2029.js";
import { projectGematriaTrace } from "../../lib/research/gematriaTracePresentation.js";
import { methodMechanicalDefinition } from "../../lib/research/beitMidrashMethodDefinition.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import { CALCULATION_CAPABILITIES, CALCULATION_STAGE_TABS, buildComparisonModel, nextTabKey } from "../../lib/research/calculationStageModel2029.js";
import { GemExpression2029, GemValue2029, StageOperandContext, stageOperandFor2029 } from "../experience2029/GemOperand2029.jsx";
import ElsOperationMeter2029 from "../experience2029/ElsOperationMeter2029.jsx";
import { useAuth } from "../../lib/AuthContext.jsx";
import { accessAllows, resolveCalculatorAccess } from "../../lib/research/calculatorEligibility2029.js";
import MethodActions2029 from "./MethodActions2029.jsx";
import PremiumGate2029, { PremiumTestBadge2029 } from "./PremiumGate2029.jsx";
import "./calculationStageHost2029.css";

// The calculation stage host (ZURIEL 8.12.2026, task 337). It is a HOST, not a second illustration: the drawing is the one canonical SpatialMethodStage2029, fed with the one
// canonical trace (gematria_method_trace) and loaded only when a stage is opened. It adds what surrounds the drawing: five tabs, the way back to the Number page with the exact
// expression and method, and a hand-over to the five separate capabilities. It computes nothing, keeps no registry and owns no engine.
const SpatialMethodStage2029 = lazy(() => import("./SpatialMethodStage2029.jsx"));
// Direct decoding lives INSIDE the stage, in the research tab (ZURIEL 8.12.2026): the stage's own method, expression and rows, one panel, loaded only when that tab is shown.
const DirectDecoding2029 = lazy(() => import("./DirectDecoding2029.jsx"));

const clean = (value) => value == null ? "" : String(value).trim();
const labelOf = (row) => clean(row?.publicLabel || row?.label || row?.displayLabel || row?.methodKey);

// The trace is read through the calculator's ONE cached reader (calculationTraceCache2029): the letter ledger asks for the same selection, and the engine is asked once.
const traceOf = (finding) => finding?.projection?.dimensions?.trace || null;

function useCalculationTrace(expression, methodKey) {
  const key = `${expression}::${methodKey}`;
  const [state, setState] = useState(() => {
    const trace = traceOf(peekCalculationTraceFinding(methodKey, expression));
    return trace ? { key, status: "ready", trace } : { key, status: "loading", trace: null };
  });
  useEffect(() => {
    let alive = true;
    const known = traceOf(peekCalculationTraceFinding(methodKey, expression));
    if (known) { setState({ key, status: "ready", trace: known }); return undefined; }
    setState({ key, status: "loading", trace: null });
    fetchCalculationTraceFinding(methodKey, expression)
      .then((finding) => { if (alive) { const trace = traceOf(finding); setState({ key, status: trace ? "ready" : "unavailable", trace }); } })
      .catch(() => { if (alive) setState({ key, status: "unavailable", trace: null }); });
    return () => { alive = false; };
  }, [key, expression, methodKey]);
  return state.key === key ? state : { key, status: "loading", trace: null };
}

/** The steps of a verified trace as text: what the canonical presentation adapter already derived from the engine's own numbers. Nothing is calculated here. */
function ModelSteps({ model, expression, top = false }) {
  return <div className="sod29-calcstage-steps">
    {model.instruction ? <p>{model.instruction}</p> : null}
    {model.components?.length ? <ol className="sod29-calcstage-components">
      {model.components.map((component) => <li key={component.id}>
        <strong>{component.label}</strong> <b dir="ltr"><GemValue2029 value={component.value} phrase={expression} method={component.methodKey} /></b>
        <ModelSteps model={component.detail} expression={expression} />
      </li>)}
    </ol> : null}
    {model.groups?.map((group) => <section key={group.id} className="sod29-calcstage-group">
      <h4>{group.label}</h4>
      <ol>{group.rows.map((row) => <li key={row.id}>{row.text}</li>)}</ol>
      {group.subtotal != null ? <p className="sod29-calcstage-subtotal">סכום המילה: {group.subtotal}</p> : null}
    </section>)}
    {top ? <p className="sod29-calcstage-total">תוצאה: <b dir="ltr"><GemValue2029 value={model.result} phrase={expression} method={model.methodKey} /></b></p> : null}
  </div>;
}

function MeaningPane({ definition, trace, methodKey }) {
  return <div className="sod29-calcstage-meaning">
    <section><h4>מה השיטה עושה</h4><p>{definition.what}</p></section>
    {definition.structure && definition.structure !== definition.what ? <section><h4>מבנה השיטה</h4><p>{definition.structure}</p></section> : null}
    {definition.dependencies.length ? <section><h4>קשר לשיטות אחרות</h4><ul>{definition.dependencies.map((item) => <li key={item}>{item}</li>)}</ul></section> : null}
    {trace?.semantics?.final_letter_sensitive ? <p>הצורה הסופית של האות משפיעה על החישוב בשיטה הזאת.</p> : null}
    {definition.interpretation ? <section><h4>פרשנות השיטה</h4><p>{definition.interpretation}</p><small>זהו הסבר פרשני של השיטה, נפרד מהחישוב המספרי, ואינו קובע מה הביטוי שלכם אומר.</small></section> : null}
    <Link className="sod29-calcstage-quiet-link" to={"/beit-midrash/" + encodeURIComponent(methodKey)}>למד את השיטה בבית המדרש</Link>
  </div>;
}

function ComparePane({ model, expression, methodKey, methodLabel, resultValue }) {
  const line = (row) => <li key={row.methodKey}><span>{row.label}</span><b dir="ltr"><GemValue2029 value={row.value} phrase={expression} method={row.methodKey} /></b></li>;
  return <div className="sod29-calcstage-compare">
    <p className="sod29-calcstage-readout" role="status">{model.readout}</p>
    <ul className="sod29-calcstage-valuelist" aria-label="השיטה הפעילה">
      <li className="is-active"><span>{methodLabel}</span><b dir="ltr"><GemValue2029 value={resultValue} phrase={expression} method={methodKey} /></b></li>
    </ul>
    {model.same.length ? <>
      <h4>אותו ערך בשיטות אחרות · {model.same.length}</h4>
      <ul className="sod29-calcstage-valuelist is-same">{model.same.map(line)}</ul>
    </> : null}
    {model.other.length ? <>
      <h4>ערכים אחרים · {model.other.length}</h4>
      <ul className="sod29-calcstage-valuelist">{model.other.map(line)}</ul>
    </> : null}
  </div>;
}

function ActionControl({ action, label = "פתח" }) {
  if (!action) return null;
  if (action.href) return <Link className="sod29-calcstage-action" to={action.href} state={action.state}>{action.label || label}</Link>;
  return <button type="button" className="sod29-calcstage-action" disabled={Boolean(action.disabled)} onClick={action.onClick}>{action.label || label}</button>;
}

function ResearchPane({ actions, extraActions, decoding, subject, subjectNote }) {
  const inlineDirect = decoding?.enabled === true;
  return <div className="sod29-calcstage-research">
    <p className="sod29-calcstage-lead">חמש יכולות נפרדות, כל אחת אצל הבעלים שלה. המחשת החישוב אינה פתיחה, אינה עדשה, אינה פענוח וגם לא רזיאל.</p>
    <ul className="sod29-calcstage-caps">
      {CALCULATION_CAPABILITIES.map((cap) => <li key={cap.key} data-capability={cap.key}>
        <div><strong>{cap.label}</strong><small>{cap.hint}</small></div>
        {cap.key === "illustration" || (cap.key === "direct" && inlineDirect) ? <span className="sod29-calcstage-here">כאן</span> : <ActionControl action={actions?.[cap.key]} />}
      </li>)}
    </ul>
    {inlineDirect ? <Suspense fallback={<p role="status" className="sod29-calcstage-state">טוען את הפענוח הישיר…</p>}>
      <DirectDecoding2029 {...subject} embedded onRaziel={decoding.onRaziel} surface="calculation-stage" subjectNote={subjectNote} />
    </Suspense> : null}
    {extraActions?.length ? <>
      <h4>המשך מחקר</h4>
      <ul className="sod29-calcstage-caps">
        {extraActions.map((action) => <li key={action.key} data-capability={action.key}>
          <div><strong>{action.title || action.label}</strong>{action.hint ? <small>{action.hint}</small> : null}</div>
          <ActionControl action={action} />
        </li>)}
      </ul>
    </> : null}
  </div>;
}

export default function CalculationStageHost2029({
  id,
  expression,
  methodKey,
  methodLabel,
  resultValue,
  method = null,
  rows = [],
  actions = null,
  extraActions = null,
  decoding = null,
  productActions = null,
  subjectNote = null,
  onNumberOpen = null,
  onTabChange = null,
  onClose = null,
  initialTab = "illustration",
}) {
  const autoId = useId();
  const rootId = id || `calc-stage-${autoId.replace(/:/g, "")}`;
  const rootRef = useRef(null);
  const tabRefs = useRef({});
  const { isAdmin, loading: authLoading } = useAuth();
  // The interactive illustration is a premium-eligible capability (platform_tiers_law v6): a reader without it sees the royal gate, and the drawing is not even loaded.
  // The steps, the meaning and the numbers stay open to everyone.
  const illustrationAccess = resolveCalculatorAccess("interactive_illustration", { isAdmin, authLoading });
  const illustrationOpen = accessAllows(illustrationAccess);
  const wantedTab = CALCULATION_STAGE_TABS.some((item) => item.key === initialTab) ? initialTab : "illustration";
  const [tab, setTab] = useState(wantedTab === "illustration" && !illustrationOpen && !authLoading ? "steps" : wantedTab);
  const { status, trace } = useCalculationTrace(expression, methodKey);

  // The stage opens where the reader's eyes are: scroll it into view and put the focus on it (not on a distant control).
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView?.({ block: "nearest" });
  }, []);

  const model = useMemo(() => projectGematriaTrace(trace, { expression, methodKey, expectedValue: resultValue }), [trace, expression, methodKey, resultValue]);
  const labels = useMemo(() => new Map((Array.isArray(rows) ? rows : []).map((row) => [row.methodKey, labelOf(row)])), [rows]);
  const definition = useMemo(() => methodMechanicalDefinition({}, method || {}, labels), [method, labels]);
  const comparison = useMemo(() => buildComparisonModel(rows, methodKey, resultValue), [rows, methodKey, resultValue]);
  const numberHref = numberExpressionFocusHref(resultValue, { expression, method: methodKey });
  const loading = status === "loading";

  const pick = (next) => { setTab(next); onTabChange?.(next); };
  const onTabKeyDown = (event) => {
    const next = nextTabKey(tab, event.key, { rtl: true });
    if (next === tab) return;
    event.preventDefault();
    pick(next);
    tabRefs.current[next]?.focus();
  };

  const panelId = `${rootId}-panel`;
  let body;
  if (tab === "illustration" && !illustrationOpen) {
    body = <PremiumGate2029 access={illustrationAccess} onOpenBasic={() => pick("steps")} />;
  } else if (tab === "illustration") {
    body = <StageOperandContext.Provider value={stageOperandFor2029(expression)}>
      <Suspense fallback={<p className="sod29-calcstage-state" role="status">טוען את ההמחשה…</p>}>
        <SpatialMethodStage2029 expression={expression} methodKey={methodKey} trace={trace} expectedValue={resultValue ?? null} depth="S2" loading={loading} />
      </Suspense>
      <PremiumTestBadge2029 access={illustrationAccess} />
    </StageOperandContext.Provider>;
  } else if (tab === "steps") {
    body = model.state === "ready"
      ? <ModelSteps model={model} expression={expression} top />
      : model.state === "context_required"
        ? <p className="sod29-calcstage-state" role="status">{model.instruction}</p>
        : <p className="sod29-calcstage-state" role="status">{loading ? "טוען את צעדי החישוב…" : "פירוט החישוב אינו זמין כרגע לביטוי ולשיטה שבחרתם."}</p>;
  } else if (tab === "meaning") {
    body = <MeaningPane definition={definition} trace={trace} methodKey={methodKey} />;
  } else if (tab === "compare") {
    body = <ComparePane model={comparison} expression={expression} methodKey={methodKey} methodLabel={methodLabel} resultValue={resultValue} />;
  } else {
    body = <ResearchPane actions={actions} extraActions={extraActions} decoding={decoding} subjectNote={subjectNote} subject={{ expression, methodKey, methodLabel, resultValue, rows, method }} />;
  }

  return <section
    id={rootId}
    ref={rootRef}
    tabIndex={-1}
    dir="rtl"
    className="sod29-calcstage"
    data-experience-capability="calculation-stage"
    data-method-key={methodKey}
    data-state={loading ? "loading" : status}
    aria-label={`המחשת חישוב: ${methodLabel} עבור ${expression}`}
    onKeyDown={(event) => { if (event.key === "Escape" && !event.defaultPrevented) { event.stopPropagation(); onClose?.({ restoreFocus: true }); } }}
  >
    <ElsOperationMeter2029 phase={loading ? "טוען את צעדי החישוב מהמנוע הקנוני" : null} />
    <header className="sod29-calcstage-head">
      <div>
        <span>המחשת חישוב · {methodLabel}</span>
        <strong><GemExpression2029 phrase={expression} value={resultValue} method={methodKey} /></strong>
      </div>
      <b className="sod29-calcstage-value" dir="ltr"><GemValue2029 value={resultValue} phrase={expression} method={methodKey} /></b>
      <button type="button" className="sod29-calcstage-close" onClick={() => onClose?.({ restoreFocus: true })} aria-label={`סגור את המחשת החישוב של ${methodLabel}`}>סגור</button>
    </header>

    <MethodActions2029 expression={expression} methodKey={methodKey} methodLabel={methodLabel} resultValue={resultValue} numberHref={numberHref}
      onNumberOpen={onNumberOpen} productActions={productActions} />

    <div className="sod29-calcstage-tabs" role="tablist" aria-label="לשוניות ההמחשה" onKeyDown={onTabKeyDown}>
      {CALCULATION_STAGE_TABS.map((item) => <button
        key={item.key}
        ref={(node) => { tabRefs.current[item.key] = node; }}
        type="button"
        role="tab"
        id={`${rootId}-tab-${item.key}`}
        aria-selected={tab === item.key}
        aria-controls={panelId}
        tabIndex={tab === item.key ? 0 : -1}
        onClick={() => pick(item.key)}
      >{item.label}</button>)}
    </div>

    <div id={panelId} role="tabpanel" aria-labelledby={`${rootId}-tab-${tab}`} className="sod29-calcstage-panel" data-tab={tab}>{body}</div>

    <footer className="sod29-calcstage-foot">
      {numberHref ? <Link
        className="sod29-calcstage-number"
        to={numberHref}
        state={{ sodResearchIntent: "continue" }}
        aria-label={`לדף המספר ${resultValue}, עם הביטוי ${expression} ובשיטה ${methodLabel}`}
        data-number-expression={expression}
        data-number-method={methodKey}
        onClick={(event) => onNumberOpen?.(event)}
      >לדף המספר {resultValue} ←</Link> : null}
    </footer>
  </section>;
}
