import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { buildMethodProduct, productToInput, buildFillVariantProduct, FILL_VARIANT_DEFAULT,
  FILL_VARIANT_LETTERS, FILL_VARIANT_OPTIONS } from "../../lib/research/methodProductExpansion2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";

import { fetchNumberHiddenCrossings, fetchNumberMethodProfile } from "../../lib/research/numberCoreProjection.js";
import { GemExpression2029 } from "../experience2029/GemOperand2029.jsx";

export function SectionCrossings({ choice, basis, onFollow, auto = false }) {
  const [result, setResult] = useState(null);
  const request = React.useRef(null);
  React.useEffect(() => { if(auto) search(); return () => request.current?.abort(); }, [auto]);
  async function search() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setResult({ loading: true });
    try {
      const methods = await fetchNumberMethodProfile(choice.text);
      if (signal.aborted) return;
      if (!methods.some(item => item.methodKey === basis && item.computedValue === choice.sourceValue)) {
        setResult({ error: "לא התקבל אימות לערך החתך." });
        return;
      }
      const rows = await fetchNumberHiddenCrossings(choice.text, methods, { limit: 6, signal });
      if (!signal.aborted) setResult({ rows });
    } catch {
      if (!signal.aborted) setResult({ error: "החיפוש לא זמין כעת. נסו שוב." });
    }
  }
  return <div className="rf-cut">
    <button className="r29-btn is-primary" type="button" disabled={result?.loading} onClick={search}>
      {result?.loading ? "מחפש…" : "חפש הצלבות לחלק הנבחר"}
    </button>
    <div aria-live="polite">
      {result?.error || (result?.rows?.length === 0 ? "לא נמצאו הצלבות נסתרות." : null)}
      {result?.rows?.map(row => <p key={row.partner}>
        <GemExpression2029 phrase={row.partner} value={row.methods[0].value} method={row.methods[0].methodKey} />
        {" · "}{onFollow ? row.methods.map(m => <button key={m.methodKey} className="r29-btn" type="button" onClick={()=>onFollow(row.partner,m.methodKey)}>{m.methodLabel} {m.value}</button>) : row.methods.map(m => m.methodLabel + " " + m.value).join(" · ")}
      </p>)}
    </div>
  </div>;
}

// Project only the opened, settled method. Variants stay separate from the
// original selection. There is no new registry entry, save, or implicit share.
export default function RoyalProduct2029({ expression, methodKey, value, trace, onTransfer, projection, onProjection, onNumber }) {
  const [localRow, chooseRow] = useState(null);
  const rowId = projection?.rowId ?? localRow;
  const setRowId = rowId => onProjection ? onProjection({ ...projection, rowId }) : chooseRow(rowId);
  const [localChoices, chooseVariant] = useState(FILL_VARIANT_DEFAULT);
  const choices = projection?.choices ?? localChoices;
  const setChoices = choices => onProjection ? onProjection({ ...projection, choices }) : chooseVariant(choices);
  const product = useMemo(() => value != null && expression && expression.length <= 500
    ? buildMethodProduct({ expression, methodKey, value, trace }) : null, [expression, methodKey, value, trace]);
  if (!product?.transferable) return null;
  const allowVariants = methodKey === "מילוי" || methodKey === "מילוי דמילוי";
  const letters = allowVariants ? FILL_VARIANT_LETTERS.filter(letter =>
    expression.includes(letter) || (methodKey === "מילוי דמילוי" && product.phrase.includes(letter))) : [];
  const variant = letters.length ? buildFillVariantProduct({ expression, demiluy: methodKey === "מילוי דמילוי", variants: choices }) : null;
  const choice = productToInput(product, { rowId, variant: variant?.isDefault ? null : variant });
  const basis = product.identity?.basis === "gadol" ? "גדול" : "רגיל";
  const destination = choice && numberExpressionFocusHref(choice.sourceValue, { expression: choice.text, method: basis });
  return <div className="rf-product">
    {letters.length > 0 && <details>
      <summary>נוסח המילוי</summary>
      {letters.map(letter => <label key={letter}>{letter}
        <select value={choices[letter]} onChange={event => setChoices({ ...choices, [letter]: event.target.value })}>
          {FILL_VARIANT_OPTIONS[letter].map(word => <option key={word}>{word}</option>)}
        </select>
      </label>)}
      {variant && !variant.isDefault && <button className="r29-btn" type="button" onClick={() => setChoices(FILL_VARIANT_DEFAULT)}>חזרה לנוסח המקורי</button>}
    </details>}
    {product.rows?.length > 0 && <label>חתך לפי שורה
      <select value={rowId || product.rows.at(-1).id} onChange={event => setRowId(event.target.value)}>
        {product.rows.map(row => <option value={row.id} key={row.id}>{row.index + 1} · {row.value}</option>)}
      </select>
    </label>}
    {choice ? <>
      <p dir="auto">{choice.text} · <b>{choice.sourceValue}</b></p>
      {choice.sourceKind === "fill_variant" && <small>נוסח חלופי · הבחירה המקורית נשמרה</small>}
      <footer>
        {onTransfer ? <button className="r29-btn" type="button" onClick={() => onTransfer(choice.text, basis)}>העבר לשורת הקלט</button> :
          <Link className="r29-btn" to={"/gematria?" + new URLSearchParams({ q: choice.text, m: basis })}>העבר למחשבון</Link>}
        {destination && <Link className="r29-btn" state={{ sodResearchIntent: "continue" }} to={destination} onClick={event=>{
          if(!onNumber || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)return;
          event.preventDefault();
          onNumber(choice.text,basis,choice.sourceValue);
        }}>דף המספר {choice.sourceValue}</Link>}
      </footer>
      {choice.text.length <= 500 ? <SectionCrossings key={JSON.stringify([choice.text, choice.sourceValue, rowId])} choice={choice} basis={basis} onFollow={onProjection ? onTransfer : undefined} /> : null}
    </> : <p role="status">אין התאמה מאומתת לנוסח הזה.</p>}
  </div>;
}
