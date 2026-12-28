import React, { lazy, Suspense, useState } from "react";
import StepArrow2029 from "../experience2029/StepArrow2029.jsx";
import { methodMechanicalDefinition } from "../../lib/research/beitMidrashMethodDefinition.js";
import { canonicalMethodPublicLabel } from "../../lib/presentation/canonicalPresentation.js";
import { projectGematriaTrace } from "../../lib/research/gematriaTracePresentation.js";
import HebrewGlyph2029 from "./HebrewGlyph2029.jsx";
import MethodStructure2029, { drawsStructure } from "./MethodStructure2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import WaitingLine from "../WaitingLine.jsx";
// The one canonical stage draws the calculation here too (loaded on demand: SpatialMethodStage2029 itself imports TraceFamilyStage2029 from this file).
const SpatialMethodStage2029 = lazy(() => import("./SpatialMethodStage2029.jsx"));

export function TraceFamilyStage2029({ model, depth = "S2" }) {
  const [selected, setSelected] = useState(0);
  const rows = model.groups.flatMap((group) => group.rows.map((row) => ({ ...row, word: group.label })));
  const focus = rows[Math.min(selected, rows.length - 1)];
  const stepwise = <>
      <div className="sod29-method-step-list" aria-label="בחירת צעד בחישוב">
        {rows.map((row, index) => <button key={row.id} type="button" aria-pressed={selected === index}
          onClick={() => setSelected(index)} className={selected === index ? "is-focus" : ""}>
          <span>{row.prefix || <HebrewGlyph2029 text={row.token} />}</span>
          {row.transformed && row.transformed !== row.token ? <span>← <HebrewGlyph2029 text={row.transformed} /></span> : null}
          <b>{row.value}</b>
          <small>{row.subtotal != null ? `סכום ${row.subtotal}` : row.position != null ? `מיקום ${row.position}` : row.word}</small>
        </button>)}
      </div>
      {focus ? <div className="sod29-method-step-focus" aria-live="polite">
        <p>{focus.text}</p>
        <div><button type="button" disabled={selected === 0} onClick={() => setSelected((i) => i - 1)}><StepArrow2029 to="previous" /> הצעד הקודם</button>
          <span>{selected + 1} / {rows.length}</span>
          <button type="button" disabled={selected >= rows.length - 1} onClick={() => setSelected((i) => i + 1)}>הצעד הבא <StepArrow2029 to="next" /></button></div>
      </div> : null}
  </>;
  return <section className="sod29-spatial-method-stage is-trace-family" dir="rtl" data-experience-capability="spatial-method-stage"
    data-method-key={model.methodKey} data-depth={depth} data-method-visual={model.kind} data-state="ready">
    <div className="sod29-spatial-method-stage__head">
      <div><span>{model.methodLabel}</span><strong><GemExpression2029 phrase={model.expression} value={model.result} method={model.methodKey}>{model.expression}</GemExpression2029></strong><small>{model.instruction}</small></div>
      <div className="sod29-spatial-method-stage__result"><small>תוצאה</small><b><GemValue2029 value={model.result} phrase={model.expression} method={model.methodKey}>{model.result}</GemValue2029></b></div>
    </div>
    <>
      <MethodStructure2029 model={model} />
      {drawsStructure(model) ? <details className="sod29-method-stepwise"><summary>צעד אחר צעד</summary>{stepwise}</details> : stepwise}
    </>
  </section>;
}

// showStage: the Number page draws the calculation in its own tab, so the explanation draws it here; a surface that already shows the stage next to the explanation (the Beit Midrash) passes false, so a method is never drawn twice.
export default function MethodTraceExplanation2029({ method, methods = [], expression, trace, loading = false, showStage = true }) {
  const labels = new Map(methods.map((item) => [item.methodKey, canonicalMethodPublicLabel({ method_key: item.methodKey, display_label: item.displayLabel })]));
  const definition = methodMechanicalDefinition({}, method, labels);
  const contextual = method.executionKind === "context_activated";
  const model = projectGematriaTrace(trace, { expression, methodKey: method.methodKey, expectedValue: method.computedValue });
  return <div className="sod29-method-explanation">
    <section><h3>מה השיטה עושה</h3><p>{definition.what}</p></section>
    {contextual ? <p role="status">כדי להשתמש בשיטה צריך לבחור במקור אות שסומנה כרבתי. בחירת ביטוי בלבד אינה מספיקה.</p> : <section>
      <h3>נסו עם הביטוי שבחרתם</h3>
      <ol className="sod29-method-lesson">
        <li>הביטוי נשאר <strong>{expression}</strong>. בחירת שיטה משנה את דרך החישוב.</li>
        <li>{model.instruction || "פתחו את פירוט החישוב כדי לראות את תרומת האותיות לפי כללי השיטה."}</li>
        <li>{model.state === "ready" ? <>התוצאה בביטוי הזה: <strong>{model.result}</strong>. אפשר לחזור ללשונית חישוב ולבחור צעד בהמחשה.</> : loading ? <WaitingLine as="span" role={undefined}>צעדי החישוב נטענים…</WaitingLine> : "פירוט מאומת אינו זמין כרגע. אפשר לבחור שוב את השיטה ולנסות מחדש."}</li>
      </ol>
      {showStage ? <Suspense fallback={null}><SpatialMethodStage2029 expression={expression} methodKey={method.methodKey} trace={trace} expectedValue={method.computedValue ?? null} depth="S2" loading={loading} /></Suspense> : null}
    </section>}
    {definition.structure ? <section><h3>מבנה השיטה</h3><p>{definition.structure}</p></section> : null}
    {definition.dependencies.length ? <section><h3>קשר לשיטות אחרות</h3><ul>{definition.dependencies.map((item) => <li key={item}>{item}</li>)}</ul></section> : null}
    {trace?.semantics?.final_letter_sensitive ? <p>הצורה הסופית של האות משפיעה על החישוב בשיטה הזאת.</p> : null}
    {definition.interpretation ? <section><h3>פרשנות השיטה</h3><p>{definition.interpretation}</p><small>זהו הסבר פרשני, נפרד מהחישוב המספרי.</small></section> : null}
    <details className="sod29-method-provenance"><summary>פרטי הגדרת השיטה</summary><p>שיטה: {method.methodKey} · גרסה: {method.definitionVersion ?? "לא נמסרה"}</p>
      <p>{definition.familyLabel}</p></details>
  </div>;
}
