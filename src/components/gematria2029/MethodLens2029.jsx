import React, { useEffect, useMemo, useRef, useState } from "react";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { fetchMethodLensProjection } from "../../lib/research/methodLensProjection.js";
import "./methodLens2029.css";
import WaitingLine from "../WaitingLine.jsx";

function deterministicNote(item) {
  const relation = item?.relation || {};
  if (relation.sameWordMultiset) return "אותן מילים / סדר שונה — תלות מנורמלת";
  if (relation.sameLetterMultiset) return "אותו מאגר אותיות — תלות מנורמלת";
  if (relation.effectiveIndependentGroupCount > 1) return relation.effectiveIndependentGroupCount + " משפחות שיטה עצמאיות";
  if (relation.status === "dependent") return "קשר תלוי — נשאר גלוי לשקיפות";
  if (relation.status === "current") return "הביטוי הפעיל";
  return "התאמה מאומתת בשיטה";
}

// One lens row (ZURIEL 7.12.2026): the expression and the number are two controls of the one shared mechanism. The expression keeps the host's own in-place opening
// (`onOpenExpression`) when it has one; the number opens the Number window with the row's expression and the lens method (a registered key from the lens itself).
function LensRow({ item, selection, onOpenExpression }) {
  const open = onOpenExpression ? () => onOpenExpression(item) : null;
  return <div className="sod29-method-lens-row">
    <strong><GemExpression2029 phrase={item.phrase} value={item.value} method={selection.methodKey ?? null} onOpen={open} /></strong>
    <span>{selection.methodLabel || selection.methodKey} = <GemValue2029 value={item.value} phrase={item.phrase} method={selection.methodKey ?? null} /></span>
  </div>;
}

export default function MethodLens2029({ selection, compact = false, autoOpen = false, onOpened = null, onProjection = null, onOpenExpression = null } = {}) {
  const [requestedKey, setRequestedKey] = useState("");
  const [state, setState] = useState({ loading: false, data: null, error: null });
  const [showDependent, setShowDependent] = useState(false);
  const key = selection ? [selection.expression, selection.methodKey, selection.resultValue].join("::") : "";
  // The projection is a function of `key` only. `selection` is often rebuilt by the parent on every render and `onProjection`
  // may be an inline callback; as effect dependencies they re-ran the whole lens read (1 lookup + up to 28 relation RPCs) on every
  // parent render and, when onProjection set parent state, in an endless loop. Read the latest values through refs instead.
  const selectionRef = useRef(selection);
  const onProjectionRef = useRef(onProjection);
  selectionRef.current = selection;
  onProjectionRef.current = onProjection;

  useEffect(() => {
    setRequestedKey(autoOpen && key ? key : "");
    setState({ loading: false, data: null, error: null });
    setShowDependent(false);
  }, [key, autoOpen]);

  useEffect(() => {
    const current = selectionRef.current;
    if (!current || !requestedKey || requestedKey !== key) return undefined;
    let alive = true;
    setState({ loading: true, data: null, error: null });
    fetchMethodLensProjection({
      expression: current.expression,
      methodKey: current.methodKey,
      value: current.resultValue,
    })
      .then((data) => { if (alive) { setState({ loading: false, data, error: null }); onProjectionRef.current?.(data); } })
      .catch((error) => { if (alive) setState({ loading: false, data: null, error }); });
    return () => { alive = false; };
  }, [requestedKey, key]);

  const data = state.data;
  const items = Array.isArray(data?.items) ? data.items : [];
  const primary = useMemo(() => items.filter((item) => item?.relation?.status !== "dependent"), [items]);
  const dependent = useMemo(() => items.filter((item) => item?.relation?.status === "dependent"), [items]);

  if (!selection || selection.resultValue == null) return null;

  if (!requestedKey) {
    return <section className="sod29-method-lens is-idle" data-method-lens="idle">
      <div>
        <span>עדשת שיטה</span>
        <strong>מה יש בתוך {selection.methodLabel || selection.methodKey} = <GemValue2029 value={selection.resultValue} phrase={selection.expression} method={selection.methodKey ?? null} />?</strong>
        <small>הביטויים עצמם · מאגר מאומת · נרמול מנוע · בלי AI</small>
      </div>
      <button type="button" onClick={() => { onOpened?.(); setRequestedKey(key); }}>פתח את השיטה</button>
    </section>;
  }

  return <section className={"sod29-method-lens" + (compact ? " is-compact" : "")} data-method-lens="evidence" aria-busy={state.loading}>
    <header>
      <div>
        <span>עדשת שיטה · הראיות קודם</span>
        <strong>{selection.methodLabel || selection.methodKey} = <GemValue2029 value={selection.resultValue} phrase={selection.expression} method={selection.methodKey ?? null} /></strong>
        <small><GemExpression2029 phrase={selection.expression} value={selection.resultValue} method={selection.methodKey ?? null} /> · המידע עצמו, לא סיכום AI</small>
      </div>
      {data ? <div className="sod29-method-lens-counts">
        <b>{data.effectiveIndependentCount ?? 0}<small>עצמאיים</small></b>
        <b>{data.dependentCount ?? 0}<small>תלויים</small></b>
        <b>{data.rawMatchCount ?? 0}<small>raw</small></b>
      </div> : null}
    </header>

    {state.loading ? <WaitingLine as="div" className="sod29-method-lens-state">פותח התאמות מאומתות ומנרמל יחסים…</WaitingLine> : null}
    {state.error ? <div className="sod29-method-lens-state is-error">עדשת השיטה לא זמינה כרגע. החישוב עצמו נשאר תקין.</div> : null}
    {data && !items.length ? <div className="sod29-method-lens-state">אין כרגע ביטוי נוסף מאומת בשיטה ובערך האלה.</div> : null}

    {primary.length ? <div className="sod29-method-lens-list" role="list">
      {primary.map((item) => <article key={item.phrase} role="listitem">
        <LensRow item={item} selection={selection} onOpenExpression={onOpenExpression} />
        <div className="sod29-method-lens-badges">
          <em>מאומת</em>
          {item.relation?.effectiveIndependentGroupCount > 1 ? <em>{item.relation.effectiveIndependentGroupCount} משפחות עצמאיות</em> : null}
          {item.relation?.hasDependencyCollapse ? <em>{item.relation.rawIndependentGroupCount} raw → {item.relation.effectiveIndependentGroupCount} עצמאיות</em> : null}
          {(item.relation?.methods || []).filter((m) => m.methodKey !== selection.methodKey).slice(0, 5).map((m) => (
            <em key={m.methodKey}>{m.label}{m.value != null ? " = " + m.value : ""}</em>
          ))}
          {item.source ? <em>{item.source}</em> : null}
        </div>
        <small>{deterministicNote(item)}</small>
      </article>)}
    </div> : null}

    {dependent.length ? <>
      <button className="sod29-method-lens-dependent-toggle" type="button" onClick={() => setShowDependent((value) => !value)} aria-expanded={showDependent}>
        {showDependent ? "הסתר קשרים תלויים" : "הצג גם " + dependent.length + " קשרים תלויים"}
      </button>
      {showDependent ? <div className="sod29-method-lens-list is-dependent" role="list">
        {dependent.map((item) => <article key={item.phrase} role="listitem">
          <LensRow item={item} selection={selection} onOpenExpression={onOpenExpression} />
          <div className="sod29-method-lens-badges">
            <em>תלוי</em><em>מאומת</em>
            {(item.relation?.methods || []).filter((m) => m.methodKey !== selection.methodKey).slice(0, 4).map((m) => (
              <em key={m.methodKey}>{m.label}{m.value != null ? " = " + m.value : ""}</em>
            ))}
          </div>
          <small>{deterministicNote(item)}</small>
        </article>)}
      </div> : null}
    </> : null}

    {data ? <footer>מקור: {data.boundary?.lookupSource || "fn_number_lookup"} + {data.boundary?.normalizationSource || "fn_relation_candidate"} · נרמול משנה הצגה/משקל, לא מוחק ראיות.</footer> : null}
  </section>;
}
