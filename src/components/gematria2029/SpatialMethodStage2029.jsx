import { isVerifiedMethodTrace, projectGematriaTrace, traceNumber } from "../../lib/research/gematriaTracePresentation.js";
import { TraceFamilyStage2029 } from "./MethodTraceExplanation2029.jsx";
import { EquationLine } from "./MethodStructure2029.jsx";
import HebrewGlyph2029 from "./HebrewGlyph2029.jsx";
import { StageOperandContext, GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import StepArrow2029 from "../experience2029/StepArrow2029.jsx";
import React, { lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from "react";
import { buildWordLetterAnatomySpecs, HEBREW_LETTER_NAMES_ENGINE_DEFAULT } from "../../lib/spatial/hebrewLetterAnatomy.js";
import { compileMistaterSceneV1, resolveSceneSocketWorld, resolveSceneWorldPosition, resolveSceneTraceValue } from "../../lib/spatial/semanticSceneCompiler.js";
import { evaluateS4Capability } from "../../lib/spatial/gpuCapability.js";
import TakeApartEntry2029, { canTakeApart } from "./TakeApartEntry2029.jsx";
import "./spatialMethodStage2029.css";

// S4 (GPU) is route-scoped: three / @react-three/fiber live only in this lazily-loaded chunk, requested after the
// explicit "תלת־ממד" action. Default S0–S2 never imports or mounts it.
const MistaterScene3D = lazy(() => import("./MistaterScene3D2029.jsx"));

export class S4ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFallback?.("render_error"); }
  render() { return this.state.failed ? null : this.props.children; }
}

export const S4_FALLBACK_NOTE = Object.freeze({
  low_power: "מצב חיסכון באנרגיה פעיל — התצוגה נשארת בתצוגה הדו־ממדית.",
  no_webgl: "WebGL אינו זמין במכשיר — התצוגה נשארת בתצוגה הדו־ממדית.",
  context_lost: "הקשר הגרפי אבד — חזרנו לתצוגה הדו־ממדית.",
  render_error: "התצוגה התלת־ממדית נכשלה — חזרנו לתצוגה הדו־ממדית.",
  ssr: "התצוגה התלת־ממדית זמינה רק בדפדפן.",
});

function normalizedTrace(trace) {
  if (!trace || typeof trace !== "object") return null;
  const key = String(trace.method_key || trace.methodKey || "").trim();
  const input = String(trace.input || "").trim();
  const value = traceNumber(trace.result ?? trace.value);
  const verification = trace.verification || null;
  return {
    ...trace,
    method_key: key,
    input,
    result: value,
    value,
    verification,
  };
}

function verifiedTrace(trace, expression, methodKey, expectedValue = null) {
  return isVerifiedMethodTrace(trace, { expression, methodKey, expectedValue })
    && projectGematriaTrace(trace, { expression, methodKey, expectedValue }).state === "ready";
}

function buildMiluiRows(expression, trace) {
  const specs = buildWordLetterAnatomySpecs(expression);
  const steps = (Array.isArray(trace?.steps) ? trace.steps : [])
    .filter((step) => step && step.scope === "letter" && Number(step.base_value) > 0 && HEBREW_LETTER_NAMES_ENGINE_DEFAULT[String(step.token || "")]);

  if (specs.length !== steps.length) return null;

  const ledger = buildLedgerRows(trace);
  if (!ledger) return null;
  const rows = [];
  for (let i = 0; i < specs.length; i += 1) {
    const spec = specs[i];
    const step = steps[i];
    const token = String(step.token || "");
    if (token !== spec.letter.codepoint) return null;
    const value = Number(step.contribution ?? step.base_value);
    const subtotal = Number(step.running_subtotal);
    if (!Number.isFinite(value) || !Number.isFinite(subtotal)) return null;
    rows.push({
      id: `milui:${i}:${token}`,
      token,
      spelling: String(spec.expansions?.[0]?.spelling || token),
      secondSpelling: trace.method_key.includes("דמילוי")
        ? buildWordLetterAnatomySpecs(spec.expansions[0].spelling).map((part) => part.expansions[0].spelling).join(" · ") : null,
      wordIndex: ledger[i].wordIndex,
      value,
      subtotal,
      position: Number.isFinite(Number(step.position)) ? Number(step.position) : i + 1,
      step,
      spec,
    });
  }
  return rows;
}

function buildLedgerRows(trace) {
  const rows = [];
  let wordIndex = 0;
  for (const [index, step] of (Array.isArray(trace?.steps) ? trace.steps : []).entries()) {
    if (!step || step.scope !== "letter") continue;
    const token = String(step.token || "");
    if (!token.trim()) {
      wordIndex += 1;
      continue;
    }
    const value = Number(step.contribution ?? step.base_value);
    const subtotal = Number(step.running_subtotal);
    if (!Number.isFinite(value) || !Number.isFinite(subtotal)) return null;
    rows.push({
      id: `ledger:${index}:${token}`,
      token,
      value,
      subtotal,
      position: Number.isFinite(Number(step.position)) ? Number(step.position) : index + 1,
      wordIndex,
      step,
    });
  }
  return rows.length ? rows : null;
}

// Mistater relationships are NOT rebuilt here: the stage consumes the unified scene.v1 compiled from the
// canonical trace (fail-closed — any validation error yields null and the stage renders an explicit scene-error state).
function buildMistaterScene(expression, trace) {
  try {
    return compileMistaterSceneV1({ expression, methodTrace: trace });
  } catch {
    return null;
  }
}

// The binding rule (ZURIEL 7.12.2026): a gematria shown anywhere has its expression and its number as separate controls. A host that owns the Number window
// (UnitGematria2029) provides the controls through this context; the stage owns no click, no calculation and no look of its own. No host: the stage's own shared controls (below).
function StageOperand({ kind, value = null, methodKey = null, phrase = null, children }) {
  const operand = useContext(StageOperandContext);
  if (operand) return operand(kind, children, { value, methodKey });
  // No host provided its own: the stage shows the SAME two shared controls itself (the rule has no exception for a host that forgot): never a plain-text gematria. They carry the
  // stage's own expression, its method key and its result; a value that is not an exact integer stays plain text there.
  return kind === "expression"
    ? <GemExpression2029 phrase={phrase ?? children} value={value} method={methodKey}>{children}</GemExpression2029>
    : <GemValue2029 value={value} phrase={phrase} method={methodKey}>{children}</GemValue2029>;
}

function MethodStageHead({ methodKey, controlKey = methodKey, expression, result, subtitle }) {
  return <>
    <div className="sod29-spatial-method-stage__head">
      <div>
        <span>{methodKey} · {subtitle}</span>
        <strong><StageOperand kind="expression" value={result} methodKey={controlKey} phrase={expression}>{expression}</StageOperand></strong>
        <small>בחרו צעד כדי לעקוב אחרי החישוב בביטוי שלכם.</small>
      </div>
      <div className="sod29-spatial-method-stage__result">
        <small>תוצאה</small>
        <b><StageOperand kind="value" value={result} methodKey={controlKey} phrase={expression}>{result}</StageOperand></b>
      </div>
    </div>
  </>;
}

function GenericActions({ methodKey, expression, trace, onRazielAction, onOpenHeichal }) {
  if (!onRazielAction && !onOpenHeichal) return null;
  return <div className="sod29-spatial-method-stage__generic-actions">
    {onRazielAction ? <button type="button" onClick={() => onRazielAction("explain_method_projection", {
      kind: "method_projection",
      methodKey,
      expression,
      resultValue: Number(trace.result),
    })}><NavigationIcon2029 name="spark" /> רזיאל</button> : null}
    {onOpenHeichal ? <button type="button" className="primary" onClick={() => onOpenHeichal({
      kind: "method_projection",
      methodKey,
      expression,
      resultValue: Number(trace.result),
    })}><NavigationIcon2029 name="heichal" /> פתח בהיכל</button> : null}
  </div>;
}

function MiluiStage({
  expression,
  trace,
  mode = "full",
  depth = "S2",
  onRazielAction,
  onOpenHeichal,
}) {
  const methodKey = trace.method_key;
  const rows = useMemo(() => buildMiluiRows(expression, trace), [expression, trace]);
  const [focusIndex, setFocusIndex] = useState(0);

  useEffect(() => { setFocusIndex(0); }, [expression, trace?.result]);

  if (!rows?.length) {
    return <section className="sod29-spatial-method-stage" data-state="unverified" dir="rtl" aria-live="polite">
      <p>אין כרגע צעדי אות־אות מאומתים להצגה המרחבית.</p>
    </section>;
  }

  const focus = rows[Math.min(focusIndex, rows.length - 1)];
  const result = Number(trace.result);
  const density = rows.length > 24 ? "long" : "normal";

  return <section
    className="sod29-spatial-method-stage is-milui"
    dir="rtl"
    data-experience-capability="spatial-method-stage"
    data-method-key={methodKey}
    data-depth={depth}
    data-mode={mode}
    data-density={density}
    data-spelling-source="ui_transitional_unverified"
    aria-label={`${methodKey} עבור ${expression}`}
  >
    <div className="sod29-spatial-method-stage__head">
      <div>
        <span>{methodKey} · עומק שכבות</span>
        <strong>אות ← שם האות ← ערך ← סכום</strong>
        <small>בחרו אות כדי לראות את שמה המלא ואת תרומתה לסכום.</small>
      </div>
      <div className="sod29-spatial-method-stage__result">
        <small>תוצאה</small>
        <b><StageOperand kind="value" value={result} methodKey={methodKey} phrase={expression}>{result}</StageOperand></b>
      </div>
    </div>

    <div className="sod29-spatial-method-stage__expression">
      <span>הביטוי הפעיל</span>
      <strong><StageOperand kind="expression" value={result} methodKey={methodKey} phrase={expression}>{expression}</StageOperand></strong>
      <i aria-hidden="true" />
    </div>

    <div className="sod29-spatial-method-stage__letters" aria-label="אותיות הביטוי" style={{ "--sms-count": Math.max(1, rows.length) }}>
      {rows.map((row, index) => {
        const active = index === focusIndex;
        return <button
          type="button"
          key={row.id}
          className={`sod29-spatial-method-stage__letter${active ? " is-focus" : ""}`}
          onClick={() => setFocusIndex(index)}
          data-word-start={index > 0 && row.wordIndex !== rows[index - 1].wordIndex ? "true" : undefined}
          aria-pressed={active}
          aria-label={`${row.token}, מילוי ${row.spelling}, ערך ${row.value}`}
        >
          <span className="sod29-spatial-method-stage__glyph"><HebrewGlyph2029 text={row.token} /></span>
          <span className="sod29-spatial-method-stage__opening" aria-hidden={mode === "visible" ? "true" : undefined}>
            <b>{row.spelling.slice(1)}</b>
            <small>{row.spelling}</small>
            {row.secondSpelling ? <small>{row.secondSpelling}</small> : null}
          </span>
          <span className="sod29-spatial-method-stage__value">{row.value}</span>
          <span className="sod29-spatial-method-stage__subtotal">Σ {row.subtotal}</span>
        </button>;
      })}
    </div>

    <div className="sod29-spatial-method-stage__focus">
      <div className="sod29-spatial-method-stage__orb" aria-hidden="true"><i /></div>
      <div>
        <span>אות {focus.position}</span>
        <strong>{focus.token} <em>←</em> {focus.spelling} <em>←</em> {focus.value}</strong>
        {focus.secondSpelling ? <p>שכבה שנייה: {focus.secondSpelling}</p> : null}
        <p>סכום עד כאן: {focus.subtotal}</p>
      </div>
      <div className="sod29-spatial-method-stage__actions">
        <button type="button" onClick={() => setFocusIndex((index) => (index + 1) % rows.length)}>האות הבאה <StepArrow2029 to="next"/></button>
        {onRazielAction ? <button type="button" onClick={() => onRazielAction("explain_miluy_step", {
          kind: "miluy_step",
          methodKey,
          expression,
          step: focus.step,
          spelling: focus.spelling,
          resultValue: result,
        })}><NavigationIcon2029 name="spark" /> רזיאל</button> : null}
        {onOpenHeichal ? <button type="button" className="primary" onClick={() => onOpenHeichal({
          kind: "miluy_step",
          methodKey,
          expression,
          step: focus.step,
          spelling: focus.spelling,
          resultValue: result,
        })}><NavigationIcon2029 name="heichal" /> פתח בהיכל</button> : null}
      </div>
    </div>

    <p className="sod29-spatial-method-stage__boundary">
      שמות האותיות מובאים להמחשה. ערכי האותיות והסכום מגיעים מחישוב השיטה; המנוע עדיין אינו מספק את פירוט האיות.
    </p>
  </section>;
}

function RegularStage({ expression, trace, depth, onRazielAction, onOpenHeichal }) {
  const rows = useMemo(() => buildLedgerRows(trace), [trace]);
  if (!rows) return null;
  const words = [...new Set(rows.map((row) => row.wordIndex))].map((wordIndex) => rows.filter((row) => row.wordIndex === wordIndex));
  return <section className="sod29-spatial-method-stage" dir="rtl" data-experience-capability="spatial-method-stage" data-method-key="רגיל" data-depth={depth} data-method-visual="visible-letter-body">
    <MethodStageHead methodKey="רגיל" expression={expression} result={trace.result} subtitle="הערך יושב על האות הגלויה" />
    <div className="sod29-spatial-method-stage__ledger" role="list">
      {words.map((wordRows, wordIndex) => <span className="sod29-spatial-method-stage__ledger-word" key={wordIndex}>
        {wordRows.map((row) => <span className="sod29-spatial-method-stage__ledger-letter" role="listitem" key={row.id}>
          <b><HebrewGlyph2029 text={row.token} /></b><small>{row.value}</small>
        </span>)}
      </span>)}
    </div>
    <p className="sod29-spatial-method-stage__boundary">כל אות תורמת את ערכה. מחברים את התרומות מכל המילים לקבלת התוצאה.</p>
    <GenericActions methodKey="רגיל" expression={expression} trace={trace} onRazielAction={onRazielAction} onOpenHeichal={onOpenHeichal} />
  </section>;
}

const MISTATER_STAGE_PAD = 24;

function MistaterStage({ expression, trace, depth, onRazielAction, onOpenHeichal }) {
  const scene = useMemo(() => buildMistaterScene(expression, trace), [expression, trace]);
  const [s4, setS4] = useState(false);
  const [s4Note, setS4Note] = useState(null);
  // On a narrow screen the horizontal scene is drawn as one vertical chain per word (the same scene: letters, values and differences, in reading order).
  const hostRef = useRef(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 560));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { setS4(false); setS4Note(null); }, [expression, trace]);
  const promoteS4 = () => {
    const cap = evaluateS4Capability();
    if (!cap.ok) { setS4Note(S4_FALLBACK_NOTE[cap.reason]); return; }
    setS4Note(null);
    setS4(true);
  };
  const fallbackToS2 = (reason) => { setS4(false); setS4Note(S4_FALLBACK_NOTE[reason] || S4_FALLBACK_NOTE.render_error); };
  if (!scene) {
    return <section className="sod29-spatial-method-stage" dir="rtl" data-experience-capability="spatial-method-stage" data-method-key="מסתתר" data-depth={depth} data-state="scene-error" aria-live="polite">
      <p>לא ניתן להציג כרגע את הקשרים בין האותיות. תוצאת החישוב נשמרת.</p>
    </section>;
  }
  const { extent } = scene;
  const width = extent.maxX - extent.minX + MISTATER_STAGE_PAD * 2;
  const height = extent.maxY - extent.minY + MISTATER_STAGE_PAD * 2;
  // ONE coordinate space: cards and connector endpoints are both projected from scene world coordinates.
  const toScreen = (p) => ({ x: p.x - extent.minX + MISTATER_STAGE_PAD, y: extent.maxY - p.y + MISTATER_STAGE_PAD });
  const letters = scene.nodes.filter((n) => n.kind === "letter_anchor");
  const resultNode = scene.nodes.find((n) => n.id === scene.resultId);
  const result = resolveSceneTraceValue(scene, resultNode.identityRef).value;
  return <section ref={hostRef} className="sod29-spatial-method-stage" dir="rtl" data-experience-capability="spatial-method-stage" data-method-key="מסתתר" data-depth={s4 ? "S4" : depth} data-method-visual="adjacent-letter-tension" data-scene-schema={scene.schema} data-scene-id={scene.scene_id} data-projection-signature={scene.projection_signature}>
    <MethodStageHead methodKey="מסתתר" expression={expression} result={result} subtitle="המתח בין אותיות סמוכות" />
    <div className="sod29-spatial-method-stage__depth-controls">
      {s4
        ? <button type="button" data-s4-action="return" onClick={() => { setS4(false); setS4Note(null); }}>חזרה לתצוגה דו־ממדית</button>
        : <button type="button" data-s4-action="deepen" onClick={promoteS4}>תלת־ממד</button>}
      {s4Note ? <small role="status">{s4Note}</small> : null}
    </div>
    {s4 ? <S4ErrorBoundary onFallback={fallbackToS2}>
      <Suspense fallback={<p className="sod29-spatial-method-stage__s4-loading" role="status">טוען תצוגה תלת־ממדית…</p>}>
        <MistaterScene3D scene={scene} onFallback={fallbackToS2} />
      </Suspense>
    </S4ErrorBoundary> : narrow ? <MistaterStack scene={scene} /> : <div className="sod29-spatial-method-stage__tension" role="list" aria-label="קשרי ההפרש בין אותיות סמוכות">
      <div className="sod29-spatial-method-stage__tension-scene" dir="ltr" style={{ width, height }}>
        <svg className="sod29-spatial-method-stage__tension-svg" viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true" focusable="false">
          {scene.connectors.map((connector, index) => {
            const a = toScreen(resolveSceneSocketWorld(scene, connector.from));
            const b = toScreen(resolveSceneSocketWorld(scene, connector.to));
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const lift = connector.curve.lift;
            const { difference } = resolveSceneTraceValue(scene, connector.identityRef);
            return <g key={connector.id} data-connector-id={connector.id} data-from-socket={connector.from.socket} data-to-socket={connector.to.socket}>
              <path className="sod29-spatial-method-stage__tension-path" d={`M ${a.x} ${a.y} Q ${mx} ${my - lift * 2} ${b.x} ${b.y}`} pathLength="1" style={{ "--sms-edge-delay": `${connector.motion.delayMs}ms` }} />
              <text className="sod29-spatial-method-stage__tension-diff" x={mx} y={my - lift - 8} textAnchor="middle">{difference}</text>
            </g>;
          })}
        </svg>
        {letters.map((node) => {
          const p = toScreen(resolveSceneWorldPosition(scene, node.id));
          const { value } = resolveSceneTraceValue(scene, node.identityRef);
          return <span key={node.id} className="sod29-spatial-method-stage__tension-letter" role="listitem" data-node-id={node.id} style={{ left: p.x, top: p.y, width: node.bounds.width, height: node.bounds.height }}>
            <b><HebrewGlyph2029 text={node.label} /></b><small>{value}</small>
          </span>;
        })}
      </div>
    </div>}
    <p className="sod29-spatial-method-stage__boundary">הקווים מחברים אותיות סמוכות באותה מילה. על כל קו מופיע ההפרש, שמצטרף לסכום הסופי.</p>
    <GenericActions methodKey="מסתתר" expression={expression} trace={trace} onRazielAction={onRazielAction} onOpenHeichal={onOpenHeichal} />
  </section>;
}

/** The mistater scene on a narrow screen: one vertical chain per word, every letter with its value and the engine's difference between neighbours. */
function MistaterStack({ scene }) {
  const words = scene.nodes.filter((n) => n.kind === "word_group");
  return <div className="sod29-spatial-method-stage__tension-stack" role="list" aria-label="קשרי ההפרש בין אותיות סמוכות">
    {words.map((word) => {
      const letters = scene.nodes.filter((n) => n.kind === "letter_anchor" && n.parent === word.id);
      return <section key={word.id} className="sod29-ms-word" role="listitem" aria-label={`המילה ${word.label}`}>
        <h4>{word.label}</h4>
        <ol>{letters.map((node, i) => {
          const connector = scene.connectors.find((c) => c.from.node === node.id);
          const diff = connector ? resolveSceneTraceValue(scene, connector.identityRef).difference : null;
          return <li key={node.id}>
            <span className="sod29-spatial-method-stage__stack-letter"><b><HebrewGlyph2029 text={node.label} /></b><small>{resolveSceneTraceValue(scene, node.identityRef).value}</small></span>
            {diff != null ? <span className="sod29-spatial-method-stage__stack-diff" aria-label={`הפרש ${diff}`}>{diff}</span> : null}
          </li>;
        })}</ol>
      </section>;
    })}
  </div>;
}

function KadmiStage({ expression, trace, depth, onRazielAction, onOpenHeichal }) {
  const rows = useMemo(() => buildLedgerRows(trace), [trace]);
  if (!rows) return null;
  return <section className="sod29-spatial-method-stage" dir="rtl" data-experience-capability="spatial-method-stage" data-method-key={trace.method_key} data-depth={depth} data-method-visual="letter-potential-triangle">
    <MethodStageHead methodKey={trace.method_key === "קדמי" ? "משולש" : trace.method_key} controlKey={trace.method_key} expression={expression} result={trace.result} subtitle="פוטנציאל משולשי לכל אות" />
    <div className="sod29-spatial-method-stage__potential" role="list">
      {rows.map((row) => <span className="sod29-spatial-method-stage__potential-item" role="listitem" key={row.id}>
        <i aria-hidden="true" />
        <b><HebrewGlyph2029 text={row.token} /></b>
        <strong>{row.value}</strong>
        <small>Σ {row.subtotal}</small>
      </span>)}
    </div>
    <p className="sod29-spatial-method-stage__boundary">לכל אות מצורפת התרומה שלה בשיטת משולש. הסכום המצטבר מופיע מתחתיה.</p>
    <GenericActions methodKey={trace.method_key} expression={expression} trace={trace} onRazielAction={onRazielAction} onOpenHeichal={onOpenHeichal} />
  </section>;
}

/** A composite method: each component in the canonical stage of its own method, then the engine's own equation (the operands and the result are engine numbers). */
function CompositeStage({ expression, trace, model, depth, onRazielAction, onOpenHeichal }) {
  const parts = trace.steps?.components || [];
  return <section className="sod29-spatial-method-stage is-composite" dir="rtl" data-experience-capability="spatial-method-stage"
    data-method-key={trace.method_key} data-depth={depth} data-method-visual="COMPOSITE" data-state="ready" data-composite-trace data-discovery-composite>
    <div className="sod29-spatial-method-stage__head">
      <div><span>{model.methodLabel}</span><strong><StageOperand kind="expression" value={model.result} methodKey={trace.method_key} phrase={expression}>{expression}</StageOperand></strong><small>{model.instruction}</small></div>
      <div className="sod29-spatial-method-stage__result"><small>תוצאה</small><b><StageOperand kind="value" value={model.result} methodKey={trace.method_key} phrase={expression}>{model.result}</StageOperand></b></div>
    </div>
    {model.components.map((component, index) => <section className="sod29-ms-component" key={component.id} aria-label={`${component.label}: ${component.value}`}>
      <h4>{component.label} <b dir="ltr"><StageOperand kind="value" value={component.value} methodKey={component.methodKey} phrase={expression}>{component.value}</StageOperand></b></h4>
      <SpatialMethodStage2029 expression={expression} methodKey={component.methodKey} trace={parts[index]?.component_trace}
        takeApart={false} expectedValue={component.value} depth={depth} onRazielAction={onRazielAction} onOpenHeichal={onOpenHeichal} />
    </section>)}
    <EquationLine values={model.components.map((c) => c.value)} operator={model.operator} total={model.result} phrase={expression} methodKey={trace.method_key} partKeys={model.components.map((c) => c.methodKey)} />
  </section>;
}

export default function SpatialMethodStage2029({
  expression,
  methodKey,
  trace,
  expectedValue = null,
  mode = "full",
  depth = "S2",
  loading = false,
  contextRequired = false,
  onRazielAction,
  onOpenHeichal,
  takeApart = true,
}) {
  const normalized = useMemo(
    () => normalizedTrace(trace),
    [trace],
  );

  if (!expression || !methodKey) return null;

  if (contextRequired || normalized?.trace_kind === "context_required") return <section className="sod29-spatial-method-stage" data-state="context_required" dir="rtl">
    <p>אות רבתי מחייבת מקור שבו סומנה אות כרבתי. בביטוי רגיל לא מוצגת תוצאה.</p>
  </section>;

  if (!verifiedTrace(normalized, expression, methodKey, expectedValue)) {
    return <section
      className="sod29-spatial-method-stage"
      dir="rtl"
      data-experience-capability="spatial-method-stage"
      data-state={loading ? "loading" : "unverified"}
      aria-live="polite"
      aria-busy={loading ? "true" : undefined}
    >
      <p>{loading ? "טוען את צעדי החישוב…" : "פירוט החישוב אינו זמין כרגע לביטוי ולשיטה שבחרתם."}</p>
    </section>;
  }

  const withDoor = view => (takeApart && canTakeApart(normalized)
    ? <><TakeApartEntry2029 expression={expression} methodKey={methodKey} trace={normalized} />{view}</>
    : view);

  if (["מילוי", "מילוי גדול", "מילוי דמילוי", "מילוי דמילוי גדול"].includes(methodKey)) return withDoor(<MiluiStage expression={expression} trace={normalized} mode={mode} depth={depth} onRazielAction={onRazielAction} onOpenHeichal={onOpenHeichal} />);
  if (methodKey === "רגיל") return withDoor(<RegularStage expression={expression} trace={normalized} depth={depth} onRazielAction={onRazielAction} onOpenHeichal={onOpenHeichal} />);
  if (methodKey === "מסתתר") return withDoor(<MistaterStage expression={expression} trace={normalized} depth={depth} onRazielAction={onRazielAction} onOpenHeichal={onOpenHeichal} />);
  if (methodKey === "קדמי" || methodKey === "משולש גדול") return withDoor(<KadmiStage expression={expression} trace={normalized} depth={depth} onRazielAction={onRazielAction} onOpenHeichal={onOpenHeichal} />);

  const model = projectGematriaTrace(normalized, { expression, methodKey, expectedValue });
  if (model.state === "ready" && model.components?.length) return withDoor(<CompositeStage expression={expression} trace={normalized} model={model} depth={depth} onRazielAction={onRazielAction} onOpenHeichal={onOpenHeichal} />);
  return withDoor(<TraceFamilyStage2029 key={`${expression}:${methodKey}`} model={model} depth={depth} />);
}

export const spatialMethodStageInternals = {
  normalizedTrace,
  verifiedTrace,
  buildMiluiRows,
  buildLedgerRows,
  buildMistaterScene,
};
